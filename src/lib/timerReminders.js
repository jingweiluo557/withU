// Permission prompts only run from the settings checkbox. Timing and accounting
// never depend on a browser granting notification or audio permissions.
export function notificationPermission() {
  return typeof Notification === 'undefined' || !window.isSecureContext ? 'unsupported' : Notification.permission
}

export async function requestTimerPermission() {
  try {
    if (notificationPermission() === 'default') return await Notification.requestPermission()
    return notificationPermission()
  } catch { return 'unsupported' }
}

export async function showTimerNotification(timer, message) {
  if (notificationPermission() !== 'granted') return false
  const title = timer.mode === 'focus' ? 'with u · 专注完成' : 'with u · 休息结束'
  const options = { body:message, tag:'with-u-timer-' + timer.id, silent:true }
  try {
    const alert = new Notification(title, options)
    alert.onclick = () => { window.focus(); alert.close() }
    return true
  } catch {
    // Mobile browsers may only support persistent notifications.
    if (!navigator.serviceWorker) return false
    try {
      const base = new URL(import.meta.env.BASE_URL, location.origin)
      const registration = await navigator.serviceWorker.register(new URL('reminder-worker.js',base), {
        scope:new URL('timer-notices/',base).href,
      })
      const worker = registration.installing || registration.waiting
      if (!registration.active && worker) {
        await new Promise(resolve => {
          const done = () => {
            if (!['activated','redundant'].includes(worker.state)) return
            worker.removeEventListener('statechange',done)
            resolve()
          }
          worker.addEventListener('statechange',done)
          done()
        })
      }
      await registration.showNotification(title,options)
      return true
    } catch { return false }
  }
}

export function ringTimer(ctx) {
  if (ctx?.state !== 'running') return
  try {
    const oscillator = ctx.createOscillator(), gain = ctx.createGain()
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.frequency.value = 660
    gain.gain.setValueAtTime(.055, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .7)
    oscillator.start()
    oscillator.stop(ctx.currentTime + .7)
  } catch { /* The text reminder still works if the device stops audio. */ }
}
