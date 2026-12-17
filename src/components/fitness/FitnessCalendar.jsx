import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { useState } from 'react'
import { ChevronLeft, ChevronRight, Dumbbell, Settings2 } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { dateKey, parseDate } from '../../lib/diary.js'
import { fitnessOption, fitnessStats, fitnessSummary, fitnessWeeks, specialOption } from '../../lib/fitness.js'
import { DailyHeader } from '../daily/DailyShared.jsx'
import { FitnessPerspective, FitnessTag, FitnessViewSwitch } from './FitnessShared.jsx'

function CalendarOwner({ fitness, date, user, paired }) {
  const pronoun=usePartnerLabel()
  const summary = fitnessSummary(fitness, date, user)
  const first = summary.records[0]
  const tagList = [...new Map(summary.records.flatMap((record) => {
    const labels = record.subTags.length ? record.subTags : [record.mainTag]
    return labels.map((label) => [label, { label, kind: fitnessOption(record.category).kind }])
  })).values()].slice(0, 2)
  const metric = summary.records.find((record) => record.distanceKm || record.steps)
  return <span className="ft-cell-owner">{paired && <small className={`ft-cell-person ${user}`}>{user === 'me' ? '我' : pronoun}</small>}
    {summary.active ? <FitnessTag kind="strength">训练中</FitnessTag> : summary.durationMin ? <FitnessTag kind={fitnessOption(first.category).kind}>{summary.durationMin}min</FitnessTag> : !summary.specialDays.length && <span className="ft-cell-blank">—</span>}
    {tagList.map((tag) => <FitnessTag kind={tag.kind} key={tag.label}>{tag.label}</FitnessTag>)}
    {summary.specialDays.map((item) => <FitnessTag key={item.id} kind={specialOption(item.type)?.kind}>{item.type}</FitnessTag>)}
    {fitness.settings.showMetrics && metric && <FitnessTag kind="metric">{metric.distanceKm ? `${metric.distanceKm}km` : `${metric.steps}步`}</FitnessTag>}
  </span>
}

export function FitnessCalendar({ date, perspective, onBack, go, onAction }) {
  const { fitness } = useFitness()
  const initial = parseDate(date)
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1))
  const [owner, setOwner] = useState(perspective)
  const [selected, setSelected] = useState(date)
  const today = dateKey(new Date())
  const stats = fitnessStats(fitness, month, owner)
  const owners = owner === 'both' ? ['me', 'partner'] : [owner]
  const startsOn = fitness.settings.weekStartsOn
  const labels = startsOn === 1 ? ['一', '二', '三', '四', '五', '六', '日'] : ['日', '一', '二', '三', '四', '五', '六']
  return <div className="dr-page ft-page ft-calendar-page page-enter"><DailyHeader title="健身统计 · 月历" onBack={onBack} action={<button className="icon-button" aria-label="健身统计设置" onClick={() => onAction({ type: 'fitness-settings' })}><Settings2 size={17}/></button>}/><div className="dr-page-body"><div className="ft-top-controls"><FitnessViewSwitch current="calendar" go={go}/><FitnessPerspective value={owner} onChange={setOwner}/></div><div className="ft-month-summary"><div><strong>{stats.days}</strong><span>训练天数</span></div><div><strong>{stats.minutes}<small>min</small></strong><span>累计时长</span></div><div><strong>{stats.count}</strong><span>训练次数</span></div></div>
      <section className="ft-calendar-card"><div className="ft-month-nav"><button aria-label="健身统计上个月" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={18}/></button><label><span>{month.getFullYear()} <b>{month.getMonth() + 1}月</b></span><input type="month" aria-label="选择健身统计月份" value={`${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`} onChange={(event) => { if (/^\d{4}-\d{2}$/.test(event.target.value)) { const [year, index] = event.target.value.split('-').map(Number); setMonth(new Date(year, index - 1, 1)) } }}/></label><button aria-label="健身统计下个月" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={18}/></button></div><div className="ft-calendar-weekdays">{labels.map((label) => <span key={label}>{label}</span>)}</div><div className={`ft-calendar-grid ${owner === 'both' ? 'paired' : ''}`}>
      {fitnessWeeks(month, startsOn).map((week) => <div className="ft-calendar-week" key={week.find(Boolean)}>{week.map((key, index) => !key ? <div className="ft-calendar-empty" key={`empty-${index}`}/> : <button className={`ft-calendar-day ${selected === key ? 'selected' : ''} ${key === today ? 'today' : ''}`} key={key} aria-label={`健身日历 ${key}`} onClick={() => { setSelected(key); onAction({ type: 'fitness-day', date: key }) }} aria-current={key === today ? 'date' : undefined}><span className="ft-day-number">{parseDate(key).getDate()}{key === today && <i/>}</span>{owners.map((user) => <CalendarOwner key={user} fitness={fitness} user={user} date={key} paired={owner === 'both'}/>)}</button>)}</div>)}
      </div></section><div className="ft-calendar-legend"><span><i className="ft-strength"/>力量</span><span><i className="ft-cardio"/>有氧</span><span><i className="ft-hiit"/>HIIT</span><span><i className="ft-rest"/>休息</span><span><i className="ft-social"/>日常</span></div><p className="ft-calendar-help"><Dumbbell size={12}/>点日期，查看或补录当天的训练。</p>
    </div></div>
}
