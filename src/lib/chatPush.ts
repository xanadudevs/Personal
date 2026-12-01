import webpush from "web-push";
import { prisma } from "@/lib/prisma";

// Notificações push da Tagarela. As chaves VAPID vêm de VAPID_PUBLIC_KEY /
// VAPID_PRIVATE_KEY se existirem; senão são geradas uma vez e guardadas em
// ChatConfig (nada a configurar na Vercel).
let cached: { publicKey: string; privateKey: string } | null = null;

export async function vapidKeys() {
  if (cached) return cached;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    cached = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
    return cached;
  }
  const row = await prisma.chatConfig.findUnique({ where: { key: "vapid" } });
  if (row) {
    cached = JSON.parse(row.value);
    return cached!;
  }
  const fresh = webpush.generateVAPIDKeys();
  // Dois pedidos ao mesmo tempo: fica o primeiro a gravar.
  await prisma.chatConfig.createMany({ data: [{ key: "vapid", value: JSON.stringify(fresh) }], skipDuplicates: true });
  const saved = await prisma.chatConfig.findUniqueOrThrow({ where: { key: "vapid" } });
  cached = JSON.parse(saved.value);
  return cached!;
}

// Quem teve a conversa aberta há menos disto (consulta a cada 2 s) está a vê-la: não se notifica.
const WATCHING_MS = 6_000;

export async function notifyRoom(roomId: string, senderId: string, msg: { text: string | null; image?: boolean; audio?: boolean; game?: string }) {
  const [room, sender] = await Promise.all([
    prisma.chatRoom.findUnique({ where: { id: roomId }, include: { members: true } }),
    prisma.chatUser.findUnique({ where: { id: senderId }, select: { name: true } }),
  ]);
  if (!room || !sender) return;
  const now = Date.now();
  const targets = room.members
    .filter(
      (m) =>
        m.userId !== senderId &&
        (!m.viewingAt || now - m.viewingAt.getTime() > WATCHING_MS) &&
        !(m.mutedUntil && m.mutedUntil.getTime() > now), // conversa silenciada
    )
    .map((m) => m.userId);
  if (!targets.length) return;
  const subs = await prisma.chatPushSub.findMany({ where: { userId: { in: targets } } });
  if (!subs.length) return;

  const preview = msg.game ?? (msg.audio ? "🎤 Mensagem de voz" : msg.image ? `📷 ${msg.text || "Foto"}` : msg.text || "");
  await sendPush(subs, {
    roomId,
    title: room.isGroup ? room.name || "Grupo" : sender.name,
    body: (room.isGroup ? `${sender.name}: ${preview}` : preview).slice(0, 180),
  });
}

// Contacto que vai nas notificações (a Apple recusa endereços inventados):
// VAPID_SUBJECT, ou o endereço da app na Vercel.
function vapidSubject() {
  if (process.env.VAPID_SUBJECT) return process.env.VAPID_SUBJECT;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  return host ? `https://${host}` : "https://tagarela.vercel.app";
}

type Sub = { endpoint: string; p256dh: string; auth: string };

// Envia a cada telemóvel; apaga as inscrições que já não existem (404/410).
export async function sendPush(subs: Sub[], data: { roomId: string; title: string; body: string }) {
  const keys = await vapidKeys();
  const payload = JSON.stringify(data);
  return Promise.all(
    subs.map(async (s) => {
      const service = new URL(s.endpoint).hostname;
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject: vapidSubject(), ...keys },
          TTL: 60 * 60 * 24,
          urgency: "high",
          topic: data.roomId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined,
        });
        return { ok: true as const, service };
      } catch (err) {
        const e = err as { statusCode?: number; body?: string; message?: string };
        if (e.statusCode === 404 || e.statusCode === 410) await prisma.chatPushSub.deleteMany({ where: { endpoint: s.endpoint } });
        console.error("push falhou", service, e.statusCode, e.body || e.message);
        return { ok: false as const, service, status: e.statusCode ?? null, error: String(e.body || e.message || "erro").slice(0, 200) };
      }
    }),
  );
}
