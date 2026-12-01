import { after, NextResponse } from "next/server";
import { pingRoom } from "@/lib/chatRealtime";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { membership, REACTIONS, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

const schema = z.object({ emoji: z.enum(REACTIONS).nullable() });

// Reagir a uma mensagem (null = tirar a minha reação).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Reação inválida" }, { status: 400 });
  const msg = await prisma.chatMessage.findUnique({ where: { id }, select: { roomId: true, deletedAt: true } });
  if (!msg || msg.deletedAt || !(await membership(msg.roomId, auth.user.id))) {
    return NextResponse.json({ error: "Mensagem não encontrada" }, { status: 404 });
  }
  const me = auth.user.id;
  const { emoji } = parsed.data;
  await prisma.$transaction([
    emoji
      ? prisma.chatReaction.upsert({
          where: { messageId_userId: { messageId: id, userId: me } },
          create: { messageId: id, userId: me, emoji },
          update: { emoji, createdAt: new Date() },
        })
      : prisma.chatReaction.deleteMany({ where: { messageId: id, userId: me } }),
    prisma.chatMessage.update({ where: { id }, data: { changedAt: new Date() } }),
  ]);
  after(() => pingRoom(msg.roomId, { except: me }));
  return NextResponse.json({ ok: true });
}
