/* Offline support: always ask GitHub Pages for the newest files (skipping the browser's 10-minute copy),
   fall back to the saved copy only when offline. Bump VERSION (and ?v= in index.html) with each release. */
const VERSION = '2.1';
const CACHE = 'wordwood2-' + VERSION;
const FILES = ['./', 'index.html', 'css/style.css', 'js/words.js', 'js/data.js', 'js/art.js', 'js/save.js', 'js/audio.js', 'js/ui.js', 'js/progress.js', 'js/spell.js', 'js/battle.js', 'js/world.js', 'js/screens.js', 'js/app.js', 'assets/icon.svg', 'assets/icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const same = new URL(req.url).origin === location.origin;
  e.respondWith((same ? fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }) : fetch(req)).then(r => {
    if (r.ok && same) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});
