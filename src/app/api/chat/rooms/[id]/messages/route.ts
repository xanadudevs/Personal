import { after, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notifyRoom } from "@/lib/chatPush";
import { canDeleteRoom, firstError, messageSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

export const dynamic = "force-dynamic";

const PAGE = 60;
type Ctx = { params: Promise<{ id: string }> };

const shape = (m: { id: string; userId: string; text: string | null; image: string | null; deletedAt: Date | null; createdAt: Date; replyToId?: string | null }) => ({
  id: m.id,
  userId: m.userId,
  text: m.deletedAt ? null : m.text,
  image: !m.deletedAt && !!m.image,
  deleted: !!m.deletedAt,
  createdAt: m.createdAt,
  replyToId: m.replyToId ?? null,
});

interface MsgRow {
  id: string;
  userId: string;
  text: string | null;
  hasImage: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  replyToId: string | null;
  qUserId: string | null;
  qText: string | null;
  qImage: boolean | null;
  qDeleted: Date | null;
}

interface MemberRow {
  isGroup: boolean;
  roomName: string | null;
  roomAvatarVer: number;
  createdById: string | null;
  id: string;
  name: string;
  avatarVer: number;
  lastSeen: Date;
  lastReadAt: Date;
  typingAt: Date | null;
}

// As datas são guardadas em UTC (sem fuso), como faz o Prisma.
const utc = (d: Date | string) => Prisma.sql`(${typeof d === "string" ? d : d.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;

// Mensagens: as últimas 60, ou ?before=ISO (mais antigas), ou ?since=ISO
// (novas e alteradas desde então). Marca a conversa como lida.
// Duas consultas: (1) marca como lida + membros + conversa, (2) mensagens.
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
      WHERE "roomId" = ${id} AND "userId" = ${me} RETURNING "roomId"
    )
    SELECT r."isGroup", r."name" AS "roomName", r."avatarVer" AS "roomAvatarVer", r."createdById",
      u."id", u."name", u."avatarVer", u."lastSeen", mm."lastReadAt", mm."typingAt"
    FROM upd
    JOIN "ChatRoom" r ON r."id" = upd."roomId"
    JOIN "ChatMember" mm ON mm."roomId" = r."id"
    JOIN "ChatUser" u ON u."id" = mm."userId"`;
  if (!members.length) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });

  // Só precisamos de saber se há imagem: não se lê o conteúdo. Junta a
  // mensagem a que cada uma responde (início do texto) para a citação.
  const raw = await prisma.$queryRaw<MsgRow[]>`
    SELECT m."id", m."userId", m."text", (m."image" IS NOT NULL) AS "hasImage", m."deletedAt", m."createdAt", m."replyToId",
      q."userId" AS "qUserId", LEFT(q."text", 160) AS "qText", (q."image" IS NOT NULL) AS "qImage", q."deletedAt" AS "qDeleted"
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
    ...shape({ ...m, image: m.hasImage ? "1" : null }),
    replyTo: m.replyToId
      ? m.qUserId
        ? { id: m.replyToId, userId: m.qUserId, text: m.qDeleted ? null : m.qText, image: !m.qDeleted && !!m.qImage, deleted: !!m.qDeleted }
        : { id: m.replyToId, userId: null, text: null, image: false, deleted: true }
      : null,
    reactions: m.deletedAt ? [] : byMsg.get(m.id) ?? [],
  }));

  const room = members[0];
  return NextResponse.json({
    serverTime: now,
    hasMore: !since && raw.length === PAGE,
    room: { id, isGroup: room.isGroup, name: room.roomName, avatarVer: room.roomAvatarVer, canDelete: canDeleteRoom({ id, isGroup: room.isGroup, createdById: room.createdById }, me, auth.user.isAdmin) },
    members: members.map((x) => ({ ...publicUser(x), lastReadAt: x.id === me ? now : x.lastReadAt })),
    typing: members.filter((x) => x.id !== me && x.typingAt && now.getTime() - x.typingAt.getTime() < TYPING_MS).map((x) => x.id),
    messages,
  });
}

// Enviar: uma só consulta (confirma que és membro, grava a mensagem, atualiza a conversa).
export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  const parsed = messageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const text = parsed.data.text || null;
  const image = parsed.data.image ?? null;
  const replyTo = parsed.data.replyToId ?? null;
  const msgId = `m${randomUUID().replace(/-/g, "")}`;
  const now = new Date();
  const inserted = await prisma.$queryRaw<{ id: string; replyToId: string | null }[]>`
    WITH mem AS (
      UPDATE "ChatMember" SET "lastReadAt" = ${utc(now)}, "typingAt" = NULL
      WHERE "roomId" = ${id} AND "userId" = ${me} RETURNING "roomId"
    ), ins AS (
      INSERT INTO "ChatMessage" ("id", "roomId", "userId", "text", "image", "replyToId", "createdAt")
      SELECT ${msgId}, mem."roomId", ${me}, ${text}::text, ${image}::text,
        (SELECT q."id" FROM "ChatMessage" q WHERE q."id" = ${replyTo}::text AND q."roomId" = mem."roomId"),
        ${utc(now)}
      FROM mem
      RETURNING "id", "replyToId"
    ), upd AS (
      UPDATE "ChatRoom" SET "lastAt" = ${utc(now)} WHERE "id" IN (SELECT "roomId" FROM mem)
    )
    SELECT "id", "replyToId" FROM ins`;
  if (!inserted.length) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  // Notificações depois de responder: quem envia não fica à espera.
  after(() => notifyRoom(id, me, { text, image: !!image }).catch((e) => console.error("notificações", e)));
  return NextResponse.json(
    { ...shape({ id: msgId, userId: me, text, image, deletedAt: null, createdAt: now, replyToId: inserted[0].replyToId }), reactions: [] },
    { status: 201 },
  );
}
