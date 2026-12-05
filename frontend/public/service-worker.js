// GreenPulse Service Worker - Cache-Busting & Clean Pass-Through
// Ensures users always see the latest build immediately without stale caching

self.addEventListener('install', (event) => {
  // Immediately activate the new service worker
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // Delete all legacy and runtime caches immediately
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          console.log('Clearing stale cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
    })
    .then(() => self.registration.unregister())
    .then(() => self.clients.claim())
  );
});

// Pass all fetch requests directly through to the network
// Never serve stale cached assets or stale index.html
self.addEventListener('fetch', (event) => {
  // Direct network pass-through
  return;
});
