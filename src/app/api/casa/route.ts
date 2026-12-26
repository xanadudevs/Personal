import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { denyIfUnauthorized } from "@/lib/pagamentosAuth";
import { mergeMiudos } from "@/lib/miudos";
import { occurrences } from "@/lib/pagamentos";
import type { CasaData } from "@/lib/casa";

export const dynamic = "force-dynamic";

// Tudo o que o painel mostra, num só pedido: lê os Miúdos, Pagamentos e Viagens
// (que continuam a ser geridos nas suas apps) e as coisas próprias da casa.
export async function GET(req: Request) {
  const denied = denyIfUnauthorized(req);
  if (denied) return denied;
  const year = new Date().getUTCFullYear();
  const years = [year - 1, year, year + 1];
  const [days, obligations, trips, items] = await Promise.all([
    prisma.miudosDay.findMany(),
    prisma.obligation.findMany({
      where: { active: true },
      include: { payments: { where: { dueDate: { gte: `${year - 1}-01-01` } } } },
    }),
    prisma.trip.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      // As coisas privadas não contam nem saem daqui: o painel está à vista de todos.
      include: { items: { where: { private: false }, select: { done: true } } },
    }),
    prisma.houseItem.findMany({
      // Tarefas e compras feitas há mais de 30 dias deixam de vir.
      where: { NOT: { kind: { in: ["TAREFA", "COMPRA"] }, done: true, doneAt: { lt: new Date(Date.now() - 30 * 86400000) } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const m = mergeMiudos(days);
  return NextResponse.json({
    miudos: { start: `${m.year}-01-01`, S: m.S, notes: m.notes, holidays: m.holidays, provisionalFrom: m.provisionalFrom },
    payments: obligations
      .flatMap((o) =>
        years.flatMap((y) =>
          occurrences(o, y).map((dueDate) => {
            const p = o.payments.find((x) => x.dueDate === dueDate);
            return { obligationId: o.id, name: o.name, category: o.category, dueDate, paid: !!p, cents: p?.amountCents ?? o.amountCents };
          }),
        ),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    trips: trips.map((t) => ({
      id: t.id,
      name: t.name,
      whenLabel: t.whenLabel,
      startDate: t.startDate,
      endDate: t.endDate,
      done: t.items.filter((i) => i.done).length,
      total: t.items.length,
    })),
    items: items.map(({ doneAt: _d, createdAt: _c, ...i }) => i),
  } satisfies CasaData);
}
