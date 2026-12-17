import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { CalendarDays, ChevronDown, Dumbbell, Play, Square } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { dateKey } from '../../lib/diary.js'
import { elapsedSeconds, fitnessOption, fitnessSummary, specialOption, trainingClock } from '../../lib/fitness.js'
import { AddButton, CardHeading, PersonLabel } from '../daily/DailyShared.jsx'
import { FitnessTag, useFitnessNow } from './FitnessShared.jsx'

export function FitnessStatus({ date, owner, onAction, notify }) {
  const pronoun=usePartnerLabel()
  const { fitness, finish } = useFitness()
  const summary = fitnessSummary(fitness, date, owner)
  const now = useFitnessNow(!!summary.active)
  const today = dateKey(new Date())
  const last = summary.records.at(-1)
  const start = () => onAction({ type: 'fitness-form', mode: date === today ? 'start' : 'manual', user: owner, date })
  return <div className={`ft-person-status ${summary.active ? 'training' : ''}`} data-owner={owner}>
    <div className="ft-status-top"><PersonLabel owner={owner}/><div className="ft-status-value">{summary.active ? <><i className="ft-live-dot"/><span>训练中</span><strong role="timer" aria-label={`${owner === 'me' ? '我' : pronoun}的训练计时`}>{trainingClock(elapsedSeconds(summary.active, now))}</strong></> : summary.records.length ? <><span>{date === today ? '今日已练' : '当天已练'}</span><strong>{summary.durationMin}<small>min</small></strong></> : <span className="ft-not-started">{summary.specialDays[0]?.type || '还没开始'}</span>}</div>
      {cloud && owner==='partner'? null : summary.active ? <button className="ft-stop-button" onClick={async () => { if (await finish(owner)) notify('这一份认真，已记进健身日历 ♡') }} aria-label={`结束${owner === 'me' ? '我' : pronoun}的训练`}><Square size={10} fill="currentColor"/>结束</button> : <button className="ft-start-button" onClick={start} aria-label={`${date === today ? '开始' : '补录'}${owner === 'me' ? '我' : pronoun}的训练`}><Play size={11}/>{date === today ? summary.records.length ? '再练' : '开始' : '补录'}</button>}
    </div>
    {summary.active ? <button className="ft-live-content" disabled={cloud && owner==='partner'} onClick={() => onAction({ type: 'fitness-form', mode: 'active', user: owner, record: summary.active, date })}><span>内容</span><FitnessTag kind={fitnessOption(summary.active.category).kind}>{summary.active.mainTag}</FitnessTag><ChevronDown size={12}/></button> : last ? <div className="ft-status-tags"><FitnessTag kind={fitnessOption(last.category).kind}>{last.mainTag}</FitnessTag>{fitness.settings.showMetrics && last.distanceKm && <FitnessTag kind="metric">{last.distanceKm}km</FitnessTag>}</div> : null}
    {!!summary.specialDays.length && !!summary.records.length && <div className="ft-status-tags">{summary.specialDays.map((day) => <FitnessTag kind={specialOption(day.type)?.kind} key={day.id}>{day.type}</FitnessTag>)}</div>}
  </div>
}

export function FitnessCard({ date, perspective = 'both', onAction, go, notify }) {
  const owners = perspective === 'both' ? ['me', 'partner'] : [perspective]
  return <section className="dr-card ft-dashboard-card"><CardHeading icon={Dumbbell} title="健身记录" onOpen={() => go('fitness')}><button className="ft-stats-link" onClick={() => go('fitness/calendar')}><CalendarDays size={13}/>统计</button>{(!cloud || perspective!=='partner') && <AddButton label="补录健身记录" onClick={() => onAction({ type: 'fitness-form', mode: 'manual', date, user: perspective === 'partner' ? 'partner' : 'me' })}/>}</CardHeading><div className="ft-status-list">{owners.map((owner) => <FitnessStatus key={owner} date={date} owner={owner} onAction={onAction} notify={notify}/>)}</div></section>
}
