import { initialQaQuestions } from '../data/qaMock.js'
import { dateKey, parseDate } from './diary.js'

export const QA_STORAGE_KEY = 'with-u.qa.v1'
export const ANSWER_MAX_LENGTH = 1000

export const QA_STATUS = {
  complete: '双方已回答',
  waiting: '等待另一份回答',
  empty: '还没开始回答',
  locked: '问题尚未解锁',
}

export function getQuestionStatus(question) {
  if (!question.unlocked) return 'locked'
  if (question.answers.me && question.answers.partner) return 'complete'
  if (question.answers.me || question.answers.partner) return 'waiting'
  return 'empty'
}

function isValidAnswer(answer) {
  return answer === null || !!(answer && typeof answer.text === 'string'
    && answer.text.trim().length > 0 && answer.text.length <= ANSWER_MAX_LENGTH
    && typeof answer.updatedAt === 'string' && Number.isFinite(Date.parse(answer.updatedAt)))
}

export function isValidQuestion(question) {
  return !!(question && Number.isInteger(question.id) && question.id > 0
    && typeof question.question === 'string' && question.question.trim().length > 0
    && /^\d{4}-\d{2}-\d{2}$/.test(question.date)
    && dateKey(parseDate(question.date)) === question.date
    && typeof question.unlocked === 'boolean' && question.answers
    && isValidAnswer(question.answers.me) && isValidAnswer(question.answers.partner))
}

export function restoreQuestions(serialized) {
  if (!serialized) return initialQaQuestions
  try {
    const saved = JSON.parse(serialized)
    if (!Array.isArray(saved) || !saved.every(isValidQuestion)
      || new Set(saved.map((question) => question.id)).size !== saved.length) return initialQaQuestions
    const savedById = new Map(saved.map((question) => [question.id, question]))
    // Keep the current question bank, and merge previously saved answers/locks.
    return initialQaQuestions.map((question) => {
      const previous = savedById.get(question.id)
      return previous ? { ...question, unlocked: previous.unlocked, answers: previous.answers } : question
    })
  } catch { return initialQaQuestions }
}

export function updateMyAnswer(questions, id, text, updatedAt = new Date().toISOString()) {
  const answer = typeof text === 'string' ? text.trim() : ''
  if (!answer || answer.length > ANSWER_MAX_LENGTH || !Number.isFinite(Date.parse(updatedAt))) return questions
  return questions.map((question) => question.id === id && question.unlocked
    ? { ...question, answers: { ...question.answers, me: { text: answer, updatedAt } } }
    : question)
}

export function formatAnswerTime(value) {
  const date = new Date(value)
  const pad = (number) => String(number).padStart(2, '0')
  return `${dateKey(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function unlockHint(date, now = new Date()) {
  const remaining = new Date(`${date}T00:00:00`).getTime() - now.getTime()
  if (remaining <= 0) return '这份小问答还未开放，先看看之前的问题吧。'
  const minutes = Math.ceil(remaining / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes % 1440 / 60)
  return `距离解锁还有 ${days ? `${days} 天 ` : ''}${hours} 小时 ${minutes % 60} 分钟`
}
