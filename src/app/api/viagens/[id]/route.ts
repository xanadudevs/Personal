import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tripUpdateSchema } from "@/lib/viagens";
import { fail, getViewer, unauthorized } from "@/lib/viagensServer";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Nome e datas: só o dono.
export async function PUT(req: Request, ctx: Ctx) {
  if (!(await getViewer(req))?.isOwner) return unauthorized();
  const parsed = tripUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Dados inválidos (a volta tem de ser depois da ida)", 400);
  const { count } = await prisma.trip.updateMany({ where: { id: (await ctx.params).id, deletedAt: null }, data: parsed.data });
  return count ? NextResponse.json({ ok: true }) : fail("Não encontrada", 404);
}

export async function DELETE(req: Request, ctx: Ctx) {
  if (!(await getViewer(req))?.isOwner) return unauthorized();
  await prisma.trip.updateMany({ where: { id: (await ctx.params).id }, data: { deletedAt: new Date() } });
  return NextResponse.json({ ok: true });
}
