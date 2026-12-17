import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { useEffect, useState } from 'react'
import { CalendarDays, History } from 'lucide-react'
import { FITNESS_OWNERS, fitnessOption, specialOption } from '../../lib/fitness.js'

export function FitnessTag({ kind = 'custom', children, className = '' }) {
  return <span className={`ft-tag ft-${kind} ${className}`}>{children}</span>
}

export function RecordTags({ record, metrics = true }) {
  const kind = record.special ? specialOption(record.type)?.kind : fitnessOption(record.category).kind
  return <div className="ft-record-tags"><FitnessTag kind={kind}>{record.special ? record.type : record.mainTag}</FitnessTag>{!record.special && record.subTags.filter((tag) => tag !== record.mainTag).map((tag) => <FitnessTag key={tag} kind={kind}>{tag}</FitnessTag>)}{metrics && record.distanceKm && <FitnessTag kind="metric">{record.distanceKm}km</FitnessTag>}{metrics && record.steps && <FitnessTag kind="metric">{record.steps}步</FitnessTag>}</div>
}

export function FitnessPerspective({ value, onChange, both = true }) {
  const pronoun=usePartnerLabel()
  const options = both ? [...FITNESS_OWNERS, 'both'] : FITNESS_OWNERS
  return <div className="dr-perspective ft-perspective" role="group" aria-label="健身视角">{options.map((user) => <button key={user} onClick={() => onChange(user)} className={value === user ? 'active' : ''} aria-pressed={value === user}>{user === 'me' ? '我' : user === 'partner' ? pronoun : '共同'}</button>)}</div>
}

export function FitnessViewSwitch({ current, go }) {
  return <div className="ft-view-switch" role="group" aria-label="健身记录视图"><button className={current === 'history' ? 'active' : ''} onClick={() => go('fitness')} aria-pressed={current === 'history'}><History size={13}/>历史</button><button className={current === 'calendar' ? 'active' : ''} onClick={() => go('fitness/calendar')} aria-pressed={current === 'calendar'}><CalendarDays size={13}/>统计</button></div>
}

export function useFitnessNow(active) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    if (!active) return
    const timer = setInterval(tick, 1000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); window.removeEventListener('focus', tick); document.removeEventListener('visibilitychange', tick) }
  }, [active])
  return now
}
