import { Coffee, Dumbbell, Sprout } from 'lucide-react'
import { TomatoTimer } from './Illustrations.jsx'
import './activity.css'

export function SharedSprouts(){
  return <div className="focus-sprouts" aria-hidden="true"><Sprout size={19}/><Sprout size={16}/></div>
}

export function ActivityArt({activity}){
  const {kind,paused}=activity
  return <span className={'activity-pin '+kind+(paused?' paused':'')} aria-hidden="true">
    {kind==='focus' ? <svg width="20" height="20" viewBox="2 2 36 36" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <TomatoTimer/>
    </svg> : kind==='training' ? <Dumbbell size={20}/> : <Coffee size={19}/>}
  </span>
}

export function ActivityBadge({activity}){
  const {kind,title,label,time,paused}=activity
  return <div className={'activity-status '+kind+(paused?' paused':'')}>
    <b>{label}</b>
    <span>{time}</span>
    {title && <small title={title}>{title}</small>}
  </div>
}
