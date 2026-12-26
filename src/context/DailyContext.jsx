import { useTimerAlerts } from '../hooks/useTimerAlerts.js'
import { periodView } from '../lib/profile.js'
import { taskProgress } from '../lib/planner.js'
import { shiftDate, isDate } from '../lib/daily.js'
import { editMeals } from '../lib/meals.js'
import { changePeriod } from '../lib/cycle.js'
import { ordered } from '../lib/focus.js'
import { changesFor, mutation } from '../adapters/model.js'
import { canSaveSleep, clockText } from '../lib/sleep.js'
import { LocalAdapter } from '../adapters/LocalAdapter.js'
import { useSpace } from './SpaceContext.jsx'
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { initialDailyRecords } from '../data/dailyMock.js'
import { dateKey } from '../lib/diary.js'
import { BACKGROUND_STORAGE_KEY, DAILY_STORAGE_KEY, changeDay, createTimer, finishTimer, getDay, isBackground, elapsedSeconds, pausedTimer, resumeTimer, timerDue, timerKind, restoreDaily } from '../lib/daily.js'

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
    const now = Date.now()
    const next = finishTimer(current, now, early)
    if(next === current) return false
    const {timer} = current
    // If a background tab settled before cron polled, leave its deadline deliverable.
    if (!early && document.hidden) next.timer.notificationAt = timer.endsAt
    const minutes = Math.floor(elapsedSeconds(timer, now) / 60)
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

  const alerts = useTimerAlerts(space.uid, dataRef, completeTimer, notice, setNotice)
  const timerSettings = { ...data.pomodoroSettings, ...alerts.bell }

  function updateDay(date, updater) { return commit((previous) => changeDay(previous, date, updater)) }
  function saveSleep(night,row,expected,notice) {
    const sleep=dataRef.current.sleep || {}
    const me={...sleep.me}
    if(!canSaveSleep(me,night,row,expected))return false
    if(row)me[night]=row
    else delete me[night]
    const next={...dataRef.current,sleep:{...sleep,me}}
    if(!notice || !space.cloud || !space.people.partner.user_id)return commit(next)
    // Only a live punch (or its undo) writes a message. The same versioned
    // transaction prevents a failed punch from leaving a phantom greeting.
    const changes=changesFor(space,'daily',next)
    if(!changes.length)return false
    if(notice.undo){
      if(space.rows.notifications.some(r=>r.id===notice.id && r.user_id===space.uid))
        changes.push(mutation(space,'notifications',notice.id,null))
    }else{
      const wake=notice.action==='wake'
      const message=wake?'早安，我起床啦':'晚安，我去休息啦'
      changes.push(mutation(space,'notifications',notice.id,{
        kind:wake?'morning':'night',message,stamp:clockText(wake?row.wake:row.bed),sentAt:wake?row.wake:row.bed
      }))
    }
    return space.commit(changes)
  }
  function setAvatarStatus(kind,until=null){
    return commit(prev=>({...prev,avatarStatus:kind,avatarUntil:until}))
  }
  function voteGarden(id,agree){
    return commit(prev=>{
      if(prev.gardenVotes?.[id] && prev.partnerVotes?.[id])return prev
      const gardenVotes={...prev.gardenVotes}
      if(agree)gardenVotes[id]=Date.now()
      else delete gardenVotes[id]
      return {...prev,gardenVotes}
    })
  }
  function setMeal(date, owner, meal, value) {
    if (space.cloud && owner !== 'me') return false
    return updateDay(date, (day) => ({ ...day, meals: { ...day.meals, [owner]: { ...day.meals[owner], [meal]: value } } }))
  }
  function saveDiet(date, edit) {
    if (edit.kind === 'review' && space.cloud && !space.people[edit.target]?.user_id) return false
    return updateDay(date, day => ({ ...day, meals: editMeals(day.meals, edit) }))
  }
  function addTask(date, task) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, rest:task.owner==='partner'?day.study.rest:false, tasks: [...day.study.tasks, { ...task, id: crypto.randomUUID(), done: false }] } }))
  }
  function editTask(date,id,patch) {
    if(patch.workout){
      const current=dataRef.current
      const {tasks}=getDay(current,date).study
      const target=tasks.find(t=>t.id===id)
      if(target?.kind!=='fitness' || target.owner!=='me' || target.workout || target.done || target.deferred ||
        tasks.some(t=>t.workout===patch.workout && t.owner==='me') ||
        (current.timer?.taskId===id && ['running','paused'].includes(current.timer.status))) return false
    }
    return updateDay(date,day=>({...day,study:{...day.study,tasks:day.study.tasks.map(task=>
      task.id===id && !task.deferred && (!space.cloud || task.owner!=='partner') ? {...task,...patch}:task
    )}}))
  }
  function sortTasks(date,ids) {
    return updateDay(date,day=>({...day,study:{...day.study,order:ids}}))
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
    const {left}=taskProgress({...task,deferred:undefined},study)
    const nextDay=getDay(current,tomorrow).study
    const copyId=task.deferred || crypto.randomUUID()
    const copy=nextDay.tasks.find(t=>t.id===copyId)
    if(task.deferred && (!copy || copy.source!==id || copy.deferred || copy.done || copy.estimate || nextDay.work?.[copyId] || current.timer?.taskId===copyId)) return false
    // Undo must not discard changes made to tomorrow's copy in the task editor.
    if(copy && (copy.title!==task.title || copy.durationMin!==left ||
      !!copy.priority!==!!task.priority || !!copy.continuous!==!!task.continuous)) return false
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
    return task && editTask(date,id,{done:!task.done,completedAt:task.done?undefined:Date.now()})
  }
  function removeTask(date, id) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, tasks: day.study.tasks.filter((task) => task.id !== id) } }))
  }
  function setGoal(date, minutes, owner) {
    return updateDay(date, (day) => ({ ...day, study: { ...day.study, ...(owner !== 'partner' ? { targetMin: minutes } : {}), ...(owner !== 'me' ? { partnerTargetMin: minutes } : {}) } }))
  }
  function removeWeight(date,expected){
    const current=dataRef.current
    const r=current.weight.find(w=>w.date===date)
    if(!r||r.me==null||r.me!==expected)return false
    return commit({...current,weight:current.weight.flatMap(w=>w!==r?[w]:w.partner==null?[]:[{...w,me:null}])})
  }
  function setWeight(date, me, partner) {
    return commit((previous) => {
      const existing = previous.weight.find((record) => record.date === date)
      const entry = { date, me: me ?? existing?.me ?? null, partner: partner ?? existing?.partner ?? null }
      return { ...previous, weight: [...previous.weight.filter((record) => record.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date)) }
    })
  }
  function startTimer() {
    if (dataRef.current.timer?.running) return false
    alerts.unlockSound()
    alerts.dismiss()
    return commit(previous => {
      const old = previous.timer
      let timer = !old || old.status === 'completed'
        ? createTimer(previous.pomodoroSettings, timerKind(old), old?.taskId) : old
      if(timer.status==='idle' && timer.taskId && !getDay(previous,dateKey(new Date())).study.tasks.some(t=>
        t.id===timer.taskId && !t.done && !t.deferred && t.owner!=='partner' && !t.workout && t.kind!=='fitness'))timer={...timer,taskId:''}
      return { ...previous, timer: resumeTimer(timer) }
    })
  }
  function pauseTimer() {
    const timer = dataRef.current.timer
    if (!timer?.running) return false
    const now=Date.now()
    if (!timer.countUp && timerDue(timer,now)) return completeTimer()
    return commit(previous => ({ ...previous, timer: pausedTimer(timer,now) }))
  }
  function resetTimer(mode = timerKind(dataRef.current.timer)) {
    alerts.dismiss()
    return commit(previous => ({ ...previous, timer: createTimer(previous.pomodoroSettings, mode, previous.timer?.taskId) }))
  }
  function linkTask(id) {
    return commit(previous => {
      const timer=previous.timer
      if (timer?.running || timer?.status==='paused' || timer?.taskId===id) return previous
      return {...previous,timer:createTimer(previous.pomodoroSettings,timerKind(timer),id)}
    })
  }
  async function setPomodoroSettings(settings) {
    if (settings.soundEnabled) alerts.unlockSound()
    const saved = await commit(previous => ({ ...previous, pomodoroSettings:settings,
      timer: ['running','paused'].includes(previous.timer?.status)
        ? { ...previous.timer, autoComplete:settings.autoComplete }
        : createTimer(settings, timerKind(previous.timer), previous.timer?.taskId) }))
    if (saved) alerts.rememberBell(settings)
    return saved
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

  return <DailyContext.Provider value={{ data, cycle, voteGarden, setAvatarStatus, sortTasks, commitLocal:commit, getDay: date => {
    const day=getDay(data,date), s=day.study
    if(!s.order && !s.partnerOrder)return day
    const tasks=ordered(s.tasks.filter(t=>t.owner!=='partner'),s.order)
      .concat(ordered(s.tasks.filter(t=>t.owner==='partner'),s.partnerOrder))
    return {...day,study:{...s,tasks}}
  }, storageError, notice, dismissNotice:alerts.dismiss, previewBell:alerts.previewBell, timerSettings, saveSleep, setMeal, saveDiet, addTask, editTask, moveTask, setRest, saveHours, toggleTask, removeTask, setGoal, setWeight, removeWeight, startTimer, pauseTimer, resetTimer, completeTimer, linkTask, setPomodoroSettings, setBackground, startPeriod, endPeriod, savePeriod, savePeriodNote, setPeriodSettings }}>{children}</DailyContext.Provider>
}

export const useDaily = () => useContext(DailyContext)
