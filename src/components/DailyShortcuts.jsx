import { useEffect, useState } from 'react'
import { useDaily } from '../context/DailyContext.jsx'
import { useFitness } from '../context/FitnessContext.jsx'
import { appLink, followAppLink } from '../hooks/useAppRoute.js'
import { dateKey } from '../lib/diary.js'
import { mealParts, MEALS, remainingSeconds, timerClock } from '../lib/daily.js'
import { fitnessSummary } from '../lib/fitness.js'
import { planFor } from '../lib/planner.js'

const drawings = {
  meals: <g stroke="#976139">
    <path d="M7 19Q7 12 13 12Q16 5 22 10Q29 8 31 18Z" fill="#fffdf6"/>
    <circle cx="19" cy="15" r="4.3" fill="#ffce60" stroke="#da9d42"/>
    <path d="M25 16L33 5M28 17L36 8" strokeWidth="2"/>
    <path d="M15 30L14 33H26L25 30M5 18H35Q33 31 20 31T5 18Z" fill="#f2b774"/>
    <path d="M11 22Q12 25 15 26" stroke="#fff3ce" strokeWidth="2.5"/>
  </g>,
  study: <g transform="rotate(-8 20 20)" stroke="#607c60">
    <rect x="9" y="7" width="23" height="28" rx="4" fill="#fffdf3"/>
    <rect x="15" y="5" width="11" height="6" rx="2" fill="#b3cdaa"/>
    <path d="M13 18L15 20L19 15M13 26L15 28L19 23" strokeWidth="2"/>
    <path d="M22 18H28M22 26H27" stroke="#9cb291"/>
  </g>,
  focus: <g stroke="#ae5854">
    <path d="M20 11C7 5 1 22 10 31Q14 35 20 33Q28 36 33 28C40 14 28 6 20 11Z" fill="#f39a8b"/>
    <path d="M11 9L18 10L21 5L22 10L29 8L24 13L26 16L20 14L15 16L16 13Z" fill="#98b68a" stroke="#738660"/>
    <path d="M7 22Q21 25 34 22M14 23V26M20 24V28M26 23V26"/>
    <path d="M11 18L13 15" stroke="#fff1de" strokeWidth="3"/>
  </g>,
  fitness: <g transform="rotate(-32 20 20)" stroke="#5e7190" fill="#a7bfdc">
    <path fill="#fffaf3" d="M3 18H37V22H3Z"/>
    <rect x="5" y="14" width="5" height="12" rx="2"/>
    <rect x="10" y="10" width="5" height="20" rx="2"/>
    <rect x="25" y="10" width="5" height="20" rx="2"/>
    <rect x="30" y="14" width="5" height="12" rx="2"/>
    <path stroke="white" d="M12 13V17M27 13V17"/>
  </g>,
}

function FocusStatus({timer,minutes}) {
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    if(!timer?.running) return
    const tick=()=>setNow(Date.now())
    tick()
    const interval=setInterval(tick,1000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{
      clearInterval(interval)
      document.removeEventListener('visibilitychange',tick)
    }
  },[timer?.running,timer?.endsAt])
  if(timer?.status==='paused') return '已暂停'
  if(timer?.running) return (timer.mode==='focus'?'':'休 ')+timerClock(remainingSeconds(timer,now))
  return minutes?minutes+' 分钟':'未开始'
}

export function DailyShortcuts() {
  const {data,getDay}=useDaily()
  const {fitness}=useFitness()
  const [today,setToday]=useState(()=>dateKey(new Date()))
  useEffect(()=>{
    const refresh=()=>setToday(dateKey(new Date()))
    const midnight=new Date()
    midnight.setHours(24,0,0,0)
    const timeout=setTimeout(refresh,midnight.getTime()-Date.now())
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[today])

  const {meals,study}=getDay(today)
  const count=MEALS.filter(({id})=>{
    const {text,path}=mealParts(meals.me[id])
    return path || text.trim()
  }).length
  const plan=planFor(study,'me')
  const training=fitnessSummary(fitness,today,'me')
  const shortcuts=[
    ['meals','三餐','已记 '+count+'/3'],
    ['study','任务',plan.total?'完成 '+plan.percent+'%':plan.rest?'休息日':'未安排'],
    ['focus','专注',<FocusStatus timer={data.timer} minutes={study.focusedMin}/>,data.timer?.running],
    ['fitness','健身',training.active?'训练中':training.records.length?training.durationMin+' 分钟':training.specialDays[0]?.type || '未开始',!!training.active],
  ]
  return <section className="home-daily" aria-label="今日记录快捷入口">
    {shortcuts.map(([path,label,status,live])=>
      <a key={path} className={live?'live':''} href={appLink('/daily/'+path)} onClick={followAppLink}>
        <span aria-hidden="true"><svg viewBox="0 0 40 40" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {drawings[path]}
        </svg></span>
        <strong>{label}</strong>
        <small>{status}</small>
      </a>
    )}
  </section>
}
