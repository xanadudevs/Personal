import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidAdminCode, meUser, requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

const tries = new Map<string, { n: number; until: number }>();

// Tornar-me administrador com o código dos pais (CHAT_ADMIN_CODE na Vercel).
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  if (!process.env.CHAT_ADMIN_CODE) {
    return NextResponse.json({ error: "O controlo parental ainda não está ligado: define CHAT_ADMIN_CODE na Vercel." }, { status: 503 });
  }
  const t = tries.get(auth.user.id);
  if (t && t.until > Date.now()) return NextResponse.json({ error: "Demasiadas tentativas. Tenta mais tarde." }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { code?: unknown } | null;
  if (!isValidAdminCode(body?.code)) {
    const n = (t?.n ?? 0) + 1;
    tries.set(auth.user.id, n >= 5 ? { n: 0, until: Date.now() + 15 * 60_000 } : { n, until: 0 });
    return NextResponse.json({ error: "Código dos pais errado" }, { status: 401 });
  }
  tries.delete(auth.user.id);
  const user = await prisma.chatUser.update({ where: { id: auth.user.id }, data: { isAdmin: true } });
  return NextResponse.json({ user: meUser(user) });
}
