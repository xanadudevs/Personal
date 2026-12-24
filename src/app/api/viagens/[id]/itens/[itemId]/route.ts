import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { itemUpdateSchema } from "@/lib/viagens";
import { fail, getViewer, personInTrip, unauthorized, visibleTo } from "@/lib/viagensServer";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; itemId: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const viewer = await getViewer(req);
  if (!viewer) return unauthorized();
  const { id: tripId, itemId } = await ctx.params;
  const me = await personInTrip(viewer, tripId);
  if (!me) return fail("Viagem não encontrada", 404);
  const parsed = itemUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Dados inválidos", 400);
  // Esconder só funciona na própria lista.
  const where = { id: itemId, tripId, ...visibleTo(me.id), ...(parsed.data.private ? { personId: me.id } : {}) };
  const { count } = await prisma.tripItem.updateMany({ where, data: parsed.data });
  return count ? NextResponse.json({ ok: true }) : fail("Já não existe na lista", 404);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const viewer = await getViewer(req);
  if (!viewer) return unauthorized();
  const { id: tripId, itemId } = await ctx.params;
  const me = await personInTrip(viewer, tripId);
  if (!me) return fail("Viagem não encontrada", 404);
  await prisma.tripItem.deleteMany({ where: { id: itemId, tripId, ...visibleTo(me.id) } });
  return NextResponse.json({ ok: true });
}
