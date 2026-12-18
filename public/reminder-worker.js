// No fetch handler: the application and its private content stay out of the cache.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', event => {
  let data
  try { data = event.data.json() } catch { return }
  if (!data || data.type !== 'timer') return
  const title = data.kind === 'break' ? '休息结束，准备好再出发吧～'
    : data.kind === 'goal' ? '🍅 已达到专注目标，计时仍在继续'
    : '🍅 专注完成，休息一下吧～'
  event.waitUntil(self.registration.showNotification(title, {
    body:'轻触打开 with u 番茄钟',
    // Request the platform's alert sound. The OS still controls actual playback.
    silent:false,
    icon:new URL('icon-192.png', self.registration.scope).href,
    tag:'with-u-timer-' + data.id
  }))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  event.waitUntil((async () => {
    const base = new URL('./', self.location.href)
    const target = new URL('#/daily/focus',base).href
    const windows = await self.clients.matchAll({ type:'window',includeUncontrolled:true })
    const open = windows.find(client => client.url.startsWith(base.href))
    if (!open) return self.clients.openWindow(target)
    await open.focus()
    open.postMessage({type:'open-timer'})
  })())
})
