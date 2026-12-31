// Keeps a copy of the app so it opens without internet.
// Online: fetch the newest files. Offline or very slow: use the saved copy.
const CACHE = 'hustle-log';
const FILES = ['./', 'index.html', 'styles.css', 'storage.js', 'app.js', 'daily.js', 'outreach.js',
  'decisions.js', 'start.js', 'manifest.json', 'icon.svg', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(request, { cache: 'no-cache' }).then(async response => {
      if (response.ok) await cache.put(request, response.clone());
      return response;
    });
    event.waitUntil(network.catch(() => {}));
    const slow = new Promise((_, reject) => setTimeout(reject, 3000));
    try {
      const response = await Promise.race([network, slow]);
      if (response.ok) return response;
      return (await cache.match(request)) || response;
    } catch (err) {
      return (await cache.match(request, { ignoreSearch: true })) || network;
    }
  })());
});
