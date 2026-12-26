import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { denyIfUnauthorized } from "@/lib/pagamentosAuth";
import { itemProblem, itemUpdateSchema, nextRepeat } from "@/lib/casa";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Concluir uma tarefa que se repete passa-a para a próxima data, ainda por fazer.
export async function PUT(req: Request, ctx: Ctx) {
  const denied = denyIfUnauthorized(req);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = itemUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  const row = await prisma.houseItem.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: "Já não existe" }, { status: 404 });
  const next = { ...row, ...parsed.data };
  const problem = itemProblem(next);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  const rolls = parsed.data.done && !row.done && next.kind === "TAREFA" && next.repeat && next.date;
  const data = rolls
    ? { ...parsed.data, done: false, date: nextRepeat(next.date!, next.repeat!, new Date().toISOString().slice(0, 10)) }
    : { ...parsed.data, ...(parsed.data.done === undefined ? {} : { doneAt: parsed.data.done ? new Date() : null }) };
  return NextResponse.json(await prisma.houseItem.update({ where: { id }, data }));
}

export async function DELETE(req: Request, ctx: Ctx) {
  const denied = denyIfUnauthorized(req);
  if (denied) return denied;
  await prisma.houseItem.deleteMany({ where: { id: (await ctx.params).id } });
  return NextResponse.json({ ok: true });
}
