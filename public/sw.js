// Network first. Never cache a quote, a session or a portfolio response.
const cacheId = 'sp-v3-shell-1';
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheId)
      .then((c) => c.addAll(['/offline.html', '/mark.svg']))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('sp-v3-shell-') && k !== cacheId).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate' && new URL(event.request.url).pathname === '/')
    event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html')));
});
