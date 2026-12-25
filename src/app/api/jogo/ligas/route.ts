import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clean, fail, isObject, randomCode, readBody, requirePlayer } from "@/lib/jogo";

export const dynamic = "force-dynamic";

// As minhas ligas: as que criei e aquelas em que tenho clube.
export async function GET(req: Request) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const id = auth.user.id;
  const rows = await prisma.gameLeague.findMany({
    where: { OR: [{ hostId: id }, { members: { some: { userId: id } } }] },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: { data: true },
  });
  return NextResponse.json({ leagues: rows.map((r) => r.data) });
}

export async function POST(req: Request) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const body = await readBody(req, 100_000);
  if (!isObject(body?.league) || !Array.isArray(body.league.stats)) return fail("Liga inválida", 400);
  if ((await prisma.gameLeague.count({ where: { hostId: auth.user.id } })) >= 30) return fail("Já criaste muitas ligas.", 429);
  const code = randomCode(5);
  const league = { ...clean(body.league), code, host: auth.user.id };
  await prisma.gameLeague.create({ data: { code, invite: randomCode(12), hostId: auth.user.id, data: league } });
  return NextResponse.json({ league }, { status: 201 });
}
