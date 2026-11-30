import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decodeDataUrl, membership, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Fotografia enviada numa conversa (só para quem está na conversa).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const m = await prisma.chatMessage.findUnique({ where: { id }, select: { image: true, roomId: true } });
  if (!m || !(await membership(m.roomId, auth.user.id))) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  const img = m.image ? decodeDataUrl(m.image) : null;
  if (!img) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  return new Response(new Uint8Array(img.body), {
    headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
