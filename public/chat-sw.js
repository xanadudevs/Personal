// Service worker da Tagarela: permite instalar a app e abri-la sem rede
// (mostra a última versão do ecrã; as mensagens precisam de ligação).
const CACHE = "tagarela-v1";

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
