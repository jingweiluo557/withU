import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Heart, MoonStar, Sun, Undo2 } from 'lucide-react'
import { Avatar, useSpace } from '../context/SpaceContext.jsx'
import { useDaily } from '../context/DailyContext.jsx'
import { useFitness } from '../context/FitnessContext.jsx'
import { presenceFor } from '../lib/activity.js'
import { ActivityArt, ActivityBadge, SharedSprouts } from './ActivityBadge.jsx'
import { dateKey, dayLabel } from '../lib/diary.js'
import { shiftDate } from '../lib/daily.js'
import { clockText, intervalMinutes, sleepEntry, sleepLength, sleepState, validSleep } from '../lib/sleep.js'
import { Sheet } from './Sheet.jsx'
import './sleep.css'

const owners=['me','partner']
const read=(nights,key)=>validSleep(nights?.[key]) ? nights[key] : null

function Face({owner,state,size=64,activity,online}) {
  return <div className={'avatar-ring sleep-face '+(state.asleep?'dreaming':'')}>
    <Avatar owner={owner} size={size} asleep={state.asleep}/>
    {online && <span className="online-dot" role="img" aria-label="在线" title="在线"/>}
    {state.asleep && <span className="sleep-zzz" aria-hidden="true">z Z</span>}
    {activity ? <ActivityArt activity={activity}/> :
      state.asleep ? <MoonStar className="sleep-icon" size={21} aria-hidden="true"/> :
      state.awake && <Sun className="sleep-icon" size={22} aria-hidden="true"/>}
  </div>
}

function Member({owner,state,open,punch,busy,activity}) {
  const {people,cloud,online}=useSpace()
  const person=people[owner]
  const mine=owner==='me'
  const action=mine && state.action
  const available=mine || !cloud || person.user_id
  const details=()=>open(state.night)
  return <div className="person sleep-person" data-owner={owner} data-activity={activity?.kind}>
    <Face owner={owner} state={state} activity={activity} online={online?.[person.role]}/>
    <p>{person.label}</p><span className="person-name">{person.name}</span>
    {available && activity && <ActivityBadge activity={activity}/>}
    {available && (action ? <>
      <button className={'sleep-punch '+action} disabled={busy} onClick={punch}>
        {action==='wake'?<><Sun size={16}/>早安</>:<><MoonStar size={15}/>晚安</>}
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
    <p>从晚安到早安，缺少任一时间的夜晚不计入平均。</p>
  </section>
}

function NightEditor({night,initial,save,close,busy}) {
  const [bed,setBed]=useState(clockText(initial?.bed))
  const [wake,setWake]=useState(clockText(initial?.wake))
  const [error,setError]=useState('')
  const [confirm,setConfirm]=useState(false)
  const next=shiftDate(night,1)
  const submit=async e=>{
    e.preventDefault()
    const result=confirm?{row:null}:sleepEntry(night,bed,wake)
    if(result.error) return setError(result.error)
    if(await save(night,result.row,initial)) close()
    else setError('未能保存，请核对最新记录后再试。')
  }
  return <form className="sleep-edit" onSubmit={submit}>
    {confirm ? <p>移除我在 {dayLabel(night)} 晚的记录？</p> : <>
      <div className="sleep-two">
        <label>休息 · {dayLabel(bed && bed<'12:00'?next:night)}
          <input type="time" value={bed} onChange={e=>{setBed(e.target.value);setError('')}}/>
        </label>
        <label>起床 · {dayLabel(next)}
          <input type="time" value={wake} onChange={e=>{setWake(e.target.value);setError('')}}/>
        </label>
      </div>
      <small>可以只记一项。凌晨休息请选前一晚，日期会自动换算。</small>
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="sleep-actions">
      {initial && !confirm && <button type="button" disabled={busy} onClick={()=>{setError('');setConfirm(true)}}>移除记录</button>}
      <button type="button" disabled={busy} onClick={close}>取消</button>
      <button className="sleep-save" disabled={busy}>{confirm?'确认移除':'保存'}</button>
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
        <span>休息　{clockText(row?.bed)||'—'}</span>
        <span>起床　{clockText(row?.wake)||'—'}</span>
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
  const save=async(night,row,before)=>{
    if(pending.current || saving) return false
    pending.current=true
    try {return await saveSleep(night,row,before)}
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

export function SleepPair({children}) {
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
  const quiet=theirs?.kind==='focus' && !theirs.paused
  const together=quiet && mine?.kind==='focus' && !mine.paused
  const punch=async()=>{
    setMessage('')
    const at=new Date()
    const {action,actionNight:night}=sleepState(sleep.me,at)
    if(!action || action!==me.action || night!==me.actionNight) {
      setNow(at);setMessage('时间已更新，请再点一次。');return
    }
    const before=read(sleep.me,night)
    if(before?.[action]!=null) return
    const row={bed:null,wake:null,...before,[action]:at.setSeconds(0,0)}
    if(!validSleep(row)) return setMessage('两次打卡至少要间隔一分钟，可以撤销刚才的记录。')
    if(await save(night,row,before)) setUndo({night,row,before})
    else setMessage('未能确认打卡，请刷新核对。')
  }
  const revert=async()=>{
    if(!undo) return
    setMessage('')
    if(!await save(undo.night,undo.before,undo.row)) setMessage('未能撤销，请查看最新记录。')
    setUndo(null)
  }
  const show=night=>{setMessage('');setUndo(null);open(night)}
  return <>
    <div className={'couple-row sleep-pair'+(me.asleep?' left-night':'')+(partner.asleep?' right-night':'')}>
      <svg className="couple-thread" viewBox="0 0 400 90" aria-hidden="true"><path d="M40 46C120-6 269 104 360 43" stroke="#d6a6a7" strokeWidth="1.5" strokeDasharray="4 6" fill="none"/></svg>
      <Member owner="me" state={me} open={show} punch={punch} busy={saving} activity={mine}/>
      <div className="days-pill">
        {both && <div className="sleep-sky" aria-hidden="true">✦ <MoonStar size={23}/> ✧</div>}
        <span>在一起已经</span><div><strong>{days}</strong><span>天</span></div>
        <Heart className="pill-heart" size={12} fill="currentColor"/>
        {together && <SharedSprouts/>}
      </div>
      <Member owner="partner" state={partner} open={show} activity={theirs}/>
    </div>
    {undo && <div className="sleep-undo" role="status">已记下{undo.row.wake?'早安':'晚安'}
      <button disabled={saving} onClick={revert}><Undo2 size={13}/>撤销</button>
    </div>}
    {message && <p role="alert" className="sleep-message">{message}</p>}
    {!quiet && children}
    {start && <Records start={start} close={()=>open(null)}/>}
  </>
}
