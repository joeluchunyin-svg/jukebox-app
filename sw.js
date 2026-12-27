/* Jukebox PWA — service worker: caches the app shell + default tracks so the app
   works fully offline after the first load (or once installed). */
const CACHE = 'jukebox-v14';
const FONTS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap';
/* the private art folder only exists in the copy on your own computer */
async function cacheCast(cache) {
  const res = await fetch('cast/cast.json', { cache: 'reload' });
  if (!res.ok) return;
  await cache.put('cast/cast.json', res.clone());
  const m = await res.json();
  const files = new Set([...Object.values(m.portraits), ...Object.values(m.episodes), ...m.images.map((i) => i.f)]);
  await cache.addAll([...files].map((f) => 'cast/' + f));
}
/* keep the lettering available offline too */
async function cacheFonts(cache) {
  const res = await fetch(FONTS);
  await cache.put(FONTS, res.clone());
  const files = [...(await res.text()).matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]);
  await cache.addAll([...new Set(files)]);
}
const ASSETS = [
  './',
  'index.html',
  'styles.css?v=14',
  'app.js?v=14',
  'pages.js?v=14',
  'fx.js?v=14',
  'fx.css?v=14',
  'themes.css?v=14',
  'art.js?v=14',
  'manifest.json',
  'tracks-meta.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-192-maskable.png',
  'icons/icon-512-maskable.png',
  'art/scene-1.jpg',
  'art/scene-2.jpg',
  'art/scene-3.jpg',
  'art/scene-4.jpg',
  'art/scene-5.jpg',
  'art/scene-6.jpg',
  'art/scene-7.jpg',
  'art/scene-8.jpg',
  'tracks/def-1.ogg',
  'tracks/def-2.ogg',
  'tracks/def-3.ogg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))).then(() => Promise.all([cacheFonts(cache).catch(() => {}), cacheCast(cache).catch(() => {})]))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }
  if (url.origin !== self.location.origin) return;

  /* your own art can change at any time: ask for it first, fall back to the saved copy offline */
  if (/\/fanart\/|\/cast\/cast\.json$/.test(url.pathname)) {
    e.respondWith(
      fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req))
    );
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => { caches.open(CACHE).then((c) => c.put('index.html', res.clone())); return res; })
        .catch(() => caches.match('index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
    })
  );
});
