import {useDaily} from '../../context/DailyContext.jsx'
import {dateKey} from '../../lib/diary.js'
import { FitnessComments } from './FitnessComments.jsx'
import { cloud } from '../../services/supabase.js'
import { useState } from 'react'
import { CalendarDays, Dumbbell, PenLine, Plus, Trash2 } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { historyItems, trainingTitle } from '../../lib/fitness.js'
import { dayLabel, parseDate } from '../../lib/diary.js'
import { DailyDate, DailyHeader } from '../daily/DailyShared.jsx'
import { FitnessStatus } from './FitnessCard.jsx'
import { FitnessPerspective, FitnessViewSwitch, RecordTags } from './FitnessShared.jsx'

export function FitnessDetail({ date, onDate, perspective, onBack, go, onAction, notify, planId, onPlan }) {
  const { fitness } = useFitness()
  const [owner, setOwner] = useState(perspective === 'partner' ? 'partner' : 'me')
  const [recent, setRecent] = useState(true)
  const editable=!cloud || owner==='me'
  const {getDay,data}=useDaily()
  const plans=getDay(date).study.tasks.filter(t=>t.owner==='me' && t.kind==='fitness' && !t.done && !t.workout && !t.deferred)
  const plan=plans.find(t=>t.id===planId)
  const canPlan=owner==='me' && date===dateKey(new Date()) && !fitness.active.me
  function action(a){
    onAction(['start','manual'].includes(a.mode) && canPlan && (!a.user || a.user==='me') ? {...a,plan} : a)
  }
  const items = historyItems(fitness, owner, date, recent)
  const threads = new Map()
  for (const comment of fitness.comments) {
    if (comment.owner !== owner) continue
    if (!threads.has(comment.recordId)) threads.set(comment.recordId, [])
    threads.get(comment.recordId).push(comment)
  }
  return <div className="dr-page ft-page page-enter"><DailyHeader title="健身记录" onBack={onBack} action={editable?<button className="ft-header-add" onClick={() => action({ type: 'fitness-form', mode: 'manual', date, user: owner })}><Plus size={13}/>补录</button>:<span/>}/><div className="dr-page-body"><div className="ft-top-controls"><FitnessViewSwitch current="history" go={go}/><FitnessPerspective value={owner} onChange={setOwner} both={false}/></div><DailyDate date={date} onChange={onDate}/><section className="dr-card ft-today-card"><div className="dr-section-heading"><h3>{dayLabel(date)}的训练</h3><Dumbbell size={17}/></div>{canPlan && plans.length>0 && <div className="training-pick">
    <small>今日训练计划</small>
    {plans.map(p=><button key={p.id} aria-pressed={p===plan} onClick={()=>onPlan(p.id)}>{p===plan?'✓ ':''}{p.title} · {p.durationMin} 分钟</button>)}
    <button aria-pressed={!plan} onClick={()=>onPlan('')}>临时训练</button>
  </div>}
  {canPlan && data.timer?.running && data.timer.mode==='focus' && <p className="ft-form-hint">开始训练时，番茄钟会暂停并保留进度。</p>}
  <FitnessStatus date={date} owner={owner} onAction={action} notify={notify}/></section><div className="ft-history-heading"><h2>训练小记</h2><div className="dr-range-switch"><button className={recent ? 'active' : ''} onClick={() => setRecent(true)}>近7日</button><button className={!recent ? 'active' : ''} onClick={() => setRecent(false)}>全部历史</button></div></div><div className="ft-history-list">{items.map((record) => <article className="ft-history-record" key={owner + record.id}><div className="ft-history-line"><div className="ft-history-date"><strong>{record.date.slice(-2)}</strong><span>{parseDate(record.date).getMonth() + 1}月</span></div><div className="ft-history-main"><div className="ft-history-title"><h3>{trainingTitle(record)}</h3>{!record.special && <span>{record.durationMin}<small>min</small></span>}</div><RecordTags record={record} metrics={fitness.settings.showMetrics}/>{record.note && <p className="ft-record-note">{record.note}</p>}</div>{editable && <div className="ft-record-actions"><button aria-label={`编辑${record.id}`} title="编辑记录" onClick={() => onAction({ type: 'fitness-form', mode: 'edit', date: record.date, user: owner, record })}><PenLine size={14}/></button><button aria-label={`删除${record.id}`} title="删除记录" onClick={() => onAction({ type: 'fitness-delete', record })}><Trash2 size={14}/></button></div>}</div><FitnessComments record={record} comments={threads.get(record.id) || []}/></article>)}{!items.length && <div className="ft-empty"><Dumbbell size={33} strokeWidth={1.2}/><h3>这一页，等下一次认真</h3>{editable && <button className="soft-button" onClick={() => onAction({ type: 'fitness-form', mode: 'manual', date, user: owner })}><Plus size={14}/>补录训练</button>}</div>}</div><button className="ft-calendar-entry" onClick={() => go('fitness/calendar')}><CalendarDays size={16}/>在月历里看看我们的坚持</button></div></div>
}
