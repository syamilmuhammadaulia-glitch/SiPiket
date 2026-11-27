/**
 * ============================================================================
 * FILE: sw.js
 * DESKRIPSI: Service Worker aktif untuk mendukung PWA & PWABuilder APK
 *            tanpa mengganggu komunikasi API real-time ke Google Apps Script.
 * ============================================================================
 */

var CACHE_NAME = 'sipiket-man19-pwa-v3';
var ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/icon-192.png',
  '/icon-512.png'
];

// Event Install: Menyimpan aset inti aplikasi secara aman agar tetap bisa dibuka cepat
self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return Promise.all(
        ASSETS_TO_CACHE.map(function(url) {
          return cache.add(url).catch(function() {
            // Abaikan jika salah satu ikon opsional belum diunggah agar SW tetap aktif
            return null;
          });
        })
      );
    })
  );
});

// Event Activate: Membersihkan cache versi lama saat ada pembaruan aplikasi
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

// Event Fetch: Network-First untuk halaman statis, serta melewati API Google Apps Script
self.addEventListener('fetch', function(event) {
  var reqUrl = event.request.url || '';

  // Jangan pernah cache request POST maupun request ke Google Apps Script / Google Drive
  if (
    event.request.method !== 'GET' ||
    reqUrl.indexOf('script.google.com') !== -1 ||
    reqUrl.indexOf('googleusercontent.com') !== -1
  ) {
    return;
  }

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
          return cachedResponse || caches.match('/index.html');
        });
      })
  );
});
