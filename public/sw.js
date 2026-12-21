// Minimal service worker: makes the app installable and keeps the shell available offline.
// Pages are always revalidated with the server so new releases show up straight away.
const CACHE = 'ym-v2'
self.addEventListener('install', () => { self.skipWaiting() })
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  const isPage = req.mode === 'navigate' || req.destination === 'document'
  e.respondWith(
    fetch(req, isPage ? { cache: 'no-cache' } : undefined)
      .then((res) => { const copy = res.clone(); if (res.ok) caches.open(CACHE).then((c) => c.put(req, copy)); return res })
      .catch(() => caches.match(req).then((r) => r || caches.match(self.registration.scope))),
  )
})
