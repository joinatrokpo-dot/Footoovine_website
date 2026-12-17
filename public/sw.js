// Push notifications only: no offline cache, so a new version of the site is never hidden by an old one.
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data?.json() ?? {}
  } catch {
    // Unreadable message: still show something, browsers withdraw the permission from silent pushes.
  }
  event.waitUntil(
    self.registration.showNotification('Footoovine', {
      body: data.message || 'Tu as une nouvelle notification.',
      icon: '/icons/icon-192.png',
      lang: 'fr',
      tag: data.id ? `notification-${data.id}` : undefined,
      data: { link: data.link || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.link || '/', self.location.origin)
  const target = url.origin === self.location.origin ? url.href : self.location.origin
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      try {
        if (open) {
          const tab = await open.focus()
          if (await tab.navigate(target)) return
        }
      } catch {
        // That tab cannot be reused: open a new one below.
      }
      await self.clients.openWindow(target)
    })(),
  )
})
