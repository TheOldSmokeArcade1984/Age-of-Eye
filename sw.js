// Il percorso distingue questa installazione dalle altre PWA sul dominio.
const CACHE_NAME = 'aoe:' + self.registration.scope + ':v4';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './hub_system.html',
    './knights_tour.html',
    './infilt_protocol.html',
    './null_sector.html',
    './core.html',
    './epilogue.html',
    './ageofeye-progress.js?v=4',
    './icon-192.png',
    './icon-512.png',
    './manifest.json',
    './404.html'
];

// Precarica la pagina e il relativo script insieme. Le schede precedenti
// terminano naturalmente, senza forzare l'attivazione nel mezzo di un tour.
self.addEventListener('install', event => {
    const assets = ASSETS_TO_CACHE.map(path =>
        new Request(new URL(path, self.registration.scope), { cache: 'reload' })
    );
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(assets)));
});

// Non eliminare cache di altri giochi o vecchie cache di proprietà incerta.
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || request.headers.has('Range')) return;
    const url = new URL(request.url);
    const font = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'].includes(url.origin);
    if (!font && !url.href.startsWith(self.registration.scope)) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        if (request.mode === 'navigate') {
            try {
                const response = await fetch(request);
                if (response.ok) {
                    try { await cache.put(request, response.clone()); } catch { /* quota */ }
                }
                return response;
            } catch {
                return await cache.match(request, { ignoreSearch: true }) ||
                    await cache.match('./404.html') || Response.error();
            }
        }
        const saved = await cache.match(request);
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) {
            try { await cache.put(request, response.clone()); } catch { /* quota */ }
        }
        return response;
    })());
});
