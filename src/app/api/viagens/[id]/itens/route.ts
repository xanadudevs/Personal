import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { itemCreateSchema } from "@/lib/viagens";
import { fail, getViewer, personInTrip, unauthorized } from "@/lib/viagensServer";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Acrescenta uma coisa à lista de uma pessoa, ou de todos (personId null).
export async function POST(req: Request, ctx: Ctx) {
  const viewer = await getViewer(req);
  if (!viewer) return unauthorized();
  const { id: tripId } = await ctx.params;
  const me = await personInTrip(viewer, tripId);
  if (!me) return fail("Viagem não encontrada", 404);
  const parsed = itemCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Dados inválidos", 400);
  const { personId } = parsed.data;
  if (parsed.data.private && personId !== me.id) return fail("Só podes esconder coisas da tua lista", 400);
  if (personId && !(await prisma.tripPerson.count({ where: { id: personId, tripId } }))) return fail("Pessoa não encontrada", 404);
  const { id } = await prisma.tripItem.create({ data: { ...parsed.data, tripId, position: 1000 }, select: { id: true } });
  return NextResponse.json({ id }, { status: 201 });
}
