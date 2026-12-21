export const RATINGS = {
  healthy: '很健康',
  awesome: '超棒',
  good: '还不错',
  glutton: '大馋鬼',
  snacky: '小馋猫',
}

export function planText(meals, owner) {
  const text = meals.plan?.[owner + 'Text']
  return typeof text === 'string' ? text : ''
}

export function extrasFor(meals, owner) {
  const list = meals[owner]?.extras
  if (!Array.isArray(list)) return []
  return list.filter(item => typeof item?.id === 'string' &&
    (typeof item.path === 'string' || typeof item.text === 'string' && item.text.trim()))
}

export function reviewFor(meals, target, by) {
  if (!Array.isArray(meals.reviews)) return
  return meals.reviews.find(r => r?.target === target && r.by === by && Object.hasOwn(RATINGS, r.rating)
    && (r.comment == null || typeof r.comment === 'string'))
}

export function reviewLine(review) {
  return review.comment?.trim() || RATINGS[review.rating]
}

// All edits belong to the viewer. A review's target can be either member.
export function editMeals(meals, edit, now = new Date().toISOString()) {
  if (edit.kind === 'plan') {
    return { ...meals, plan: { ...meals.plan, meText: edit.text, updatedAt: now } }
  }
  if (edit.kind === 'review') {
    const { target, rating, comment } = edit
    if (!['me', 'partner'].includes(target) || (rating !== null && !Object.hasOwn(RATINGS, rating))) {
      throw new Error('请选择评价对象和表情。')
    }
    const reviews = Array.isArray(meals.reviews)
      ? meals.reviews.filter(r => r && !(r.by === 'me' && r.target === target)) : []
    if (rating) reviews.push({ by: 'me', target, rating, label: RATINGS[rating], comment, updatedAt: now })
    return { ...meals, reviews }
  }
  if (edit.kind !== 'extra') throw new Error('未知饮食记录类型。')
  const { id, value } = edit
  const extras = extrasFor(meals, 'me')
  if (!id) {
    extras.push({ ...value, id: crypto.randomUUID(), createdAt: now, updatedAt: now })
  } else {
    const index = extras.findIndex(item => item.id === id)
    if (index < 0) throw new Error('加餐已删除，请重新打开。')
    if (value) extras[index] = { ...extras[index], ...value, updatedAt: now }
    else extras.splice(index, 1)
  }
  return { ...meals, me: { ...meals.me, extras } }
}
