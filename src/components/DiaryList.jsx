import {Bookmark} from './PostDesk.jsx'
import { useSpace, Avatar } from '../context/SpaceContext.jsx'
import { MessageCircle, MoreHorizontal, PenLine } from 'lucide-react'
import { MoodFace } from './Illustrations.jsx'
import { moodCatFor, parseDate } from '../lib/diary.js'

export function DiaryCard({ entry, highlighted, onComment, onMore, onSelect }) {
  const {people:PEOPLE}=useSpace()
  const date = parseDate(entry.date), person = PEOPLE[entry.author]
  return <article data-diary-id={entry.id} className={`diary-card ${highlighted ? 'highlighted' : ''}`} onClick={() => onSelect?.(entry.id)}>
    <div className="diary-card-top"><div className="entry-date"><strong>{String(date.getDate()).padStart(2, '0')}</strong><span>{date.getMonth() + 1}月，{date.getFullYear()}</span></div>{entry.unread && entry.author === 'me' && <span className="unread-badge">对方未读</span>}</div>
    <div className="entry-mood"><MoodFace mood={entry.mood} variant={moodCatFor(PEOPLE, entry.author)} size={70}/></div>
    <p className="entry-text">{entry.text}</p>
    <Bookmark kind="日记" date={entry.date} id={entry.id} label={entry.date+' · '+person.label+'的心情'}/>
    <div className="entry-footer"><div className="entry-person"><Avatar owner={entry.author} size={29}/><span>{person.name}</span></div><div className="entry-actions"><button aria-label={`评论${date.getDate()}日${person.label}的日记`} onClick={(e) => { e.stopPropagation(); onComment(entry.id) }}><MessageCircle size={18}/>{!!entry.comments?.length && <span>{entry.comments.length}</span>}</button>{entry.author === 'me' && <button aria-label={`管理${date.getDate()}日的日记`} onClick={(e) => { e.stopPropagation(); onMore(entry.id) }}><MoreHorizontal size={19}/></button>}</div></div>
  </article>
}

export function DiaryList({ entries, selectedId, onSelect, onComment, onMore, onWrite }) {
  const { people } = useSpace()
  if (!entries.length) return <div className="empty-state"><MoodFace mood="calm" variant={moodCatFor(people)} size={76}/><h3>这一页，等我们慢慢写</h3><p>从一个小小的心情开始，收藏属于你的日常。</p><button className="soft-button" onClick={onWrite}><PenLine size={15}/>写一篇日记</button></div>
  return <div className="diary-list">{entries.map((entry) => <DiaryCard key={entry.id} entry={entry} highlighted={entry.id === selectedId} onSelect={onSelect} onComment={onComment} onMore={onMore}/>)}</div>
}
