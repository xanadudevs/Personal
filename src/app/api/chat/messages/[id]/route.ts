import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Apagar uma mensagem (fica "Mensagem apagada" para todos). Cada um apaga as
// suas; os pais podem apagar qualquer uma.
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const now = new Date();
  const n = await prisma.chatMessage.updateMany({
    where: { id, deletedAt: null, ...(auth.user.isAdmin ? {} : { userId: auth.user.id }) },
    data: { deletedAt: now, changedAt: now, text: null, image: null },
  });
  if (!n.count) return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });
  await prisma.chatReaction.deleteMany({ where: { messageId: id } });
  return NextResponse.json({ ok: true });
}
