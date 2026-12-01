import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

const schema = z.object({ for: z.enum(["8h", "1w", "sempre"]).nullable() });
const MS = { "8h": 8 * 3600_000, "1w": 7 * 24 * 3600_000 };

// Silenciar uma conversa (sem notificações) por 8 h, uma semana ou sempre; null reativa.
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Opção inválida" }, { status: 400 });
  const f = parsed.data.for;
  const mutedUntil = f === null ? null : f === "sempre" ? new Date("2100-01-01T00:00:00Z") : new Date(Date.now() + MS[f]);
  const n = await prisma.chatMember.updateMany({ where: { roomId: id, userId: auth.user.id }, data: { mutedUntil } });
  if (!n.count) return NextResponse.json({ error: "Conversa não encontrada" }, { status: 404 });
  return NextResponse.json({ mutedUntil });
}
