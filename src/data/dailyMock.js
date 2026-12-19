import { dateKey } from '../lib/diary.js'

function mealIllustration(type) {
  const drawings = {
    bread: '<ellipse cx="100" cy="116" rx="72" ry="39" fill="#f9f3e9" stroke="#cdbba4"/><path d="M48 113V72c-19-28 4-49 27-39 15-20 45-19 56 0 29-6 45 20 25 40v40Z" fill="#ca9a68" stroke="#a9774d" stroke-width="2"/><path d="M58 106V73c-12-20 3-31 20-25 13-16 33-15 45 0 20-4 32 12 19 27v31Z" fill="#f0d9a7"/><path d="m82 72 5-8m34 11 4-8m-22 27 4-7m-34 3 4-6" stroke="#dabd87" stroke-width="3" stroke-linecap="round"/><path d="M157 148q-19-13-13-26 12-6 23 7 11-14 22-4 5 13-20 29Z" fill="#dba29c"/>',
    noodles: '<ellipse cx="102" cy="97" rx="72" ry="35" fill="#fbf2df" stroke="#bdb39d" stroke-width="2"/><path d="M30 98q4 67 72 68 65-1 72-68" fill="#d9bcb3" stroke="#b89185" stroke-width="2"/><ellipse cx="102" cy="95" rx="59" ry="24" fill="#dabd84"/><path d="M54 92q11-15 28-1t30 0 32-2m-83 13q15-15 31 0t40-5m-62-16q20 17 39 0" fill="none" stroke="#f9e2a4" stroke-width="4"/><ellipse cx="135" cy="86" rx="18" ry="12" fill="#fbf7e8" transform="rotate(-25 135 86)"/><ellipse cx="135" cy="86" rx="9" ry="7" fill="#d8b37a"/><path d="m66 73 13-5-1 18-15-2m47-14 15-4-1 13-13 2" fill="#93a77c"/><path d="m127 47 55-24m-49 31 54-23" stroke="#a1825d" stroke-width="4" stroke-linecap="round"/>',
    coffee: '<ellipse cx="100" cy="139" rx="71" ry="25" fill="#f7efdf" stroke="#c7b59f"/><path d="M140 69q50-11 43 25-3 26-39 17" fill="none" stroke="#b5bca6" stroke-width="9"/><path d="M48 64h104l-8 61q-47 29-86-1Z" fill="#b8c0aa" stroke="#94a087" stroke-width="2"/><ellipse cx="100" cy="65" rx="52" ry="18" fill="#e9dbbd" stroke="#94a087" stroke-width="2"/><ellipse cx="100" cy="65" rx="43" ry="12" fill="#a78062"/><path d="M101 72c-21-7-25-17-13-17 6 0 9 5 13 9 5-13 20-12 19-6-1 6-12 11-19 14Z" fill="#ead8b7"/><path d="M80 30c-10-12 10-15 0-28m33 28c-10-12 10-15 0-28" fill="none" stroke="#c3b6a3" stroke-width="2" stroke-linecap="round"/>',
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 190"><rect width="200" height="190" fill="${type === 'noodles' ? '#e8e8d9' : type === 'coffee' ? '#eadbd0' : '#f0e4d2'}"/><path d="M0 18h200M0 181h200M18 0v190M182 0v190" stroke="#fff7e8" stroke-opacity=".4" stroke-width="2"/>${drawings[type]}</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const EMPTY_MEALS = { breakfast: null, lunch: null, dinner: null }
export const defaultPomodoroSettings = { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, focusPresets: [15, 25, 45], breakPresets: [5, 10, 15], countUpGoalMin: 0, autoComplete: false, soundEnabled: true, loopEnabled: false, notificationsEnabled: false }
export const emptyStudy = { tasks: [], targetMin: 180, partnerTargetMin: 180, focusedMin: 0, pomodoroCount: 0, partnerFocusedMin: 0 }

export function createEmptyDay() {
  return { meals: { me: { ...EMPTY_MEALS }, partner: { ...EMPTY_MEALS } }, study: { ...emptyStudy, tasks: [] } }
}

const meTrend = [80, 110, 90, 150, 120, 135, 150]
const partnerTrend = [100, 85, 140, 90, 120, 75, 108]
const days = Object.fromEntries(meTrend.map((minutes, index) => {
  const key = dateKey(new Date(2026, 11, 9 + index))
  const day = createEmptyDay()
  day.study.focusedMin = minutes
  day.study.partnerFocusedMin = partnerTrend[index]
  day.study.pomodoroCount = Math.floor(minutes / 25)
  return [key, day]
}))
days['2026-12-15'].meals = {
  me: { breakfast: mealIllustration('bread'), lunch: mealIllustration('noodles'), dinner: null },
  partner: { breakfast: mealIllustration('coffee'), lunch: null, dinner: null },
}
days['2026-12-15'].study.tasks = [
  { id: 'task-words', title: '背单词 50 个', durationMin: 30, done: false, owner: 'me' },
  { id: 'task-reading', title: '读完今天的 30 分钟', durationMin: 30, done: true, owner: 'me' },
  { id: 'task-code', title: '认真做两道算法题', durationMin: 60, done: false, owner: 'me' },
  { id: 'task-together', title: '一起读一小段喜欢的书', durationMin: 20, done: false, owner: 'shared' },
  { id: 'task-partner', title: '整理今天的学习笔记', durationMin: 40, done: true, owner: 'partner' },
]
days['2026-12-15'].study.pomodoroCount = 5

export const initialDailyRecords = {
  version: 1,
  days,
  weight: Array.from({ length: 30 }, (_, index) => ({
    date: dateKey(new Date(2026, 10, 16 + index)),
    me: Number((54.1 - index * .6 / 29 + Math.sin(index * .8) * .08 * (index === 29 ? 0 : 1)).toFixed(2)),
    partner: Number((68.8 - index * .6 / 29 + Math.sin(index * .6) * .1 * (index === 29 ? 0 : 1)).toFixed(2)),
  })),
  period: {
    lastStart: '2026-12-14', cycleDays: 28, durationDays: 7,
    records: [{ id: 'period-nov', start: '2026-11-16', end: '2026-11-20' }, { id: 'period-dec', start: '2026-12-14', end: null }],
  },
  pomodoroSettings: { ...defaultPomodoroSettings },
  pomodoroBg: 'default',
  timer: null,
  creditedSessions: [],
}
