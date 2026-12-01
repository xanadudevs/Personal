import { after, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { membership, requireUser } from "@/lib/chat";
import { gameView, play, type Game } from "@/lib/chatGames";
import { pingRoom } from "@/lib/chatRealtime";

export const dynamic = "force-dynamic";

const schema = z.object({ cell: z.number().int().min(0).max(8).optional(), letter: z.string().max(2).optional() });

// Fazer uma jogada. Só grava se o jogo não mudou entretanto (duas jogadas ao mesmo tempo).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Jogada inválida" }, { status: 400 });
  const msg = await prisma.chatMessage.findUnique({ where: { id }, select: { roomId: true, game: true, deletedAt: true } });
  if (!msg?.game || msg.deletedAt || !(await membership(msg.roomId, me))) return NextResponse.json({ error: "Jogo não encontrado" }, { status: 404 });
  const next = play(JSON.parse(msg.game) as Game, me, parsed.data);
  if (typeof next === "string") return NextResponse.json({ error: next }, { status: 400 });
  const n = await prisma.chatMessage.updateMany({ where: { id, game: msg.game }, data: { game: JSON.stringify(next), changedAt: new Date() } });
  if (!n.count) return NextResponse.json({ error: "Alguém jogou ao mesmo tempo. Tenta outra vez." }, { status: 409 });
  after(() => pingRoom(msg.roomId, { except: me }));
  return NextResponse.json({ game: gameView(next, me) });
}
