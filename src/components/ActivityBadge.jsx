import { Coffee, Dumbbell, Sprout } from 'lucide-react'
import { TomatoTimer } from './Illustrations.jsx'
import './activity.css'

export function SharedSprouts(){
  return <div className="focus-sprouts" aria-hidden="true"><Sprout size={19}/><Sprout size={16}/></div>
}

function IdleFish(){
  return <g className="idle-fish" stroke="#53798a">
    <path d="M26 21Q31 15 36 15Q38 16 35 22Q38 30 35 29Q30 28 26 24Z" fill="#8dbfca"/>
    <path d="M13 14Q18 6 22 9L23 15Z" fill="#83b6c9"/>
    <path d="M4 22C5 12 21 7 29 22C22 35 6 33 4 22Z" fill="#a6d6e2"/>
    <path d="M6 24Q15 27 26 23Q15 34 6 24Z" fill="#fff2ce" stroke="none"/>
    <path d="M9 21q2 3 5 0" stroke="#435663" strokeWidth="2.2"/>
    <path d="M18 21q8 -2 4 3q-2 2 -4 0" fill="#77adc3"/>
    <path d="M10 25h2" stroke="#ef9d89" strokeWidth="2.5"/>
    <circle cx="6" cy="11" r="2.4" fill="#fff" stroke="#79acbe"/>
  </g>
}

export function ActivityArt({activity}){
  const {kind,paused}=activity
  return <span className={'activity-pin '+kind+(paused?' paused':'')} aria-hidden="true">
    {kind==='focus' ? <svg width="20" height="20" viewBox="2 2 36 36" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {paused ? <IdleFish/> : <TomatoTimer/>}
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
