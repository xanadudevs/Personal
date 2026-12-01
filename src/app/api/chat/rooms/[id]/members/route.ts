import { after, NextResponse } from "next/server";
import { pingRoom } from "@/lib/chatRealtime";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { GENERAL_ROOM_ID, membership, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

const schema = z.object({ userIds: z.array(z.string().max(40)).min(1).max(50) });

// Adicionar pessoas a um grupo. Qualquer membro pode.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Escolhe pelo menos uma pessoa" }, { status: 400 });
  const room = await prisma.chatRoom.findUnique({ where: { id }, include: { members: { select: { userId: true } } } });
  if (!room || !(await membership(id, auth.user.id))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  if (!room.isGroup || id === GENERAL_ROOM_ID) return NextResponse.json({ error: "Não é possível adicionar pessoas a esta conversa" }, { status: 400 });
  const inRoom = new Set(room.members.map((m) => m.userId));
  const users = await prisma.chatUser.findMany({
    where: { id: { in: [...new Set(parsed.data.userIds)].filter((u) => !inRoom.has(u)) } },
    select: { id: true, name: true },
  });
  if (!users.length) return NextResponse.json({ error: "Essas pessoas já estão no grupo" }, { status: 400 });
  const now = new Date();
  const names = users.map((u) => u.name);
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
  await prisma.$transaction([
    prisma.chatMember.createMany({ data: users.map((u) => ({ roomId: id, userId: u.id, lastReadAt: new Date(now.getTime() - 1) })), skipDuplicates: true }),
    prisma.chatMessage.create({ data: { roomId: id, userId: auth.user.id, createdAt: now, text: `➕ ${auth.user.name} adicionou ${list}` } }),
    prisma.chatRoom.update({ where: { id }, data: { lastAt: now } }),
  ]);
  after(() => pingRoom(id, { except: auth.user.id }));
  return NextResponse.json({ added: users.length });
}
