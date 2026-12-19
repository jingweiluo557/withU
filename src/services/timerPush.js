import { notificationPermission, requestTimerPermission, timerWorker } from '../lib/timerReminders.js'

// Device-local opt-in. The endpoint and encryption keys belong only to the
// browser subscription and the private server table, never to the room snapshot.
const key = 'with-u.push.' + import.meta.env.BASE_URL
export function pushActive(uid) {
  try { return !!uid && localStorage.getItem(key) === uid && notificationPermission() === 'granted' }
  catch { return false }
}

export function needsHomeScreen() {
  const ios = /iPad|iPod|iPhone/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return ios && !navigator.standalone && !window.matchMedia('(display-mode: standalone)').matches
}

function keyBytes(value) {
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0))
}
export async function enablePush(uid, supabase) {
  if (!uid || !supabase) throw Error('请在已登录的双人空间中开启。')
  if (needsHomeScreen()) throw Error('请先从主屏幕打开 with u。')
  if (!navigator.serviceWorker || !window.PushManager) throw Error('当前设备暂不支持锁屏推送。')
  if (await requestTimerPermission() !== 'granted') throw Error('请在系统设置中允许通知。')
  const {data:publicKey,error} = await supabase.rpc('timer_push_key')
  if (error || !publicKey) throw Error('此环境尚未启用锁屏推送，计时与站内提醒仍可使用。')
  const worker = await timerWorker()
  let sub = await worker.pushManager.getSubscription()
  if (sub && (!pushActive(uid) || !sub.options.applicationServerKey ||
    String(new Uint8Array(sub.options.applicationServerKey)) !== String(keyBytes(publicKey)))) {
    await sub.unsubscribe()
    sub = null
  }
  const created = !sub
  sub ||= await worker.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:keyBytes(publicKey)})
  const result = await supabase.rpc('timer_push_device',{device_data:sub.toJSON(),enabled:true})
  if (result.error) {
    if (created) await sub.unsubscribe().catch(()=>{})
    throw Error('设备订阅保存失败，请稍后重试。')
  }
  localStorage.setItem(key,uid)
  return sub
}

// A timer-only subscription never opts the device into partner reminders.
export async function noticeDevice(uid, supabase, enroll = false) {
  if (!enroll && !pushActive(uid)) return false
  const sub = enroll ? await enablePush(uid, supabase)
    : await (await timerWorker()).pushManager.getSubscription()
  if (!sub) return false
  const {data,error} = await supabase.rpc('notice_push_device',{endpoint:sub.endpoint,enroll})
  if (error || (enroll && !data)) throw Error('暂时无法确认本机手机提醒，请稍后重试。')
  return data === true
}
export async function disablePush(supabase) {
  if (!localStorage.getItem(key)) return
  const registration = await navigator.serviceWorker?.getRegistration(import.meta.env.BASE_URL)
  const sub = await registration?.pushManager?.getSubscription()
  if (sub) {
    const data = sub.toJSON()
    await sub.unsubscribe()
    await supabase?.rpc('timer_push_device',{device_data:data,enabled:false})
  }
  localStorage.removeItem(key)
}
export async function verifyPush(uid) {
  if (!pushActive(uid)) return false
  const registration = await timerWorker()
  if (await registration.pushManager.getSubscription()) return true
  localStorage.removeItem(key)
  return false
}
