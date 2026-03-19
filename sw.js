const CACHE_NAME = 'razor-v2';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './icon.svg'
];

// Install Event
self.addEventListener('install', event => {
    self.skipWaiting(); // Obliga al SW a tomar control inmediatamente
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
    );
});

// Activate Event
self.addEventListener('activate', event => {
    event.waitUntil(clients.claim()); // Toma control de cualquier cliente abierto (evita el bug del primer offline)
});

// Fetch Event
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request).then(response => {
            return response || fetch(event.request).catch(() => {
                // Si la red falla y es navegación, asegura devolver siempre el index.html de la caché
                if (event.request.mode === 'navigate') {
                    return caches.match('./index.html');
                }
            });
        })
    );
});
