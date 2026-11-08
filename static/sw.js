// Los cálculos se ejecutan en Python: se necesita Internet para /api/calcular.
// El worker solo guarda en caché la interfaz y los iconos de la PWA.
const CACHE = "caldera-if97-v2";
const ARCHIVOS = [
  "/", "/manifest.webmanifest", "/static/app.js", "/static/style.css",
  "/static/icons/icon-192.png", "/static/icons/icon-512.png"
];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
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
