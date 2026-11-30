import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { firstError, newRoomSchema, publicUser, requireUser, TYPING_MS } from "@/lib/chat";

export const dynamic = "force-dynamic";

const userSelect = { id: true, name: true, avatarVer: true, lastSeen: true } as const;

// As minhas conversas, com a última mensagem e quantas estão por ler.
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const me = auth.user.id;
  const mine = await prisma.chatMember.findMany({
    where: { userId: me },
    include: {
      room: {
        include: {
          members: { include: { user: { select: userSelect } } },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { id: true, userId: true, text: true, image: false, deletedAt: true, createdAt: true },
          },
        },
      },
    },
  });
  const withImg = await prisma.chatMessage.findMany({
    where: { id: { in: mine.flatMap((m) => m.room.messages.map((x) => x.id)) }, image: { not: null } },
    select: { id: true },
  });
  const imgIds = new Set(withImg.map((x) => x.id));
  const unread = await Promise.all(
    mine.map((m) =>
      prisma.chatMessage.count({
        where: { roomId: m.roomId, createdAt: { gt: m.lastReadAt }, userId: { not: me }, deletedAt: null },
      }),
    ),
  );
  const now = Date.now();
  const rooms = mine.map((m, i) => {
    const r = m.room;
    const last = r.messages[0];
    return {
      id: r.id,
      isGroup: r.isGroup,
      name: r.name,
      lastAt: r.lastAt,
      unread: unread[i],
      // até quando os outros já leram (para os vistos azuis na lista)
      readByOthersAt: r.members
        .filter((x) => x.userId !== me)
        .reduce<Date | null>((min, x) => (!min || x.lastReadAt < min ? x.lastReadAt : min), null),
      members: r.members.map((x) => publicUser(x.user)),
      typing: r.members
        .filter((x) => x.userId !== me && x.typingAt && now - x.typingAt.getTime() < TYPING_MS)
        .map((x) => x.userId),
      last: last
        ? { userId: last.userId, text: last.deletedAt ? null : last.text, image: imgIds.has(last.id), deleted: !!last.deletedAt, createdAt: last.createdAt }
        : null,
    };
  });
  rooms.sort((a, b) => +new Date(b.lastAt) - +new Date(a.lastAt));
  return NextResponse.json({ rooms, me: publicUser(auth.user) });
}

// Abrir conversa a dois (reaproveita a que já existir) ou criar grupo.
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const parsed = newRoomSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const me = auth.user.id;
  const others = [...new Set(parsed.data.userIds)].filter((id) => id !== me);
  const found = await prisma.chatUser.count({ where: { id: { in: others } } });
  if (!others.length || found !== others.length) return NextResponse.json({ error: "Escolhe pelo menos uma pessoa" }, { status: 400 });

  if (!parsed.data.name) {
    if (others.length !== 1) return NextResponse.json({ error: "Os grupos precisam de nome" }, { status: 400 });
    const dmKey = [me, others[0]].sort().join(":");
    const room = await prisma.chatRoom.upsert({
      where: { dmKey },
      create: { dmKey, members: { create: [{ userId: me }, { userId: others[0] }] } },
      update: {},
    });
    return NextResponse.json({ id: room.id });
  }
  const room = await prisma.chatRoom.create({
    data: { isGroup: true, name: parsed.data.name, createdById: me, members: { create: [me, ...others].map((userId) => ({ userId })) } },
  });
  await prisma.chatMessage.create({ data: { roomId: room.id, userId: me, text: `👋 ${auth.user.name} criou o grupo "${parsed.data.name}"` } });
  return NextResponse.json({ id: room.id }, { status: 201 });
}
