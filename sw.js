// Ḥifdh Tracker — offline service worker
// Bump CACHE when you change the app so phones pick up the new version.
const CACHE = 'hifdh-v1';

// App's own files (relative, so it works under /Hifdh-Tracker/ on GitHub Pages)
const LOCAL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

// External libraries + fonts the app loads from the internet
const REMOTE = [
  'https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.development.js',
  'https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.development.js',
  'https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.23.2/babel.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(LOCAL);
    // Remote files may fail individually (CORS/offline) — cache what we can, don't abort install.
    await Promise.allSettled(REMOTE.map(u => cache.add(new Request(u, { mode: 'cors' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    self.clients.claim();
  })());
});

// Cache-first, fall back to network, and stash new responses (fonts, etc.) as they load.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  e.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) {
        const cache = await caches.open(CACHE);
        cache.put(req, res.clone());
      }
      return res;
    } catch (err) {
      // Offline and not cached — for a page navigation, serve the app shell.
      if (req.mode === 'navigate') return caches.match('./index.html');
      throw err;
    }
  })());
});
