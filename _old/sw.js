/* Falah service worker. Bump VERSION on every release so phones pick up the new shell.
   HTML: network first, falls back to cache (works offline).
   Everything else same-origin: cache first, then network (and cache it). */
var VERSION = 'falah-v1.1.0';
var SHELL = [
  './',
  'index.html',
  'manifest.json',
  'css/app.css',
  'css/fonts.css',
  'js/vendor/adhan-4.4.3.umd.min.js',
  'js/store.js',
  'js/prayer.js',
  'js/content.js',
  'js/auth.js',
  'js/onboard.js',
  'js/notifications.js',
  'js/app.js',
  'icons/favicon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'fonts/Geist-latin-e09adc.woff2',
  'fonts/Geist-latin-ext-e2aaf8.woff2',
  'fonts/GeistMono-latin-b291d8.woff2',
  'fonts/GeistMono-latin-ext-d09800.woff2',
  'fonts/NotoNastaliqUrdu-arabic-c1303a.woff2',
  'fonts/NotoNastaliqUrdu-latin-8bce10.woff2',
  'fonts/NotoNastaliqUrdu-latin-ext-b2ee47.woff2',
  'fonts/Amiri-arabic-1bb639.woff2',
  'fonts/Amiri-arabic-5c7846.woff2',
  'fonts/Amiri-latin-67f373.woff2',
  'fonts/Amiri-latin-d1c56a.woff2',
  'fonts/Amiri-latin-ext-2130cd.woff2',
  'fonts/Amiri-latin-ext-b2c304.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') >= 0;
  if (isHTML) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put('index.html', copy); });
      return res;
    }).catch(function () {
      return caches.match('index.html').then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});

/* Phase 2: 'push' and 'notificationclick' handlers go here (see js/notifications.js). */
