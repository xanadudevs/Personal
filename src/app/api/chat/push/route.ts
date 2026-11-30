import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";
import { vapidKeys } from "@/lib/chatPush";

export const dynamic = "force-dynamic";

const subSchema = z.object({
  endpoint: z.string().url().max(1000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(10).max(100) }),
});

// Chave pública para o telemóvel se inscrever.
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ publicKey: (await vapidKeys()).publicKey });
}

// Guardar a inscrição deste telemóvel (passa para quem tiver a sessão aberta).
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const parsed = subSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Inscrição inválida" }, { status: 400 });
  const { endpoint, keys } = parsed.data;
  await prisma.chatPushSub.upsert({
    where: { endpoint },
    create: { endpoint, userId: auth.user.id, p256dh: keys.p256dh, auth: keys.auth },
    update: { userId: auth.user.id, p256dh: keys.p256dh, auth: keys.auth },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const body = (await req.json().catch(() => null)) as { endpoint?: string } | null;
  if (body?.endpoint) await prisma.chatPushSub.deleteMany({ where: { endpoint: body.endpoint, userId: auth.user.id } });
  return NextResponse.json({ ok: true });
}
