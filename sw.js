/* Falah service worker. tools/stamp.mjs sets VERSION and the ?v= on every asset in
   index.html, so a new release never mixes old and new files.
   Pages: network first, cache when offline. Versioned files: cache first. */
var VERSION = '2.0.0-1';
var V = '?v=' + VERSION;
var SHELL = ['./', 'manifest.json',
  'css/fonts.css', 'css/onboarding.css', 'css/app.css',
  'js/vendor/adhan-4.4.3.umd.min.js', 'js/times.js', 'js/auth.js', 'js/store.js', 'js/land.js',
  'js/screens.js', 'js/onboarding.js', 'js/app.js', 'js/boot.js'].map(function (f) { return /\.(css|js)$/.test(f) ? f + V : f; })
  .concat(['icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'fonts/Geist-latin-e09adc.woff2', 'fonts/InstrumentSerif-latin-2d243d.woff2', 'fonts/InstrumentSerif-latin-52a6c2.woff2']);
var CACHE = 'falah-' + VERSION;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(function (res) {
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put('./', copy); }); return res;
    }).catch(function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) {
    return hit || fetch(r).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
      return res;
    });
  }));
});
