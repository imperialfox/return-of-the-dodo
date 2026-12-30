// Lets the installed game open without a network. The build script stamps the version, which retires the old files.
const V = 'dodo-__BUILD__', FILES = ['./', 'main.js', 'post.js', 'wire.js', 'pace.js', 'rough.js', 'gl.js', 'shaders.js', 'bridge.js', 'font.js', 'input.js', 'audio.js', 'tunes.js', 'store.js', 'ferry.js', 'pins.js', 'crew.js', 'gauge.js', 'tape.js', 'shelf.js', 'dodo.wasm', 'fonts/LilitaOne.woff2', 'fonts/BarlowSemiCondensed-Medium.woff2', 'fonts/SpecialElite.woff2', 'fonts/ReenieBeanie.woff2', 'manifest.webmanifest', 'icon-192.png'];
// Not in every build. Recorded music is left out: it is large, and without a network the game makes its own.
const GUNS = ['pistol', 'smg', 'shotgun', 'carbine', 'rifle', 'revolver'].map((n) => `guns/${n}.mp3`);
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES).then(() => Promise.all(GUNS.map((g) => c.add(g).catch(() => {}))))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('dodo-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))); });
