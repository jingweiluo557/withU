import { useSpace } from '../context/SpaceContext.jsx'
import { monthDays, dateKey, moodCatFor } from '../lib/diary.js'
import { MoodFace } from './Illustrations.jsx'

export function CalendarGrid({ month, entries, author, onDay, selectedDay }) {
  const { people } = useSpace()
  const partnerLabel = people.partner.label
  const myCat = moodCatFor(people)
  const partnerCat = moodCatFor(people, 'partner')
  const today = dateKey(new Date())
  const days = monthDays(month)
  const weeks = Array.from({ length: days.length / 7 }, (_, index) => days.slice(index * 7, index * 7 + 7))
  return <div className="calendar-grid" aria-label={`${month.getFullYear()}年${month.getMonth() + 1}月心情日历`}>
    <div className="calendar-weekdays">{['一', '二', '三', '四', '五', '六', '日'].map((day, index) => <div className={`weekday ${index > 4 ? 'weekend' : ''}`} key={day}>{day}</div>)}</div>
    {weeks.map((week, weekIndex) => <div className="calendar-week" role="group" aria-label={`第${weekIndex + 1}周`} key={week.find(Boolean)}>{week.map((key, index) => {
      if (!key) return <div className="calendar-empty" key={`empty-${index}`}/>
      const mine = entries.find((entry) => entry.date === key && entry.author === 'me')
      const theirs = entries.find((entry) => entry.date === key && entry.author === 'partner')
      const day = Number(key.slice(-2))
      const isToday = key === today
      return <button key={key} className={`calendar-day ${isToday ? 'is-today' : ''} ${selectedDay === key ? 'is-selected' : ''} ${key > today ? 'is-future' : ''}`} onClick={() => onDay(key)} aria-label={`${day}日${isToday ? '，今天' : ''}，我的心情${mine?.mood ? '已记录' : '未记录'}，${partnerLabel}的心情${theirs?.mood ? '已记录' : '未记录'}`} aria-current={isToday ? 'date' : undefined}>
        <span className="day-number">{isToday ? '今天' : String(day).padStart(2, '0')}</span>
        <span className="day-mood">{mine && author !== 'partner' ? <MoodFace mood={mine.mood} variant={myCat} size={36}/> : <span className="empty-mood"/>}</span>
        <span className="day-mood">{theirs && author !== 'me' ? <MoodFace mood={theirs.mood} variant={partnerCat} size={36}/> : <span className="empty-mood"/>}</span>
      </button>
    })}</div>)}
  </div>
}
