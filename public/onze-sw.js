// Service worker do Onze 04: permite instalar a app e jogar sem rede. O three.js e as
// fontes são os do Desafio Europeu (/jogo). A página vem da rede quando há ligação; a última versão fica guardada.
const CACHE = "onze-v1";
const FILES = ["/onze", "/jogo/three.min.js", "/jogo/archivo.woff2", "/jogo/archivo-ext.woff2", "/jogo/saira-600.woff2", "/jogo/saira-600-ext.woff2", "/jogo/saira-800.woff2", "/jogo/saira-800-ext.woff2", "/onze/icon-192.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("onze-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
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
  if (url.pathname === "/onze") {
    e.respondWith(refresh("/onze", e.request).catch(() => caches.match("/onze").then((hit) => hit || Response.error())));
  } else if (url.pathname.startsWith("/jogo/") || url.pathname.startsWith("/onze/")) {
    e.respondWith(caches.match(url.pathname).then((hit) => hit || refresh(url.pathname, e.request)));
  }
});
