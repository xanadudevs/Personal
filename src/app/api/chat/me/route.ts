import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deleteSession, firstError, hashPin, nameKey, profileSchema, meUser, requireUser, withSessionCookie } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Quem sou eu. Também serve para recuperar a sessão só com o cookie (devolve o
// token) e renova o cookie, para durar enquanto a app for usada.
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  return withSessionCookie(NextResponse.json({ user: meUser(auth.user), token: auth.token }), auth.token);
}

// Mudar nome, foto (null = tirar) ou PIN.
export async function PUT(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const parsed = profileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  const { name, avatar, pin, theme, appearance } = parsed.data;
  const data: Record<string, unknown> = {};
  if (name !== undefined && name !== auth.user.name) {
    const key = nameKey(name);
    const other = await prisma.chatUser.findUnique({ where: { nameKey: key } });
    if (other && other.id !== auth.user.id) return NextResponse.json({ error: "Esse nome já está a ser usado" }, { status: 409 });
    data.name = name;
    data.nameKey = key;
  }
  if (avatar !== undefined) {
    data.avatar = avatar;
    // > 0 = tem foto; negativo = sem foto (o número nunca se repete, por causa da cache).
    const next = Math.abs(auth.user.avatarVer) + 1;
    data.avatarVer = avatar ? next : -next;
  }
  if (pin) data.pinHash = hashPin(pin);
  if (theme) data.theme = theme;
  if (appearance) data.appearance = appearance;
  const user = await prisma.chatUser.update({ where: { id: auth.user.id }, data });
  return NextResponse.json({ user: meUser(user) });
}

// Terminar sessão neste telemóvel.
export async function DELETE(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  await deleteSession(auth.token);
  return withSessionCookie(NextResponse.json({ ok: true }), null);
}
