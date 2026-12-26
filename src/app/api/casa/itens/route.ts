import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { denyIfUnauthorized } from "@/lib/pagamentosAuth";
import { itemCreateSchema, itemProblem } from "@/lib/casa";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const denied = denyIfUnauthorized(req);
  if (denied) return denied;
  const parsed = itemCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  const problem = itemProblem(parsed.data);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  const row = await prisma.houseItem.create({ data: { ...parsed.data, doneAt: parsed.data.done ? new Date() : null } });
  return NextResponse.json(row, { status: 201 });
}
