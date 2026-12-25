import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cleanCode, fail, requirePlayer } from "@/lib/jogo";

export const dynamic = "force-dynamic";

// Resultados de uma jornada já jogada; id = ÉPOCA-JORNADA.
export async function GET(req: Request, { params }: { params: Promise<{ code: string; id: string }> }) {
  const auth = await requirePlayer(req);
  if ("error" in auth) return auth.error;
  const { code, id } = await params;
  const m = /^(\d{1,4})-(\d{1,3})$/.exec(id);
  if (!m) return fail("Jornada inválida", 400);
  const row = await prisma.gameRound.findUnique({ where: { code_season_week: { code: cleanCode(code), season: +m[1], week: +m[2] } } });
  if (!row) return fail("Essa jornada ainda não foi jogada.", 404);
  return NextResponse.json({ round: row.data });
}
