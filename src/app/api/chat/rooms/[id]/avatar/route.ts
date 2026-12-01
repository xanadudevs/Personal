import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decodeDataUrl, membership, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Foto do grupo (?t=token&v=versão), só para quem está no grupo.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  if (!(await membership(id, auth.user.id))) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });
  const room = await prisma.chatRoom.findUnique({ where: { id }, select: { avatar: true } });
  const img = room?.avatar ? decodeDataUrl(room.avatar) : null;
  if (!img) return NextResponse.json({ error: "Sem foto" }, { status: 404 });
  return new Response(new Uint8Array(img.body), {
    headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
