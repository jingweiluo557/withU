import { useCallback, useEffect, useRef, useState } from 'react'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { ringTimer, showTimerNotification } from '../lib/timerReminders.js'
import { timerDue } from '../lib/daily.js'
import { pushActive } from '../services/timerPush.js'

function read(key) {
  try { return JSON.parse(LocalAdapter.getItem(key)) } catch { return null }
}
function store(key, value) {
  try { LocalAdapter.setItem(key, JSON.stringify(value)) } catch { /* Storage is optional for alerts. */ }
}

export function useTimerAlerts(uid, dataRef, completeTimer, notice, setNotice) {
  const prefix = 'with-u.alerts.' + (uid || 'demo')
  const [bell, setBell] = useState(() => read(prefix))
  const audio = useRef(null)
  const loop = useRef(null)
  const generation = useRef(0)
  const pendingNotice = useRef(null)
  const alerted = useRef(null)
  const away = useRef(document.hidden)
  const openedAt = useRef(Date.now())

  const silence = useCallback(() => {
    generation.current++
    clearInterval(loop.current)
    loop.current = null
  }, [])
  const dismiss = useCallback(() => {
    silence()
    pendingNotice.current = null
    setNotice(null)
    store(prefix + '.pending', null)
  }, [prefix, silence])
  // Keep one context per page. Refreshing loses it, and a device interruption
  // can suspend it even after a successful start gesture.
  const unlockSound = useCallback(async () => {
    const Audio = window.AudioContext || window.webkitAudioContext
    let timeout
    try {
      if (!Audio) return false
      if (!audio.current || audio.current.state === 'closed') audio.current = new Audio()
      const ctx = audio.current
      if (ctx.state !== 'running') {
        // Some browsers leave resume() pending until the next user gesture.
        await Promise.race([ctx.resume(), new Promise(resolve => { timeout = setTimeout(resolve, 1000) })])
      }
      return ctx.state === 'running'
    } catch { return false }
    finally { clearTimeout(timeout) }
  }, [])
  const previewBell = useCallback(async () => {
    const token = generation.current
    if (!await unlockSound() || document.hidden || token !== generation.current) return false
    return ringTimer(audio.current)
  }, [unlockSound])
  function rememberBell({ soundEnabled, loopEnabled }) {
    const value = { soundEnabled, loopEnabled: Boolean(loopEnabled) }
    setBell(value)
    store(prefix, value)
    if (!soundEnabled || !loopEnabled) silence()
  }

  const timer = dataRef.current.timer
  const running = timer?.running
  const enabled = bell?.soundEnabled ?? dataRef.current.pomodoroSettings.soundEnabled
  useEffect(() => {
    if (!running || !enabled) return
    function prepare() {
      if (audio.current?.state !== 'running' && !document.hidden) void unlockSound()
    }
    window.addEventListener('pointerdown', prepare, true)
    window.addEventListener('keydown', prepare, true)
    return () => {
      window.removeEventListener('pointerdown', prepare, true)
      window.removeEventListener('keydown', prepare, true)
    }
  }, [running, enabled, unlockSound])
  useEffect(() => {
    const pendingKey = prefix + '.pending'
    const seenKey = prefix + '.alerted'
    const savedKey = prefix + '.settled'
    function settle(id) {
      if (!uid) return void completeTimer()
      // Multiple cloud tabs can have the same snapshot. Let one save the
      // session, while the others receive that write through the usual sync.
      async function saveOnce() {
        if (dataRef.current.timer?.id !== id || read(savedKey) === id) return
        if (await completeTimer()) store(savedKey, id)
      }
      if (!navigator.locks) return void saveOnce()
      void navigator.locks.request(savedKey, { ifAvailable:true }, lock => lock && saveOnce())
        .catch(() => saveOnce())
    }
    function check(recover = true) {
      const hidden = document.hidden
      const now = Date.now()
      const current = dataRef.current.timer
      const due = timerDue(current, now)
      // Give the tab with an unlocked speaker first chance to announce the
      // deadline, before a passive copy can claim it without playing sound.
      if (uid && due && !hidden && !away.current && enabled && !document.hasFocus() &&
          audio.current?.state !== 'running' && now - current.endsAt < 900) return
      // Only a visible tab can consume the card. A hidden tab may have settled
      // the countdown before another tab's next tick or before a reload.
      const pending = !hidden && (recover || due) && (pendingNotice.current || read(pendingKey))
      const catchUp = pending && pending.id === current?.id
      if (catchUp) {
        pendingNotice.current = null
        store(pendingKey, null)
      }
      if ((due || catchUp) && alerted.current !== current.id) {
        const alreadyShown = read(seenKey) === current.id
        const queued = hidden ? pendingNotice.current || read(pendingKey) : pending
        const missed = hidden || away.current || !due || current.endsAt <= openedAt.current
        const message = current.countUp ? '已达到 ' + current.totalSec/60 + ' 分钟目标，正在继续计时'
          : current.mode === 'focus' ? '专注 ' + current.totalSec/60 + ' 分钟完成，起来活动一下吧 ♡'
          : '休息结束，准备好再慢慢出发吧 ♡'
        const item = { id:current.id, message, deadline:true, missed, mode:current.mode, countUp:current.countUp }
        if (alreadyShown || !hidden) alerted.current = current.id
        if (!alreadyShown) {
          const subscribed = pushActive(uid)
          if (hidden && queued?.id !== current.id) {
            // Only use an already unlocked speaker. Resuming a suspended one
            // here could queue a stale chime for the next foreground gesture.
            item.chimed = !subscribed && enabled && current.endsAt > openedAt.current &&
              audio.current?.state === 'running' && ringTimer(audio.current)
            pendingNotice.current = item
            store(pendingKey, item)
          } else if (!hidden) {
            store(seenKey, current.id)
            setNotice(item)
            const sound = bell || dataRef.current.pomodoroSettings
            if (!missed && enabled && !(catchUp && pending.chimed)) {
              const token = generation.current
              const ring = async () => {
                const played = await previewBell()
                if (played || token !== generation.current || document.hidden) return
                silence()
                setNotice(previous => previous?.id === item.id ? {...previous, audioBlocked:true} : previous)
              }
              void ring()
              if (sound.loopEnabled) loop.current = setInterval(ring, 2800)
            }
          }
          if (!subscribed && queued?.id !== current.id && (hidden || !missed) &&
              dataRef.current.pomodoroSettings.notificationsEnabled)
            void showTimerNotification(current, message, { silent:!hidden || item.chimed })
        }
      }
      // A count-up milestone never stops or credits the session.
      if (due && !current.countUp && (!uid || !hidden || now - current.endsAt >= 5000)) settle(current.id)
      away.current = hidden
    }
    function sync(event) {
      if (event.key === pendingKey && event.newValue && !document.hidden) check()
    }
    function hide() { away.current = true; silence() }
    function visibility() { if (document.hidden) hide(); check() }
    check()
    const interval = running ? setInterval(() => check(false), 400) : null
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('storage', sync)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('storage', sync)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [uid, prefix, bell, enabled, timer?.id, running, completeTimer, dataRef, silence, previewBell])

  useEffect(() => {
    if (!notice?.deadline) silence()
    else if (timer?.id !== notice.id) dismiss()
  }, [notice, timer?.id, dismiss, silence])
  useEffect(() => () => {
    silence()
    audio.current?.close?.()?.catch(() => {})
    audio.current = null
  }, [silence])
  return { dismiss, unlockSound, previewBell, rememberBell, bell }
}
