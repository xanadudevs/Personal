import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Apagar uma mensagem minha (fica "Mensagem apagada" para todos).
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const n = await prisma.chatMessage.updateMany({
    where: { id, userId: auth.user.id, deletedAt: null },
    data: { deletedAt: new Date(), text: null, image: null },
  });
  if (!n.count) return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
