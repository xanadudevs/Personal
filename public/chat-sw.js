// Service worker da Tagarela: permite instalar a app, abri-la sem rede
// (mostra a última versão do ecrã; as mensagens precisam de ligação) e
// mostra as notificações push das mensagens novas.
const CACHE = "tagarela-v2";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("tagarela-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const shell = url.pathname === "/chat" || url.pathname.startsWith("/_next/static/");
  if (!shell) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname + url.search, copy));
        }
        return res;
      })
      .catch(() => caches.match(url.pathname + url.search).then((hit) => hit || Response.error())),
  );
});

self.addEventListener("push", (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = { body: e.data ? e.data.text() : "" };
  }
  const roomId = data.roomId || "";
  e.waitUntil(
    self.registration.showNotification(data.title || "Tagarela", {
      body: data.body || "Nova mensagem",
      icon: "/chat-icon-192.png",
      badge: "/chat-badge.png",
      tag: roomId ? `room-${roomId}` : "tagarela",
      renotify: true,
      data: { roomId },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const roomId = (e.notification.data && e.notification.data.roomId) || "";
  const url = roomId ? `/chat#/c/${encodeURIComponent(roomId)}` : "/chat";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith("/chat"));
      if (open) {
        await open.focus();
        open.postMessage({ openRoom: roomId });
        return;
      }
      await self.clients.openWindow(url);
    }),
  );
});
