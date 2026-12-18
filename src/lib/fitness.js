import { dateKey, parseDate } from './diary.js'
import { isDate } from './daily.js'
import { createFitnessMock, FITNESS_OPTIONS, FITNESS_SPECIAL_IDS } from '../data/fitnessMock.js'

export const FITNESS_STORAGE_KEY = 'with-u.fitness.v1'
export const FITNESS_OWNERS = ['me', 'partner']
export const fitnessOption = (id) => FITNESS_OPTIONS.find((item) => item.id === id) || FITNESS_OPTIONS.at(-1)
export const isSpecialCategory = (id) => FITNESS_SPECIAL_IDS.includes(id)
export const specialOption = (type) => FITNESS_OPTIONS.find((item) => item.label === type && isSpecialCategory(item.id))
export const elapsedSeconds = (active, now = Date.now()) => Math.max(0, Math.floor((now - active.startTime) / 1000))
export const trainingClock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

// Resolve older labels on read. Never rewrite history just for viewing it.
const legacy = new Map([
  ['肩部训练', ['shoulders']], ['肩部', ['shoulders']], ['臀腿训练', ['legs']],
  ['胸+三头', ['chest', 'arms']], ['背+二头', ['back', 'arms']],
  ['二头', ['arms']], ['三头', ['arms']], ['biceps', ['arms']], ['triceps', ['arms']],
])
const byLabel = new Map(FITNESS_OPTIONS.flatMap(item => [item.id, item.label, ...item.tags].map(label => [label, item.id])))
const unique = values => [...new Set(values)]
const resolve = label => legacy.get(label) || (byLabel.has(label) ? [byLabel.get(label)] : [])

export function trainingIds(record) {
  if (record.special) return [specialOption(record.type)?.id]
  if (Array.isArray(record.categories)) return unique(record.categories.flatMap(resolve))
  const oldLabel = legacy.get(record.mainTag) || legacy.get(record.customContent)
  if (record.category === 'custom' && !oldLabel) return ['custom']
  const primary = record.category === 'custom' ? [] : resolve(record.category)
  return unique([...primary, ...(oldLabel || (!primary.length ? resolve(record.mainTag) : [])),
    ...(Array.isArray(record.subTags) ? record.subTags.flatMap(tag => legacy.get(tag) || []) : [])])
}

export function extraTags(record) {
  const defaults = trainingIds(record).flatMap(id => fitnessOption(id).tags)
  const tags = Array.isArray(record.subTags) ? record.subTags : []
  return unique(tags.flatMap(tag => {
    if (legacy.has(tag)) return legacy.get(tag).map(id => fitnessOption(id).label)
    return [tag]
  })).filter(tag => !defaults.includes(tag))
}

export function trainingTags(record) {
  if (record.special) return [{label:record.type, kind:specialOption(record.type)?.kind}]
  const labels = trainingIds(record).map(id => {
    const option = fitnessOption(id)
    const label = id === 'custom' ? record.customContent || record.mainTag : option.label
    return { label, short: option.tags[0] || label, kind: option.kind }
  })
  if (!labels.length && record.mainTag) labels.push({label:record.mainTag,kind:'custom'})
  return labels
}

export function trainingTitle(record) {
  return trainingTags(record).map(tag => tag.label).join(' + ')
}

export function summaryTags(records, compact = false) {
  const tags = new Map()
  for (const record of records) {
    const entries = trainingTags(record)
    for (const tag of entries) {
      const label = compact && tag.short ? tag.short : tag.label
      tags.set(label,{label,kind:tag.kind})
    }
    for (const label of extraTags(record)) {
      if (!tags.has(label)) tags.set(label,{label,kind:entries[0]?.kind})
    }
  }
  return [...tags.values()]
}

export function contentValues(content) {
  const categories = trainingIds(content)
  const option = fitnessOption(categories[0])
  const customContent = categories.includes('custom') ? (content.customContent || '').trim() : ''
  return { category: option.id, categories, customContent,
    mainTag: option.id === 'custom' ? customContent : option.label,
    subTags: [...new Set((content.subTags || option.tags).map((tag) => tag.trim()).filter(Boolean))].slice(0, 6),
    distanceKm: content.distanceKm || null, steps: content.steps || null, note: (content.note || '').trim() }
}

export function validateContent(content) {
  if (content.categories != null && !Array.isArray(content.categories)) return '请选择训练内容。'
  const ids = trainingIds(content)
  if (!ids.length || (content.categories && ids.length !== content.categories.length)) return '请选择训练内容。'
  if (ids.length > 1 && ids.some(isSpecialCategory)) return '日常标签请单独记录。'
  if (content.customContent != null && typeof content.customContent !== 'string' || content.note != null && typeof content.note !== 'string') return '训练名称与备注需要填写文字。'
  if (ids.includes('custom') && !content.customContent?.trim()) return '写下这次想做的训练吧。'
  if ((content.customContent || '').length > 80 || (content.note || '').length > 300) return '训练名称最多 80 字，备注最多 300 字。'
  if (content.subTags !== undefined && (!Array.isArray(content.subTags) || content.subTags.length > 6 || content.subTags.some((tag) => typeof tag !== 'string' || tag.length > 30))) return '最多添加 6 个标签，每个标签不超过 30 字。'
  if (content.distanceKm != null && (!Number.isFinite(content.distanceKm) || content.distanceKm <= 0 || content.distanceKm > 1000)) return '距离需大于 0，且不超过 1000km。'
  if (content.steps != null && (!Number.isInteger(content.steps) || content.steps < 1 || content.steps > 200000)) return '步数请填写 1–200000 的整数。'
  return ''
}

export function startTraining(state, user, content, now = Date.now()) {
  if (!FITNESS_OWNERS.includes(user) || state.active[user] || isSpecialCategory(trainingIds(content)[0]) || validateContent(content)) return state
  return { ...state, active: { ...state.active, [user]: { ...contentValues(content), taskId:content.taskId, id: crypto.randomUUID(), isTraining: true, startTime: now } } }
}

export function updateTraining(state, user, content) {
  if (!state.active[user] || isSpecialCategory(content.category) || validateContent(content)) return state
  return { ...state, active: { ...state.active, [user]: { ...state.active[user], ...contentValues(content) } } }
}

export function finishTraining(state, user, now = Date.now()) {
  const active = state.active[user]
  if (!active) return state
  const endTime = Math.max(active.startTime, now)
  const record = { ...contentValues(active), taskId:active.taskId, id: active.id, date: dateKey(new Date(active.startTime)), user,
    durationMin: Math.max(1, Math.floor((endTime - active.startTime) / 60000)), startTime: active.startTime, endTime }
  return { ...state, active: { ...state.active, [user]: null }, records: state.records.some((item) => item.id === record.id) ? state.records : [...state.records, record] }
}

export function saveFitnessRecord(state, values) {
  if (!FITNESS_OWNERS.includes(values.user) || !isDate(values.date) || validateContent(values)) return state
  const content = contentValues(values)
  const id = values.id || crypto.randomUUID()
  if (isSpecialCategory(content.category)) {
    const special = { id, date: values.date, user: values.user, type: fitnessOption(content.category).label, note: content.note }
    return { ...state, records: state.records.filter((item) => item.id !== id),
      specialDays: [...state.specialDays.filter((item) => item.id !== id && !(item.date === special.date && item.user === special.user && item.type === special.type)), special] }
  }
  if (!Number.isInteger(values.durationMin) || values.durationMin < 1 || values.durationMin > 1440) return state
  const previous = state.records.find((item) => item.id === id)
  const keepTimes = previous?.date === values.date && previous.durationMin === values.durationMin &&
    (values.startTime===undefined || (previous.startTime===null ? values.startTime===null :
      values.startTime!==null && Math.floor(previous.startTime/60000)===Math.floor(values.startTime/60000)))
  const record = { ...content, id, taskId:previous?.date===values.date && previous.user===values.user ? previous.taskId : values.taskId, date: values.date, user: values.user, durationMin: values.durationMin,
    startTime: keepTimes ? previous.startTime : values.startTime??null,
    endTime: keepTimes ? previous.endTime : values.startTime!=null ? values.startTime+values.durationMin*60000 : null }
  return { ...state, specialDays: state.specialDays.filter((item) => item.id !== id), records: [...state.records.filter((item) => item.id !== id), record] }
}

export function fitnessSummary(state, date, user) {
  const records = state.records.filter((item) => item.date === date && item.user === user)
  const specialDays = state.specialDays.filter((item) => item.date === date && (!item.user || item.user === 'both' || item.user === user))
  const live = state.active[user]
  const active = live && (date === dateKey(new Date()) || date === dateKey(new Date(live.startTime))) ? live : null
  return { records, specialDays, active, durationMin: records.reduce((sum, item) => sum + item.durationMin, 0) }
}

export function fitnessStats(state, month, owner = 'both') {
  const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
  const records = state.records.filter((item) => item.date.startsWith(prefix) && (owner === 'both' || item.user === owner))
  return { days: new Set(records.map((item) => item.date)).size, count: records.length, minutes: records.reduce((sum, item) => sum + item.durationMin, 0) }
}

export function fitnessWeeks(month, startsOn = 1) {
  const year = month.getFullYear(), index = month.getMonth()
  const offset = (new Date(year, index, 1).getDay() - startsOn + 7) % 7
  const cells = Array(offset).fill(null)
  for (let day = 1; day <= new Date(year, index + 1, 0).getDate(); day++) cells.push(dateKey(new Date(year, index, day)))
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

export function historyItems(state, user, date, sevenDays = true) {
  const start = parseDate(date); start.setDate(start.getDate() - 6)
  return [...state.records.filter((item) => item.user === user).map((item) => ({ ...item, special: false })),
    ...state.specialDays.filter((item) => !item.user || item.user === 'both' || item.user === user).map((item) => ({ ...item, user, special: true }))]
    .filter((item) => item.date <= date && (!sevenDays || item.date >= dateKey(start)))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.endTime || 0) - (a.endTime || 0))
}

// A message belongs to a single member's workout, even if both members imported the same local id.
export function fitnessComments(rows, uid) {
  return rows.filter(row => row.payload.kind === 'fitness-comment' && typeof row.payload.text === 'string'
    && typeof row.payload.ownerId === 'string' && Number.isFinite(Date.parse(row.updated_at)))
    .map(({id, user_id, payload, updated_at}) => ({
      id, author: user_id === uid ? 'me' : 'partner', time: updated_at,
      recordId: payload.recordId, owner: payload.ownerId === uid ? 'me' : 'partner', text: payload.text,
    }))
}

function validMetrics(value) {
  return (value.distanceKm == null || Number.isFinite(value.distanceKm) && value.distanceKm > 0 && value.distanceKm <= 1000)
    && (value.steps == null || Number.isInteger(value.steps) && value.steps > 0 && value.steps <= 200000)
}
function validRecord(value) {
  return value && typeof value.id === 'string' && isDate(value.date) && FITNESS_OWNERS.includes(value.user)
    && trainingIds(value).length > 0 && !trainingIds(value).some(isSpecialCategory)
    && typeof value.mainTag === 'string' && value.mainTag.length > 0 && value.mainTag.length <= 80
    && Array.isArray(value.subTags) && value.subTags.length <= 6 && value.subTags.every((tag) => typeof tag === 'string' && tag.length <= 30)
    && Number.isInteger(value.durationMin) && value.durationMin > 0 && typeof value.note === 'string' && value.note.length <= 300
    && (value.startTime === null || Number.isFinite(value.startTime)) && (value.endTime === null || Number.isFinite(value.endTime))
    && (value.startTime === null || value.endTime === null || value.endTime >= value.startTime) && validMetrics(value)
}

export function restoreFitness(serialized) {
  if (!serialized) return createFitnessMock()
  try {
    const value = JSON.parse(serialized)
    if (!value || !value.active || !Array.isArray(value.records) || !value.records.every(validRecord)
      || new Set(value.records.map((item) => item.id)).size !== value.records.length
      || !Array.isArray(value.specialDays) || !value.specialDays.every((item) => item && typeof item.id === 'string' && isDate(item.date) && specialOption(item.type) && (!item.user || ['me', 'partner', 'both'].includes(item.user)) && typeof item.note === 'string')
      || !FITNESS_OWNERS.every((user) => value.active[user] === null || (() => {
        const active = value.active[user]
        return active && typeof active.id === 'string' && active.isTraining === true && Number.isFinite(active.startTime)
          && !isSpecialCategory(active.category) && !validateContent(active)
      })())) return createFitnessMock()
    const comments = Array.isArray(value.comments) ? value.comments.filter(c => c && typeof c.text === 'string'
      && FITNESS_OWNERS.includes(c.author) && FITNESS_OWNERS.includes(c.owner) && Number.isFinite(Date.parse(c.time))) : []
    return { ...value, comments, settings: { weekStartsOn: value.settings?.weekStartsOn === 0 ? 0 : 1, showMetrics: value.settings?.showMetrics !== false } }
  } catch { return createFitnessMock() }
}
