const CACHE_NAME = 'questday-v5';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/data.js',
  './js/scheduler.js',
  './js/core.js',
  './js/theme-paper.js',
  './js/theme-zelda.js',
  './js/theme-solo.js',
  './js/views-shell.js',
  './js/views-calendar.js',
  './js/views-manage.js',
  './js/modals.js',
  './js/app.js',
  './manifest.json',
  './assets/zelda-central.jpg',
  './assets/zelda-eldin.jpg',
  './assets/zelda-lanayru.jpg',
  './assets/zelda-gerudo.jpg',
  './assets/zelda-hebra.jpg',
  './assets/zelda-faron.jpg',
  './assets/zelda-akkala.jpg',
  './assets/zelda-bonus.jpg',
  './assets/solo-system-bg.jpg',
  './assets/solo-calendar-bg.jpg',
  './assets/paper-meadow.jpg',
  './assets/paper-forest.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && event.request.method === 'GET') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
