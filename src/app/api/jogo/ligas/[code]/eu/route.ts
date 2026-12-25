import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanCode, fail, isObject, readBody, requirePlayer } from "@/lib/jogo";

export const dynamic = "force-dynamic";

// O meu clube numa liga: ocupar um clube (rev 0) ou gravar as decisões.
export async function PUT(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const code = cleanCode((await params).code);
  const userId = auth.user.id;
  const body = await readBody(req, 1_000_000);
  if (!isObject(body?.data) || !Number.isInteger(body.rev)) return fail("Dados inválidos", 400);
  const club = body.data.club;
  if (!Number.isInteger(club) || club < 0 || club > 19) return fail("Clube inválido", 400);
  const data = { ...body.data, uid: userId };
  if (body.rev === 0) {
    try {
      await prisma.gameMember.create({ data: { code, userId, club, data } });
      return NextResponse.json({ rev: 1 });
    } catch (e: any) {
      if (e?.code === "P2003") return fail("Essa liga já não existe.", 404);
      if (e?.code !== "P2002") throw e;
      const mine = await prisma.gameMember.findUnique({ where: { code_userId: { code, userId } }, select: { rev: true } });
      return mine ? fail("Já tens clube nesta liga.", 409, { reload: true }) : fail("Esse clube acabou de ser escolhido por outro treinador.", 409, { taken: true });
    }
  }
  const n = await prisma.gameMember.updateMany({ where: { code, userId, club, rev: body.rev }, data: { data, rev: { increment: 1 } } });
  if (!n.count) return fail("Há uma versão mais recente noutro aparelho.", 409, { reload: true });
  return NextResponse.json({ rev: body.rev + 1 });
}
