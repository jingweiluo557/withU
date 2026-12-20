// Weekly letters, derived on the spot from the garden book.
// Pure functions only: no React, no storage, no side effects, no Date.now/Math.random.
// The only sources of truth are book.current and the '花期' letters' runs/records/byDay.
import {dayIndex,stamp} from './garden.js'
import {dailyMinutes} from './focus.js'
import {KIND_COUNT,kindName,kindVerse} from './flowerAtlas.js'

const DAY=86400000
const num=v=>Number.isFinite(v)?v:0
const validKind=k=>Number.isInteger(k)&&k>=0&&k<KIND_COUNT

// dayIndex 4 (1970-01-05) is a Monday. Normalise the JS remainder for negatives.
// L8: non-finite input is a caller error; throw instead of silently defaulting to 0.
export function weekStart(day){
  if(!Number.isFinite(day))throw new TypeError('weekStart(day): day must be a finite number')
  const d=Math.floor(day)
  return d-(((d-4)%7+7)%7)
}
export function weekEnd(day){return weekStart(day)+6}
export function weekRange(day){const first=weekStart(day);return [first,first+6]}
export function weekLabel(w){
  let first,last
  if(Number.isFinite(w)){first=weekStart(w);last=first+6}
  else if(Array.isArray(w)){first=weekStart(w[0]);last=Number.isFinite(w[1])?w[1]:first+6}
  else if(w&&typeof w==='object'){
    const anchor=Number.isFinite(w.day)?w.day:Number.isFinite(w.today)?w.today:0
    first=Number.isFinite(w.first)?w.first:weekStart(anchor)
    last=Number.isFinite(w.last)?w.last:first+6
  }else{first=0;last=6}
  return stamp(first)+' — '+stamp(last)
}

// Local calendar date string for a day index; byDay may be keyed by it or by the index.
const dateOf=day=>new Date(day*DAY).toISOString().slice(0,10)
// Local midnight epoch ms of a day index, same construction as garden.js midnight().
const midnightOf=day=>{
  const d=new Date(day*DAY)
  return +new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())
}
function readMinutes(m,day,key){
  let v
  if(typeof m.get==='function'){v=m.get(day);if(v==null)v=m.get(key)}
  else if(typeof m==='object')v=m[day]??m[key]
  return Number.isFinite(v)&&v>0?v:0
}
function dailyOf(ctx,i,day){
  const key=dateOf(day)
  let sum=0
  for(let j=0;j<ctx.byDay.length;j++){
    // M6: a missing / ill-shaped byDay slot falls back to per-day floors from runs,
    // never a silent zero. Both numeric dayIndex and 'yyyy-MM-dd' keys are read.
    const m=(ctx.byDay[j]&&ctx.byDay[j][i])||(ctx.fallback[j]&&ctx.fallback[j][i])
    if(!m)continue
    sum+=readMinutes(m,day,key)
  }
  return sum
}

// Per-day floor sums reconstructed from a period's own runs, never
// Math.floor(week milliseconds / 60000).
function byDayFromRuns(runs){
  return [0,1,2].map(i=>{
    const groups=new Map()
    for(const r of runs)if(r.type===2||r.type===i){
      if(!Number.isFinite(r.a)||!Number.isFinite(r.b)||!(r.b>r.a))continue
      if(!groups.has(r.day))groups.set(r.day,[])
      groups.get(r.day).push([r.a,r.b])
    }
    return dailyMinutes(groups)
  })
}
function contextOf(book,now){
  const b=book&&typeof book==='object'?book:{}
  const bookNow=Number.isFinite(b.now)?b.now:(b.now instanceof Date?+b.now:null) // L5
  const ms=Number.isFinite(now)?now:(now instanceof Date?+now:bookNow)
  const today=Number.isFinite(ms)?dayIndex(ms):(Number.isFinite(b.today)?b.today:0)
  const seen=new Set(),periods=[]
  // '月度' snapshots and their records are the same blooms seen from another angle.
  const source=[...(Array.isArray(b.letters)?b.letters.filter(l=>l&&l.category==='花期'):[]),b.current]
  for(const d of source){
    if(!d||typeof d!=='object')continue
    const key=d.id!=null?'id:'+d.id:d
    if(seen.has(key))continue
    seen.add(key)
    periods.push(d)
  }
  const runs=[],byDay=[],fallback=[]
  for(const p of periods){
    const pr=[]
    for(const r of (Array.isArray(p.runs)?p.runs:[])){
      if(r&&Number.isFinite(r.day))pr.push({day:r.day,type:r.type,a:r.a,b:r.b})
    }
    byDay.push(Array.isArray(p.byDay)?p.byDay:null)
    fallback.push([0,1,2].every(i=>p.byDay?.[i])?null:byDayFromRuns(pr))
    runs.push(...pr)
  }
  return {today,periods,runs,byDay,fallback}
}

// Prefer the latest joint bloom, then the latest bloom, then one concrete instant
// on the day with the most real overlap. Everything is deterministic.
function pickMoment(blooms,jointRuns){
  const joint=blooms.filter(b=>b.type===2)
  const pool=joint.length?joint:blooms
  if(pool.length){
    let best=pool[0]
    for(const b of pool){
      if(num(b.at)>num(best.at) ||
        (num(b.at)===num(best.at) && (num(b.k)<num(best.k) ||
          (num(b.k)===num(best.k) && num(b.day)<num(best.day)))))best=b
    }
    return {day:best.day,k:best.k,at:best.at,type:best.type}
  }
  if(jointRuns.length){
    const sums=new Map()
    for(const r of jointRuns)sums.set(r.day,(sums.get(r.day)||0)+Math.max(0,num(r.b)-num(r.a)))
    let day=null,max=-1
    for(const [d,v] of sums)if(v>max||(v===max&&(day===null||d<day))){max=v;day=d}
    const onDay=jointRuns.filter(r=>r.day===day)
    let run=onDay[0]
    for(const r of onDay)if(num(r.b)>num(run.b))run=r
    // M1: keep at inside run.day (b may be exactly midnight(day+1)), so the shown
    // date and dailyOf(ctx,2,m.day) refer to the same local day.
    const raw=Number.isFinite(run.b)?run.b:(Number.isFinite(run.a)?run.a:null)
    const at=raw==null?null:Math.min(raw,midnightOf(day+1)-1)
    return {day,k:null,at,type:2}
  }
  return null
}

function makeWeek(first,last,ctx){
  const inWeek=d=>d>=first&&d<=last
  const minutes=[0,0,0]
  for(let d=first;d<=last;d++)for(let i=0;i<3;i++)minutes[i]+=dailyOf(ctx,i,d)
  // De-duplicate by (at,k,day), the same key as FlowerAtlas.jsx: k implies the
  // grower type, so the same bloom cannot be counted twice via snapshots.
  const seen=new Set(),blooms=[]
  for(let pi=0;pi<ctx.periods.length;pi++){
    const p=ctx.periods[pi],recs=Array.isArray(p.records)?p.records:[]
    for(let n=0;n<recs.length;n++){
      const r=recs[n]
      if(!r||!Number.isFinite(r.day)||!inWeek(r.day))continue
      // L3: stable per-record fallback when at is missing; key unified with atlas.
      const key=Number.isFinite(r.at)
        ?r.at+'|'+r.k+'|'+r.day
        :(p.id!=null?p.id:pi)+'|'+n
      if(seen.has(key))continue
      seen.add(key)
      blooms.push({k:r.k,day:r.day,at:r.at,type:r.type})
    }
  }
  blooms.sort((a,b)=>num(a.at)-num(b.at)||num(a.k)-num(b.k)||num(a.day)-num(b.day)||num(a.type)-num(b.type))
  const flowers=[0,0,0]
  for(const b of blooms)if(b.type>=0&&b.type<=2)flowers[b.type]++
  const jointRuns=ctx.runs.filter(r=>r.type===2&&inWeek(r.day))
  return {
    id:String(first),first,last,category:'每周',
    complete:ctx.today>=last+1,
    minutes,flowers,total:blooms.length,
    jointDays:new Set(jointRuns.map(r=>r.day)).size,
    blooms,moment:pickMoment(blooms,jointRuns),lines:[],
    hasRecords:ctx.runs.some(r=>inWeek(r.day))||blooms.length>0,
  }
}

const dur=v=>{
  const m=Math.max(0,Math.round(num(v))),h=Math.floor(m/60),r=m%60
  return h?(r?`${h} 小时 ${r} 分钟`:`${h} 小时`):`${r} 分钟`
}
const clockText=at=>{
  if(!Number.isFinite(at))return ''
  const d=new Date(at),m=d.getMinutes()
  return `${d.getHours()} 点${m?` ${m} 分`:'整'}`
}
// L4: never let an out-of-range k fall back to the first legacy flower name.
function composeLines(w,preview){
  if(!w.hasRecords)return preview?[
    '这一周还没结束。',
    '信纸上还没有专注记录，先把日期写在这里。',
    '等第一段专注结束，再回来读一读吧。',
  ]:[]
  const [a,b,together]=w.minutes
  const joint=w.flowers[2]
  const lead=preview?'这一周还没结束，':w.jointDays===7?'从周一到周日，':'这一周，'
  const lines=[lead+(w.jointDays
    ?(w.jointDays===7?'七天里都有一段时间属于我们。':'有 '+w.jointDays+' 天，我们在同一段时间里各自忙着。')
    :a&&b?'我们在不同的时间里，各自留下一些专注的时光。':'花园里只留下一串脚印。')]
  if(w.total){
    const m=w.moment
    const when=stamp(m.day)+(Number.isFinite(m.at)?(dayIndex(m.at)===m.day?' '+clockText(m.at):' 夜里'):'')
    lines.push(when+'，'+(m.type===2?'我们一起种出的':'一朵')+kindName(m.k)+'开了。')
    lines.push('它的花语是「'+kindVerse(m.k)+'」。')
    if(w.total>1)lines.push('这一页收下了 '+w.total+' 朵花'+(joint?'，其中 '+joint+' 朵是一起种的。':'，都是各自种下的玫瑰。'))
    else lines.push('这一周只开了这一朵，刚好夹在信里。')
  }else{
    if(together)lines.push('两个计时器一起走过了 '+dur(together)+'。')
    else lines.push('这一页记下了专注的时间。')
    lines.push('这周还没有花开，留一点空白，等下一朵。')
  }
  return lines
}

export function weeklyLetters(book,now){
  const ctx=contextOf(book,now)
  const currentFirst=weekStart(ctx.today)
  let start=currentFirst,end=currentFirst,minDay=Infinity,maxDay=-Infinity
  for(const r of ctx.runs){
    if(r.day<minDay)minDay=r.day
    if(r.day>maxDay)maxDay=r.day
  }
  for(const p of ctx.periods)for(const r of (Array.isArray(p.records)?p.records:[])){
    if(!r||!Number.isFinite(r.day))continue
    if(r.day<minDay)minDay=r.day
    if(r.day>maxDay)maxDay=r.day
  }
  if(minDay!==Infinity)start=Math.min(start,weekStart(minDay))
  if(maxDay!==-Infinity)end=Math.max(end,weekStart(maxDay))
  const weeks=[]
  for(let first=end;first>=start;first-=7)weeks.push(makeWeek(first,first+6,ctx))
  for(const w of weeks)w.lines=composeLines(w,false)
  const letters=weeks.filter(w=>w.complete&&w.hasRecords)
  const base=weeks.find(w=>w.first===currentFirst)
  const preview={...base,complete:false,lines:composeLines(base,true)}
  return {letters,preview,weeks,empty:letters.length===0&&!preview.hasRecords} // M8
}
