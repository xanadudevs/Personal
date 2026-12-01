import { after, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notifyRoom } from "@/lib/chatPush";
import { pingRoom } from "@/lib/chatRealtime";
import { putMedia, storageEnabled } from "@/lib/chatStorage";
import { gameView, type Game } from "@/lib/chatGames";
import { canDeleteRoom, decodeDataUrl, firstError, membership, messageSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

export const dynamic = "force-dynamic";

const PAGE = 60;
type Ctx = { params: Promise<{ id: string }> };

interface MsgRow {
  id: string;
  userId: string;
  text: string | null;
  hasImage: boolean;
  hasAudio: boolean;
  audioMs: number | null;
  game: string | null;
  deletedAt: Date | null;
  editedAt: Date | null;
  createdAt: Date;
  replyToId: string | null;
  qUserId: string | null;
  qText: string | null;
  qImage: boolean | null;
  qAudio: boolean | null;
  qGame: boolean | null;
  qDeleted: Date | null;
}

interface MemberRow {
  isGroup: boolean;
  roomName: string | null;
  roomAvatarVer: number;
  createdById: string | null;
  mutedUntil: Date | null;
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: Date;
  lastReadAt: Date;
  typingAt: Date | null;
}

// As datas são guardadas em UTC (sem fuso), como faz o Prisma.
const utc = (d: Date | string) => Prisma.sql`(${typeof d === "string" ? d : d.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

function shape(m: MsgRow, me: string) {
  const deleted = !!m.deletedAt;
  let game = null;
  if (!deleted && m.game) {
    try {
      game = gameView(JSON.parse(m.game) as Game, me);
    } catch {}
  }
  return {
    id: m.id,
    userId: m.userId,
    text: deleted ? null : m.text,
    image: !deleted && m.hasImage,
    audio: !deleted && m.hasAudio,
    audioMs: m.audioMs,
    game,
    deleted,
    edited: !deleted && !!m.editedAt,
    createdAt: m.createdAt,
    replyToId: m.replyToId,
  };
}

// Mensagens: as últimas 60, ou ?before=ISO (mais antigas), ou ?since=ISO
// (novas e alteradas desde então). Marca a conversa como lida.
// Três consultas: (1) marca como lida + membros + conversa, (2) mensagens, (3) reações.
export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  const sp = new URL(req.url).searchParams;
  const before = sp.get("before");
  const since = sp.get("since");
  if ((before && Number.isNaN(Date.parse(before))) || (since && Number.isNaN(Date.parse(since)))) {
    return NextResponse.json({ error: "Data inválida" }, { status: 400 });
  }

  const now = new Date(); // antes da consulta: o próximo ?since parte daqui
  const members = await prisma.$queryRaw<MemberRow[]>`
    WITH upd AS (
      UPDATE "ChatMember" SET "lastReadAt" = ${utc(now)}, "viewingAt" = ${utc(now)}
      WHERE "roomId" = ${id} AND "userId" = ${me} RETURNING "roomId", "mutedUntil"
    )
    SELECT r."isGroup", r."name" AS "roomName", r."avatarVer" AS "roomAvatarVer", r."createdById", upd."mutedUntil",
      u."id", u."name", u."avatarVer", u."lastSeen", mm."lastReadAt", mm."typingAt"
    FROM upd
    JOIN "ChatRoom" r ON r."id" = upd."roomId"
    JOIN "ChatMember" mm ON mm."roomId" = r."id"
    JOIN "ChatUser" u ON u."id" = mm."userId"`;
  if (!members.length) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });

  // Não se lê o conteúdo das fotos nem da voz, só se existem. Junta a mensagem
  // a que cada uma responde (início do texto) para a citação.
  const raw = await prisma.$queryRaw<MsgRow[]>`
    SELECT m."id", m."userId", m."text",
      (m."image" IS NOT NULL OR m."mediaType" LIKE 'image/%') AS "hasImage",
      (m."audio" IS NOT NULL OR m."mediaType" LIKE 'audio/%') AS "hasAudio",
      m."audioMs", m."game", m."deletedAt", m."editedAt", m."createdAt", m."replyToId",
      q."userId" AS "qUserId", LEFT(q."text", 160) AS "qText",
      (q."image" IS NOT NULL OR q."mediaType" LIKE 'image/%') AS "qImage",
      (q."audio" IS NOT NULL OR q."mediaType" LIKE 'audio/%') AS "qAudio",
      (q."game" IS NOT NULL) AS "qGame", q."deletedAt" AS "qDeleted"
    FROM "ChatMessage" m
    LEFT JOIN "ChatMessage" q ON q."id" = m."replyToId"
    WHERE m."roomId" = ${id}
      ${before ? Prisma.sql`AND m."createdAt" < ${utc(before)}` : Prisma.empty}
      ${since ? Prisma.sql`AND (m."createdAt" > ${utc(since)} OR m."deletedAt" > ${utc(since)} OR m."changedAt" > ${utc(since)})` : Prisma.empty}
    ORDER BY m."createdAt" DESC LIMIT ${PAGE}`;
  raw.reverse();

  // Reações destas mensagens, agrupadas por emoji.
  const reacts = raw.length
    ? await prisma.$queryRaw<{ messageId: string; userId: string; emoji: string }[]>`
        SELECT "messageId", "userId", "emoji" FROM "ChatReaction"
        WHERE "messageId" IN (${Prisma.join(raw.map((m) => m.id))}) ORDER BY "createdAt"`
    : [];
  const byMsg = new Map<string, { emoji: string; userIds: string[] }[]>();
  for (const r of reacts) {
    const list = byMsg.get(r.messageId) ?? [];
    const g = list.find((x) => x.emoji === r.emoji);
    if (g) g.userIds.push(r.userId);
    else list.push({ emoji: r.emoji, userIds: [r.userId] });
    byMsg.set(r.messageId, list);
  }

  const messages = raw.map((m) => ({
    ...shape(m, me),
    replyTo: m.replyToId
      ? m.qUserId
        ? { id: m.replyToId, userId: m.qUserId, text: m.qDeleted ? null : m.qText, image: !m.qDeleted && !!m.qImage, audio: !m.qDeleted && !!m.qAudio, game: !m.qDeleted && !!m.qGame, deleted: !!m.qDeleted }
        : { id: m.replyToId, userId: null, text: null, image: false, audio: false, deleted: true }
      : null,
    reactions: m.deletedAt ? [] : byMsg.get(m.id) ?? [],
  }));

  const room = members[0];
  return NextResponse.json({
    serverTime: now,
    hasMore: !since && raw.length === PAGE,
    room: {
      id,
      isGroup: room.isGroup,
      name: room.roomName,
      avatarVer: room.roomAvatarVer,
      canDelete: canDeleteRoom({ id, isGroup: room.isGroup, createdById: room.createdById }, me, auth.user.isAdmin),
      mutedUntil: room.mutedUntil && room.mutedUntil > now ? room.mutedUntil : null,
    },
    members: members.map((x) => ({ ...publicUser(x), lastReadAt: x.id === me ? now : x.lastReadAt })),
    typing: members.filter((x) => x.id !== me && x.typingAt && now.getTime() - x.typingAt.getTime() < TYPING_MS).map((x) => x.id),
    messages,
  });
}

// Enviar texto, foto ou mensagem de voz. Com o Supabase Storage ligado, a foto
// ou a voz vão para lá; senão ficam na base de dados.
export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  const parsed = messageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const text = parsed.data.text || null;
  let image = parsed.data.image ?? null;
  let audio = parsed.data.audio ?? null;
  if (image && audio) return NextResponse.json({ error: "Envia a foto e a voz em mensagens separadas" }, { status: 400 });
  const audioMs = audio ? parsed.data.audioMs ?? null : null;
  const replyTo = parsed.data.replyToId ?? null;
  const msgId = `m${randomUUID().replace(/-/g, "")}`;

  let mediaKey: string | null = null;
  let mediaType: string | null = null;
  const media = image || audio;
  if (media && storageEnabled()) {
    if (!(await membership(id, me))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
    const file = decodeDataUrl(media);
    if (!file) return NextResponse.json({ error: "Ficheiro inválido" }, { status: 400 });
    const ext = file.type.split("/")[1].replace(/[^a-z0-9]/g, "") || "bin";
    mediaKey = `${id.replace(/[^A-Za-z0-9_-]/g, "")}/${msgId}.${ext}`;
    mediaType = file.type;
    try {
      await putMedia(mediaKey, file.body, file.type);
      image = audio = null; // fica no Storage, não na base de dados
    } catch (e) {
      console.error("storage", (e as Error).message);
      mediaKey = mediaType = null; // se o Storage falhar, guarda-se na base de dados
    }
  }

  const now = new Date();
  const inserted = await prisma.$queryRaw<{ id: string; replyToId: string | null }[]>`
    WITH mem AS (
      UPDATE "ChatMember" SET "lastReadAt" = ${utc(now)}, "typingAt" = NULL
      WHERE "roomId" = ${id} AND "userId" = ${me} RETURNING "roomId"
    ), ins AS (
      INSERT INTO "ChatMessage" ("id", "roomId", "userId", "text", "image", "audio", "audioMs", "mediaKey", "mediaType", "replyToId", "createdAt")
      SELECT ${msgId}, mem."roomId", ${me}, ${text}::text, ${image}::text, ${audio}::text, ${audioMs}::int, ${mediaKey}::text, ${mediaType}::text,
        (SELECT q."id" FROM "ChatMessage" q WHERE q."id" = ${replyTo}::text AND q."roomId" = mem."roomId"),
        ${utc(now)}
      FROM mem
      RETURNING "id", "replyToId"
    ), upd AS (
      UPDATE "ChatRoom" SET "lastAt" = ${utc(now)} WHERE "id" IN (SELECT "roomId" FROM mem)
    )
    SELECT "id", "replyToId" FROM ins`;
  if (!inserted.length) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  const isImage = !!(image || mediaType?.startsWith("image/"));
  const isAudio = !!(audio || mediaType?.startsWith("audio/"));
  // Avisos depois de responder: quem envia não fica à espera.
  after(async () => {
    await pingRoom(id, { except: me });
    await notifyRoom(id, me, { text, image: isImage, audio: isAudio }).catch((e) => console.error("notificações", e));
  });
  return NextResponse.json(
    {
      id: msgId,
      userId: me,
      text,
      image: isImage,
      audio: isAudio,
      audioMs,
      game: null,
      deleted: false,
      edited: false,
      createdAt: now,
      replyToId: inserted[0].replyToId,
      reactions: [],
    },
    { status: 201 },
  );
}
