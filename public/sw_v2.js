const CACHE_NAME = 'mallang-v2-cache-v1';
const ASSETS = [
  '/mallang-pronunciation/index_v2.html',
  '/mallang-pronunciation/src/style_v2.css',
  '/mallang-pronunciation/src/main_v2.js',
  '/mallang-pronunciation/src/data_v2.js',
  '/mallang-pronunciation/icon_v2.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});
