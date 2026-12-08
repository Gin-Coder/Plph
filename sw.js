const prefix = 'plph:' + self.registration.scope + ':';
const cacheName = prefix + '323fdfb65d8c';
const files = ["./","./index.html","./contact.vcf","./manifest.json","./data/profile.json","./locales/fr.json","./locales/en.json","./locales/ht.json","./assets/css/style.css","./assets/icons/icon-192.png","./assets/icons/icon-512.png","./assets/icons/sprite.svg","./assets/images/logo.png","./assets/images/mark.svg","./assets/js/app.js","./assets/js/qr-encoder.js"];
const cacheable = new Set(files.map(file => new URL(file, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (event.request.mode === 'navigate') {
    if (!cacheable.has(url.origin + url.pathname)) return;
  } else if (!cacheable.has(url.href)) {
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = event.request.mode === 'navigate' ? './index.html' : event.request;
    return await cache.match(key) || fetch(event.request);
  })());
});
