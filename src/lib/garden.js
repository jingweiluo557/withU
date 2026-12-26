import {dailyMinutes,timerRanges,unionMs} from './focus.js'
import {jointKind} from './atlasCompat.js'
import {collectionReplay,GARDEN_OFFSET} from './gardenRarity.js'

const DAY=86400000, BLOOM=1800000
export const dayIndex=at=>Math.floor((+at+GARDEN_OFFSET)/DAY)
export const midnight=day=>day*DAY-GARDEN_OFFSET
export const gardenClock=at=>Number.isFinite(at)?new Date(at+GARDEN_OFFSET).toISOString().slice(11,16):''
export function stamp(day){
  const d=new Date(day*DAY)
  return (d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'
}

// Sweep both owners' start/end points. Two overlapping sources on one side
// still represent just one person, so a minute can grow only one kind of bud.
export function splitFocus(log,boundaries=[]){
  const points=[]
  for(const [who,start,end,estimated=false] of log){
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end<=start||end-start>366*DAY)continue
    points.push([start,who,1,estimated],[end,who,-1,estimated])
  }
  for(const t of boundaries)points.push([t,0,0])
  points.sort((a,b)=>a[0]-b[0])
  const runs=[],live=[0,0]
  let a=points[0]?.[0], estimates=0
  for(const [at,who,delta,estimated] of points){
    if(live[0]||live[1]){
      const type=live[0]&&live[1]?2:live[0]?0:1
      while(a<at){
        const day=dayIndex(a),b=Math.min(at,midnight(day+1))
        if(!(b>a))break
        runs.push({day,type,a,b,...(estimates>0 && {estimated:true})})
        a=b
      }
    }
    live[who]+=delta
    if(estimated)estimates+=delta
    a=at
  }
  return runs
}

function grow(runs,first,last,jointBase=0,pending=[]){
  const records=[],partial=[0,0,0],parts=[[],[],[]]
  const seed=first+1
  let joint=0
  for(const {day,type,a:start,b:end,estimated} of runs){
    // A sub-minute timer can still be discarded. Show its live overlap,
    // but wait for a savable minute before awarding a flower from it.
    if(pending.some(([a,b])=>a<end&&b>start))continue
    let a=start
    while(a<end){
      const b=Math.min(end,a+BLOOM-partial[type])
      parts[type].push({day,a,b,...(estimated && {estimated:true})})
      partial[type]+=b-a
      a=b
      if(partial[type]===BLOOM){
        // 'day' is the real bloom day of this run segment, not first/last/now.
        // Pre-switch this is exactly the old 2+(joint++ + seed)%6, per bloom.
        const k=type<2?type:jointKind(day,seed,joint,jointBase)
        if(type===2)joint++
        records.push({day,k,type,parts:parts[type],at:b})
        partial[type]=0
        parts[type]=[]
      }
    }
  }
  return {first,last,records,partial,runs,seed,span:last-first+1}
}

export function stats(d,first=d.first,last=d.last){
  const ms=[0,0,0],flowers=[0,0,0],days=new Set()
  for(const v of d.runs)if(v.day>=first&&v.day<=last){
    ms[v.type]+=v.b-v.a
    if(v.type===2)days.add(v.day)
  }
  for(const v of d.records)if(v.day>=first&&v.day<=last)flowers[v.type]++
  const minutes=[ms[0]+ms[2],ms[1]+ms[2],ms[2]].map((n,i)=>
    first===last && n && d.byDay ? d.byDay[i].get(first)??0 : Math.floor(n/60000))
  return {minutes,flowers,days:days.size,total:flowers.reduce((a,b)=>a+b,0)}
}

export function gardenBook(log,now,votes=[{},{}],rules,pending=[]){
  const today=dayIndex(now)
  const cuts=Object.keys(votes[0]).filter(k=>votes[1][k])
    .map(k=>Math.max(votes[0][k],votes[1][k])).filter(v=>Number.isSafeInteger(v)&&v<=now).sort((a,b)=>a-b)
  const runs=splitFocus(log,cuts)
  // Daily summaries use the same midnight rounding as the task chart.
  const totals=runs=>[0,1,2].map(i=>{
    const groups=new Map()
    for(const {a,b,day,type} of runs)if(type===2 || type===i){
      if(!groups.has(day))groups.set(day,[])
      groups.get(day).push([a,b])
    }
    return dailyMinutes(groups)
  })
  const batches=[]
  let cut=0
  for(const run of runs){
    let batch=batches.at(-1)
    while(cut<cuts.length && cuts[cut]<=run.a){cut++;batch=null}
    if(!batch || run.day-batch.at(-1).day>=4){batch=[];batches.push(batch)}
    batch.push(run)
  }
  const {state:collection,settle}=collectionReplay(rules,now)
  const letters=[],periods=[]
  let current
  let jointBase=0
  for(const batch of batches){
    const end=batch.at(-1),first=batch[0].day
    const closed=batch!==batches.at(-1) || today>=end.day+4 || cuts.at(-1)>=end.b
    // Only earlier, already-grown periods contribute to the shared-pool offset,
    // so the pool keeps progressing instead of restarting at every 花期.
    const d=grow(batch,first,closed?end.day:today,jointBase,pending)
    for(const r of d.records){
      settle(r)
      if(r.type===2)jointBase++
    }
    d.byDay=totals(batch)
    d.id=String(batch[0].a)
    periods.push(d)
    if(closed)letters.push({...d,category:'花期'})
    else current=d
  }
  // Month-end snapshots don't reset or re-count buds from the preceding month.
  const months=new Map()
  for(const v of runs){
    const day=new Date(v.day*DAY),year=day.getUTCFullYear(),month=day.getUTCMonth()
    const start=Date.UTC(year,month,1)/DAY,end=Date.UTC(year,month+1,1)/DAY-1
    if(end>=today)continue
    if(!months.has(start))months.set(start,{first:start,last:end,runs:[],category:'月度',span:end-start+1})
    months.get(start).runs.push(v)
  }
  const calendar=months.size?totals(runs):null
  for(const m of months.values()){
    const inMonth=v=>v.day>=m.first && v.day<=m.last
    // Use the original bloom dates and kinds across every season in the month.
    const records=periods.flatMap(p=>p.records.filter(inMonth))
    const snapshot={seed:m.first,records}
    letters.push({...m,byDay:calendar,snapshot,records})
  }
  letters.sort((a,b)=>b.last-a.last)
  const live=current||grow([],today,today)
  // Today's vines include sealed seasons, never monthly copies or old buds.
  const sameDay=periods.filter(p=>p.last===today)
  const daily=sameDay.some(p=>p!==live)?{...live,
    runs:sameDay.flatMap(p=>p.runs.filter(r=>r.day===today)),
    records:sameDay.flatMap(p=>p.records.filter(r=>r.day===today)),
    byDay:totals(sameDay.flatMap(p=>p.runs))
  }:live
  return {today,collection,current:live,daily,letters}
}

export function gardenFor(data,fitness,ownerFirst,now,rules){
  const log=[],active=[],votes=[],pending=[]
  const order=ownerFirst?['me','partner']:['partner','me']
  order.forEach((who,i)=>{
    const mine=who==='me',timer=mine?data.timer:data.partnerTimer,training=fitness.active[who]
    const collect=(range,estimated=false)=>{
      if(Array.isArray(range) && range[1]<=now)log.push([i,range[0],range[1],estimated])
    }
    for(const {study} of Object.values(data.days)){
      const sessions=mine?study?.sessions:study?.partnerSessions
      if(Array.isArray(sessions))for(const entry of sessions)if(Array.isArray(entry?.ranges))
        for(const range of entry.ranges)collect(range,entry.estimated===true)
    }
    if(timer?.mode==='focus' && (timer.running || timer.status==='paused')){
      const ranges=timerRanges(timer,now)
      if(unionMs(ranges)<60000)pending.push(...ranges)
      // Classify overlap on the first tick. The minimum for saving a timer
      // must not cause an individual flower to appear while both are here.
      for(const range of ranges)collect(range)
      if(!timer.running)active[i]='已暂停'
      else if(timer.countUp || timer.endsAt>now)active[i]='专注中'
    }
    if(training?.isTraining && training.startTime<=now){
      if(now-training.startTime<60000)pending.push([training.startTime,now])
      collect([training.startTime,now])
      active[i]='训练中'
    }
    votes.push((mine?data.gardenVotes:data.partnerVotes)||{})
  })
  return {...gardenBook(log,now,votes,rules,pending),active,votes,me:ownerFirst?0:1}
}
