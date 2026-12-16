const CACHE = 'chop-oclock-butter-green-v5';
const PRECACHE = ['/', '/home', '/onboarding', '/check-in', '/recommendations', '/sorted', '/preferences', '/history', '/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/logo-butter-green.svg', '/illustrations/chop-bowl.svg', '/illustrations/noodles.svg', '/illustrations/bread-eggs.svg', '/illustrations/beans-plantain.svg', '/illustrations/buy-food.svg'];
self.addEventListener('install', (event) => { event.waitUntil(caches.open(CACHE).then(async (c) => { await c.addAll(['/offline.html', '/icons/icon-192.png', '/icons/icon-512.png', '/illustrations/chop-bowl.svg', '/illustrations/noodles.svg', '/illustrations/bread-eggs.svg', '/illustrations/beans-plantain.svg', '/illustrations/buy-food.svg']); await Promise.all(PRECACHE.map((url) => c.add(url).catch(() => undefined))); })); self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).then((response) => { if (response.ok) { const copy=response.clone(); caches.open(CACHE).then((c)=>c.put(event.request,copy)); } return response; }).catch(async () => (await caches.match(event.request)) || caches.match('/offline.html')));
    return;
  }
  // Only cache immutable same-origin assets; never private responses or API requests.
  if (new URL(event.request.url).pathname.startsWith('/_next/static/') || new URL(event.request.url).pathname.startsWith('/icons/')) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request).then((response) => { if (response.ok) { const copy = response.clone(); caches.open(CACHE).then((c) => c.put(event.request, copy)); } return response; })));
  }
});
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let data; try { data = event.data.json(); } catch { return; }
  event.waitUntil(self.registration.showNotification(data.title || "Chop O'Clock", { body: data.body || 'What are we eating tonight?', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', tag: `dinner-${data.date || 'today'}`, data: { url: '/check-in' } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL('/check-in', self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clients) => { for (const client of clients) { if (client.url.startsWith(self.location.origin) && 'focus' in client) { await client.navigate(url); return client.focus(); } } return self.clients.openWindow(url); }));
});
