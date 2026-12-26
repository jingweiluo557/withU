import {openBook} from '../lib/together.js'
import { useSpace, Avatar } from '../context/SpaceContext.jsx'
import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Heart, List, PenLine, Send, SlidersHorizontal, Trash2, X } from 'lucide-react'
import { useDiary } from '../context/DiaryContext.jsx'
import { dateKey, dayLabel, filterEntries, monthLabel, moodCatFor } from '../lib/diary.js'
import { CalendarGrid } from './CalendarGrid.jsx'
import { DiaryList } from './DiaryList.jsx'
import { Sheet } from './Sheet.jsx'
import { CatAvatar, MoodFace } from './Illustrations.jsx'

const filtersFor = label => [{ id: 'all', label: '全部日记', hint: '我们的每一种心情' }, { id: 'me', label: '我的日记', hint: '写给你的日常碎片' }, { id: 'partner', label: label+'的日记', hint: '听听'+label+'的心里话' }]

function MonthPicker({ month, onChange, onClose }) {
  const [year, setYear] = useState(month.getFullYear())
  const [selected, setSelected] = useState(month.getMonth())
  return <Sheet title="翻到哪一个月？" subtitle="每个月，都藏着我们的故事。" onClose={onClose}><div className="year-picker"><button className="icon-button" onClick={() => setYear((v) => v - 1)} aria-label="上一年"><ChevronLeft size={18}/></button><strong>{year} 年</strong><button className="icon-button" onClick={() => setYear((v) => v + 1)} aria-label="下一年"><ChevronRight size={18}/></button></div><div className="month-options">{Array.from({ length: 12 }, (_, index) => <button className={selected === index ? 'active' : ''} key={index} onClick={() => setSelected(index)}>{index + 1}月</button>)}</div><button className="primary-button" onClick={() => { onChange(new Date(year, selected, 1)); onClose() }}>就看这个月<Check size={16}/></button></Sheet>
}

function Comments({ entry, onClose }) {
  const [text, setText] = useState('')
  const {people:PEOPLE}=useSpace()
  const { addComment } = useDiary()
  return <Sheet title="留一句悄悄话" subtitle={`${dayLabel(entry.date)} · ${PEOPLE[entry.author].name}的日记`} onClose={onClose}><p className="comment-quote">“{entry.text}”</p><div className="comments-list">{!entry.comments?.length ? <p className="no-comments">有些温柔，想亲口对你说 ♡</p> : entry.comments.map((comment) => <div className="comment" key={comment.id}><Avatar owner={comment.author} size={30}/><div><small>{PEOPLE[comment.author].name}</small><p>{comment.text}</p></div></div>)}</div><form className="comment-form" onSubmit={async (event) => { event.preventDefault(); if (text.trim()) { if(await addComment(entry.id, text.trim())!==false) setText('') } }}><input aria-label="评论内容" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="想对 TA 说……"/><button className="icon-button" aria-label="保存评论" type="submit" disabled={!text.trim()}><Send size={18}/></button></form></Sheet>
}

export function MoodDiary({ initialView = 'calendar', onBack, onWrite, notify }) {
  const room=useSpace()
  const PEOPLE=room.people
  const FILTERS=filtersFor(PEOPLE.partner.label)
  const { entries, deleteEntry } = useDiary()
  const [view, setView] = useState(initialView)
  const [month, setMonth] = useState(room.cloud?new Date():new Date(2026, 11, 1))
  const [author, setAuthor] = useState('all')
  const [day, setDay] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [sheet, setSheet] = useState(null)
  const filtered = filterEntries(entries, month, author, day)
  useEffect(()=>{
    if(!room.cloud || view!=='list' || room.saving) return
    const unread=filtered.filter(e=>e.author==='partner' && e.unread)
    if(!unread.length) return
    const visible=new Set()
    let timer
    const observer=new IntersectionObserver(items=>{
      for(const item of items){
        const id=item.target.dataset.diaryId
        if(item.isIntersecting)visible.add(id)
        else visible.delete(id)
      }
      clearTimeout(timer)
      timer=setTimeout(()=>{
        const seen=unread.filter(e=>visible.has(e.id))
        if(seen.length) room.commit(seen.map(e=>({
          table:'diary_reads',id:e.id,payload:{seen:e.revision},
          version:room.rows.diary_reads.find(r=>r.id===e.id && r.user_id===room.uid)?.version
        })))
      },300)
    })
    document.querySelectorAll('[data-diary-id]').forEach(card=>observer.observe(card))
    return ()=>{clearTimeout(timer);observer.disconnect()}
  },[entries,view,author,day,month,room.saving])
  const monthly = filterEntries(entries, month)
  const recordDays = new Set(monthly.map((entry) => entry.date)).size
  const todays = entries.find((entry) => entry.author === 'me' && entry.date === dateKey(new Date()))
  const currentEntry = sheet?.id ? entries.find((entry) => entry.id === sheet.id) : null
  const clearSelection = () => { setDay(null); setSelectedId(null) }
  const moveMonth = (step) => { setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1)); clearSelection() }
  const write = (key, edit = false) => { setSheet(null); onWrite(key, edit) }
  const writeFromView = () => {
    // A tapped card selects its date, never the author of the new entry.
    const selectedDay = day ?? filtered.find(entry => entry.id === selectedId)?.date
    write(selectedDay ?? dateKey(new Date()), Boolean(selectedDay))
  }
  const selectDay = (key) => {
    if (key > dateKey(new Date())) { notify('未来的小美好，等那天再来收藏吧 ♡'); return }
    const records = entries.filter((entry) => entry.date === key)
    if (records.length) { setDay(key); setView('list') } else write(key)
  }
  return <div className="diary-page page-enter">
    <header className="inner-header"><button className="icon-button" onClick={onBack} aria-label="返回首页"><ArrowLeft size={20}/></button><div><h1>心情日记<span>♡</span></h1></div><button className="icon-button filter-icon" onClick={() => setSheet({ type: 'filter' })} aria-label="筛选日记"><SlidersHorizontal size={18}/>{author !== 'all' && <i/>}</button></header>
    <section className="diary-intro"><span className="handwritten">our days, in every shade</span><h2>小小心情，<br/>也是大大的我们。</h2><div className="diary-intro-moods"><MoodFace mood="excited" size={54}/><MoodFace mood="happy" variant="ginger" size={62}/><MoodFace mood="calm" size={46}/></div></section>
    <div className="diary-toolbar"><div className="view-switch" role="group" aria-label="日记视图"><button className={view === 'calendar' ? 'active' : ''} aria-pressed={view === 'calendar'} onClick={() => { setView('calendar'); clearSelection() }}><CalendarDays size={14}/>心情日历</button><button className={view === 'list' ? 'active' : ''} aria-pressed={view === 'list'} onClick={() => { setView('list'); clearSelection() }}><List size={15}/>日记列表</button></div><button className="toolbar-write" onClick={writeFromView}><PenLine size={15}/>写日记</button></div>
    {view==='calendar'&&<button className="wu-foot" onClick={()=>openBook('calendar')}>翻开照片与花朵的回忆月历 ›</button>}
    <section className={`diary-content ${view === 'calendar' ? 'calendar-content' : 'list-content'}`}>
      <div className="month-toolbar"><div className="month-navigation"><button className="month-arrow" aria-label="上个月" onClick={() => moveMonth(-1)}><ChevronLeft size={17}/></button><button className="month-title" onClick={() => setSheet({ type: 'month' })}>{monthLabel(month)}<ChevronDown size={13}/></button><button className="month-arrow" aria-label="下个月" onClick={() => moveMonth(1)}><ChevronRight size={17}/></button></div><button className="author-filter" onClick={() => setSheet({ type: 'filter' })}>{FILTERS.find((item) => item.id === author).label}<ChevronRight size={13}/></button></div>
      {view === 'calendar' ? <><div className="calendar-legend"><span><i className="legend-dot me"/>上方是我</span><span><i className="legend-dot partner"/>下方是{PEOPLE.partner.label}</span><small>点击日期，看看那天</small></div><CalendarGrid month={month} entries={entries} author={author} onDay={selectDay}/><div className="calendar-summary"><Heart size={14}/><span>这个月，我们一起收藏了 <b>{recordDays}</b> 天的心情。</span></div></> : <>{day && <div className="day-filter"><span>只看 {dayLabel(day)} 的小记</span><button aria-label="清除日期筛选" onClick={clearSelection}><X size={14}/></button></div>}<DiaryList entries={filtered} selectedId={selectedId ?? 'seed-9'} onSelect={setSelectedId} onComment={(id) => setSheet({ type: 'comments', id })} onMore={(id) => setSheet({ type: 'more', id })} onWrite={writeFromView}/></>}
    </section>
    {view === 'calendar' && <div className="diary-writing-prompt"><div className="pencil-illustration">✎<span>✧</span></div><div><h3>{todays ? '今天的心情，已经好好收藏' : '你今天还没写日记呢！'}</h3></div><button onClick={() => write(dateKey(new Date()), !!todays)}>{todays ? '再看看' : '写日记'}<ChevronRight size={13}/></button></div>}
    {sheet?.type === 'filter' && <Sheet title="想看看谁的心情？" onClose={() => setSheet(null)} className="filter-sheet"><div className="filter-options">{FILTERS.map((item) => <button key={item.id} onClick={() => { setAuthor(item.id); setSelectedId(null); setSheet(null) }} className={author === item.id ? 'selected' : ''}><span>{item.id === 'all' ? <Heart size={21}/> : <CatAvatar variant={moodCatFor(PEOPLE, item.id)} size={33}/>}</span><div><b>{item.label}</b><small>{item.hint}</small></div>{author === item.id && <Check size={18}/>}</button>)}</div><button className="cancel-button" onClick={() => setSheet(null)}>取消</button></Sheet>}
    {sheet?.type === 'month' && <MonthPicker month={month} onChange={(value) => { setMonth(value); clearSelection() }} onClose={() => setSheet(null)}/>}
    {sheet?.type === 'comments' && currentEntry && <Comments entry={currentEntry} onClose={() => setSheet(null)}/>}
    {sheet?.type === 'more' && currentEntry && <Sheet title="这一页小回忆" subtitle={dayLabel(currentEntry.date)} onClose={() => setSheet(null)}><button className="action-row" onClick={() => write(currentEntry.date, true)}><PenLine size={19}/>编辑日记<ChevronRight size={16}/></button><button className="action-row danger" onClick={() => setSheet({ type: 'delete', id: currentEntry.id })}><Trash2 size={19}/>删除日记<ChevronRight size={16}/></button><button className="cancel-button" onClick={() => setSheet(null)}>取消</button></Sheet>}
    {sheet?.type === 'delete' && currentEntry && <Sheet title="要和这份记录说再见吗？" subtitle="删除后无法找回，可以先把心事留在这里。" onClose={() => setSheet(null)}><p className="delete-preview">{currentEntry.text}</p><button className="primary-button danger-button" onClick={async () => { if(await deleteEntry(currentEntry.id)===false)return; setSheet(null); notify('这篇日记已删除') }}>确认删除</button><button className="cancel-button" onClick={() => setSheet(null)}>再留一会儿</button></Sheet>}
  </div>
}
