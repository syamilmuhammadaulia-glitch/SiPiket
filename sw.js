/**
 * ============================================================================
 * FILE: sw.js
 * DESKRIPSI: Service Worker ringan untuk mendukung PWA & PWABuilder APK
 *            tanpa mengganggu komunikasi API real-time ke Google Apps Script.
 * ============================================================================
 */

var CACHE_NAME = 'sipiket-man19-pwa-v1';
var ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames.map(function(cacheName) {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var reqUrl = event.request.url || '';

  // Jangan pernah cache request POST maupun request ke Google Apps Script / Drive
  if (
    event.request.method !== 'GET' ||
    reqUrl.indexOf('script.google.com') !== -1 ||
    reqUrl.indexOf('googleusercontent.com') !== -1
  ) {
    return;
  }

  // Strategi Network-First dengan fallback ke cache offline
  event.respondWith(
    fetch(event.request)
      .then(function(networkResponse) {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          var responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(function() {
        return caches.match(event.request).then(function(cachedResponse) {
          return cachedResponse || caches.match('./index.html');
        });
      })
  );
});