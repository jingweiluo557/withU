import { ringTimer, showTimerNotification } from '../lib/timerReminders.js'
import { periodView } from '../lib/profile.js'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { initialDailyRecords } from '../data/dailyMock.js'
import { dateKey } from '../lib/diary.js'
import { BACKGROUND_STORAGE_KEY, DAILY_STORAGE_KEY, changeDay, createTimer, finishTimer, getDay, isBackground, remainingSeconds, restoreDaily } from '../lib/daily.js'

const DailyContext = createContext(null)

export function DailyProvider({ children }) {
  const space=useSpace()
  const [local, setData] = useState(() => {
    if(space.cloud) return null
    try { return restoreDaily(LocalAdapter.getItem(DAILY_STORAGE_KEY), LocalAdapter.getItem(BACKGROUND_STORAGE_KEY)) }
    catch { return initialDailyRecords }
  })
  const data=space.cloud?space.daily:local
  const dataRef = useRef(data)
  dataRef.current=data
  const settling=useRef(false)
  const retryAt=useRef(0)
  const audioRef = useRef(null)
  const alerted = useRef(null)
  const pendingNotice = useRef(null)
  const [storageError, setStorageError] = useState('')
  const [notice, setNotice] = useState(null)

  const commit = useCallback((update) => {
    const previous = dataRef.current
    const next = typeof update === 'function' ? update(previous) : update
    if (next === previous) return true
    if (space.cloud) return space.save('daily',next)
    try {
      const stored = { ...next, pomodoroBg: next.pomodoroBg.startsWith('data:') ? 'custom' : next.pomodoroBg }
      LocalAdapter.setItem(DAILY_STORAGE_KEY, JSON.stringify(stored))
      dataRef.current = next
      setData(next)
      setStorageError('')
      return true
    } catch {
      setStorageError('本机存储空间不足或不可用，这次修改未保存。可换一张更小的图片后重试。')
      return false
    }
  }, [space])

  const completeTimer = useCallback(async (early = false, resetMode) => {
    if (settling.current || (!early && retryAt.current>Date.now())) return false
    const current = dataRef.current
    const next = finishTimer(current, Date.now(), early)
    if(next === current) return false
    const {timer,pomodoroSettings} = current
    const minutes = Math.floor((timer.totalSec - (early ? remainingSeconds(timer) : 0)) / 60)
    if (!early && alerted.current !== timer.id) {
      alerted.current = timer.id
      const message = timer.mode === 'focus'
        ? `专注 ${minutes} 分钟完成，起来活动一下吧 ♡`
        : '休息结束，准备好再慢慢出发吧 ♡'
      const nextNotice = {id:timer.id,message}
      if (document.hidden) pendingNotice.current = nextNotice
      else setNotice(nextNotice)
      if (pomodoroSettings.soundEnabled) ringTimer(audioRef.current)
      if (pomodoroSettings.notificationsEnabled) void showTimerNotification(timer,message)
    }
    // A slow or offline save must not silence the reminder or play it again on retry.
    settling.current=true
    try {
      const saved = await commit(resetMode ? {...next, timer:createTimer(next.pomodoroSettings,resetMode)} : next)
      retryAt.current = saved ? 0 : Date.now()+10000
      if (saved && early) {
        const message = timer.mode !== 'focus' ? '本轮休息已结束' : minutes > 0
          ? `这 ${minutes} 分钟的认真，已记进学习时长 ♡` : '这一小段专注已结束，不满 1 分钟不计入时长。'
        setNotice({id:timer.id,message})
      }
      return saved
    } finally { settling.current=false }
  }, [commit])

  useEffect(() => {
    function check() {
      if (!document.hidden && pendingNotice.current) {
        setNotice(pendingNotice.current)
        pendingNotice.current = null
      }
      const timer = dataRef.current.timer
      if (timer?.running && remainingSeconds(timer) === 0) completeTimer()
    }
    check()
    const interval = data.timer?.running ? setInterval(check, 500) : null
    document.addEventListener('visibilitychange',check)
    window.addEventListener('pageshow',check)
    window.addEventListener('focus',check)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange',check)
      window.removeEventListener('pageshow',check)
      window.removeEventListener('focus',check)
    }
  }, [data.timer?.running, data.timer?.id, completeTimer])

  function updateDay(date, updater) { return commit((previous) => changeDay(previous, date, updater)) }
  function setMeal(date, owner, meal, value) {
    if (space.cloud && owner !== 'me') return false
    return updateDay(date, (day) => ({ ...day, meals: { ...day.meals, [owner]: { ...day.meals[owner], [meal]: value } } }))
  }
  function addTask(date, task) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, tasks: [...day.study.tasks, { ...task, id: crypto.randomUUID(), done: false }] } }))
  }
  function toggleTask(date, id) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, tasks: day.study.tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task) } }))
  }
  function removeTask(date, id) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, tasks: day.study.tasks.filter((task) => task.id !== id) } }))
  }
  function setGoal(date, minutes, owner) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, ...(owner !== 'partner' ? { targetMin: minutes } : {}), ...(owner !== 'me' ? { partnerTargetMin: minutes } : {}) } }))
  }
  function setWeight(date, me, partner) {
    return commit((previous) => {
      const existing = previous.weight.find((record) => record.date === date)
      const entry = { date, me: me ?? existing?.me ?? null, partner: partner ?? existing?.partner ?? null }
      return { ...previous, weight: [...previous.weight.filter((record) => record.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date)) }
    })
  }
  function startTimer() {
    const current = dataRef.current
    if (current.pomodoroSettings.soundEnabled) {
      const Audio = window.AudioContext || window.webkitAudioContext
      try {
        if (Audio) { audioRef.current ||= new Audio(); audioRef.current.resume().catch(() => {}) }
      } catch { /* Keep the timer available without an audio device. */ }
    }
    return commit((previous) => {
      const timer = !previous.timer || previous.timer.status === 'completed' ? createTimer(previous.pomodoroSettings, previous.timer?.mode || 'focus', previous.timer?.taskId) : previous.timer
      return { ...previous, timer: { ...timer, running: true, status: 'running', endsAt: Date.now() + timer.remainingSec * 1000, recordDate: timer.status === 'idle' ? dateKey(new Date()) : timer.recordDate } }
    })
  }
  function pauseTimer() {
    if (dataRef.current.timer?.running && remainingSeconds(dataRef.current.timer) === 0) { completeTimer(); return true }
    return commit((previous) => ({ ...previous, timer: { ...previous.timer, remainingSec: remainingSeconds(previous.timer), running: false, endsAt: null, status: 'paused' } }))
  }
  function resetTimer(mode = dataRef.current.timer?.mode || 'focus') {
    return commit((previous) => ({ ...previous, timer: createTimer(previous.pomodoroSettings, mode, previous.timer?.taskId) }))
  }
  function linkTask(id) {
    return commit((previous) => ({ ...previous, timer: { ...(previous.timer || createTimer(previous.pomodoroSettings)), taskId: id } }))
  }
  function setPomodoroSettings(settings) {
    return commit((previous) => ({ ...previous, pomodoroSettings: settings, timer: ['running','paused'].includes(previous.timer?.status) ? { ...previous.timer, autoComplete: settings.autoComplete } : createTimer(settings, previous.timer?.mode || 'focus', previous.timer?.taskId) }))
  }
  function setBackground(background) {
    if(space.cloud) return commit(previous=>({...previous,pomodoroBg:background}))
    if (!isBackground(background)) return false
    const previousBackground = dataRef.current.pomodoroBg
    try {
      LocalAdapter.setItem(BACKGROUND_STORAGE_KEY, background)
      const saved = commit((previous) => ({ ...previous, pomodoroBg: background }))
      if (!saved) LocalAdapter.setItem(BACKGROUND_STORAGE_KEY, previousBackground)
      return saved
    } catch { setStorageError('背景图片未能保存，请选择更小的图片后重试。'); return false }
  }
  const cycle = periodView(data, space.people.me.gender, space.people.partner)
  const updatePeriod = (update) => cycle.editable && commit(previous => ({
    ...previous, [cycle.key]: update(previous[cycle.key]),
  }))
  async function startPeriod(date) {
    if(!cycle.editable) return {error:'当前仅可查看记录。'}
    if (dataRef.current[cycle.key].records.some((record) => !record.end)) return { error: '先记录这一次的结束日期，再开启新的记录吧。' }
    if (dataRef.current[cycle.key].records.some((record) => date >= record.start && date <= record.end)) return { error: '这一天已经有经期记录啦。' }
    const latest = [...dataRef.current[cycle.key].records].sort((a, b) => b.start.localeCompare(a.start))[0]
    if (latest && date <= latest.end) return { error: '新一轮开始日期应晚于上一轮结束日期。' }
    const ok = await updatePeriod(period => {
      const records = [...period.records, { id: crypto.randomUUID(), start: date, end: null }].sort((a, b) => a.start.localeCompare(b.start))
      return { ...period, records, lastStart: records.at(-1).start }
    })
    return { ok }
  }
  async function endPeriod(date) {
    if(!cycle.editable) return {error:'当前仅可查看记录。'}
    const current = dataRef.current[cycle.key].records.find((record) => !record.end && record.start <= date)
    if (!current) return { error: '这一天没有正在进行的记录，先标记开始日期吧。' }
    const ok = await updatePeriod(period => ({
      ...period, records: period.records.map(record => record.id === current.id ? { ...record, end: date } : record),
    }))
    return { ok }
  }
  const setPeriodSettings = (cycleDays, durationDays) => updatePeriod(period => ({ ...period, cycleDays, durationDays }))

  return <DailyContext.Provider value={{ data, cycle, getDay: (date) => getDay(data, date), storageError, notice, setMeal, addTask, toggleTask, removeTask, setGoal, setWeight, startTimer, pauseTimer, resetTimer, completeTimer, linkTask, setPomodoroSettings, setBackground, startPeriod, endPeriod, setPeriodSettings }}>{children}</DailyContext.Provider>
}

export const useDaily = () => useContext(DailyContext)
