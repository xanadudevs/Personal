import { after, NextResponse } from "next/server";
import { pingRoom } from "@/lib/chatRealtime";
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
  if (!canDeleteRoom(room, auth.user.id, auth.user.isAdmin)) {
    const error = !room.isGroup || room.id === "geral" ? "Esta conversa não pode ser apagada" : "Só quem criou o grupo o pode apagar";
    return NextResponse.json({ error }, { status: 403 });
  }
  const memberIds = (await prisma.chatMember.findMany({ where: { roomId: id }, select: { userId: true } })).map((m) => m.userId);
  await prisma.chatRoom.delete({ where: { id } }); // membros e mensagens vão em cascata
  after(() => pingRoom(id, { userIds: memberIds, except: auth.user.id }));
  return NextResponse.json({ ok: true });
}

const updateSchema = z
  .object({
    avatar: AVATAR.nullable().optional(),
    name: z.string().trim().min(1, "Escreve um nome").max(30, "O nome tem no máximo 30 letras").optional(),
  })
  .refine((b) => b.avatar !== undefined || b.name !== undefined, "Nada para mudar");

// Mudar a foto (null = tirar) e/ou o nome de um grupo. Qualquer membro pode.
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos" }, { status: 400 });
  const room = await prisma.chatRoom.findUnique({ where: { id } });
  if (!room || !(await membership(id, auth.user.id))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  if (!room.isGroup) return NextResponse.json({ error: "Só os grupos têm nome e foto" }, { status: 400 });
  const { avatar, name } = parsed.data;
  const data: { avatar?: string | null; avatarVer?: number; name?: string; lastAt: Date } = { lastAt: new Date() };
  const notes: string[] = [];
  if (avatar !== undefined) {
    // > 0 = tem foto; negativo = sem foto (o número nunca se repete, por causa da cache).
    const next = Math.abs(room.avatarVer) + 1;
    data.avatar = avatar;
    data.avatarVer = avatar ? next : -next;
    notes.push(avatar ? `📷 ${auth.user.name} mudou a foto do grupo` : `📷 ${auth.user.name} tirou a foto do grupo`);
  }
  if (name !== undefined && name !== room.name) {
    data.name = name;
    notes.push(`✏️ ${auth.user.name} mudou o nome do grupo para "${name}"`);
  }
  const t = data.lastAt.getTime();
  const [updated] = await prisma.$transaction([
    prisma.chatRoom.update({ where: { id }, data }),
    ...notes.map((text, i) => prisma.chatMessage.create({ data: { roomId: id, userId: auth.user.id, createdAt: new Date(t + i), text } })),
  ]);
  after(() => pingRoom(id, { except: auth.user.id }));
  return NextResponse.json({ avatarVer: updated.avatarVer, name: updated.name, general: id === GENERAL_ROOM_ID });
}
