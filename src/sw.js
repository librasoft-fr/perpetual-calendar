// Network first, so that a deployment is visible at once; the cache is only used
// when the network or the server fails.
const CACHE = 'perpetual-calendar-v1';
const SHELL = [
  '/',
  '/css/style.css',
  '/data/saints.json',
  '/js/api.js',
  '/js/app.js',
  '/js/calendar-view.js',
  '/js/calendar.js',
  '/js/dom.js',
  '/js/holiday-panel.js',
  '/js/install.js',
  '/js/mobile.js',
  '/js/saints.js',
  '/js/storage.js',
  '/js/theme.js',
  '/js/zones.js',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png'
];
const API_HOSTS = ['calendrier.api.gouv.fr', 'data.education.gouv.fr'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const handled = url.origin === self.location.origin || API_HOSTS.includes(url.hostname);
  if (event.request.method !== 'GET' || !handled) return;
  event.respondWith(networkFirst(event));
});

async function networkFirst(event) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(event.request);
    if (response.ok) {
      event.waitUntil(cache.put(event.request, response.clone()));
      return response;
    }
    return (await cache.match(event.request)) || response;
  } catch (error) {
    const cached = await cache.match(event.request);
    if (cached) return cached;
    throw error;
  }
}
