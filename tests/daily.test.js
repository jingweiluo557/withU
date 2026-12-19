import test from 'node:test'
import assert from 'node:assert/strict'
import { initialDailyRecords } from '../src/data/dailyMock.js'
import { periodDayType, periodSummary } from '../src/lib/cycle.js'
import { changeDay, createTimer, finishTimer, getDay, normalizePresets, presetsFor, remainingSeconds, restoreDaily, shiftDate, studyTrend, weightInRange } from '../src/lib/daily.js'

const now = new Date('2026-12-15T10:00:00+08:00').getTime()
const settings = { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, autoComplete: true }
function running(mode = 'focus', minutes = 25, taskId = 'task-words') {
  const timer = createTimer({ ...settings, focusMin: minutes }, mode, taskId, now)
  return { ...timer, running: true, status: 'running', endsAt: now + timer.totalSec * 1000 }
}

test('sample data restores safely, has paired meals, a week of study and 30 weight records', () => {
  const restored = restoreDaily(JSON.stringify(initialDailyRecords))
  assert.notEqual(restored, initialDailyRecords)
  assert.equal(getDay(restored, '2026-12-15').study.focusedMin, 150)
  assert.ok(getDay(restored, '2026-12-15').meals.me.breakfast.startsWith('data:image/'))
  assert.equal(studyTrend(restored, '2026-12-15').length, 7)
  assert.equal(weightInRange(restored, '2026-12-15').length, 30)
  assert.equal(restoreDaily('not-json'), initialDailyRecords)
  assert.equal(restoreDaily(JSON.stringify({ ...initialDailyRecords, period: null })), initialDailyRecords)
})

test('day changes preserve other dates and local date arithmetic crosses months correctly', () => {
  const updated = changeDay(initialDailyRecords, '2026-12-16', (day) => ({ ...day, study: { ...day.study, focusedMin: 10 } }))
  assert.equal(getDay(updated, '2026-12-16').study.focusedMin, 10)
  assert.equal(getDay(updated, '2026-12-15').study.focusedMin, 150)
  assert.equal(getDay(initialDailyRecords, '2026-12-16').study.focusedMin, 0)
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01')
})

test('deadline-based countdown supports pause and refresh without resetting elapsed time', () => {
  const timer = running()
  assert.equal(remainingSeconds(timer, now + 90000), 1410)
  const paused = { ...timer, remainingSec: remainingSeconds(timer, now + 90000), running: false, endsAt: null, status: 'paused' }
  assert.equal(remainingSeconds(paused, now + 900000), 1410)
  const resumed = { ...paused, running: true, status: 'running', endsAt: now + 900000 + paused.remainingSec * 1000 }
  const restored = restoreDaily(JSON.stringify({ ...initialDailyRecords, timer: resumed }))
  assert.equal(remainingSeconds(restored.timer, now + 960000), 1350)
})

test('completed focus credits once, leaves unfinished work open and survives another settlement', () => {
  const state = { ...initialDailyRecords, timer: running() }
  const completed = finishTimer(state, now + 25 * 60000)
  assert.equal(getDay(completed, '2026-12-15').study.focusedMin, 175)
  assert.equal(getDay(completed, '2026-12-15').study.pomodoroCount, 6)
  assert.equal(getDay(completed, '2026-12-15').study.tasks.find((task) => task.id === 'task-words').done,false)
  assert.equal(getDay(completed,'2026-12-15').study.work['task-words'],25)
  assert.equal(finishTimer(completed, now + 26 * 60000), completed)
  assert.equal(getDay(state, '2026-12-15').study.focusedMin, 150)
})

test('early finish records whole minutes, skips sub-minute sessions and never auto-finishes tasks', () => {
  const state = { ...initialDailyRecords, timer: running() }
  const completed = finishTimer(state, now + 121000, true)
  assert.equal(getDay(completed, '2026-12-15').study.focusedMin, 152)
  assert.equal(getDay(completed, '2026-12-15').study.pomodoroCount, 6)
  assert.equal(getDay(completed, '2026-12-15').study.tasks.find((task) => task.id === 'task-words').done, false)
  const short = finishTimer(state, now + 20000, true)
  assert.equal(getDay(short, '2026-12-15').study.focusedMin, 150)
  assert.equal(getDay(short, '2026-12-15').study.pomodoroCount, 5)
})

test('break completion does not increase study duration or tomato count', () => {
  const state = { ...initialDailyRecords, timer: running('short') }
  const completed = finishTimer(state, now + 5 * 60000)
  assert.equal(getDay(completed, '2026-12-15').study.focusedMin, 150)
  assert.equal(getDay(completed, '2026-12-15').study.pomodoroCount, 5)
  assert.equal(completed.timer.status, 'completed')
})

test('period summary and prediction use recorded dates and the chosen cycle', () => {
  const period = initialDailyRecords.period
  const summary = periodSummary(period, '2026-12-15')
  assert.equal(summary.active, true)
  assert.equal(summary.day, 2)
  assert.equal(summary.nextStart, '2027-01-11')
  assert.equal(periodDayType(period, '2026-12-14', '2026-12-15'), 'recorded')
  assert.equal(periodDayType(period, '2027-01-11', '2026-12-15'), 'predicted')
  assert.equal(periodDayType(period, '2027-01-18', '2026-12-15'), '')
})

test('pomodoro presets default, restore old data and fall back without rejecting the record', () => {
  assert.deepEqual(initialDailyRecords.pomodoroSettings.focusPresets, [15,25,45])
  assert.deepEqual(initialDailyRecords.pomodoroSettings.breakPresets, [5,10,15])
  const old = { ...initialDailyRecords, pomodoroSettings: { focusMin:25, shortBreakMin:5, longBreakMin:15, autoComplete:false, soundEnabled:true } }
  const restored = restoreDaily(JSON.stringify(old))
  assert.equal(restored.pomodoroSettings.focusMin, 25)
  assert.deepEqual(restored.pomodoroSettings.focusPresets, [15,25,45])
  assert.deepEqual(restored.pomodoroSettings.breakPresets, [5,10,15])
  const broken = { ...initialDailyRecords, pomodoroSettings: { ...old.pomodoroSettings, focusPresets:[45,15,'x'], breakPresets:[10] } }
  const fixed = restoreDaily(JSON.stringify(broken))
  assert.deepEqual(fixed.pomodoroSettings.focusPresets, [15,25,45])
  assert.deepEqual(fixed.pomodoroSettings.breakPresets, [5,10,15])
  assert.equal(fixed.pomodoroSettings.shortBreakMin, 5)
})

test('presetsFor returns a sorted copy and createTimer uses the chosen length', () => {
  const custom = { ...settings, focusPresets:[45,15,25], breakPresets:[15,5,10] }
  assert.deepEqual(presetsFor(custom,'focusMin'), [15,25,45])
  assert.deepEqual(presetsFor(custom,'shortBreakMin'), [5,10,15])
  assert.deepEqual(presetsFor(custom,'longBreakMin'), [])
  assert.deepEqual(normalizePresets([1,181,3],[1,2,3]), [1,2,3])
  assert.equal(createTimer({ ...settings, focusMin:45 },'focus','',now).totalSec, 45*60)
  assert.equal(createTimer({ ...settings, shortBreakMin:10 },'short','',now).totalSec, 10*60)
})
