import test from 'node:test'
import assert from 'node:assert/strict'
import { dateKey, monthDays, filterEntries, initialEntries, isValidEntry, upsertEntry, moodCatFor } from '../src/lib/diary.js'

test('mood cats follow the author profile, regardless of room role or viewer', () => {
  const owner = { gender: 'male', color: 'cream' }
  const guest = { gender: 'female', color: 'ginger' }
  const fromOwner = { me: owner, partner: guest }
  const fromGuest = { me: guest, partner: owner }
  assert.equal(moodCatFor(fromOwner), 'ginger')
  assert.equal(moodCatFor(fromGuest, 'partner'), 'ginger')
  assert.equal(moodCatFor(fromGuest), 'cream')
  assert.equal(moodCatFor(fromOwner, 'partner'), 'cream')
  assert.equal(moodCatFor({ me: owner, partner: { gender: 'male' } }, 'partner'), 'ginger')
})

test('demo and older profiles fall back consistently when gender is missing', () => {
  const old = { color: 'ginger' }
  const known = { gender: 'male' }
  assert.equal(moodCatFor({ me: known, partner: old }, 'partner'), 'cream')
  assert.equal(moodCatFor({ me: old, partner: known }), 'cream')
  assert.equal(moodCatFor({ me: old, partner: { color: 'cream' } }), 'ginger')
})

test('December 2026 starts on Tuesday, uses Monday-first columns and ends on Thursday', () => {
  const days = monthDays(new Date(2026, 11, 1))
  assert.equal(days.length, 35)
  assert.equal(days[0], null)
  assert.equal(days[1], '2026-12-01')
  assert.equal(days[31], '2026-12-31')
})
test('calendar handles leap years and local dates without UTC shifting', () => {
  const days = monthDays(new Date(2028, 1, 1))
  assert.equal(days.filter(Boolean).length, 29)
  assert.equal(dateKey(new Date(2026, 11, 5, 0, 1)), '2026-12-05')
})
test('filters combine author, month and selected day and sort newest first', () => {
  const month = new Date(2026, 11, 1)
  assert.equal(filterEntries(initialEntries, month).length, 10)
  assert.equal(filterEntries(initialEntries, month, 'me').length, 5)
  assert.equal(filterEntries(initialEntries, month, 'partner', '2026-12-05').length, 1)
  assert.equal(filterEntries(initialEntries, new Date(2027, 0, 1)).length, 0)
  assert.equal(filterEntries(initialEntries, month)[0].date, '2026-12-05')
})
test('editing one own entry preserves comments and never overwrites partner entries', () => {
  const existing = initialEntries.map((e) => e.id === 'seed-9' ? { ...e, comments: [{ id: 'comment', author: 'me', text: '好喜欢！' }] } : e)
  const updated = upsertEntry(existing, { id: 'new-id', date: '2026-12-05', mood: 'calm', text: '修改的小记' })
  assert.equal(updated.length, existing.length)
  assert.equal(updated.find((e) => e.id === 'seed-9').comments[0].text, '好喜欢！')
  assert.equal(updated.find((e) => e.id === 'seed-9').mood, 'calm')
  assert.deepEqual(updated.find((e) => e.id === 'seed-10'), existing.find((e) => e.id === 'seed-10'))
  const inserted = upsertEntry(updated, { id: 'new', date: '2026-12-15', mood: 'happy', text: '新日记' })
  assert.equal(inserted.length, existing.length + 1)
})
test('stored data validation rejects corrupted records', () => {
  assert.ok(initialEntries.every(isValidEntry))
  assert.equal(isValidEntry({ ...initialEntries[0], mood: 'unknown' }), false)
  assert.equal(isValidEntry({ ...initialEntries[0], date: '2026-02-31' }), false)
  assert.equal(isValidEntry({ ...initialEntries[0], comments: [{}] }), false)
})
