import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canDeleteRoom, membership, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Apagar um grupo, com todas as mensagens, para todos.
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const room = await prisma.chatRoom.findUnique({ where: { id } });
  if (!room || !(await membership(id, auth.user.id))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  if (!canDeleteRoom(room, auth.user.id)) {
    const error = !room.isGroup || room.id === "geral" ? "Esta conversa não pode ser apagada" : "Só quem criou o grupo o pode apagar";
    return NextResponse.json({ error }, { status: 403 });
  }
  await prisma.chatRoom.delete({ where: { id } }); // membros e mensagens vão em cascata
  return NextResponse.json({ ok: true });
}
