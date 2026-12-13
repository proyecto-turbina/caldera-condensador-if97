// Solo se guardan recursos de interfaz. Los cálculos necesitan Internet (FastAPI + IAPWS-IF97).
const CACHE = "caldera-if97-visual-v5.4";
const ARCHIVOS = [
  "/", "/manifest.webmanifest", "/static/app.js?v=5", "/static/extras-v5.js?v=5.2", "/static/extras-v5.css?v=5.2", "/static/style.css?v=4",
  "/static/img/escudo-unmsm.png", "/static/img/emblema-imf.png",
  "/static/icons/icon-192.png", "/static/icons/icon-512.png", "/static/icons/icon-maskable-512.png"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== CACHE).map(k => caches.delete(k))
  )));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  event.respondWith(fetch(event.request).then(res => {
    if (res.ok) {
      const copia = res.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copia));
    }
    return res;
  }).catch(() => caches.match(event.request)));
});
