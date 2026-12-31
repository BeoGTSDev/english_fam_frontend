// Keeps only the app's own files. Answers of the API are never stored: they
// come from another origin and hold private data.
const cacheName = 'englishfam-shell-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.add('/'))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== cacheName)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // The newest page first; the stored one only when there is no connection.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && url.pathname === '/') {
            const copy = response.clone()
            event.waitUntil(
              caches.open(cacheName).then((cache) => cache.put('/', copy)),
            )
          }
          return response
        })
        .catch(async () => (await caches.match('/')) ?? Response.error()),
    )
    return
  }
  // Built files carry their content in the name, so a stored one never ages.
  if (url.pathname.startsWith('/assets/'))
    event.respondWith(
      caches.match(request).then(
        (stored) =>
          stored ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone()
              event.waitUntil(
                caches
                  .open(cacheName)
                  .then((cache) => cache.put(request, copy)),
              )
            }
            return response
          }),
      ),
    )
})

// A reminder comes without content, so nothing about the student is sent.
self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('The English Family', {
      body: 'Bạn có việc sắp tới, mở ra xem nhé!',
      icon: '/icons/icon-192.png',
      badge: '/icons/favicon-48.png',
      lang: 'vi',
      tag: 'study',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(([open]) => (open ? open.focus() : self.clients.openWindow('/'))),
  )
})
