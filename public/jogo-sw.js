// Service worker do Desafio Europeu: permite instalar a app e jogar a solo sem
// rede. A página vem da rede quando há ligação; a última versão fica guardada.
const CACHE = "jogo-v1";
const FILES = ["/jogo", "/jogo/three.min.js", "/jogo/archivo.woff2", "/jogo/archivo-ext.woff2", "/jogo/saira-600.woff2", "/jogo/saira-600-ext.woff2", "/jogo/saira-800.woff2", "/jogo/saira-800-ext.woff2", "/jogo/icon-192.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("jogo-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const refresh = (key, req) =>
  fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(key, copy));
    }
    return res;
  });

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname === "/jogo") {
    e.respondWith(refresh("/jogo", e.request).catch(() => caches.match("/jogo").then((hit) => hit || Response.error())));
  } else if (url.pathname.startsWith("/jogo/")) {
    e.respondWith(caches.match(url.pathname).then((hit) => hit || refresh(url.pathname, e.request)));
  }
});
