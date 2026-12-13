// The service worker: a helper the phone keeps in the background.
// Every time the app asks for a file, this tries the internet first (so you get
// fresh rates), saves a copy, and if there's no connection it hands back the saved copy.
const CACHE = 'travel-converter-v1';
const SHELL = ['./', 'index.html', 'app.js', 'data.json', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Give the network 5 seconds, so slow hotel wifi doesn't leave you waiting.
      const res = await Promise.race([
        fetch(e.request),
        new Promise((_, no) => setTimeout(() => no(new Error('slow')), 5000))
      ]);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
