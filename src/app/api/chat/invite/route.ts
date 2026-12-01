import { NextResponse } from "next/server";
import { requireUser } from "@/lib/chat";

export const dynamic = "force-dynamic";

// Dados para o link de convite: só quem já está na Tagarela os recebe.
// O link leva o código de acesso depois do "#", que não chega ao servidor.
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ code: process.env.CHAT_CODE, from: auth.user.name });
}
