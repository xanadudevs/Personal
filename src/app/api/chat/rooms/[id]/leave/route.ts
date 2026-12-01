import { after, NextResponse } from "next/server";
import { pingRoom } from "@/lib/chatRealtime";
import { prisma } from "@/lib/prisma";
import { GENERAL_ROOM_ID, membership, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Sair de um grupo (não do "Todos" nem das conversas a dois).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const room = await prisma.chatRoom.findUnique({ where: { id } });
  if (!room || !(await membership(id, auth.user.id))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  if (!room.isGroup || id === GENERAL_ROOM_ID) return NextResponse.json({ error: "Não é possível sair desta conversa" }, { status: 400 });
  await prisma.chatMessage.create({ data: { roomId: id, userId: auth.user.id, text: `🚪 ${auth.user.name} saiu do grupo` } });
  await prisma.chatRoom.update({ where: { id }, data: { lastAt: new Date() } });
  await prisma.chatMember.delete({ where: { roomId_userId: { roomId: id, userId: auth.user.id } } });
  if ((await prisma.chatMember.count({ where: { roomId: id } })) === 0) await prisma.chatRoom.delete({ where: { id } });
  after(() => pingRoom(id));
  return NextResponse.json({ ok: true });
}
