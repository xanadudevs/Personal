import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tripCreateSchema, type TripView, type ViagensData } from "@/lib/viagens";
import { ideasFor } from "@/lib/viagensCatalogo";
import { createTrip, ensureFirstTrip, fail, getViewer, unauthorized } from "@/lib/viagensServer";

export const dynamic = "force-dynamic";

// O dono recebe todas as viagens; um acompanhante só a sua.
export async function GET(req: Request) {
  const viewer = await getViewer(req);
  if (!viewer) return unauthorized();
  if (viewer.isOwner) await ensureFirstTrip();
  const rows = await prisma.trip.findMany({
    where: { deletedAt: null, ...(viewer.isOwner ? {} : { id: viewer.person.tripId }) },
    orderBy: { createdAt: "desc" },
    include: {
      people: { orderBy: { position: "asc" } },
      items: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
    },
  });
  const trips = rows.flatMap((t): TripView[] => {
    const me = viewer.isOwner ? t.people.find((p) => p.kind === "dono") : viewer.person;
    if (!me) return [];
    return [
      {
        id: t.id,
        name: t.name,
        whenLabel: t.whenLabel,
        startDate: t.startDate,
        endDate: t.endDate,
        meId: me.id,
        people: t.people.map((p) => ({
          id: p.id,
          name: p.name,
          kind: p.kind,
          ...(viewer.isOwner && p.kind === "adulto" ? { key: p.key } : {}),
        })),
        items: t.items
          .filter((i) => !i.private || i.personId === me.id)
          .map((i) => ({ id: i.id, personId: i.personId, name: i.name, category: i.category, done: i.done, private: i.private })),
      },
    ];
  });
  return NextResponse.json({ isOwner: viewer.isOwner, trips, ideas: ideasFor(viewer.isOwner) } satisfies ViagensData);
}

export async function POST(req: Request) {
  const viewer = await getViewer(req);
  if (!viewer?.isOwner) return unauthorized();
  const parsed = tripCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Dados inválidos", 400);
  return NextResponse.json({ id: await createTrip(parsed.data) }, { status: 201 });
}
