const cacheName = 'eict-itu-shell-v6.1.0';
const shellFiles = ['./', './pwa.css?v=6.1.0', './pwa.js?v=6.1.0', './portal.js?v=6.1.0', './manifest.webmanifest', './assets/eict-app-icon.svg']
  .map((path) => new URL(path, self.registration.scope).href);


self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shellFiles)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith('eict-itu-shell-') && name !== cacheName)
      .map((name) => caches.delete(name))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !shellFiles.includes(request.url)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(request)) ?? Response.error();
  }));
});
