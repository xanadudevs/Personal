import { NextResponse } from "next/server";
import { chaveDoClaude, papel } from "@/lib/fabrica";

export const dynamic = "force-dynamic";

// A chave do Claude, para o dono a guardar no ambiente onde ele trabalha.
export function GET(req: Request) {
  if (!process.env.FABRICA_TOKEN) return NextResponse.json({ error: "FABRICA_TOKEN não está definido no servidor" }, { status: 503 });
  if (papel(req) !== "dono") return NextResponse.json({ error: "Só o dono" }, { status: 401 });
  return NextResponse.json({ chave: chaveDoClaude(process.env.FABRICA_TOKEN) });
}
