import {dateKey} from './diary.js'
import {createEmptyDay} from '../data/dailyMock.js'

// Store real ranges, not wall-clock estimates. Intervals are half-open [start, end).
export function timerRanges(timer, now) {
  const ranges=Array.isArray(timer.ranges)?timer.ranges.filter(r=>Array.isArray(r) &&
    Number.isSafeInteger(r[0]) && Number.isSafeInteger(r[1]) && r[1]>r[0]):[]
  if(!timer.running) return ranges
  const start=timer.startedAt ?? timer.endsAt-timer.remainingSec*1000
  const end=timer.countUp ? now : Math.min(now,timer.endsAt)
  return end>start ? [...ranges,[start,end]] : ranges
}

export function unionMs(ranges) {
  let end=0, total=0
  for(const [a,b] of [...ranges].sort((x,y)=>x[0]-y[0])){
    total+=Math.max(0,b-Math.max(a,end))
    end=Math.max(end,b)
  }
  return total
}

export function byDay(ranges) {
  const result={}
  for(let [a,b] of ranges){
    while(a<b){
      const d=new Date(a), key=dateKey(d)
      const end=Math.min(b,d.setHours(24,0,0,0))
      if(!(end>a)) break
      ;(result[key]??=[]).push([a,end])
      a=end
    }
  }
  return result
}

// Input is grouped by date, in chronological order. Carry the fractional
// minute only when a session spans midnight. Never count overlapping ranges twice.
export function dailyMinutes(groups) {
  const minutes=new Map()
  let prevEnd=null, remainder=0
  for(const [date,ranges] of groups){
    let start=Infinity,end=-Infinity
    for(const [a,b] of ranges){
      start=Math.min(a,start)
      end=Math.max(b,end)
    }
    const ms=unionMs(ranges)+(start===prevEnd?remainder:0)
    minutes.set(date,Math.floor(ms/60000))
    prevEnd=end
    remainder=ms%60000
  }
  return minutes
}

function measured(byDate){
  const minutes=dailyMinutes(Array.from(byDate,([date,entries])=>[date,entries.flatMap(e=>e.ranges)]))
  for(const [date,entries] of byDate){
    minutes.set(date,minutes.get(date)+entries.reduce((sum,e)=>sum+(e.undated||0),0))
  }
  return minutes
}

// Preserve historical aggregates. Replacing a workout removes all its old slices,
// including any on the next day. Only affected dates are written.
export function withFocus(data,owner,id,ranges,day,undated=0) {
  const key=owner==='me'?'sessions':'partnerSessions'
  const total=owner==='me'?'focusedMin':'partnerFocusedMin'
  const slices=byDay(ranges)
  const days={...data.days}
  if(undated) slices[day]??=[]
  const before=new Map(),after=new Map()
  const dates=[...new Set([...Object.keys(days),...Object.keys(slices)])].sort()
  for(const date of dates){
    const prev=days[date]?.study?.[key]||[]
    if(!slices[date] && !prev.length)continue
    const next=prev.some(s=>s.id===id)?prev.filter(s=>s.id!==id):prev
    before.set(date,prev)
    after.set(date,slices[date]?[...next,{id,ranges:slices[date],undated:date===day?undated:0}]:next)
  }
  const past=measured(before),future=measured(after)
  for(const [date,entries] of after){
    if(before.get(date)===entries && past.get(date)===future.get(date))continue
    const old=days[date]||createEmptyDay(),study=old.study
    const legacy=Math.max(0,(study[total]||0)-past.get(date))
    days[date]={...old,study:{...study,[key]:entries,[total]:legacy+future.get(date)}}
  }
  return {...data,days}
}

export function ordered(tasks,order=[]) {
  const rank=new Map((Array.isArray(order)?order:[]).map((id,i)=>[id,i]))
  return tasks.slice().sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
}

// YYYY-MM groups by day, YYYY by month. Daily totals already include workouts
// and deduplicated sessions. Future dates occupy axis space but have no points.
export function focusHistory(days, period, today = dateKey(new Date())) {
  const [year, month] = period.split('-').map(Number)
  const length = month ? new Date(year, month, 0).getDate() : 12
  const points = []
  const totals = { me:0, partner:0 }
  for (let i=1; i<=length; i++) {
    const key = period+'-'+String(i).padStart(2,'0')
    if (key>today) break
    points.push({ key, me:0, partner:0 })
  }
  for (const [date, day] of Object.entries(days)) {
    if (date>today || !date.startsWith(period+'-')) continue
    const point = points[Number(date.slice(period.length+1,period.length+3))-1]
    if (!point) continue
    point.me += day.study?.focusedMin ?? 0
    point.partner += day.study?.partnerFocusedMin ?? 0
  }
  for (const point of points) {
    totals.me += point.me
    totals.partner += point.partner
  }
  return { length, points, totals }
}
