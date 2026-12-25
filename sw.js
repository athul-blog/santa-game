// Santa Dash service worker: caches the app shell so the game opens offline.
// Bump CACHE when you change index1.html, so users get the new version.
const CACHE = 'sxd-v1';
const SHELL = [
  './index1.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Let the music file stream directly (large, and it uses range requests)
  if (url.pathname.toLowerCase().endsWith('.mp3')) return;

  if (url.origin === self.location.origin) {
    // Same-origin app files: cache first, then network
    e.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) caches.open(CACHE).then(c => c.put(req, res.clone()));
        return res;
      }))
    );
  } else {
    // Cross-origin (Three.js from CDN): serve cached copy, refresh in background
    e.respondWith(
      caches.open(CACHE).then(c => c.match(req).then(cached => {
        const net = fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => cached);
        return cached || net;
      }))
    );
  }
});
