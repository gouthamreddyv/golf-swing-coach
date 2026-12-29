// Bump VERSION when app files change. Videos live in their own cache so an update never re-downloads them.
// The swing check's engine (pose/) is kept there too, after its first use.
// A video that changes gets a new number in REV (chapters.js), which gives it a new address.
const VERSION = 'golf-shell-12', MEDIA = 'golf-media';
const SHELL = ['./', 'index.html', 'app.js', 'content.js', 'asquith.js', 'chapters.js', 'parts.js', 'feed.js', 'coach.js', 'track.js', 'swingcheck.js', 'scene.js', 'kin.js', 'flight.js', 'range.js', 'hands.json', 'body.json', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'icon-512.png', 'lib/three.module.js', 'lib/three.core.js', 'lib/OrbitControls.js', 'lib/inter.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(n => n.startsWith('golf-shell') && n != VERSION); await Promise.all(old.map(n => caches.delete(n))); await self.clients.claim();
  // The first releases had no update button, so refresh them from here.
  if (old.some(n => /-[12]$/.test(n))) for (const c of await self.clients.matchAll({type: 'window'})) c.navigate?.(c.url)?.catch?.(() => {});
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method != 'GET' || u.origin != location.origin) return;
  const media = /\/(v|t|pose)\//.test(u.pathname);
  e.respondWith((async () => { const hit = await caches.match(e.request, {ignoreSearch: !media}); if (hit) return hit; const r = await fetch(e.request); if (media && r.status == 200) { const copy = r.clone(); e.waitUntil(caches.open(MEDIA).then(c => c.put(e.request, copy))); } return r; })());
});
