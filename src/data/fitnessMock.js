import { dateKey } from '../lib/diary.js'

export const FITNESS_GROUPS = [
  { label: '力量塑形', items: [
    ['chest', '胸', 'strength', ['胸']], ['back', '背', 'strength', ['背']], ['arms', '手臂', 'strength', ['手臂']],
    ['shoulders', '肩部训练', 'strength', ['肩部']], ['legs', '臀腿训练', 'strength', ['臀腿']],
    ['core', '核心/腹部', 'strength', ['核心']], ['strength', '全身力量', 'strength', ['全身']],
    ['follow', '帕梅拉/跟练塑形', 'strength', ['跟练塑形']], ['stretch', '拉伸放松', 'custom', ['拉伸']],
  ] },
  { label: '有氧运动', items: [
    ['cardio', '有氧', 'cardio', ['有氧']], ['run', '跑步', 'cardio', ['跑步']], ['cycle', '骑车/动感单车', 'cardio', ['骑车']],
    ['climb', '攀岩', 'cardio', ['攀岩']], ['dance', '跳舞', 'cardio', ['跳舞']], ['swim', '游泳', 'cardio', ['游泳']],
    ['rope', '跳绳', 'cardio', ['跳绳']], ['ball', '羽毛球/球类', 'cardio', ['球类']],
    ['hike', '徒步/爬山', 'cardio', ['徒步']], ['yoga', '瑜伽', 'cardio', ['瑜伽']], ['hiit', 'HIIT/高强度', 'hiit', ['HIIT']],
  ] },
  { label: '特殊状态/日常标签', items: [
    ['period', '生理期', 'period', []], ['dinner', '饭局', 'social', []],
    ['overtime', '加班', 'social', []], ['rest', '休息日', 'rest', []],
  ] },
  { label: '其他', items: [['custom', '其他 / 自定义', 'custom', []]] },
].map((group) => ({ ...group, items: group.items.map(([id, label, kind, tags]) => ({ id, label, kind, tags })) }))

export const FITNESS_OPTIONS = FITNESS_GROUPS.flatMap((group) => group.items)
export const FITNESS_SPECIAL_IDS = ['period', 'dinner', 'overtime', 'rest']

export function createFitnessMock(reference = new Date()) {
  const anchor = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate(), 12)
  const day = (offset) => { const date = new Date(anchor); date.setDate(date.getDate() + offset); return dateKey(date) }
  const examples = [
    [-14, 'me', 'chest', 45], [-14, 'partner', 'run', 30], [-13, 'me', 'legs', 50],
    [-12, 'me', 'run', 28], [-12, 'partner', 'back', 45], [-10, 'me', 'climb', 60],
    [-10, 'partner', 'climb', 65], [-8, 'me', 'hiit', 35], [-7, 'partner', 'cycle', 40],
    [-6, 'me', 'back', 42], [-5, 'me', 'yoga', 40], [-5, 'partner', 'run', 35],
    [-4, 'me', 'core', 25], [-3, 'partner', 'strength', 50], [-2, 'me', 'stretch', 20],
    [-1, 'me', 'chest', 45], [-1, 'partner', 'run', 30], [0, 'partner', 'run', 45],
  ]
  return {
    active: { me: null, partner: null }, comments: [],
    records: examples.map(([offset, user, category, durationMin], index) => {
      const option = FITNESS_OPTIONS.find((item) => item.id === category)
      return { id: `fitness-seed-${index}`, date: day(offset), user, category, mainTag: option.label,
        subTags: option.tags, durationMin, startTime: null, endTime: null, note: '',
        distanceKm: category === 'run' ? offset === 0 ? 5 : 3 : null, steps: category === 'climb' ? 5200 : null }
    }),
    specialDays: [
      { id: 'fitness-rest', date: day(-11), user: 'me', type: '休息日', note: '' },
      { id: 'fitness-period', date: day(-9), user: 'me', type: '生理期', note: '' },
      { id: 'fitness-dinner', date: day(-7), user: 'me', type: '饭局', note: '' },
      { id: 'fitness-overtime', date: day(-4), user: 'partner', type: '加班', note: '' },
      { id: 'fitness-rest-pair', date: day(-2), user: 'partner', type: '休息日', note: '' },
    ],
    settings: { weekStartsOn: 1, showMetrics: true },
  }
}
