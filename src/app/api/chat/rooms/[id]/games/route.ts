import { after, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { membership, requireUser } from "@/lib/chat";
import { gameLabel, gameView, newForca, newGalo, normalizeWord } from "@/lib/chatGames";
import { notifyRoom } from "@/lib/chatPush";
import { pingRoom } from "@/lib/chatRealtime";

export const dynamic = "force-dynamic";

const schema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("galo") }),
  z.object({
    type: z.literal("forca"),
    word: z
      .string()
      .max(30)
      .refine((w) => normalizeWord(w).replace(/ /g, "").length >= 3, "A palavra tem de ter pelo menos 3 letras"),
    hint: z.string().trim().max(60).optional(),
  }),
]);

// Começar um jogo na conversa.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const me = auth.user.id;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Jogo inválido" }, { status: 400 });
  if (!(await membership(id, me))) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  const game = parsed.data.type === "galo" ? newGalo(me) : newForca(me, parsed.data.word, parsed.data.hint || null);
  const now = new Date();
  const msgId = `m${randomUUID().replace(/-/g, "")}`;
  await prisma.$transaction([
    prisma.chatMessage.create({ data: { id: msgId, roomId: id, userId: me, game: JSON.stringify(game), createdAt: now } }),
    prisma.chatRoom.update({ where: { id }, data: { lastAt: now } }),
    prisma.chatMember.update({ where: { roomId_userId: { roomId: id, userId: me } }, data: { lastReadAt: now } }),
  ]);
  after(async () => {
    await pingRoom(id, { except: me });
    await notifyRoom(id, me, { text: null, game: `${gameLabel(game)}: vem jogar!` }).catch(() => {});
  });
  return NextResponse.json(
    { id: msgId, userId: me, text: null, image: false, audio: false, game: gameView(game, me), deleted: false, edited: false, createdAt: now, replyToId: null, reactions: [] },
    { status: 201 },
  );
}
