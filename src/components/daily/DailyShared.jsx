import {createContext,useContext} from 'react'
import { useSpace, Avatar } from '../../context/SpaceContext.jsx'
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, MessageSquare, MoreHorizontal, Plus } from 'lucide-react'
import { CatAvatar } from '../Illustrations.jsx'
import { PEOPLE, dateKey, parseDate } from '../../lib/diary.js'
import { shiftDate } from '../../lib/daily.js'

export const QuickEntry=createContext(null)
export function DailyHeader({ title = '每日记录', onBack, onFeedback, action, onMore }) {
  const quick=useContext(QuickEntry)
  return <header className="dr-header"><button className="icon-button" onClick={onBack} aria-label={title === '每日记录' ? '返回首页' : '返回每日记录'}><ArrowLeft size={19}/></button><div><h1>{title}<Heart size={11}/></h1></div>{action || <button className="feedback-button" onClick={onFeedback}><MessageSquare size={12}/>反馈</button>}{onMore && <button className="dr-header-more" onClick={onMore} aria-label="每日记录更多选项"><MoreHorizontal size={18}/></button>}{quick&&<button className="wu-quick" type="button" aria-label="每日记录快捷打卡" onClick={quick}><Plus size={18}/></button>}</header>
}

export function Perspective({ value, onChange }) {
  const {people}=useSpace()
  return <div className="dr-perspective" role="group" aria-label="记录视角">{[{ id: 'me', label: '我' }, { id: 'partner', label: people.partner.label }, { id: 'both', label: '共同' }].map((item) => <button key={item.id} className={value === item.id ? 'active' : ''} onClick={() => onChange(item.id)} aria-pressed={value === item.id}>{item.label}</button>)}</div>
}

export function DailyDate({ date, onChange, compact = false }) {
  const parsed = parseDate(date)
  const today = dateKey(new Date())
  return <div className={`dr-date ${compact ? 'compact' : ''}`}><button onClick={() => onChange(shiftDate(date, -1))} aria-label="前一天"><ChevronLeft size={15}/></button><label><span>{date.replaceAll('-', '.')}</span><small>{['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][parsed.getDay()]}</small><input type="date" aria-label="选择记录日期" value={date} max={today} onChange={(event) => event.target.value && event.target.value <= today && onChange(event.target.value)}/></label><button onClick={() => onChange(shiftDate(date, 1))} disabled={date >= today} aria-label="后一天"><ChevronRight size={15}/></button></div>
}

export function CardHeading({ icon: Icon, title, onOpen, children }) {
  return <div className="dr-card-heading"><span className="dr-card-icon"><Icon size={19} strokeWidth={1.5}/></span><div>{onOpen ? <button className="dr-card-title" onClick={onOpen}>{title}<ChevronRight size={13}/></button> : <h2>{title}</h2>}</div><div className="dr-card-actions">{children}</div></div>
}

export function AddButton({ onClick, label }) { return <button className="dr-add-button" onClick={onClick} aria-label={label}><Plus size={17}/></button> }

export function PersonLabel({ owner, name = false }) {
  const {people:PEOPLE}=useSpace()
  return <span className="dr-person-label"><Avatar owner={owner} size={24}/><span>{name ? PEOPLE[owner].name : PEOPLE[owner].label}</span></span>
}

export function DailyStillLife() {
  return <svg viewBox="0 0 170 145" className="dr-still-life" fill="none" aria-hidden="true"><ellipse cx="85" cy="126" rx="70" ry="8" fill="#d7b9af" opacity=".15"/><g transform="rotate(-10 80 75)"><rect x="44" y="22" width="82" height="104" rx="7" fill="#e8c8c6" stroke="#c59a98"/><path d="M53 22v104" stroke="#d7b1ad"/><rect x="64" y="40" width="48" height="55" rx="3" fill="#fcf6ed" stroke="#e4d1bd"/><path d="M88 59c-10-12-22-1-12 9l12 10 12-11c9-12-8-18-12-8Z" fill="#c9959b"/><path d="m70 86 34 1" stroke="#d5bbac" strokeDasharray="3 3"/><path d="m78 107 21 1" stroke="#cba5a0" strokeWidth="2"/></g><g transform="rotate(12 136 98)"><path d="m136 62 6 2-5 56-6 9-3-11Z" fill="#d1b48b" stroke="#b19671"/><path d="m136 62 6 2 1-11-6-2Z" fill="#cfa4a2"/><path d="m131 129-3-11 9 2Z" fill="#f3dfbb"/></g><path d="M37 124q-5-39-22-48m14 28q-16 0-15-15 14 2 15 15m4 8q16-2 18-16-17 2-18 16" stroke="#a4ae94" fill="#bfc6ad"/><path d="m18 71-6-9m5 3 7-4" stroke="#c9a78a" strokeWidth="1.3" strokeLinecap="round"/><path d="m142 24 3 7 8 1-6 5 1 8-7-4-6 4 2-8-6-5 8-1Z" fill="#d9c69d"/><path d="M29 45c-5-8-13-1-7 5l8 6 7-8c3-7-5-9-8-3Z" fill="#e0b8b5"/></svg>
}
