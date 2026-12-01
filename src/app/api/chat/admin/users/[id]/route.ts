import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPin, PIN, requireAdmin } from "@/lib/chat";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ pin: PIN.optional(), isAdmin: z.boolean().optional() });

// Repor o PIN de alguém (ex: esqueceu-se) ou dar/tirar o controlo parental.
export async function PUT(req: Request, ctx: Ctx) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "O PIN tem 4 números" }, { status: 400 });
  const { pin, isAdmin } = parsed.data;
  const data: Record<string, unknown> = {};
  if (pin) Object.assign(data, { pinHash: hashPin(pin), failedPins: 0, lockedUntil: null });
  if (isAdmin !== undefined) data.isAdmin = isAdmin;
  const n = await prisma.chatUser.updateMany({ where: { id }, data });
  if (!n.count) return NextResponse.json({ error: "Pessoa não encontrada" }, { status: 404 });
  // PIN novo: termina as sessões abertas dessa pessoa.
  if (pin) await prisma.chatSession.deleteMany({ where: { userId: id } });
  return NextResponse.json({ ok: true });
}

// Remover alguém da Tagarela: sai de todos os grupos, as conversas a dois com
// essa pessoa e as mensagens dela são apagadas.
export async function DELETE(req: Request, ctx: Ctx) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (id === auth.user.id) return NextResponse.json({ error: "Não te podes remover a ti próprio" }, { status: 400 });
  const user = await prisma.chatUser.findUnique({ where: { id }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "Pessoa não encontrada" }, { status: 404 });
  await prisma.$transaction([
    prisma.chatRoom.deleteMany({ where: { isGroup: false, members: { some: { userId: id } } } }),
    prisma.chatRoom.updateMany({ where: { createdById: id }, data: { createdById: null } }),
    prisma.chatUser.delete({ where: { id } }),
  ]);
  return NextResponse.json({ ok: true });
}
