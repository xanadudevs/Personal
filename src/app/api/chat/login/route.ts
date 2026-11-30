import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, ensureGeneralRoom, firstError, hashPin, checkPin, isValidChatCode, loginSchema, nameKey, publicUser, withSessionCookie } from "@/lib/chat";

export const dynamic = "force-dynamic";

const MAX_TRIES = 5;
const LOCK_MIN = 10;

// Entrar (nome + PIN) ou criar perfil (nome + PIN + foto), sempre com o código de acesso.
export async function POST(req: Request) {
  if (!process.env.CHAT_CODE) return NextResponse.json({ error: "CHAT_CODE não está definido no servidor" }, { status: 503 });
  const parsed = loginSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const { mode, code, name, pin, avatar } = parsed.data;
  if (!isValidChatCode(code)) return NextResponse.json({ error: "Código de acesso errado" }, { status: 401 });

  const key = nameKey(name);
  const existing = await prisma.chatUser.findUnique({ where: { nameKey: key } });

  if (mode === "register") {
    if (existing) return NextResponse.json({ error: "Já existe alguém com esse nome. Escolhe outro ou entra." }, { status: 409 });
    const user = await prisma.chatUser.create({
      data: { name, nameKey: key, pinHash: hashPin(pin), avatar: avatar ?? null, avatarVer: avatar ? 1 : 0 },
    });
    await ensureGeneralRoom(user.id);
    const token = await createSession(user.id);
    return withSessionCookie(NextResponse.json({ token, user: publicUser(user) }, { status: 201 }), token);
  }

  if (!existing) return NextResponse.json({ error: "Não há ninguém com esse nome. Cria um perfil." }, { status: 404 });
  if (existing.lockedUntil && existing.lockedUntil > new Date()) {
    const min = Math.ceil((existing.lockedUntil.getTime() - Date.now()) / 60000);
    return NextResponse.json({ error: `Demasiadas tentativas. Tenta daqui a ${min} min.` }, { status: 429 });
  }
  if (!checkPin(pin, existing.pinHash)) {
    const tries = existing.failedPins + 1;
    await prisma.chatUser.update({
      where: { id: existing.id },
      data: tries >= MAX_TRIES ? { failedPins: 0, lockedUntil: new Date(Date.now() + LOCK_MIN * 60000) } : { failedPins: tries },
    });
    return NextResponse.json({ error: "PIN errado" }, { status: 401 });
  }
  await prisma.chatUser.update({ where: { id: existing.id }, data: { failedPins: 0, lockedUntil: null, lastSeen: new Date() } });
  await ensureGeneralRoom(existing.id);
  const token = await createSession(existing.id);
  return withSessionCookie(NextResponse.json({ token, user: publicUser(existing) }), token);
}
