import {PostButton} from './PostDesk.jsx'
import { StatusCharm, StatusSheet } from './StatusCharm.jsx'
import { avatarMood } from '../lib/avatarMood.js'
import { GardenEntry } from './Garden.jsx'
import { HomeVines, OpenFrame, vineGrowth } from './HomeVines.jsx'
import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Heart, MoonStar, Sun, Undo2 } from 'lucide-react'
import { Avatar, useSpace } from '../context/SpaceContext.jsx'
import { useDaily } from '../context/DailyContext.jsx'
import { useFitness } from '../context/FitnessContext.jsx'
import { presenceFor } from '../lib/activity.js'
import { ActivityArt, ActivityBadge } from './ActivityBadge.jsx'
import { dateKey, dayLabel } from '../lib/diary.js'
import { shiftDate } from '../lib/daily.js'
import { segmentsOf, sleepRow, punchSleep, clockText, intervalMinutes, sleepEntry, sleepLength, sleepState, validSleep } from '../lib/sleep.js'
import { Sheet } from './Sheet.jsx'
import './sleep.css'

const owners=['me','partner']
const read=(nights,key)=>validSleep(nights?.[key]) ? nights[key] : null

function Face({owner,state,size=58,activity,online,mood,show,available}) {
  const {people}=useSpace()
  const action=owner==='me'?'设置我的状态':'查看'+people[owner].label+'的状态'
  return <button type="button" className={'avatar-ring sleep-face '+(state.asleep?'dreaming':'')}
    disabled={!available} aria-haspopup="dialog" aria-label={action+'，'+(mood?.label||'无状态')+(online?'，在线':'')} onClick={show}>
    <Avatar garden owner={owner} size={size} asleep={state.asleep}/>
    <StatusCharm mood={mood}/>
    {online && <span className="online-dot" role="img" aria-label="在线" title="在线"/>}
    {state.asleep && !mood && <span className="sleep-zzz" aria-hidden="true">z Z</span>}
    {activity ? <ActivityArt activity={activity}/> :
      state.asleep ? <MoonStar className="sleep-icon" size={21} aria-hidden="true"/> :
      state.awake && <Sun className="sleep-icon" size={22} aria-hidden="true"/>}
  </button>
}

function Member({owner,state,open,punch,busy,activity}) {
  const {people,cloud,online}=useSpace()
  const {data}=useDaily()
  const [viewing,view]=useState(false)
  const person=people[owner]
  const mine=owner==='me'
  const until=mine?data.avatarUntil:data.partnerUntil
  const mood=until&&until<=Date.now()?null:avatarMood(mine?data.avatarStatus:data.partnerStatus)
  const action=mine && state.action
  const available=mine || !cloud || person.user_id
  const details=()=>open(state.night)
  return <div className="person sleep-person" data-owner={owner} data-activity={activity?.kind}>
    <Face owner={owner} state={state} activity={activity} online={online?.[person.role]}
      mood={mood} show={()=>view(true)} available={available}/>
    <p>{person.label}</p><span className="person-name">{person.name}</span>
    {mood && <button type="button" className="mood-tag" style={{background:mood.paper,color:mood.ink}}
      onClick={()=>view(true)} aria-haspopup="dialog">{mood.label}</button>}
    {viewing && <StatusSheet owner={owner} mood={mood} asleep={state.asleep} close={()=>view(false)}/>}
    {available && activity && <ActivityBadge activity={activity}/>}
    {available && (action ? <>
      <button className={'sleep-punch '+action} disabled={busy} onClick={punch}>
        {action==='wake'?<><Sun size={16}/>早安</>:<><MoonStar size={15}/>{state.again?'再睡会儿':'晚安'}</>}
      </button>
      <button className="sleep-stamp" onClick={details} aria-label={'我的睡眠记录，'+(state.stamp||'未记录')}>
        {state.stamp || (activity?'睡眠未记录':'未记录')}
      </button>
    </> : <button className="sleep-read" onClick={details} aria-label={person.label+'的睡眠记录，'+state.label}>
      <b>{activity && !state.stamp?'睡眠未记录':state.label}</b>{state.stamp && <span>{state.stamp}</span>}
    </button>)}
  </div>
}

function Trends({end,sleep,people,night,select}) {
  const days=Array.from({length:7},(_,i)=>shiftDate(end,i-6))
  const series=owners.map(owner=>days.map(key=>intervalMinutes(read(sleep[owner],key))))
  const max=Math.max(600,...series.flat())
  return <section className="sleep-trends">
    <h3>近七晚 <small>平均休息时长</small></h3>
    <div className="sleep-legend">{series.map((values,i)=>{
      const full=values.filter(n=>n!=null)
      const avg=full.length ? Math.round(full.reduce((x,y)=>x+y,0)/full.length) : null
      return <span key={i}>{people[owners[i]].label} {sleepLength(avg)}</span>
    })}</div>
    <div className="sleep-bars">{days.map((key,j)=>
      <button key={key} aria-pressed={key===night} onClick={()=>select(key)}
        aria-label={dayLabel(key)+'晚，'+owners.map((owner,i)=>people[owner].label+(sleepLength(series[i][j]))).join('，')}>
        <span>{series.map((values,i)=><i key={i} style={{height:100*values[j]/max+'%'}}/>)}</span>
        <b>{+key.slice(8)}</b>
      </button>)}</div>
    <p>每晚合计各段睡眠，清醒间隔与未记全的夜晚不计入平均。</p>
  </section>
}

function NightEditor({night,initial,save,close,busy}) {
  const [parts,setParts]=useState(()=>initial ? segmentsOf(initial).map(s=>({bed:clockText(s.bed),wake:clockText(s.wake)})) : [{bed:'',wake:''}])
  const update=(i,field,value)=>{setParts(parts.map((p,j)=>i===j?{...p,[field]:value}:p));setError('')}
  const [error,setError]=useState('')
  const [confirm,setConfirm]=useState(false)
  const [verified,verify]=useState('')
  const draft=JSON.stringify(parts)
  const preview=parts.map(p=>sleepEntry(night,p.bed,p.wake).row)
  const minutes=preview.every(Boolean)?intervalMinutes(sleepRow([...preview].sort((a,b)=>a.bed-b.bed))):null
  const unusual=minutes!=null && minutes>=14*60
  const next=shiftDate(night,1)
  const submit=async e=>{
    e.preventDefault()
    let row=null
    if(!confirm){
      const results=parts.map(p=>sleepEntry(night,p.bed,p.wake))
      const bad=results.find(r=>r.error)
      if(bad)return setError(bad.error)
      row=sleepRow(results.map(r=>r.row).sort((a,b)=>a.bed-b.bed))
      if(!validSleep(row))return setError('时段重叠，或上一段还未记全。请核对时间。')
    }
    if(!confirm && unusual && verified!==draft){
      verify(draft);setError('这晚合计 '+sleepLength(minutes)+'，请核对起床日期。确认无误可再次保存。');return
    }
    if(await save(night,row,initial)) close()
    else setError('未能保存，请核对最新记录后再试。')
  }
  return <form className="sleep-edit" onSubmit={submit}>
    {confirm ? <p>移除我在 {dayLabel(night)} 晚的记录？</p> : <>
      {parts.map(({bed,wake},i)=><fieldset key={i}>
        <legend>第 {i+1} 段</legend>
        <div className="sleep-two">
          <label>休息 · {dayLabel(bed && bed<'12:00'?next:night)}
            <input type="time" value={bed} onChange={e=>update(i,'bed',e.target.value)}/>
          </label>
          <label>起床 · {dayLabel(bed>='12:00' && wake>bed ? night : next)}
            <input type="time" value={wake} onChange={e=>update(i,'wake',e.target.value)}/>
          </label>
        </div>
        {parts.length>1 && <button type="button" onClick={()=>{setParts(parts.filter((_,j)=>i!==j));setError('')}}>移除这段</button>}
      </fieldset>)}
      <button className="more-sleep" type="button" onClick={()=>setParts([...parts,{bed:'',wake:''}])}>＋ 再加一段</button>
      {minutes!=null&&<p className="wu-sum" aria-live="polite">合计 {sleepLength(minutes)}</p>}
      <small>凌晨入睡请选前一晚。中间醒着的时间会自动扣除。</small>
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="sleep-actions">
      {initial && !confirm && <button type="button" disabled={busy} onClick={()=>{setError('');setConfirm(true)}}>移除记录</button>}
      <button type="button" disabled={busy} onClick={close}>取消</button>
      <button className="sleep-save" disabled={busy}>{confirm?'确认移除':unusual&&verified===draft?'确认保存':'保存'}</button>
    </div>
  </form>
}

function Records({start,close}) {
  const {sleep,now,save,busy}=useSleep()
  const {people}=useSpace()
  const [night,select]=useState(start)
  const [draft,edit]=useState(null)
  const today=dateKey(now)
  const end=now.getHours()>=18 || owners.some(o=>read(sleep[o],today)) ? today : shiftDate(today,-1)
  const mine=read(sleep.me,night)
  return <Sheet title="睡眠记录" className="sleep-sheet" onClose={close}>
    <div className="sleep-date">
      <label>夜晚 <input type="date" value={night} max={today} disabled={!!draft}
        onChange={e=>{const key=e.target.value;if(key && key<=today) select(key)}}/></label>
      {!draft && <button onClick={()=>edit({initial:mine})}>{mine?'修改我的时间':'补记我的时间'}</button>}
    </div>
    <div className="sleep-two">{owners.map(owner=>{
      const row=read(sleep[owner],night)
      const state=sleepState(sleep[owner],now)
      const asleep=state.asleep && state.night===night
      const length=intervalMinutes(row)
      return <section className="sleep-card" key={owner}>
        <Face owner={owner} state={{asleep,awake:!!row?.wake}} size={42}/>
        <h3>{people[owner].label}</h3>
        <b>{length!=null?sleepLength(length):asleep?'休息中':row?.bed?'未记起床':row?.wake?'未记休息':'未记录'}</b>
        {row?.segments ? row.segments.map((p,i)=><span key={i}>{clockText(p.bed)} – {clockText(p.wake)||'待起床'}</span>) : <>
          <span>休息　{clockText(row?.bed)||'—'}</span><span>起床　{clockText(row?.wake)||'—'}</span>
        </>}
      </section>
    })}</div>
    {draft ? <NightEditor night={night} initial={draft.initial} busy={busy} save={save} close={()=>edit(null)}/> :
      <Trends end={end} sleep={sleep} people={people} night={night} select={select}/>}
  </Sheet>
}

function useSleep(ticking=false) {
  const {saving}=useSpace()
  const {data,saveSleep}=useDaily()
  const sleep=data.sleep||{}
  const [now,setNow]=useState(()=>new Date())
  const pending=useRef(false)
  useEffect(()=>{
    const tick=()=>setNow(new Date())
    tick()
    const timer=setInterval(tick,ticking?1000:30000)
    document.addEventListener('visibilitychange',tick)
    window.addEventListener('pageshow',tick)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('pageshow',tick)}
  },[ticking])
  const save=async(night,row,before,notice)=>{
    if(pending.current || saving) return false
    pending.current=true
    try {return await saveSleep(night,row,before,notice)}
    finally {pending.current=false;setNow(new Date())}
  }
  return {sleep,now,setNow,save,busy:saving}
}

export function SleepEntry({date}) {
  const [start,open]=useState(null)
  const {data}=useDaily()
  function show() {
    const now=new Date()
    const hasTonight=owners.some(owner=>read(data.sleep?.[owner],date))
    open(date===dateKey(now) && now.getHours()<18 && !hasTonight ? shiftDate(date,-1) : date)
  }
  return <>
    <button type="button" className="dr-card sleep-entry" onClick={show} aria-label="睡眠记录" aria-haspopup="dialog">
      <span className="dr-card-icon"><MoonStar size={20} aria-hidden="true"/></span>
      <span>睡眠记录<small>双人作息 · 近七晚趋势</small></span>
      <ChevronRight size={16} aria-hidden="true"/>
    </button>
    {start && <Records start={start} close={()=>open(null)}/>}
  </>
}

export function SleepPair({children,book}) {
  const {days}=useSpace()
  const {data}=useDaily()
  const {fitness}=useFitness()
  const ticking=!!(data.timer?.running || data.partnerTimer?.running || fitness.active.me || fitness.active.partner)
  const {sleep,now,setNow,save,busy:saving}=useSleep(ticking)
  const [start,open]=useState(null)
  const [undo,setUndo]=useState(null)
  const [message,setMessage]=useState('')
  useEffect(()=>{
    if(!undo) return
    const timer=setTimeout(()=>setUndo(null),10000)
    return ()=>clearTimeout(timer)
  },[undo])
  const {state:me,activity:mine}=presenceFor(data,fitness,'me',now)
  const {state:partner,activity:theirs}=presenceFor(data,fitness,'partner',now)
  const both=me.asleep && partner.asleep
  const growing=a=>a?.kind==='training' || (a?.kind==='focus' && !a.paused)
  const quiet=growing(theirs)
  const together=quiet && growing(mine)
  const punch=async()=>{
    setMessage('')
    const at=new Date()
    const {action,actionNight:night}=sleepState(sleep.me,at)
    if(!action || action!==me.action || night!==me.actionNight) {
      setNow(at);setMessage('时间已更新，请再点一次。');return
    }
    const before=read(sleep.me,night)
    const row=punchSleep(before,action,at.setSeconds(0,0))
    if(!validSleep(row)) return setMessage('两次打卡至少要间隔一分钟，可以撤销刚才的记录。')
    const id=crypto.randomUUID()
    if(await save(night,row,before,{action,id})) setUndo({night,row,before,id})
    else setMessage('未能确认打卡，请刷新核对。')
  }
  const revert=async()=>{
    if(!undo) return
    setMessage('')
    if(!await save(undo.night,undo.before,undo.row,{id:undo.id,undo:true})) setMessage('未能撤销，请查看最新记录。')
    setUndo(null)
  }
  const growth=vineGrowth(book,together,[!!growing(mine),!!quiet])
  // A manual choice survives timer ticks, until a new joint flower opens.
  const [choice,choose]=useState(null)
  const latest=growth.flowers.findLast(b=>b.type===2)
  const selected=latest && (choice?.latest===latest.at && growth.shared.find(b=>b.at===choice.at) || latest)
  const pick=at=>choose({at,latest:latest.at})
  const show=night=>{setMessage('');setUndo(null);open(night)}
  return <>
    <div className={'couple-row sleep-pair'+(me.asleep?' left-night':'')+(partner.asleep?' right-night':'')}>
      <HomeVines book={book} together={together} growth={growth} selected={selected} pick={pick}/>
      <Member owner="me" state={me} open={show} punch={punch} busy={saving} activity={mine}/>
      <div className="home-heart">
        <div className={'days-pill'+(together?' growing':'')}>
          <OpenFrame growth={growth}/>
          {both && <div className="sleep-sky" aria-hidden="true">✦ <MoonStar size={23}/> ✧</div>}
          <span>在一起已经</span><div><strong>{days}</strong><span>天</span></div>
          <Heart className="pill-heart" size={12} fill="currentColor"/>
        </div>
        <GardenEntry book={book} together={together} selected={selected}/>
      </div>
      <Member owner="partner" state={partner} open={show} activity={theirs}/>
    </div>
    {undo && <div className="sleep-undo" role="status">已记下{undo.row.wake?'早安':'晚安'}
      <button disabled={saving} onClick={revert}><Undo2 size={13}/>撤销</button>
    </div>}
    {me.asleep&&<PostButton type="sunrise" label="给明早的你留句话"/>}
    {message && <p role="alert" className="sleep-message">{message}</p>}
    {children?.(partner,theirs)}
    {start && <Records start={start} close={()=>open(null)}/>}
  </>
}
