import test from 'node:test'
import assert from 'node:assert/strict'
import { createFitnessMock } from '../src/data/fitnessMock.js'
import { summaryTags, trainingIds, validateContent, finishTraining, fitnessStats, fitnessSummary, fitnessWeeks, historyItems, restoreFitness, saveFitnessRecord, startTraining, trainingClock, updateTraining } from '../src/lib/fitness.js'

const reference = new Date(2026, 11, 16, 12)
const seed = () => createFitnessMock(reference)

test('fitness mock contains paired training and distinct special day types and restores correctly', () => {
  const data = seed()
  assert.deepEqual(restoreFitness(JSON.stringify(data)), data)
  assert.equal(data.records.filter((record) => record.date === '2026-12-16' && record.user === 'partner')[0].durationMin, 45)
  assert.deepEqual(new Set(data.specialDays.map((day) => day.type)), new Set(['休息日', '生理期', '饭局', '加班']))
})

test('each person can train independently and a second start does not reset the timestamp', () => {
  const now = reference.getTime()
  const mine = startTraining(seed(), 'me', { category: 'chest' }, now)
  assert.equal(startTraining(mine, 'me', { category: 'run' }, now + 5000), mine)
  const both = startTraining(mine, 'partner', { category: 'run' }, now + 5000)
  assert.equal(both.active.me.startTime, now)
  assert.equal(both.active.partner.startTime, now + 5000)
  assert.equal(startTraining(seed(), 'me', { category: 'rest' }, now).active.me, null)
})

test('refresh preserves active training; completion credits minutes once and keeps the other person running', () => {
  const now = reference.getTime()
  let data = startTraining(seed(), 'me', { category: 'chest' }, now)
  data = startTraining(data, 'partner', { category: 'run' }, now)
  const restored = restoreFitness(JSON.stringify(data))
  assert.equal(restored.active.me.startTime, now)
  const finished = finishTraining(restored, 'me', now + 125000)
  const record = finished.records.find((item) => item.id === restored.active.me.id)
  assert.equal(record.durationMin, 2)
  assert.equal(record.date, '2026-12-16')
  assert.equal(finished.active.me, null)
  assert.ok(finished.active.partner)
  assert.equal(finishTraining(finished, 'me', now + 130000), finished)
})

test('short training records a minimum minute and cross-midnight training belongs to its start date', () => {
  const now = new Date(2026, 11, 15, 23, 59, 50).getTime()
  const data = startTraining(seed(), 'me', { category: 'stretch' }, now)
  const result = finishTraining(data, 'me', now + 20000)
  const record = result.records.at(-1)
  assert.equal(record.durationMin, 1)
  assert.equal(record.date, '2026-12-15')
  assert.equal(trainingClock(125), '02:05')
})

test('editing active content preserves the original start and supports custom names and metrics', () => {
  const now = reference.getTime()
  const data = startTraining(seed(), 'me', { category: 'chest' }, now)
  const updated = updateTraining(data, 'me', { category: 'custom', customContent: '一起打网球', subTags: ['练习', '练习'], steps: 6000 })
  assert.equal(updated.active.me.startTime, now)
  assert.equal(updated.active.me.mainTag, '一起打网球')
  assert.deepEqual(updated.active.me.subTags, ['练习'])
  assert.equal(updated.active.me.steps, 6000)
})

test('manual edits update an existing record and special labels never add exercise minutes', () => {
  const data = seed()
  const edited = saveFitnessRecord(data, { ...data.records[0], durationMin: 60 })
  assert.equal(edited.records.length, data.records.length)
  assert.equal(edited.records.find((item) => item.id === data.records[0].id).durationMin, 60)
  const special = saveFitnessRecord(edited, { user: 'me', date: '2026-12-16', category: 'rest', note: '' })
  assert.equal(special.records.length, edited.records.length)
  assert.equal(fitnessSummary(special, '2026-12-16', 'me').specialDays[0].type, '休息日')
  const duplicate = saveFitnessRecord(special, { user: 'me', date: '2026-12-16', category: 'rest' })
  assert.equal(duplicate.specialDays.length, special.specialDays.length)
})

test('monthly stats sum both users but count each calendar day once; history respects date filters', () => {
  const empty = { ...seed(), records: [], specialDays: [] }
  const first = saveFitnessRecord(empty, { user: 'me', date: '2026-12-16', category: 'run', durationMin: 20 })
  const second = saveFitnessRecord(first, { user: 'partner', date: '2026-12-16', category: 'chest', durationMin: 30 })
  assert.deepEqual(fitnessStats(second, reference), { days: 1, count: 2, minutes: 50 })
  assert.deepEqual(fitnessStats(second, reference, 'me'), { days: 1, count: 1, minutes: 20 })
  assert.equal(historyItems(seed(), 'me', '2026-12-16').some((item) => item.date < '2026-12-10'), false)
  assert.ok(historyItems(seed(), 'me', '2026-12-16', false).length > historyItems(seed(), 'me', '2026-12-16').length)
})

test('calendar handles Monday/Sunday starts and four/six-week months; corrupt active data falls back safely', () => {
  assert.equal(fitnessWeeks(new Date(2026, 10, 1), 1).length, 6)
  assert.equal(fitnessWeeks(new Date(2026, 10, 1), 0).length, 5)
  assert.equal(fitnessWeeks(new Date(2027, 1, 1), 1).length, 4)
  const broken = { ...seed(), active: { me: { isTraining: true, startTime: 'invalid' }, partner: null } }
  assert.equal(restoreFitness(JSON.stringify(broken)).active.me, null)
  const badNote = startTraining(seed(), 'me', { category: 'run' }, reference.getTime())
  badNote.active.me.note = 42
  assert.equal(restoreFitness(JSON.stringify(badNote)).active.me, null)
  assert.equal(restoreFitness('{invalid').active.me, null)
})

test('old shoulder and leg names display once in the dashboard and calendar without rewriting records',()=>{
  const records = [
    {category:'shoulders', mainTag:'肩部训练', subTags:['肩部']},
    {category:'legs', mainTag:'臀腿训练', subTags:['臀腿']},
    {categories:['肩部训练','臀腿训练'], subTags:['肩部','臀腿训练']},
  ]
  for (const compact of [false,true]) {
    assert.deepEqual(summaryTags(records,compact).map(tag=>tag.label),['肩','臀腿'])
  }
  assert.deepEqual(trainingIds(records[2]),['shoulders','legs'])
  assert.equal(records[0].mainTag,'肩部训练')
})

test('legacy labels map on read and multiple categories only count as one session',()=>{
  const state=seed()
  const record={...state.records[0],mainTag:'胸+三头',subTags:['胸','三头']}
  state.records=[record,{...record,id:'two',category:'back',mainTag:'背+二头',subTags:['背','二头']}]
  const restored=restoreFitness(JSON.stringify(state))
  assert.deepEqual(summaryTags(restored.records).map(item=>item.label),['胸','手臂','背'])
  for (const label of ['二头','三头']) assert.deepEqual(trainingIds({category:label,mainTag:label}),['arms'])
  assert.deepEqual(trainingIds({category:'custom',customContent:'三头',mainTag:'三头'}),['arms'])
  assert.deepEqual(trainingIds({category:'custom',customContent:'背+二头',mainTag:'背+二头'}),['back','arms'])
  assert.deepEqual(summaryTags([{category:'chest',categories:['chest'],subTags:['三头','二头']}]).map(t=>t.label),['胸','手臂'])
  assert.equal(restored.records[0].mainTag,'胸+三头')
  assert.ok(validateContent({category:'run',categories:['run','rest']}))
  const combined={category:'chest',categories:['chest','arms','cardio']}
  const live=startTraining(restored,'me',combined,reference.getTime())
  const done=finishTraining(restoreFitness(JSON.stringify(live)),'me',reference.getTime()+120000)
  assert.deepEqual(done.records.at(-1).categories,combined.categories)
  assert.deepEqual(fitnessStats(done,reference),{days:2,count:3,minutes:92})
  assert.deepEqual(trainingIds(saveFitnessRecord(restored,record).records.at(-1)),['chest','arms'])
})
