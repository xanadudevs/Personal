import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fail, isObject, readBody, requirePlayer } from "@/lib/jogo";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const save = await prisma.gameSave.findUnique({ where: { userId: auth.user.id } });
  return NextResponse.json({ rev: save?.rev ?? 0, data: save?.data ?? null, updatedAt: save?.updatedAt ?? null });
}

// Grava a época a solo. `rev` é a versão em que este aparelho se baseou; se a
// conta já tem outra mais recente, responde 409 e o jogador escolhe.
export async function PUT(req: Request) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const body = await readBody(req, 2_000_000);
  if (!body || !Number.isInteger(body.rev) || !(body.data === null || isObject(body.data))) return fail("Gravação inválida", 400);
  const userId = auth.user.id;
  const data = body.data === null ? Prisma.DbNull : (body.data as Prisma.InputJsonObject);
  if (body.rev === 0) {
    try {
      await prisma.gameSave.create({ data: { userId, data } });
      return NextResponse.json({ rev: 1 });
    } catch (e: any) {
      if (e?.code !== "P2002") throw e;
    }
  } else {
    const n = await prisma.gameSave.updateMany({ where: { userId, rev: body.rev }, data: { data, rev: { increment: 1 } } });
    if (n.count) return NextResponse.json({ rev: body.rev + 1 });
  }
  return fail("Há uma versão mais recente noutro aparelho.", 409);
}
