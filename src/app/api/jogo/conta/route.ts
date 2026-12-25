import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkSecret, cleanCode, endSession, fail, hashSecret, nameKey, randomCode, readBody, requirePlayer, sameSite, startSession } from "@/lib/jogo";

export const dynamic = "force-dynamic";

const MAX_TRIES = 5;
const LOCK_MIN = 10;

const name = z.string().trim().min(2, "O nome precisa de 2 letras ou mais").max(24, "Nome demasiado comprido");
const password = z.string().min(8, "A palavra-passe precisa de 8 caracteres ou mais").max(200, "Palavra-passe demasiado comprida");
const schema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("entrar"), name, password: z.string().max(200) }),
  z.object({ mode: z.literal("criar"), name, password, invite: z.object({ code: z.string().max(12), key: z.string().max(40) }).nullish() }),
  z.object({ mode: z.literal("recuperar"), name, password, recovery: z.string().max(40) }),
]);

export async function GET(req: Request) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ user: auth.user });
}

export async function DELETE(req: Request) {
  if (!sameSite(req)) return fail("Pedido inválido", 400);
  return endSession(req);
}

export async function POST(req: Request) {
  if (!sameSite(req)) return fail("Pedido inválido", 400);
  const parsed = schema.safeParse(await readBody(req, 4000));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || "Dados inválidos", 400);
  const body = parsed.data;
  const key = nameKey(body.name);

  if (body.mode === "criar") {
    // A primeira conta é livre; as seguintes precisam do convite de uma liga.
    const first = (await prisma.gameUser.count()) === 0;
    const league = !first && body.invite ? await prisma.gameLeague.findUnique({ where: { code: cleanCode(body.invite.code) }, select: { invite: true } }) : null;
    if (!first && (!league || league.invite !== cleanCode(body.invite!.key))) return fail("Para criar conta precisas do link de convite de um amigo.", 403);
    const recovery = randomCode(12);
    try {
      const user = await prisma.gameUser.create({
        data: { name: body.name, nameKey: key, passHash: hashSecret(body.password), recoverHash: hashSecret(recovery) },
      });
      return startSession(user.id, { user: { id: user.id, name: user.name }, recovery: recovery.match(/.{4}/g)!.join("-") }, 201);
    } catch (e: any) {
      if (e?.code === "P2002") return fail("Já existe uma conta com esse nome.", 409);
      throw e;
    }
  }

  const user = await prisma.gameUser.findUnique({ where: { nameKey: key } });
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return fail(`Demasiadas tentativas. Tenta daqui a ${Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000)} min.`, 429);
  }
  const ok = !!user && (body.mode === "entrar" ? checkSecret(body.password, user.passHash) : checkSecret(cleanCode(body.recovery), user.recoverHash));
  if (!ok) {
    if (user) {
      const { failed } = await prisma.gameUser.update({ where: { id: user.id }, data: { failed: { increment: 1 } }, select: { failed: true } });
      if (failed >= MAX_TRIES) await prisma.gameUser.update({ where: { id: user.id }, data: { failed: 0, lockedUntil: new Date(Date.now() + LOCK_MIN * 60000) } });
    }
    return fail(body.mode === "entrar" ? "Nome ou palavra-passe errados." : "Nome ou código de recuperação errados.", 401);
  }
  if (body.mode === "recuperar") {
    // Palavra-passe nova: termina as sessões antigas.
    await prisma.$transaction([
      prisma.gameUser.update({ where: { id: user.id }, data: { passHash: hashSecret(body.password), failed: 0, lockedUntil: null } }),
      prisma.gameSession.deleteMany({ where: { userId: user.id } }),
    ]);
  } else if (user.failed || user.lockedUntil) {
    await prisma.gameUser.update({ where: { id: user.id }, data: { failed: 0, lockedUntil: null } });
  }
  return startSession(user.id, { user: { id: user.id, name: user.name } });
}
