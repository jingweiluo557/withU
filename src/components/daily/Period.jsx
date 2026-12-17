import { periodView } from '../../lib/profile.js'
import { useSpace } from '../../context/SpaceContext.jsx'
import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Flower2, Heart, Settings2 } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { dateKey, dayLabel, monthDays, monthLabel, parseDate } from '../../lib/diary.js'
import { periodDayType, periodSummary } from '../../lib/daily.js'
import { Sheet } from '../Sheet.jsx'
import { navigate } from '../../hooks/useAppRoute.js'
import { DailyHeader } from './DailyShared.jsx'

export function Period({ date, onDate, onBack, onFeedback, notify }) {
  const { data, startPeriod, endPeriod, setPeriodSettings } = useDaily()
  const {people}=useSpace()
  const {period,editable,title,needsProfile}=periodView(data,people.me.gender)
  const today = dateKey(new Date())
  const [month, setMonth] = useState(new Date(parseDate(date).getFullYear(), parseDate(date).getMonth(), 1))
  const [settings, setSettings] = useState(false)
  const [cycle, setCycle] = useState(period.cycleDays), [duration, setDuration] = useState(period.durationDays)
  const status = periodSummary(period, date)
  async function record(action) {
    if(!editable)return
    const result = await action(date)
    if (result.error) notify(result.error)
    else if (result.ok) notify('这一份身体日记，已温柔记下 ♡')
  }
  return <div className="dr-page page-enter"><DailyHeader title={title} onBack={onBack} onFeedback={onFeedback}/><div className="dr-page-body"><div className="dr-period-hero"><span className="dr-period-flower"><Flower2 size={34} strokeWidth={1.1}/></span><span className="handwritten">{editable?'be gentle with yourself':'a little care for her'}</span><h2>{needsProfile?'请先完善个人资料':status.active ? <>{editable?'':'她的'}经期第 <b>{status.day}</b> 天</> : editable?'给身体，一点温柔。':'记得关心她的感受。'}</h2>{status.nextStart?<p>下次预计 {dayLabel(status.nextStart)} · 还有 {status.until} 天</p>:<p>{needsProfile?'到「我们 → 我的资料」选择性别':editable?'暂时没有经期记录':'她还没有经期记录'}</p>}{needsProfile && <div><button onClick={()=>navigate('/us')}>去「我们」完善资料</button></div>}{editable && <div><button onClick={() => record(startPeriod)} disabled={date > today}><Flower2 size={13}/>记录{date === today ? '今天' : dayLabel(date)}来了</button><button onClick={() => record(endPeriod)} disabled={date > today}><Check size={13}/>记录结束</button></div>}</div><section className="dr-card dr-period-calendar"><div className="dr-period-month"><button className="icon-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="上个月"><ChevronLeft size={16}/></button><h3>{monthLabel(month)}</h3><button className="icon-button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="下个月"><ChevronRight size={16}/></button></div><div className="dr-period-days">{['一', '二', '三', '四', '五', '六', '日'].map((day) => <span className="dr-period-weekday" key={day}>{day}</span>)}{monthDays(month).map((day, index) => day ? <button key={day} onClick={() => onDate(day)} className={`${periodDayType(period, day, today)} ${day === date ? 'selected' : ''}`} aria-label={`${day}${periodDayType(period, day, today) === 'recorded' ? '，经期记录' : periodDayType(period, day, today) === 'predicted' ? '，预计经期' : ''}`} aria-pressed={day === date}><span>{parseDate(day).getDate()}</span>{day === today && <i/>}</button> : <span key={`empty-${index}`}/>)}</div><div className="dr-period-legend"><span><i/>经期记录</span><span><i/>预计经期</span><small>已选 {dayLabel(date)}</small></div></section>{(editable || period.records.length>0) && <div className="dr-period-setting"><div><span>周期 {period.cycleDays} 天 · 经期 {period.durationDays} 天</span><p>{editable?'按你的周期估算，实际日期可能变化。':'根据她的记录估算，实际日期可能变化。'}</p></div>{editable && <button onClick={() => { setCycle(period.cycleDays); setDuration(period.durationDays); setSettings(true) }} aria-label="调整生理期周期"><Settings2 size={17}/></button>}</div>}<div className="dr-note-card"><Heart size={20} strokeWidth={1.2}/><div><h3>{editable?'这几天，给自己多一点耐心':needsProfile?'选择性别后可查看对应的经期页面':'仅查看 · 由她本人记录和调整周期'}</h3></div></div><section className="dr-card"><div className="dr-section-heading"><h3>{needsProfile?'':editable?'我的':'她的'}小记录</h3><Flower2 size={15}/></div><div className="dr-period-history">{[...period.records].sort((a, b) => b.start.localeCompare(a.start)).map((record) => <div key={record.id}><span className="dr-history-flower"><Flower2 size={17}/></span><div><p>{record.start.replaceAll('-', '.')}<span> — {record.end?.replaceAll('-', '.') || '记录中'}</span></p></div></div>)}</div></section></div>{editable && settings && <Sheet title="按自己的节奏来" subtitle="更新周期后，日历中的预测标记也会一起变化。" onClose={() => setSettings(false)}><form className="dr-form" onSubmit={async (event) => { event.preventDefault(); if (Number.isInteger(Number(cycle)) && Number.isInteger(Number(duration)) && await setPeriodSettings(Number(cycle), Number(duration))) { setSettings(false); notify('周期设置已更新') } }}><div className="dr-form-row"><label>周期天数<input type="number" min={7} max={90} value={cycle} onChange={(event) => setCycle(event.target.value)} required/></label><label>经期天数<input type="number" min={1} max={20} value={duration} onChange={(event) => setDuration(event.target.value)} required/></label></div><button className="primary-button" type="submit"><Check size={16}/>保存周期设置</button></form></Sheet>}</div>
}
