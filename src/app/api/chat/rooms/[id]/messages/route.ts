import { after, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notifyRoom } from "@/lib/chatPush";
import { canDeleteRoom, firstError, messageSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

export const dynamic = "force-dynamic";

const PAGE = 60;
type Ctx = { params: Promise<{ id: string }> };

const shape = (m: { id: string; userId: string; text: string | null; image: string | null; deletedAt: Date | null; createdAt: Date }) => ({
  id: m.id,
  userId: m.userId,
  text: m.deletedAt ? null : m.text,
  image: !m.deletedAt && !!m.image,
  deleted: !!m.deletedAt,
  createdAt: m.createdAt,
});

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

  // Só precisamos de saber se há imagem: não se lê o conteúdo.
  const raw = await prisma.$queryRaw<
    { id: string; userId: string; text: string | null; hasImage: boolean; deletedAt: Date | null; createdAt: Date }[]
  >`SELECT "id","userId","text",("image" IS NOT NULL) AS "hasImage","deletedAt","createdAt" FROM "ChatMessage"
    WHERE "roomId" = ${id}
      ${before ? Prisma.sql`AND "createdAt" < ${utc(before)}` : Prisma.empty}
      ${since ? Prisma.sql`AND ("createdAt" > ${utc(since)} OR "deletedAt" > ${utc(since)})` : Prisma.empty}
    ORDER BY "createdAt" DESC LIMIT ${PAGE}`;
  const messages = raw.reverse().map((m) => shape({ ...m, image: m.hasImage ? "1" : null }));

  const room = members[0];
  return NextResponse.json({
    serverTime: now,
    hasMore: !since && raw.length === PAGE,
    room: { id, isGroup: room.isGroup, name: room.roomName, avatarVer: room.roomAvatarVer, canDelete: canDeleteRoom({ id, isGroup: room.isGroup, createdById: room.createdById }, me) },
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
  const msgId = `m${randomUUID().replace(/-/g, "")}`;
  const now = new Date();
  const inserted = await prisma.$queryRaw<{ id: string }[]>`
    WITH mem AS (
      UPDATE "ChatMember" SET "lastReadAt" = ${utc(now)}, "typingAt" = NULL
      WHERE "roomId" = ${id} AND "userId" = ${me} RETURNING "roomId"
    ), ins AS (
      INSERT INTO "ChatMessage" ("id", "roomId", "userId", "text", "image", "createdAt")
      SELECT ${msgId}, "roomId", ${me}, ${text}::text, ${image}::text, ${utc(now)} FROM mem
      RETURNING "id"
    ), upd AS (
      UPDATE "ChatRoom" SET "lastAt" = ${utc(now)} WHERE "id" IN (SELECT "roomId" FROM mem)
    )
    SELECT "id" FROM ins`;
  if (!inserted.length) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  // Notificações depois de responder: quem envia não fica à espera.
  after(() => notifyRoom(id, me, { text, image: !!image }).catch((e) => console.error("notificações", e)));
  return NextResponse.json(shape({ id: msgId, userId: me, text, image, deletedAt: null, createdAt: now }), { status: 201 });
}
