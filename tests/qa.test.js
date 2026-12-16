import test from 'node:test'
import assert from 'node:assert/strict'
import { initialQaQuestions } from '../src/data/qaMock.js'
import { ANSWER_MAX_LENGTH, getQuestionStatus, isValidQuestion, restoreQuestions, unlockHint, updateMyAnswer } from '../src/lib/qa.js'

test('question bank has 30 unique, complete questions and the requested latest answer', () => {
  assert.equal(initialQaQuestions.length, 30)
  assert.equal(new Set(initialQaQuestions.map((q) => q.id)).size, 30)
  assert.ok(initialQaQuestions.every(isValidQuestion))
  assert.ok(initialQaQuestions.every((q) => !q.question.endsWith('...')))
  const latest = initialQaQuestions.find((q) => q.id === 30)
  assert.equal(latest.date, '2026-12-15')
  assert.equal(latest.answers.me.text, '脖子上～')
  assert.equal(latest.answers.partner, null)
  assert.equal(latest.answers.me.updatedAt, '2026-12-15T15:35:49+08:00')
})

test('status distinguishes completed, waiting, empty and locked questions', () => {
  assert.equal(getQuestionStatus(initialQaQuestions[29]), 'waiting')
  assert.ok(initialQaQuestions.slice(20, 29).every((q) => getQuestionStatus(q) === 'complete'))
  assert.equal(getQuestionStatus(initialQaQuestions[0]), 'empty')
  assert.equal(getQuestionStatus({ ...initialQaQuestions[29], unlocked: false }), 'locked')
})

test('editing an answer updates only me and preserves partner, question and original data', () => {
  const timestamp = '2026-12-16T08:01:02+08:00'
  const updated = updateMyAnswer(initialQaQuestions, 29, '  有一只猫的小书店。  ', timestamp)
  assert.equal(updated[28].answers.me.text, '有一只猫的小书店。')
  assert.equal(updated[28].answers.me.updatedAt, timestamp)
  assert.deepEqual(updated[28].answers.partner, initialQaQuestions[28].answers.partner)
  assert.equal(updated[28].question, initialQaQuestions[28].question)
  assert.notEqual(initialQaQuestions[28].answers.me.text, updated[28].answers.me.text)
  assert.equal(updated[29], initialQaQuestions[29])
})

test('locked questions cannot be answered and blank or oversized answers are rejected', () => {
  const locked = initialQaQuestions.map((q) => q.id === 30 ? { ...q, unlocked: false } : q)
  assert.deepEqual(updateMyAnswer(locked, 30, 'should not save'), locked)
  assert.equal(updateMyAnswer(initialQaQuestions, 30, '   '), initialQaQuestions)
  assert.equal(updateMyAnswer(initialQaQuestions, 30, 'a'.repeat(ANSWER_MAX_LENGTH + 1)), initialQaQuestions)
})

test('storage restores answers, merges missing questions and falls back safely on corrupt data', () => {
  const updated = updateMyAnswer(initialQaQuestions, 30, '保存的小回答')
  assert.equal(restoreQuestions(JSON.stringify(updated))[29].answers.me.text, '保存的小回答')
  assert.equal(restoreQuestions(JSON.stringify(updated.slice(20))).length, 30)
  assert.equal(restoreQuestions('invalid-json'), initialQaQuestions)
  assert.equal(restoreQuestions(JSON.stringify([{ ...updated[0], answers: null }])), initialQaQuestions)
  assert.equal(restoreQuestions(JSON.stringify([updated[0], updated[0]])), initialQaQuestions)
})

test('unlock hint computes a future countdown and handles a locked date in the past', () => {
  assert.match(unlockHint('2026-12-16', new Date('2026-12-15T12:00:00')), /12 小时 0 分钟/)
  assert.match(unlockHint('2026-12-15', new Date('2026-12-16T12:00:00')), /还未开放/)
})
