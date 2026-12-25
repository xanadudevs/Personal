import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clean, cleanCode, fail, isObject, publicMember, readBody, requirePlayer } from "@/lib/jogo";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ code: string }> };

// Estado da liga e dos treinadores. `?v=` é a versão que o aparelho já tem:
// se nada mudou responde só { same: true }, para a consulta periódica ser leve.
export async function GET(req: Request, { params }: Ctx) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const code = cleanCode((await params).code);
  const [head, revs] = await Promise.all([
    prisma.gameLeague.findUnique({ where: { code }, select: { rev: true } }),
    prisma.gameMember.findMany({ where: { code }, select: { userId: true, rev: true }, orderBy: { userId: "asc" } }),
  ]);
  if (!head) return fail(`Não encontrei a liga ${code}.`, 404);
  const v = `${head.rev};${revs.map((r) => `${r.userId.slice(-8)}.${r.rev}`).join(",")}`;
  if (new URL(req.url).searchParams.get("v") === v) return NextResponse.json({ same: true });
  const league = await prisma.gameLeague.findUnique({
    where: { code },
    select: { data: true, rev: true, invite: true, members: { select: { userId: true, club: true, data: true, rev: true, user: { select: { name: true } } } } },
  });
  if (!league) return fail(`Não encontrei a liga ${code}.`, 404);
  return NextResponse.json({
    v,
    rev: league.rev,
    invite: league.invite,
    league: league.data,
    members: league.members.map((m) => ({
      ...(m.userId === auth.user.id ? { ...(m.data as object), rev: m.rev } : publicMember(m.data)),
      uid: m.userId,
      club: m.club,
      name: clean(m.user.name),
    })),
  });
}

// Só o anfitrião: começar a época ou abrir outra (`league`), ou jogar uma
// jornada (`round`), gravando os resultados e a tabela de uma só vez.
export async function PUT(req: Request, { params }: Ctx) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const code = cleanCode((await params).code);
  const body = await readBody(req, 2_000_000);
  if (!isObject(body?.league) || !Number.isInteger(body.rev)) return fail("Liga inválida", 400);
  const hostId = auth.user.id;
  const league = { ...clean(body.league), code, host: hostId };
  const round = isObject(body.round) ? body.round : null;
  if (round && !(Number.isInteger(round.season) && Number.isInteger(round.w) && Array.isArray(round.results))) return fail("Jornada inválida", 400);
  const done = await prisma.$transaction(async (tx) => {
    const n = await tx.gameLeague.updateMany({ where: { code, hostId, rev: body.rev }, data: { data: league, rev: { increment: 1 } } });
    if (!n.count) return false;
    if (round) await tx.gameRound.create({ data: { code, season: round.season, week: round.w, data: clean(round) } });
    return true;
  });
  if (!done) return fail("A liga mudou entretanto, ou não és o anfitrião.", 409);
  return NextResponse.json({ rev: body.rev + 1 });
}
