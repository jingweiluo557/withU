// This worker only handles taps on timer alerts. No fetch handlers or offline cache.
self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    const base = new URL('./',self.location.href)
    const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true})
    const open = clients.find(client => new URL(client.url).pathname === base.pathname)
    if (open) return open.focus()
    return self.clients.openWindow(new URL('#/daily/focus',base).href)
  })())
})
