const scope = self.registration.scope;
const prefix = 'masroofi-pwa:' + scope + ':';
const cacheName = prefix + '80ab8e2a0fa9';
const files = ['index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const urls = files.map(file => new URL(file, scope).href);
const index = urls[0];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(urls.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const url = new URL(req.url);
  const isHome = url.pathname === new URL(scope).pathname || url.pathname === new URL(index).pathname;
  if (req.mode === 'navigate' && isHome) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const response = await fetch(req, {cache: 'no-cache'});
        if (response.ok) { await cache.put(index, response.clone()); return response; }
        return (await cache.match(index)) || response;
      } catch (error) {
        return (await cache.match(index)) || Response.error();
      }
    })());
  } else if (urls.includes(req.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(req)) || fetch(req);
    })());
  }
});
