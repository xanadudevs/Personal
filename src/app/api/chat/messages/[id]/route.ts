import { after, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";
import { pingRoom } from "@/lib/chatRealtime";
import { deleteMedia } from "@/lib/chatStorage";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const editSchema = z.object({ text: z.string().trim().min(1, "Escreve alguma coisa").max(4000) });

// Editar o texto de uma mensagem minha (fica marcada "editada").
export async function PATCH(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = editSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Texto inválido" }, { status: 400 });
  const now = new Date();
  const msg = await prisma.chatMessage.findFirst({ where: { id, userId: auth.user.id, deletedAt: null, game: null }, select: { roomId: true } });
  if (!msg) return NextResponse.json({ error: "Só podes editar as tuas mensagens" }, { status: 404 });
  await prisma.chatMessage.update({ where: { id }, data: { text: parsed.data.text, editedAt: now, changedAt: now } });
  after(() => pingRoom(msg.roomId, { except: auth.user.id }));
  return NextResponse.json({ ok: true, text: parsed.data.text });
}

// Apagar uma mensagem (fica "Mensagem apagada" para todos). Cada um apaga as
// suas; os pais podem apagar qualquer uma.
export async function DELETE(req: Request, ctx: Ctx) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const now = new Date();
  const msg = await prisma.chatMessage.findFirst({
    where: { id, deletedAt: null, ...(auth.user.isAdmin ? {} : { userId: auth.user.id }) },
    select: { roomId: true, mediaKey: true },
  });
  if (!msg) return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });
  await prisma.chatMessage.update({
    where: { id },
    data: { deletedAt: now, changedAt: now, text: null, image: null, audio: null, game: null, mediaKey: null, mediaType: null },
  });
  await prisma.chatReaction.deleteMany({ where: { messageId: id } });
  after(async () => {
    if (msg.mediaKey) await deleteMedia([msg.mediaKey]);
    await pingRoom(msg.roomId, { except: auth.user.id });
  });
  return NextResponse.json({ ok: true });
}
