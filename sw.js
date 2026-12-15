const cacheName = 'eict-itu-shell-v1';
const shellFiles = ['./', './pwa.css', './pwa.js', './manifest.webmanifest', './assets/eict-app-icon.svg']
  .map((path) => new URL(path, self.registration.scope).href);
const home = shellFiles[0];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shellFiles)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith('eict-itu-shell-') && name !== cacheName)
      .map((name) => caches.delete(name))
  )));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !shellFiles.includes(request.url)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(request)) ?? Response.error();
  }));
});
