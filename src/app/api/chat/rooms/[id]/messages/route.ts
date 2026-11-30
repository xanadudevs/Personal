import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyRoom } from "@/lib/chatPush";
import { canDeleteRoom, firstError, membership, messageSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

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

// Mensagens: as últimas 60, ou ?before=ISO (mais antigas), ou ?since=ISO
// (novas e alteradas desde então). Marca a conversa como lida.
export async function GET(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  if (!(await membership(id, me))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  const sp = new URL(req.url).searchParams;
  const before = sp.get("before");
  const since = sp.get("since");

  const now = new Date(); // antes da consulta: o próximo ?since parte daqui
  // Só precisamos de saber se há imagem: lê-se o tamanho, não o conteúdo.
  const raw = await prisma.$queryRaw<
    { id: string; userId: string; text: string | null; hasImage: boolean; deletedAt: Date | null; createdAt: Date }[]
  >`SELECT "id","userId","text",("image" IS NOT NULL) AS "hasImage","deletedAt","createdAt" FROM "ChatMessage"
    WHERE "roomId" = ${id}
      AND (${before}::timestamptz IS NULL OR "createdAt" < ${before}::timestamptz)
      AND (${since}::timestamptz IS NULL OR "createdAt" > ${since}::timestamptz OR "deletedAt" > ${since}::timestamptz)
    ORDER BY "createdAt" DESC LIMIT ${PAGE}`;
  const messages = raw.reverse().map((m) => shape({ ...m, image: m.hasImage ? "1" : null }));

  await prisma.chatMember.update({ where: { roomId_userId: { roomId: id, userId: me } }, data: { lastReadAt: now, viewingAt: now } });
  const room = await prisma.chatRoom.findUnique({
    where: { id },
    include: { members: { include: { user: { select: { id: true, name: true, avatarVer: true, lastSeen: true } } } } },
  });
  return NextResponse.json({
    serverTime: now,
    hasMore: !since && raw.length === PAGE,
    room: { id, isGroup: room!.isGroup, name: room!.name, canDelete: canDeleteRoom(room!, me) },
    members: room!.members.map((x) => ({ ...publicUser(x.user), lastReadAt: x.lastReadAt })),
    typing: room!.members
      .filter((x) => x.userId !== me && x.typingAt && now.getTime() - x.typingAt.getTime() < TYPING_MS)
      .map((x) => x.userId),
    messages,
  });
}

export async function POST(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  if (!(await membership(id, me))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  const parsed = messageSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const msg = await prisma.chatMessage.create({
    data: { roomId: id, userId: me, text: parsed.data.text || null, image: parsed.data.image ?? null },
  });
  await prisma.chatRoom.update({ where: { id }, data: { lastAt: msg.createdAt } });
  await prisma.chatMember.update({ where: { roomId_userId: { roomId: id, userId: me } }, data: { lastReadAt: msg.createdAt, typingAt: null } });
  // Notificações depois de responder: quem envia não fica à espera.
  after(() => notifyRoom(id, me, { text: msg.text, image: !!msg.image }).catch((e) => console.error("notificações", e)));
  return NextResponse.json(shape(msg), { status: 201 });
}
