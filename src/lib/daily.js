import { createEmptyDay, initialDailyRecords } from '../data/dailyMock.js'
import { dateKey, parseDate } from './diary.js'
import { taskProgress } from './planner.js'

export const DAILY_STORAGE_KEY = 'with-u.daily.v1'
export const BACKGROUND_STORAGE_KEY = 'pomodoro_bg'
export const MEALS = [{ id: 'breakfast', label: '早餐' }, { id: 'lunch', label: '午餐' }, { id: 'dinner', label: '晚餐' }]
export const TIMER_MODES = { focus: { label: '专注', field: 'focusMin' }, short: { label: '短休', field: 'shortBreakMin' }, long: { label: '长休', field: 'longBreakMin' } }
export const BG_PRESETS = [{ id: 'default', label: '粉白日常' }, { id: 'clouds', label: '治愈云朵' }, { id: 'forest', label: '森林来信' }, { id: 'night', label: '晚安星空' }]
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
  const totalSec = settings[TIMER_MODES[mode].field] * 60
  return { id: crypto.randomUUID(), mode, totalSec, remainingSec: totalSec, endsAt: null, running: false, status: 'idle', taskId, recordDate: dateKey(new Date(now)), autoComplete: settings.autoComplete }
}

export function remainingSeconds(timer, now = Date.now()) {
  return timer.running ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.remainingSec
}

export function finishTimer(state, now = Date.now(), early = false) {
  const timer = state.timer
  if (!timer || timer.status === 'completed' || state.creditedSessions.includes(timer.id)) return state
  if (!early && (!timer.running || remainingSeconds(timer, now) > 0)) return state
  const seconds = early ? timer.totalSec - remainingSeconds(timer, now) : timer.totalSec
  const minutes = Math.floor(seconds / 60)
  let next = state
  if (timer.mode === 'focus' && minutes > 0) {
    next = changeDay(state, timer.recordDate, day => {
      const study={ ...day.study, focusedMin:day.study.focusedMin+minutes, pomodoroCount:day.study.pomodoroCount+1 }
      const target=study.tasks.find(t=>t.id===timer.taskId && t.owner!=='partner' && !t.done && !t.deferred)
      if(target) {
        const {spent,left}=taskProgress(target,study)
        study.work={...study.work,[target.id]:spent+minutes}
        if(timer.autoComplete && !early && left>0 && left<=minutes && target.owner==='me')
          study.tasks=study.tasks.map(t=>t===target?{...t,done:true}:t)
      }
      return {...day,study}
    })
  }
  return { ...next, timer: { ...timer, remainingSec: 0, endsAt: null, running: false, status: 'completed' }, creditedSessions: [...state.creditedSessions, timer.id].slice(-200) }
}

export function weightInRange(state, date, range = 30) {
  const start = shiftDate(date, 1 - range)
  return state.weight.filter((record) => record.date >= start && record.date <= date).sort((a, b) => a.date.localeCompare(b.date))
}

export function periodSummary(period, date) {
  const latest = [...period.records].filter((record) => record.start <= date).sort((a, b) => b.start.localeCompare(a.start))[0]
  const active = latest && (!latest.end || latest.end >= date)
  const last = latest?.start || period.lastStart
  if (!last) return {active:false,day:0,nextStart:null,until:null}
  let nextStart = shiftDate(last, period.cycleDays)
  while (nextStart <= date) nextStart = shiftDate(nextStart, period.cycleDays)
  return { active: !!active, day: active ? daysBetween(latest.start, date) + 1 : 0, nextStart, until: daysBetween(date, nextStart) }
}

export function periodDayType(period, date, today = dateKey(new Date())) {
  if (period.records.some((record) => date >= record.start && date <= (record.end || today))) return 'recorded'
  const latestStart = period.lastStart
  if(!latestStart) return ''
  let predicted = shiftDate(latestStart, period.cycleDays)
  while (shiftDate(predicted, period.durationDays - 1) < date) predicted = shiftDate(predicted, period.cycleDays)
  return date >= predicted && date <= shiftDate(predicted, period.durationDays - 1) ? 'predicted' : ''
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
    const validPeriod = period && isDate(period.lastStart) && period.cycleDays >= 7 && period.cycleDays <= 90 && period.durationDays >= 1 && period.durationDays <= 20 && Array.isArray(period.records) && period.records.every((record) => record && typeof record.id === 'string' && isDate(record.start) && (record.end === null || isDate(record.end) && record.end >= record.start))
    const settings = value.pomodoroSettings
    const validSettings = settings && ['focusMin', 'shortBreakMin', 'longBreakMin'].every((key) => Number.isInteger(settings[key]) && settings[key] >= 1 && settings[key] <= 180) && typeof settings.autoComplete === 'boolean' && typeof settings.soundEnabled === 'boolean'
    const timer = value.timer
    const validTimer = timer === null || timer && typeof timer.id === 'string' && TIMER_MODES[timer.mode] && Number.isFinite(timer.totalSec) && timer.totalSec > 0 && Number.isFinite(timer.remainingSec) && timer.remainingSec >= 0 && timer.remainingSec <= timer.totalSec && typeof timer.running === 'boolean' && (!timer.running || Number.isFinite(timer.endsAt)) && isDate(timer.recordDate) && ['idle', 'running', 'paused', 'completed'].includes(timer.status)
    if (!validDays || !validWeight || !validPeriod || !validSettings || !validTimer || !Array.isArray(value.creditedSessions) || !value.creditedSessions.every((id) => typeof id === 'string')) return initialDailyRecords
    return { ...value, pomodoroBg: isBackground(background) ? background : isBackground(value.pomodoroBg) ? value.pomodoroBg : 'default' }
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
