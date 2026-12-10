
const CACHE = 'gianfi-qr-v15';

// Only same-origin assets go in the precache list.
// CDN assets (fonts) are cached at runtime.
const PRECACHE = [
  './',
  './index.html',
  './qr-crypto.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './qrcode.min.js',
  './jsQR.min.js',
  './noble-mlkem.js'
  './fonts/fonts.css'
  './inter-latin.woff2'
  '/jetbrains-mono-latin.woff2'
  './file-crypto.html'
  './img-crypto.html'
  './audio-crypto.html',
  './bungee-pitch-shift.js',
  './bungee-processor-bundled.js'
  './bungee-pitch-shift-worker.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  // Only handle GET
  if (req.method !== 'GET') return;

  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        // Cache successful responses (including CDN assets)
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
