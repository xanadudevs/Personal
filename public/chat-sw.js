// Service worker da Tagarela: permite instalar a app, abri-la sem rede
// (mostra a última versão do ecrã; as mensagens precisam de ligação) e
// mostra as notificações push das mensagens novas.
const CACHE = "tagarela-v3";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("tagarela-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const save = (key, res) => {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(key, copy));
  }
  return res;
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // Ficheiros da app (o nome muda a cada versão): do telemóvel, sem ir à rede.
  if (url.pathname.startsWith("/_next/static/") || /^\/chat-(icon|badge)/.test(url.pathname)) {
    e.respondWith(caches.match(url.pathname + url.search).then((hit) => hit || fetch(req).then((res) => save(url.pathname + url.search, res))));
    return;
  }

  // Página: abre logo a última versão guardada e atualiza em segundo plano.
  if (url.pathname === "/chat") {
    const key = "/chat";
    const fresh = fetch(req).then((res) => save(key, res));
    e.respondWith(
      caches.match(key).then((hit) => {
        if (hit) {
          e.waitUntil(fresh.catch(() => {}));
          return hit;
        }
        return fresh.catch(() => Response.error());
      }),
    );
  }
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
