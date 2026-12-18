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

export async function timerWorker() {
  const base = new URL(import.meta.env.BASE_URL, location.origin)
  const registration = await navigator.serviceWorker.register(new URL('reminder-worker.js', base), { scope:base.href })
  if (registration.active) return registration
  return navigator.serviceWorker.ready
}

export async function showTimerNotification(timer, message, { silent = !document.hidden } = {}) {
  if (notificationPermission() !== 'granted') return false
  const title = timer.countUp ? 'with u · 已达专注目标' : timer.mode === 'focus' ? 'with u · 专注完成' : 'with u · 休息结束'
  const options = { body:message, tag:'with-u-timer-' + timer.id, silent }
  try {
    const alert = new Notification(title, options)
    alert.onclick = () => { window.focus(); alert.close() }
    return true
  } catch {
    // Mobile browsers may only support persistent notifications.
    if (!navigator.serviceWorker) return false
    try {
      const registration = await timerWorker()
      await registration.showNotification(title,options)
      return true
    } catch { return false }
  }
}

export function ringTimer(ctx) {
  try {
    for (const [frequency, delay] of [[659.25, 0], [880, .29]]) {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain()
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.frequency.value = frequency
      const at = ctx.currentTime + delay
      gain.gain.setValueAtTime(.001, at)
      gain.gain.linearRampToValueAtTime(.19, at + .035)
      gain.gain.exponentialRampToValueAtTime(.001, at + 1.25)
      oscillator.start(at)
      oscillator.stop(at + 1.3)
    }
    return true
  } catch { return false }
}
