import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { opsSchema, papel, recusa } from "@/lib/fabrica";

export const dynamic = "force-dynamic";

class Falha extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
const erro = (error: string, status: number) => NextResponse.json({ error }, { status });
const semChave = () =>
  process.env.FABRICA_TOKEN ? erro("Chave inválida", 401) : erro("FABRICA_TOKEN não está definido no servidor", 503);

export async function GET(req: Request) {
  const quem = papel(req);
  if (!quem) return semChave();
  const docs = await prisma.fabricaDoc.findMany({ orderBy: { path: "asc" }, select: { path: true, data: true, version: true, updatedAt: true } });
  return NextResponse.json({ papel: quem, docs });
}

// Tudo ou nada. O Claude tem de dizer que versão leu (ifVersion) para mexer no que já existe.
export async function POST(req: Request) {
  const quem = papel(req);
  if (!quem) return semChave();
  const lido = opsSchema.safeParse(await req.json().catch(() => null));
  if (!lido.success) return erro("Dados inválidos", 400);
  try {
    const docs = await prisma.$transaction(async (tx) => {
      const feitos: { path: string; version: number }[] = [];
      for (const op of lido.data.ops) {
        const atual = await tx.fabricaDoc.findUnique({ where: { path: op.path } });
        const antes = (atual?.data ?? null) as Record<string, unknown> | null;
        if (op.ifVersion !== undefined ? op.ifVersion !== atual?.version : quem === "claude" && atual) throw new Falha(409, `${op.path} mudou`);
        if (!atual && op.op === "update") throw new Falha(404, `${op.path} não existe`);
        const depois = op.op === "delete" ? null : op.op === "set" ? op.data : { ...antes, ...op.data };
        const nao = recusa(quem, op.path, antes, depois);
        if (nao) throw nao === "mudou" ? new Falha(409, `${op.path} mudou`) : new Falha(403, `${op.path}: só o dono responde a decisões`);
        if (!depois) {
          if (atual) await tx.fabricaDoc.deleteMany({ where: { path: op.path, version: atual.version } });
          continue;
        }
        const data = depois as Prisma.InputJsonObject;
        if (!atual) {
          await tx.fabricaDoc.create({ data: { path: op.path, data } });
        } else {
          const r = await tx.fabricaDoc.updateMany({ where: { path: op.path, version: atual.version }, data: { data, version: { increment: 1 } } });
          if (!r.count) throw new Falha(409, `${op.path} mudou`);
        }
        feitos.push({ path: op.path, version: (atual?.version ?? 0) + 1 });
      }
      return feitos;
    }, { timeout: 15000 });
    return NextResponse.json({ docs });
  } catch (e) {
    if (e instanceof Falha) return erro(e.message, e.status);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return erro("Mudou entretanto", 409);
    throw e;
  }
}
