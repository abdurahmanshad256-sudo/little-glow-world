/* Offline cache for Little Glow World — works without internet after the first visit, and updates cleanly when online */
var CACHE_NAME = 'little-glow-world-v23';
var ASSETS = [
  './',
  './index.html',
  './styles.css',
  './state.js',
  './audio.js',
  './art.js',
  './game-pond.js',
  './game-ducklings.js',
  './game-fish-studio.js',
  './game-homes.js',
  './game-pottery.js',
  './game-sky.js',
  './game-cake.js',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        ASSETS.map(function (url) {
          return fetch(new Request(url, { cache: 'reload' })).then(function (res) {
            if (res && res.ok) return cache.put(url, res);
            return cache.add(url);
          }).catch(function () {
            return cache.add(url);
          });
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) {
          return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then(function (response) {
      if (response && response.status === 200 && response.type === 'basic') {
        var copy = response.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, copy);
        });
      }
      return response;
    }).catch(function () {
      return caches.match(event.request).then(function (cached) {
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return undefined;
      });
    })
  );
});
