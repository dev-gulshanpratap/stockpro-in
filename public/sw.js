// Network first. Never cache a quote, a session or a portfolio response.
const cacheId = 'sp-v3-shell-31';
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(cacheId)
      .then((c) => c.addAll(['/offline.html', '/mark.svg', '/stock-192.png']))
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
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (['/stock-192.png', '/mark.svg'].includes(url.pathname) && !url.search) {
    event.respondWith(caches.match(url.pathname).then((asset) => asset || fetch(event.request)));
    return;
  }
  if (event.request.mode === 'navigate' && new URL(event.request.url).pathname === '/')
    event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html')));
});

self.addEventListener('push', (event) => {
  let item = {};
  try {
    item = event.data?.json() || {};
  } catch {}
  const valid =
    typeof item.symbol === 'string' &&
    /^[A-Z0-9^][A-Z0-9^&_.-]{0,47}$/.test(item.symbol) &&
    Number.isFinite(item.price) &&
    Number.isFinite(item.target);
  const time = Number.isFinite(item.at)
    ? new Date(item.at).toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }) + ' IST'
    : '';
  const symbol = valid ? item.symbol : '';
  event.waitUntil(
    self.registration.showNotification(valid ? symbol + ' · Price alert' : 'StockProphet India', {
      body: valid
        ? '₹' +
          item.price.toFixed(2) +
          ' · ' +
          (item.side === 'BELOW' ? 'At or below ' : 'At or above ') +
          '₹' +
          item.target.toFixed(2) +
          ' · ' +
          time
        : 'Open the terminal to review your alerts.',
      tag: 'sp-' + String(item.id || symbol),
      icon: '/stock-192.png',
      badge: '/stock-192.png',
      data: { symbol },
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const symbol = event.notification.data?.symbol;
  const path =
    typeof symbol === 'string' && /^[A-Z0-9^][A-Z0-9^&_.-]{0,47}$/.test(symbol)
      ? '/?stock=' + encodeURIComponent(symbol)
      : '/';
  event.waitUntil(self.clients.openWindow(new URL(path, self.location.origin).href));
});
