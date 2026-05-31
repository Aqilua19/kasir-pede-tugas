// Simple Service Worker for Boulangerie Heritage PWA
const CACHE_NAME = 'bh-v1';

self.addEventListener('install', (event) => {
  console.log('[SW] Service Worker installed');
});

self.addEventListener('fetch', (event) => {
  // Simple pass-through for now
  event.respondWith(fetch(event.request));
});
