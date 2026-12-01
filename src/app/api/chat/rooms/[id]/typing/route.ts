import { after, NextResponse } from "next/server";
import { pingRoom } from "@/lib/chatRealtime";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// "a escrever..."
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  await prisma.chatMember.updateMany({ where: { roomId: id, userId: auth.user.id }, data: { typingAt: new Date() } });
  after(() => pingRoom(id, { except: auth.user.id }));
  return NextResponse.json({ ok: true });
}
