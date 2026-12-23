/* Offline support: network-first (so updates on GitHub Pages show up right away), fall back to cache */
const CACHE = 'wordwood2-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'js/words.js', 'js/data.js', 'js/art.js', 'js/save.js', 'js/audio.js', 'js/ui.js', 'js/progress.js', 'js/spell.js', 'js/battle.js', 'js/world.js', 'js/screens.js', 'js/app.js', 'assets/icon.svg', 'assets/icon-180.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && new URL(e.request.url).origin === location.origin) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
