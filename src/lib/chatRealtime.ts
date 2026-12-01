import { createHmac } from "crypto";
import { prisma } from "@/lib/prisma";

// Mensagens instantâneas com o Supabase Realtime (broadcast). O servidor só
// envia "a conversa X mudou" (nunca o conteúdo) para um canal secreto de cada
// pessoa; o telemóvel vai então buscar as novidades à API. Sem SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY e SUPABASE_ANON_KEY, a app consulta periodicamente.
const base = () => process.env.SUPABASE_URL?.replace(/\/+$/, "");
export const realtimeEnabled = () => !!(base() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_ANON_KEY);

// Nome do canal de cada pessoa: impossível de adivinhar sem a chave do servidor.
export const userChannel = (userId: string) =>
  `tagarela-${createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "").update(userId).digest("hex").slice(0, 32)}`;

export function realtimeConfig(userId: string) {
  if (!realtimeEnabled()) return { enabled: false as const };
  return { enabled: true as const, url: base()!, anonKey: process.env.SUPABASE_ANON_KEY!, channel: userChannel(userId) };
}

// Avisa os membros de uma conversa (ou uma lista de pessoas) de que algo mudou.
export async function pingRoom(roomId: string, opts: { userIds?: string[]; except?: string } = {}) {
  if (!realtimeEnabled()) return;
  try {
    const ids =
      opts.userIds ?? (await prisma.chatMember.findMany({ where: { roomId }, select: { userId: true } })).map((m) => m.userId);
    const targets = ids.filter((id) => id !== opts.except);
    if (!targets.length) return;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const res = await fetch(`${base()}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: targets.map((id) => ({ topic: userChannel(id), event: "sync", payload: { roomId } })) }),
    });
    if (!res.ok) console.error("realtime", res.status, (await res.text()).slice(0, 200));
  } catch (e) {
    console.error("realtime", (e as Error).message);
  }
}
