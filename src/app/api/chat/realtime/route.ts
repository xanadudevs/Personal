import { NextResponse } from "next/server";
import { requireUser } from "@/lib/chat";
import { realtimeConfig } from "@/lib/chatRealtime";

export const dynamic = "force-dynamic";

// Configuração do Supabase Realtime para este telemóvel (ou enabled: false).
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json(realtimeConfig(auth.user.id));
}
