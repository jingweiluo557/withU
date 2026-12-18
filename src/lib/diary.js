export const STORAGE_KEY = 'with-u.diary.v1'
export const PEOPLE = {
  me: { name: 'Toooooast🍞', label: '我', color: 'cream' },
  partner: { name: 'Eaaaaaaat🍞', label: '他', color: 'ginger' },
}
export const MOODS = [
  { id: 'happy', label: '开心', color: '#EBD59A', note: '把小小的快乐，认真收藏。' },
  { id: 'excited', label: '期待', color: '#E9C7CD', note: '有期待的日子，闪闪发光。' },
  { id: 'calm', label: '平静', color: '#B8CCAF', note: '慢慢来，今天也很好。' },
  { id: 'sad', label: '伤心', color: '#B4C7D7', note: '抱抱你，我一直都在。' },
  { id: 'angry', label: '愤怒', color: '#DCA79C', note: '先深呼吸，再说给我听。' },
  { id: 'annoyed', label: '烦躁', color: '#CBB6A0', note: '允许自己偶尔乱糟糟。' },
  { id: 'tired', label: '疲惫', color: '#DCD7D0', note: '今天辛苦啦，给自己充充电。' },
  { id: 'bored', label: '无聊', color: '#CDC0D4', note: '平淡也是日子可爱的模样。' },
]
export const moodById = (id) => MOODS.find((mood) => mood.id === id) || MOODS[0]

export function moodCatFor(people, author = 'me') {
  const person = people[author]
  if (person.gender === 'female') return 'cream'
  if (person.gender === 'male') return 'ginger'

  // The demo partner and some older profiles have no gender of their own.
  const other = people[author === 'me' ? 'partner' : 'me']
  if (other.gender === 'female') return 'ginger'
  if (other.gender === 'male') return 'cream'
  return person.color
}

export const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const parseDate = (key) => new Date(`${key}T12:00:00`)
export const monthKey = (date) => dateKey(date).slice(0, 7)
export const monthLabel = (date) => `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`
export const dayLabel = (key) => `${parseDate(key).getMonth() + 1}月${parseDate(key).getDate()}日`
export const monthDays = (date) => {
  const year = date.getFullYear(), month = date.getMonth()
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const length = new Date(year, month + 1, 0).getDate()
  const cells = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= length; day++) cells.push(dateKey(new Date(year, month, day)))
  while (cells.length % 7) cells.push(null)
  return cells
}
export function filterEntries(entries, month, author = 'all', day = null) {
  return entries.filter((entry) => entry.date.startsWith(monthKey(month)) && (author === 'all' || entry.author === author) && (!day || entry.date === day))
    .sort((a, b) => b.date.localeCompare(a.date) || (a.author === b.author ? 0 : a.author === 'partner' ? -1 : 1))
}
export const initialEntries = [
  { id: 'seed-10', date: '2026-12-05', author: 'partner', mood: 'happy', text: '想你呀。连今天的云，都有一点像你 ☁️', unread: false, comments: [] },
  { id: 'seed-9', date: '2026-12-05', author: 'me', mood: 'happy', text: '一起看电影《龙餐馆》，好好看。幸福是看完电影，还能牵着你的手慢慢回家 🥰', unread: true, comments: [] },
  { id: 'seed-8', date: '2026-12-04', author: 'me', mood: 'happy', text: '攀岩初体验，特别令人上瘾呀！谢谢你在下面一直给我加油 🧗', unread: true, comments: [] },
  { id: 'seed-7', date: '2026-12-04', author: 'partner', mood: 'happy', text: '今天的你超级勇敢。下次还要一起去！', unread: false, comments: [] },
  { id: 'seed-6', date: '2026-12-03', author: 'me', mood: 'happy', text: '下班路上买到了最后一份草莓蛋糕，第一口留给你 🍓', unread: false, comments: [] },
  { id: 'seed-5', date: '2026-12-03', author: 'partner', mood: 'calm', text: '两个人窝在沙发上，不说话也很舒服。', unread: false, comments: [] },
  { id: 'seed-4', date: '2026-12-02', author: 'me', mood: 'excited', text: '开始期待周末的小约会了，要穿新买的围巾。', unread: false, comments: [] },
  { id: 'seed-3', date: '2026-12-02', author: 'partner', mood: 'excited', text: '偷偷订好了你喜欢的餐厅。周末见 🌷', unread: false, comments: [] },
  { id: 'seed-2', date: '2026-12-01', author: 'me', mood: 'excited', text: '十二月也要一起好好生活呀。', unread: false, comments: [] },
  { id: 'seed-1', date: '2026-12-01', author: 'partner', mood: 'excited', text: '这个冬天，有你就很暖。', unread: false, comments: [] },
]

export function isValidEntry(entry) {
  return entry && typeof entry.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && dateKey(parseDate(entry.date)) === entry.date && ['me', 'partner'].includes(entry.author) && MOODS.some((mood) => mood.id === entry.mood) && typeof entry.text === 'string' && entry.text.length <= 1200 && (!entry.comments || Array.isArray(entry.comments) && entry.comments.every((comment) => typeof comment.id === 'string' && typeof comment.text === 'string' && ['me', 'partner'].includes(comment.author)))
}
export function upsertEntry(entries, entry) {
  const old = entries.find((item) => item.date === entry.date && item.author === 'me')
  const record = { ...old, ...entry, id: old?.id || entry.id, author: 'me', unread: true, comments: old?.comments || [] }
  return old ? entries.map((item) => item.id === old.id ? record : item) : [...entries, record]
}
