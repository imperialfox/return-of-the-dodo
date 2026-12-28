// Lets the installed game open without a network. The build script stamps the version, which retires the old files.
const V = 'dodo-__BUILD__', FILES = ['./', 'main.js', 'gl.js', 'shaders.js', 'bridge.js', 'font.js', 'input.js', 'audio.js', 'store.js', 'dodo.wasm', 'fonts/LilitaOne.woff2', 'fonts/BarlowSemiCondensed-Medium.woff2', 'manifest.webmanifest', 'icon-192.png'];
// Not in every build.
const GUNS = ['pistol', 'smg', 'shotgun', 'carbine', 'rifle'].map((n) => `guns/${n}.mp3`);
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES).then(() => c.addAll(GUNS).catch(() => {}))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('dodo-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.open(V).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request))); });
