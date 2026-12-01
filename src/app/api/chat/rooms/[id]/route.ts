import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AVATAR, canDeleteRoom, GENERAL_ROOM_ID, membership, requireUser } from "@/lib/chat";
import { z } from "zod";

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

const photoSchema = z.object({ avatar: AVATAR.nullable() });

// Mudar (ou tirar, com null) a foto de um grupo. Qualquer membro pode.
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = photoSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Foto inválida" }, { status: 400 });
  const room = await prisma.chatRoom.findUnique({ where: { id } });
  if (!room || !(await membership(id, auth.user.id))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  if (!room.isGroup) return NextResponse.json({ error: "Só os grupos têm foto" }, { status: 400 });
  const { avatar } = parsed.data;
  // > 0 = tem foto; negativo = sem foto (o número nunca se repete, por causa da cache).
  const next = Math.abs(room.avatarVer) + 1;
  const now = new Date();
  const [updated] = await prisma.$transaction([
    prisma.chatRoom.update({ where: { id }, data: { avatar, avatarVer: avatar ? next : -next, lastAt: now } }),
    prisma.chatMessage.create({
      data: { roomId: id, userId: auth.user.id, createdAt: now, text: avatar ? `📷 ${auth.user.name} mudou a foto do grupo` : `📷 ${auth.user.name} tirou a foto do grupo` },
    }),
  ]);
  return NextResponse.json({ avatarVer: updated.avatarVer, general: id === GENERAL_ROOM_ID });
}
