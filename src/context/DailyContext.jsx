import { ringTimer, showTimerNotification } from '../lib/timerReminders.js'
import { periodView } from '../lib/profile.js'
import { taskProgress } from '../lib/planner.js'
import { shiftDate, isDate } from '../lib/daily.js'
import { changePeriod } from '../lib/cycle.js'
import { validSleep } from '../lib/sleep.js'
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
          ? `这 ${minutes} 分钟的认真，已记进专注时长 ♡` : '这一小段专注已结束，不满 1 分钟不计入时长。'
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
  function saveSleep(night,row,expected) {
    const sleep=dataRef.current.sleep || {}
    const me={...sleep.me}
    const old=me[night]
    if (!isDate(night) || old?.bed!==expected?.bed || old?.wake!==expected?.wake) return false
    if (row) {
      if (!validSleep(row) || (row.wake??row.bed)>Date.now()) return false
      me[night]=row
    } else delete me[night]
    return commit(previous=>({...previous,sleep:{...sleep,me}}))
  }
  function setMeal(date, owner, meal, value) {
    if (space.cloud && owner !== 'me') return false
    return updateDay(date, (day) => ({ ...day, meals: { ...day.meals, [owner]: { ...day.meals[owner], [meal]: value } } }))
  }
  function addTask(date, task) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, rest:task.owner==='partner'?day.study.rest:false, tasks: [...day.study.tasks, { ...task, id: crypto.randomUUID(), done: false }] } }))
  }
  function editTask(date,id,patch) {
    return updateDay(date,day=>({...day,study:{...day.study,tasks:day.study.tasks.map(task=>
      task.id===id && !task.deferred && (!space.cloud || task.owner!=='partner') ? {...task,...patch}:task
    )}}))
  }
  function setRest(date,rest) {
    return updateDay(date,day=>({...day,study:{...day.study,rest}}))
  }
  function saveHours(date,hours,once) {
    return commit(prev=>({...prev,schedule:once?{...prev.schedule,exception:{date,hours}}:{usual:hours}}))
  }
  function moveTask(date,id) {
    const current=dataRef.current
    const study=getDay(current,date).study
    const task=study.tasks.find(t=>t.id===id && t.owner==='me' && !t.done)
    const tomorrow=shiftDate(date,1)
    if(!task || current.timer?.taskId===id && ['running','paused'].includes(current.timer.status)) return false
    const {left}=taskProgress(task,study)
    const nextDay=getDay(current,tomorrow).study
    const copyId=task.deferred || crypto.randomUUID()
    const copy=nextDay.tasks.find(t=>t.id===copyId)
    if(task.deferred && (!copy || copy.source!==id || copy.deferred || copy.done || copy.estimate || nextDay.work?.[copyId] || current.timer?.taskId===copyId)) return false
    if(!task.deferred && !left) return false
    const updated=changeDay(current,date,day=>({...day,study:{...study,tasks:study.tasks.map(t=>t===task?{...t,deferred:task.deferred?undefined:copyId}:t)}}))
    return commit(changeDay(updated,tomorrow,day=>({...day,study:{...nextDay,
      tasks:task.deferred ? nextDay.tasks.filter(t=>t!==copy) : [...nextDay.tasks,{
        id:copyId,source:id,title:task.title,kind:task.kind,priority:task.priority,continuous:task.continuous,
        durationMin:left,owner:'me',done:false
      }]
    }})))
  }
  function toggleTask(date, id) {
    const task=getDay(dataRef.current,date).study.tasks.find(t=>t.id===id)
    return task && editTask(date,id,{done:!task.done,workout:undefined})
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
  async function savePeriod(change) {
    if(!cycle.editable || change.action==='remove' && cycle.helping) return {error:'当前仅可查看记录。'}
    const result=changePeriod(dataRef.current[cycle.key],change)
    if(result.error) return result
    return {ok:await updatePeriod(()=>result.period)}
  }
  const startPeriod = start => savePeriod({action:'start',start,id:crypto.randomUUID()})
  function endPeriod(end) {
    const current=dataRef.current[cycle.key].records.find(r=>!r.end && r.start<=end)
    return current ? savePeriod({action:'edit',id:current.id,start:current.start,end}) : {error:'请先选择正在记录的经期。'}
  }
  function savePeriodNote(date,note) {
    if(cycle.helping || !cycle.editable || !isDate(date) || date>dateKey(new Date())) return false
    return updatePeriod(period=>{
      const notes={...period.notes}
      if(Object.values(note).some(Boolean)) notes[date]=note
      else delete notes[date]
      return {...period,notes}
    })
  }
  const setPeriodSettings = (cycleDays,durationDays,manual) => updatePeriod(period => ({...period,cycleDays,durationDays,manual}))

  return <DailyContext.Provider value={{ data, cycle, getDay: (date) => getDay(data, date), storageError, notice, saveSleep, setMeal, addTask, editTask, moveTask, setRest, saveHours, toggleTask, removeTask, setGoal, setWeight, startTimer, pauseTimer, resetTimer, completeTimer, linkTask, setPomodoroSettings, setBackground, startPeriod, endPeriod, savePeriod, savePeriodNote, setPeriodSettings }}>{children}</DailyContext.Provider>
}

export const useDaily = () => useContext(DailyContext)
