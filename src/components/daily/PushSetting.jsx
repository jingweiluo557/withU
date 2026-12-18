import { useEffect, useState } from 'react'
import { useSpace } from '../../context/SpaceContext.jsx'
import { supabase } from '../../services/supabase.js'
import { notificationPermission } from '../../lib/timerReminders.js'
import { disablePush, enablePush, needsHomeScreen, pushActive, verifyPush } from '../../services/timerPush.js'

export function PushSetting({ notificationsEnabled, onPermission }) {
  const { uid } = useSpace()
  const [enabled, setEnabled] = useState(()=>pushActive(uid))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(()=>{
    let active = true
    verifyPush(uid).then(value=>{ if(active) setEnabled(value) }).catch(()=>{})
    return ()=>{ active=false }
  },[uid])
  async function change() {
    setBusy(true)
    try {
      if (enabled) await disablePush(supabase)
      else await enablePush(uid, supabase)
      setEnabled(!enabled)
      setMessage('')
    } catch (e) {
      setMessage(e.name==='Error' ? e.message : '无法订阅，请检查网络和通知权限。')
    } finally {
      onPermission(notificationPermission())
      setBusy(false)
    }
  }
  if (!enabled && (!notificationsEnabled || !navigator.serviceWorker || !window.PushManager || needsHomeScreen())) return null
  return <>
    <label className="dr-checkbox-label">
      <input type="checkbox" checked={enabled} disabled={busy} onChange={change}/>
      锁屏时也提醒
    </label>
    {message && <p role="status">{message}</p>}
  </>
}
