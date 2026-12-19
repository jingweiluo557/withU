// No fetch handler: the application and its private content stay out of the cache.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', event => {
  let data
  try { data = event.data.json() } catch { return }
  if (!data || (data.type !== 'timer' && data.type !== 'notice')) return
  if (data.type === 'notice') {
    if (!['question','miss','morning','night'].includes(data.kind)) return
    const name = typeof data.name==='string' && data.name.trim() && [...data.name].length<=24 ? data.name : 'TA'
    const id = typeof data.id==='string' && /^[A-Za-z0-9_-]{1,120}$/.test(data.id) ? data.id : 'notice'
    const questionId = typeof data.questionId==='string' && /^[A-Za-z0-9_-]{1,120}$/.test(data.questionId) ? data.questionId : null
    const title = name + {
      question:' 在问答里戳了你一下',
      miss:' 想你了 ♡',
      morning:' 起床啦，向你道了早安 ☀️',
      night:' 准备休息啦，向你道了晚安 🌙'
    }[data.kind]
    event.waitUntil(self.registration.showNotification(title, {
      // Request the platform's alert sound. The OS still controls actual playback.
      silent:false,
      icon:new URL('icon-192.png', self.registration.scope).href,
      tag:'with-u-notice-'+id,
      data:{type:'notice',kind:data.kind,questionId:data.kind==='question'?questionId:null}
    }))
    return
  }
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
    const info = event.notification.data || {}
    const notice = info.type === 'notice'
    const target = notice
      ? new URL(info.kind==='question' && info.questionId ? '#/qa/'+info.questionId : '#/',base).href
      : new URL('#/daily/focus',base).href
    const windows = await self.clients.matchAll({ type:'window',includeUncontrolled:true })
    const open = windows.find(client => client.url.startsWith(base.href))
    if (!open) return self.clients.openWindow(target)
    await open.focus()
    open.postMessage(notice ? {type:'open-notice',kind:info.kind,questionId:info.questionId} : {type:'open-timer'})
  })())
})
