import { createEmptyDay, initialDailyRecords } from '../data/dailyMock.js'
import { dateKey, parseDate } from './diary.js'
import { timerRanges, withFocus, unionMs } from './focus.js'

export const DAILY_STORAGE_KEY = 'with-u.daily.v1'
export const BACKGROUND_STORAGE_KEY = 'pomodoro_bg'
export const MEALS = [{ id: 'breakfast', label: '早餐' }, { id: 'lunch', label: '午餐' }, { id: 'dinner', label: '晚餐' }]
export const TIMER_MODES = { focus: { label: '专注', field: 'focusMin' }, short: { label: '休息', field: 'shortBreakMin' }, long: { label: '休息', field: 'longBreakMin' } }
export const BG_PRESETS = [{ id: 'default', label: '粉白日常' }, { id: 'clouds', label: '治愈云朵' }, { id: 'forest', label: '森林来信' }, { id: 'night', label: '晚安星空' }]
export const DEFAULT_FOCUS_PRESETS = [15,25,45]
export const DEFAULT_BREAK_PRESETS = [5,10,15]
export const PRESET_KEYS = { focusMin:'focusPresets', shortBreakMin:'breakPresets' }
// Old records may lack the preset arrays; fall back without rejecting the whole record.
export function normalizePresets(value, fallback) {
  return Array.isArray(value) && value.length===3 && value.every(n=>Number.isInteger(n) && n>=1 && n<=180)
    ? [...value].sort((a,b)=>a-b) : [...fallback]
}
export function presetsFor(settings, field) {
  const key=PRESET_KEYS[field]
  return key ? normalizePresets(settings?.[key], field==='focusMin'?DEFAULT_FOCUS_PRESETS:DEFAULT_BREAK_PRESETS) : []
}
export const getDay = (state, date) => state.days[date] || createEmptyDay()
export const shiftDate = (key, amount) => { const date = parseDate(key); date.setDate(date.getDate() + amount); return dateKey(date) }
export const daysBetween = (start, end) => Math.round((parseDate(end) - parseDate(start)) / 86400000)
export const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && dateKey(parseDate(value)) === value
export const isImage = (value) => typeof value === 'string' && /^data:image\/(jpeg|png|webp|gif|svg\+xml)[;,]/.test(value)
export const isBackground = (value) => BG_PRESETS.some((preset) => preset.id === value) || isImage(value)
export const formatMinutes = (minutes) => minutes < 60 ? `${minutes}min` : `${Number((minutes / 60).toFixed(1))}h`
export const progressPercent = (minutes, target) => Math.min(100, Math.round(minutes / Math.max(1, target) * 100))

export function changeDay(state, date, update) {
  return { ...state, days: { ...state.days, [date]: update(getDay(state, date)) } }
}

export function studyTrend(state, date) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(date, index - 6)
    const study = getDay(state, day).study
    return { date: day, meMin: study.focusedMin, partnerMin: study.partnerFocusedMin }
  })
}

export function createTimer(settings, mode = 'focus', taskId = '', now = Date.now()) {
  if (mode === 'up') {
    const goal = (settings.countUpGoalMin || 0) * 60
    return { ...createTimer(settings, 'focus', taskId, now), countUp: true, elapsedMs: 0,
      startedAt: null, totalSec: goal, remainingSec: goal }
  }
  const totalSec = settings[TIMER_MODES[mode].field] * 60
  return { id: crypto.randomUUID(), mode, totalSec, remainingSec: totalSec, endsAt: null, running: false, status: 'idle', taskId, recordDate: dateKey(new Date(now)), autoComplete: settings.autoComplete }
}

export const timerClock = seconds => [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')

export function remainingSeconds(timer, now = Date.now()) {
  if (timer.countUp) return Math.max(0, timer.totalSec - elapsedSeconds(timer, now))
  return timer.running ? Math.min(timer.totalSec, Math.max(0, Math.ceil((timer.endsAt - now) / 1000))) : timer.remainingSec
}

export const timerKind = timer => timer?.countUp ? 'up' : timer?.mode==='long' ? 'short' : timer?.mode || 'focus'
const stopwatchMs = (timer, now) => timer.elapsedMs + (timer.running ? Math.max(0, now - timer.startedAt) : 0)
export function elapsedSeconds(timer, now = Date.now()) {
  return timer.countUp ? Math.floor(stopwatchMs(timer, now) / 1000) : timer.totalSec - remainingSeconds(timer, now)
}
export const timerSeconds = (timer, now) => timer.countUp ? elapsedSeconds(timer, now) : remainingSeconds(timer, now)
export const timerDue = (timer, now = Date.now()) => timer?.running && Number.isFinite(timer.endsAt) && timer.endsAt <= now

// Anchor each run at the last resume. No ticks are persisted, including in background tabs.
export function resumeTimer(timer, now = Date.now()) {
  const left = timer.countUp ? timer.totalSec * 1000 - timer.elapsedMs : timer.remainingMs ?? timer.remainingSec * 1000
  return { ...timer, running:true, status:'running', startedAt:now, endsAt:timer.countUp && left<=0 ? null : now + Math.max(0,left),
    recordDate:timer.status === 'idle' ? dateKey(new Date(now)) : timer.recordDate }
}

export function pausedTimer(timer, now = Date.now()) {
  return { ...timer, ranges:timerRanges(timer,now), remainingSec:remainingSeconds(timer, now), running:false, status:'paused', endsAt:null, startedAt:null,
    ...(timer.countUp ? { elapsedMs:stopwatchMs(timer, now) } : { remainingMs:Math.max(0, timer.endsAt - now) }) }
}

export function finishTimer(state, now = Date.now(), early = false) {
  const timer = state.timer
  if (!timer || timer.status === 'completed' || state.creditedSessions.includes(timer.id)) return state
  if (!early && (timer.countUp || !timerDue(timer, now))) return state
  const seconds = elapsedSeconds(timer, now)
  const minutes = Math.floor(seconds / 60)
  let next = state
  if (timer.mode === 'focus' && minutes > 0) {
    const ranges=timerRanges(timer,now)
    // A timer already running before this release may have paused without a range.
    const unknown=Math.max(0,minutes-Math.floor(unionMs(ranges)/60000))
    next=withFocus(state,'me','timer/'+timer.id,ranges,timer.recordDate,unknown)
    next=changeDay(next,timer.recordDate,day=>{
      const study={...day.study,pomodoroCount:day.study.pomodoroCount+1}
      const target=study.tasks.find(t=>t.id===timer.taskId && t.owner!=='partner' && !t.deferred && !t.workout && t.kind!=='fitness')
      if(target) study.work={...study.work,[target.id]:(study.work?.[target.id]||0)+minutes}
      return {...day,study}
    })
  }
  return { ...next, timer: { ...pausedTimer(timer, now), remainingSec: 0, status: 'completed', finishedAt: now }, creditedSessions: [...state.creditedSessions, timer.id].slice(-200) }
}

export function weightInRange(state, date, range = 30) {
  const start = shiftDate(date, 1 - range)
  return state.weight.filter((record) => record.date >= start && record.date <= date).sort((a, b) => a.date.localeCompare(b.date))
}

function validStudy(study) {
  return study && ['targetMin', 'partnerTargetMin'].every((key) => Number.isFinite(study[key]) && study[key] > 0)
    && ['focusedMin', 'partnerFocusedMin', 'pomodoroCount'].every((key) => Number.isFinite(study[key]) && study[key] >= 0)
    && Array.isArray(study.tasks) && study.tasks.every((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && task.title.length <= 100 && Number.isFinite(task.durationMin) && task.durationMin > 0 && typeof task.done === 'boolean' && ['me', 'partner', 'shared'].includes(task.owner))
}

// Photo-only records originally used a single string. Keep those readable without rewriting them.
export function mealParts(value) {
  if (typeof value === 'string') return {path:value, text:''}
  return {path:typeof value?.path === 'string' ? value.path : null,
    text:typeof value?.text === 'string' ? value.text : ''}
}

function validMeal(value) {
  return value === null || isImage(value) || (typeof value?.text === 'string' &&
    value.text.length <= 300 && !!value.text.trim() && (value.path == null || isImage(value.path)))
}

export function restoreDaily(serialized, background) {
  try {
    if (!serialized) return initialDailyRecords
    const value = JSON.parse(serialized)
    const validDays = value.days && Object.entries(value.days).every(([date, day]) => isDate(date) && validStudy(day.study)
      && ['me', 'partner'].every((owner) => day.meals?.[owner] && MEALS.every(({ id }) => validMeal(day.meals[owner][id]))))
    const validWeight = Array.isArray(value.weight) && value.weight.every((record) => isDate(record.date) && ['me', 'partner'].every((key) => record[key] === null || Number.isFinite(record[key]) && record[key] > 0 && record[key] <= 500))
    const period = value.period
    const validPeriod = period && (period.lastStart===null || isDate(period.lastStart)) && period.cycleDays >= 7 && period.cycleDays <= 90 && period.durationDays >= 1 && period.durationDays <= 20 && Array.isArray(period.records) && period.records.every((record) => record && typeof record.id === 'string' && isDate(record.start) && (record.end === null || isDate(record.end) && record.end >= record.start))
    const settings = value.pomodoroSettings
    const validSettings = settings && ['focusMin', 'shortBreakMin', 'longBreakMin'].every((key) => Number.isInteger(settings[key]) && settings[key] >= 1 && settings[key] <= 180) && typeof settings.autoComplete === 'boolean' && typeof settings.soundEnabled === 'boolean'
    const timer = value.timer
    const validTimer = timer === null || timer && typeof timer.id === 'string' && TIMER_MODES[timer.mode]
      && Number.isFinite(timer.totalSec) && Number.isFinite(timer.remainingSec) && timer.remainingSec >= 0 && timer.remainingSec <= timer.totalSec
      && typeof timer.running === 'boolean' && isDate(timer.recordDate) && ['idle', 'running', 'paused', 'completed'].includes(timer.status)
      && (timer.countUp
        ? timer.mode==='focus' && Number.isFinite(timer.elapsedMs) && timer.elapsedMs>=0 && (!timer.running || Number.isFinite(timer.startedAt))
        : timer.totalSec > 0 && (!timer.running || Number.isFinite(timer.endsAt)))
    if (!validDays || !validWeight || !validPeriod || !validSettings || !validTimer || !Array.isArray(value.creditedSessions) || !value.creditedSessions.every((id) => typeof id === 'string')) return initialDailyRecords
    return { ...value,
      pomodoroSettings: { ...value.pomodoroSettings,
        focusPresets: normalizePresets(value.pomodoroSettings.focusPresets, DEFAULT_FOCUS_PRESETS),
        breakPresets: normalizePresets(value.pomodoroSettings.breakPresets, DEFAULT_BREAK_PRESETS) },
      pomodoroBg: isBackground(background) ? background : isBackground(value.pomodoroBg) ? value.pomodoroBg : 'default' }
  } catch { return initialDailyRecords }
}

export async function readImage(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) throw new Error('请选择 JPG、PNG、WebP 或 GIF 图片。')
  if (file.size > 1.5 * 1024 * 1024) throw new Error('选一张小于 1.5MB 的图片吧，给日常留一点空间。')
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('图片没有读成功，再试一次吧。'))
    reader.readAsDataURL(file)
  })
}
