// Service worker enxuto (substitui o Workbox antigo commitado, que
// precacheava chunks/manifest de um build velho: o atalho/PWA podia ficar
// com manifest sem related_applications e bundle antigo).
// Sem precache de manifest/paginas: rede primeiro, cache so de reserva.
const CACHE = 'meu-orcamento-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__/')) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(async () => (await caches.match(request)) || caches.match('/')));
    return;
  }
  if (url.pathname.startsWith('/_next/static/')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request);
      if (hit) return hit;
      const res = await fetch(request);
      if (res.ok) cache.put(request, res.clone());
      return res;
    })());
  }
});
