const CACHE_NAME = 'sl-system-v2.7';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './assets.js',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './sfx/boss_impact.mp3',
  './sfx/levelup.mp3',
  './sfx/complete.mp3',
  './sfx/portal_alert.mp3',
  './sfx/shop_progress.mp3',
  './sfx/error.mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    const isCodeOrDoc = req.mode === 'navigate' || url.pathname.endsWith('/') || /\.(html|js|css|json)$/i.test(url.pathname);
    if (isCodeOrDoc) {
      // Network-first for HTML/JS/CSS/JSON so updates always land immediately when online
      event.respondWith(
        fetch(req).then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return res;
        }).catch(() => caches.match(req, { ignoreSearch: true }).then(c => c || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
      );
      return;
    }

    // Static media (/sfx/*, /icons/*): Cache-first with background refresh
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(cached => {
        const networkFetch = fetch(req).then(res => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // External fonts: network with cache fallback so offline never breaks
  if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
    event.respondWith(
      caches.match(req).then(cached => {
        if (cached) return cached;
        return fetch(req).then(res => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, copy));
          }
          return res;
        }).catch(() => new Response('', { status: 200 }));
      })
    );
  }
});
