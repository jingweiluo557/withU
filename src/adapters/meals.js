import { MEALS, isDate, mealParts } from '../lib/daily.js'
import { RATINGS, extrasFor, planText, reviewFor } from '../lib/meals.js'

// Keep the original date/meal keys. Older clients ignore the new row types.
// Each row is owned by its writer, even for feedback on someone else's food.
export function readMeals(rows, day, people) {
  for (const { id, user_id, payload, updated_at } of rows) {
    const [date, kind, key, ...rest] = id.split('/')
    if (!isDate(date) || rest.length) continue
    const by = user_id === people.me.user_id ? 'me' : 'partner'
    const { path, text } = mealParts(payload)
    const updatedAt = payload.updatedAt || updated_at
    if (!key && MEALS.some(meal => meal.id === kind)) {
      day(date).meals[by][kind] = { path, text }
    } else if (kind === 'extra' && key && (path || text)) {
      const owner = day(date).meals[by]
      owner.extras ??= []
      owner.extras.push({ id: key, path, text, createdAt: payload.createdAt || updatedAt, updatedAt })
    } else if (kind === 'plan' && !key && text) {
      const plan = day(date).meals.plan ??= {}
      plan[by + 'Text'] = text
      plan[by === 'me' ? 'updatedAt' : 'partnerUpdatedAt'] = updatedAt
    } else if (kind === 'review' && key && Object.hasOwn(RATINGS, payload.rating)) {
      // Persist a stable member id, never a viewer-relative "me" or "partner".
      const target = ['me', 'partner'].find(owner => people[owner].user_id === key)
      if (!target) continue
      const reviews = day(date).meals.reviews ??= []
      const { rating, comment } = payload
      reviews.push({ by, target, rating, label: RATINGS[rating],
        comment: typeof comment === 'string' ? comment : '', updatedAt })
    }
  }
}

export function writeMeals(put, date, meals, people) {
  const save = (key, payload) => put('meal_records', date + '/' + key, payload)
  for (const { id } of MEALS) {
    const { path, text } = mealParts(meals.me[id])
    if (path || text) save(id, { ...(path && { path }), ...(text && { text }) })
  }
  for (const { id, text, path, createdAt, updatedAt } of extrasFor(meals, 'me')) {
    save('extra/' + id, { text, ...(path && { path }), createdAt, updatedAt })
  }
  const text = planText(meals, 'me')
  if (text) save('plan', { text, updatedAt: meals.plan.updatedAt })
  for (const target of ['me', 'partner']) {
    const review = reviewFor(meals, target, 'me')
    if (!review || !people[target].user_id) continue
    const { rating, comment, updatedAt } = review
    save('review/' + people[target].user_id, { rating, comment, updatedAt })
  }
}
