/* Jukebox PWA — service worker: caches the app shell + default tracks so the app
   works fully offline after the first load (or once installed). */
const CACHE = 'jukebox-v8';
const FONTS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Cormorant+Garamond:ital,wght@0,500;0,700;1,500&display=swap';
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
  'styles.css',
  'app.js',
  'art.js',
  'manifest.json',
  'tracks-meta.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-192-maskable.png',
  'icons/icon-512-maskable.png',
  'art/beatrice.jpg',
  'art/emblem-beatrice.jpg',
  'art/emblem-battler.jpg',
  'art/emblem-bernkastel.jpg',
  'art/emblem-lambdadelta.jpg',
  'art/emblem-featherine.jpg',
  'art/emblem-ange.jpg',
  'art/emblem-sayo.jpg',
  'art/emblem-family.jpg',
  'art/scene-1.jpg',
  'art/scene-2.jpg',
  'art/scene-3.jpg',
  'art/scene-4.jpg',
  'art/scene-5.jpg',
  'art/scene-6.jpg',
  'art/scene-7.jpg',
  'art/scene-8.jpg',
  'art/battler-face.jpg',
  'tracks/def-1.ogg',
  'tracks/def-2.ogg',
  'tracks/def-3.ogg',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))).then(() => cacheFonts(cache).catch(() => {}))).then(() => self.skipWaiting()));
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
