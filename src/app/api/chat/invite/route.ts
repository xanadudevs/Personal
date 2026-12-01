import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

const DAYS = 7;
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Novo convite individual: serve para uma pessoa criar perfil, durante 7 dias.
// O link já não leva o código de acesso.
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const active = await prisma.chatInvite.count({ where: { createdById: auth.user.id, usedById: null, expiresAt: { gt: new Date() } } });
  if (active >= 20) return NextResponse.json({ error: "Tens demasiados convites por usar. Espera que expirem." }, { status: 429 });
  const code = Array.from(randomBytes(12), (b) => ALPHABET[b % ALPHABET.length]).join("");
  const invite = await prisma.chatInvite.create({
    data: { code, createdById: auth.user.id, expiresAt: new Date(Date.now() + DAYS * 24 * 3600_000) },
  });
  return NextResponse.json({ code: invite.code, from: auth.user.name, expiresAt: invite.expiresAt });
}
