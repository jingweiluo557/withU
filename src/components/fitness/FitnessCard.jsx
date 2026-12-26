import {useState} from 'react'
import {Sheet} from '../Sheet.jsx'
import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { CalendarDays, ChevronDown, Dumbbell, Play, Square } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { dateKey } from '../../lib/diary.js'
import { elapsedSeconds, fitnessSummary, specialOption, summaryTags, trainingClock } from '../../lib/fitness.js'
import { AddButton, CardHeading, PersonLabel } from '../daily/DailyShared.jsx'
import { FitnessTag, useFitnessNow } from './FitnessShared.jsx'

export function FitnessStatus({ date, owner, onAction, notify }) {
  const pronoun=usePartnerLabel()
  const { fitness, finish, discard } = useFitness()
  const [short,ask]=useState(null)
  const summary = fitnessSummary(fitness, date, owner)
  const now = useFitnessNow(!!summary.active)
  const today = dateKey(new Date())
  const tags = summaryTags(summary.records)
  const metrics = summary.records.flatMap(record => [record.distanceKm && record.distanceKm + 'km',record.steps && record.steps + '步']).filter(Boolean)
  const start = () => onAction({ type: 'fitness-form', mode: date === today ? 'start' : 'manual', user: owner, date })
  return <div className={`ft-person-status ${summary.active ? 'training' : ''}`} data-owner={owner}>
    <div className="ft-status-top"><PersonLabel owner={owner}/><div className="ft-status-value">{summary.active ? <><i className="ft-live-dot"/><span>训练中</span><strong role="timer" aria-label={`${owner === 'me' ? '我' : pronoun}的训练计时`}>{trainingClock(elapsedSeconds(summary.active, now))}</strong></> : summary.records.length ? <><span>{date === today ? '今日已练' : '当天已练'}</span><strong>{summary.durationMin}<small>min</small></strong></> : <span className="ft-not-started">{summary.specialDays[0]?.type || '还没开始'}</span>}</div>
      {cloud && owner==='partner'? null : summary.active ? <button className="ft-stop-button" onClick={async () => { if(elapsedSeconds(summary.active)<60)return ask(summary.active.id)
        if (await finish(owner)) notify('这一份认真，已记进健身日历 ♡') }} aria-label={`结束${owner === 'me' ? '我' : pronoun}的训练`}><Square size={10} fill="currentColor"/>结束</button> : <button className="ft-start-button" onClick={start} aria-label={`${date === today ? '开始' : '补录'}${owner === 'me' ? '我' : pronoun}的训练`}><Play size={11}/>{date === today ? summary.records.length ? '再练' : '开始' : '补录'}</button>}
    </div>
    {short && short===summary.active?.id && <Sheet title="训练还不到一分钟" subtitle="继续计时，满一分钟再保存。误触可以放弃，不会完成任务或增加专注时长。" onClose={()=>ask(null)}>
      <button className="primary-button" onClick={()=>ask(null)}>继续训练</button>
      <button className="cancel-button" onClick={async()=>{if(await discard(owner,short)){ask(null);notify('已放弃这次训练')}}}>放弃这次训练</button>
    </Sheet>}
    {summary.active && <button className="ft-live-content" disabled={cloud && owner==='partner'} onClick={() => onAction({ type: 'fitness-form', mode: 'active', user: owner, record: summary.active, date })}>
      <span>内容</span>{summaryTags([summary.active]).map(tag => <FitnessTag key={tag.label} kind={tag.kind}>{tag.label}</FitnessTag>)}<ChevronDown size={12}/>
    </button>}
    {(tags.length > 0 || summary.specialDays.length > 0) && <div className="ft-status-tags">
      {tags.map(tag => <FitnessTag key={tag.label} kind={tag.kind}>{tag.label}</FitnessTag>)}
      {summary.specialDays.map(day => <FitnessTag kind={specialOption(day.type)?.kind} key={day.id}>{day.type}</FitnessTag>)}
      {fitness.settings.showMetrics && metrics.map((value,index) => <FitnessTag key={index} kind="metric">{value}</FitnessTag>)}
    </div>}
  </div>
}

export function FitnessCard({ date, perspective = 'both', onAction, go, notify }) {
  const owners = perspective === 'both' ? ['me', 'partner'] : [perspective]
  return <section className="dr-card ft-dashboard-card"><CardHeading icon={Dumbbell} title="健身记录" onOpen={() => go('fitness')}><button className="ft-stats-link" onClick={() => go('fitness/calendar')}><CalendarDays size={13}/>统计</button>{(!cloud || perspective!=='partner') && <AddButton label="补录健身记录" onClick={() => onAction({ type: 'fitness-form', mode: 'manual', date, user: perspective === 'partner' ? 'partner' : 'me' })}/>}</CardHeading><div className="ft-status-list">{owners.map((owner) => <FitnessStatus key={owner} date={date} owner={owner} onAction={onAction} notify={notify}/>)}</div></section>
}
