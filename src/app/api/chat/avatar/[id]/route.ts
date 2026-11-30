import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decodeDataUrl, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Foto de perfil (?t=token&v=versão; a versão muda quando a foto muda).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const u = await prisma.chatUser.findUnique({ where: { id }, select: { avatar: true } });
  const img = u?.avatar ? decodeDataUrl(u.avatar) : null;
  if (!img) return NextResponse.json({ error: "Sem foto" }, { status: 404 });
  return new Response(new Uint8Array(img.body), {
    headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
