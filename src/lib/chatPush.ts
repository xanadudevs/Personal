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

export async function notifyRoom(roomId: string, senderId: string, msg: { text: string | null; image: boolean }) {
  const [room, sender] = await Promise.all([
    prisma.chatRoom.findUnique({ where: { id: roomId }, include: { members: true } }),
    prisma.chatUser.findUnique({ where: { id: senderId }, select: { name: true } }),
  ]);
  if (!room || !sender) return;
  const now = Date.now();
  const targets = room.members
    .filter((m) => m.userId !== senderId && (!m.viewingAt || now - m.viewingAt.getTime() > WATCHING_MS))
    .map((m) => m.userId);
  if (!targets.length) return;
  const subs = await prisma.chatPushSub.findMany({ where: { userId: { in: targets } } });
  if (!subs.length) return;

  const keys = await vapidKeys();
  const preview = msg.image ? `📷 ${msg.text || "Foto"}` : msg.text || "";
  const payload = JSON.stringify({
    roomId,
    title: room.isGroup ? room.name || "Grupo" : sender.name,
    body: (room.isGroup ? `${sender.name}: ${preview}` : preview).slice(0, 180),
  });
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject: process.env.VAPID_SUBJECT || "mailto:tagarela@example.com", ...keys },
          TTL: 60 * 60 * 24,
          urgency: "high",
          topic: roomId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined,
        });
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        // 404/410: o telemóvel deixou de aceitar notificações.
        if (code === 404 || code === 410) await prisma.chatPushSub.deleteMany({ where: { endpoint: s.endpoint } });
        else console.error("push falhou", code, (err as Error).message);
      }
    }),
  );
}
