import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/chat";
import { sendPush } from "@/lib/chatPush";

export const dynamic = "force-dynamic";

// Notificação de teste para os meus telemóveis (botão no perfil).
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const subs = await prisma.chatPushSub.findMany({ where: { userId: auth.user.id } });
  if (!subs.length) return NextResponse.json({ error: "Este telemóvel ainda não tem as notificações ativas" }, { status: 400 });
  const results = await sendPush(subs, { roomId: "", title: "Tagarela", body: `Olá ${auth.user.name}! As notificações estão a funcionar 🎉` });
  const sent = results.filter((r) => r.ok).length;
  return NextResponse.json({ sent, failed: results.filter((r) => !r.ok) });
}
