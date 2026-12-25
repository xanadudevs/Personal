import { randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { TripPerson } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MIUDOS_TOKEN_HEADER, isValidMiudosToken } from "@/lib/miudos";
import { itemsFor } from "@/lib/viagensCatalogo";

export const TRIP_KEY_HEADER = "x-viagem-chave";
export const OWNER_NAME = "Bruno";

export type Viewer = { isOwner: true } | { isOwner: false; person: TripPerson };

// Dono (MIUDOS_TOKEN) ou acompanhante (chave do link pessoal).
export async function getViewer(req: Request): Promise<Viewer | null> {
  const key = req.headers.get(TRIP_KEY_HEADER);
  if (key) {
    const person = await prisma.tripPerson.findFirst({ where: { key, kind: "adulto", trip: { deletedAt: null } } });
    return person && { isOwner: false, person };
  }
  return process.env.MIUDOS_TOKEN && isValidMiudosToken(req.headers.get(MIUDOS_TOKEN_HEADER)) ? { isOwner: true } : null;
}

export const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
export const unauthorized = () => fail("Chave ou link inválido", 401);

// A pessoa que este visitante é nesta viagem, ou null se não tem acesso.
export async function personInTrip(viewer: Viewer, tripId: string) {
  if (!viewer.isOwner) return viewer.person.tripId === tripId ? viewer.person : null;
  return prisma.tripPerson.findFirst({ where: { tripId, kind: "dono", trip: { deletedAt: null } } });
}

// As coisas privadas dos outros nunca saem do servidor.
export const visibleTo = (personId: string) => ({ OR: [{ private: false }, { personId }] });

export async function createTrip(t: {
  id?: string;
  name: string;
  whenLabel: string;
  startDate: string | null;
  endDate: string | null;
  types: string[];
  companions: string[];
  kids: boolean;
}) {
  const { id = randomUUID(), companions, kids, ...fields } = t;
  const people = [
    { name: OWNER_NAME, kind: "dono" },
    ...companions.map((name) => ({ name, kind: "adulto" })),
    ...(kids ? [{ name: "Gordos", kind: "miudos" }] : []),
  ].map((p, position) => ({ ...p, id: randomUUID(), tripId: id, position, key: randomBytes(18).toString("base64url") }));
  await prisma.$transaction([
    prisma.trip.create({ data: { id, ...fields } }),
    prisma.tripPerson.createMany({ data: people }),
    prisma.tripItem.createMany({ data: itemsFor(t.types, people).map((i) => ({ ...i, tripId: id })) }),
  ]);
  return id;
}

// Na primeira utilização cria a viagem a Nova Iorque. O id fixo evita
// duplicados; as apagadas também contam, para não voltar a aparecer.
export async function ensureFirstTrip() {
  if (await prisma.trip.count()) return;
  try {
    await createTrip({
      id: "nova-iorque-2027",
      name: "Nova Iorque",
      whenLabel: "Janeiro de 2027",
      startDate: null,
      endDate: null,
      types: ["estrangeiro", "eua", "frio"],
      companions: ["Mariana"],
      kids: false,
    });
  } catch (e) {
    if ((e as { code?: string }).code !== "P2002") throw e;
  }
}
