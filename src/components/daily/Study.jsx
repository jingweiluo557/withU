import { useEffect, useState } from 'react'
import { Check, ChevronRight, Dumbbell, Plus, SlidersHorizontal, Timer, Trash2 } from 'lucide-react'
import { useSpace } from '../../context/SpaceContext.jsx'
import { useDaily } from '../../context/DailyContext.jsx'
import { useFitness } from '../../context/FitnessContext.jsx'
import { CatAvatar } from '../Illustrations.jsx'
import { Sheet } from '../Sheet.jsx'
import { dateKey } from '../../lib/diary.js'
import { presenceFor, previewMinutes, studyPreview } from '../../lib/activity.js'
import { duration, planFor, taskProgress, timeAdvice, usualHours } from '../../lib/planner.js'
import { DailyDate, DailyHeader, Perspective } from './DailyShared.jsx'
import { StudyBars } from './DailyCharts.jsx'
import './planner.css'

const hoursFor=(schedule,date)=>schedule?.exception?.date===date?schedule.exception.hours:schedule?.usual || usualHours

function Hours({date,onClose}) {
  const {data,saveHours}=useDaily()
  const [once,setOnce]=useState(data.schedule?.exception?.date===date)
  const [hours,setHours]=useState(hoursFor(data.schedule,date))
  const [error,setError]=useState('')
  function changeBlock(i,pair){
    setHours({...hours,blocks:hours.blocks.map((v,j)=>i===j?pair:v)})
  }
  return <Sheet title="我的时间偏好" onClose={onClose}>
    <form className="dr-form" onSubmit={async e=>{
      e.preventDefault()
      if(hours.blocks.some(([a,b])=>a>=b)) return setError('同一天里，结束时间需要晚于开始时间。')
      if(await saveHours(date,hours,once)) onClose()
    }}>
      <div className="plan-switch">{[false,true].map(value=><button key={String(value)} type="button" aria-pressed={once===value}
        onClick={()=>{setOnce(value);setError('');setHours(value?hoursFor(data.schedule,date):data.schedule?.usual || usualHours)}}>
        {value?'仅今天':'平时'}
      </button>)}</div>
      <label>计划结束时间<input type="time" value={hours.end} required onChange={e=>setHours({...hours,end:e.target.value})}/></label>
      {hours.blocks.map(([a,b],i)=><div className="plan-block" key={i}>
        <label>占用开始<input type="time" value={a} required onChange={e=>changeBlock(i,[e.target.value,b])}/></label>
        <label>占用结束<input type="time" value={b} required onChange={e=>changeBlock(i,[a,e.target.value])}/></label>
        <button type="button" aria-label="移除时段" onClick={()=>setHours({...hours,blocks:hours.blocks.filter((_,j)=>j!==i)})}><Trash2 size={16}/></button>
      </div>)}
      <button className="dr-dashed-add" type="button" onClick={()=>setHours({...hours,blocks:[...hours.blocks,['12:00','13:00']]})}>＋ 固定占用时段</button>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button">{once?'仅今天使用':'保存为平时安排'}</button>
    </form>
  </Sheet>
}

function PersonPlan({study,owner,sleep,timer,date}) {
  const {people}=useSpace()
  const {tasks,total,done,percent,rest}=planFor(study,owner)
  const label=people[owner].label
  const linked=timer?.taskId && timer.date===date && tasks.find(t=>t.id===timer.taskId)
  const active=linked || tasks.find(t=>!t.done && !t.deferred && t.spent)
  const live=linked && !sleep && (timer.paused?'已暂停':'专注中')
  const recent=done.slice(-2).map(t=>t.title).join('、')
  const empty=rest?'今天休息':sleep || '还没安排'
  return <div className={'plan-person '+owner}>
    <CatAvatar variant={people[owner].color} size={39} label={label}/>
    <div>
      <div className="plan-line"><strong>{label}</strong>
        <span>{total?'计划 '+duration(total)+' · '+done.length+'/'+tasks.length+' 项':empty}</span>
        <b>{total?percent+'%':'—'}</b>
      </div>
      <div className="plan-track" role="progressbar" aria-label={label+'的任务完成度'} aria-valuenow={percent}
        aria-valuetext={total?percent+'%':empty}>
        {tasks.map(t=><i key={t.id} style={{flex:t.durationMin}} className={t.done?'done':''}>
          {!t.done && <em style={{width:Math.min(100,100*(t.spent+previewMinutes(t,timer,date))/t.durationMin)+'%'}}/>}
        </i>)}
      </div>
      {total>0 && <p>{sleep && sleep+' · '}{live ? live+' · '+linked.title+' · '+timer.time :
        (recent?'已完成'+recent:active?'':'还没有完成项')+(active?(recent?' · ':'')+active.title+' 已投入 '+duration(active.spent):'')}
        {tasks.some(t=>t.deferred)?' · 已顺延 '+tasks.filter(t=>t.deferred).length+' 项':''}</p>}
    </div>
  </div>
}

export function StudyProgress({ study, perspective, date, compact=false }) {
  const {data,setRest}=useDaily()
  const {fitness}=useFitness()
  const [edit,setEdit]=useState(false)
  const [now,setNow]=useState(()=>new Date())
  const ticking=!!(data.timer?.running || data.partnerTimer?.running)
  useEffect(()=>{
    const tick=()=>setNow(new Date())
    tick()
    const handle=setInterval(tick,ticking?1000:30000)
    document.addEventListener('visibilitychange',tick)
    return ()=>{clearInterval(handle);document.removeEventListener('visibilitychange',tick)}
  },[ticking])
  const mine=perspective!=='partner'
  const today=date===dateKey(now)
  const self=presenceFor(data,fitness,'me',now)
  const partner=presenceFor(data,fitness,'partner',now)
  const report=mine && today && !self.state.asleep && timeAdvice(studyPreview(study,self.timer,date),now.getHours()*60+now.getMinutes(),hoursFor(data.schedule,date))
  const both=perspective==='both'
  const complete=both && ['me','partner'].every(owner=>planFor(study,owner).percent===100)
  return <div className="plan-overview">
    {!compact && <div className="plan-line"><strong>{today?'今天的计划':'当日计划'}</strong>
      {mine && today && <button onClick={()=>setEdit(true)}><SlidersHorizontal size={15}/>时间偏好</button>}
    </div>}
    {mine && <PersonPlan study={study} owner="me" sleep={today && self.state.plan} timer={self.timer} date={date}/>}
    {(both || !mine) && <PersonPlan study={study} owner="partner" sleep={today && partner.state.plan} timer={partner.timer} date={date}/>}
    {complete && <div className="plan-pair"><CatAvatar variant="ginger" size={30} label=""/>♥<CatAvatar variant="cream" size={30} label=""/> 一起完成啦</div>}
    {!compact && report && <section className={'plan-note '+report.tone}>
      <strong>{report.title}</strong>
      {report.calc && <p>{report.calc}</p>}
      <p>{report.advice}</p>
      {!planFor(study,'me').total && <button onClick={()=>setRest(date,!study.rest)}>{study.rest?'取消休息':'今天休息'}</button>}
    </section>}
    {edit && <Hours date={date} onClose={()=>setEdit(false)}/>}
  </div>
}

function Remaining({task,date}) {
  const {editTask}=useDaily()
  const [draft,setDraft]=useState(null)
  function save(n){
    setDraft(null)
    if(Number.isInteger(n) && n>=1 && n<=1440 && n!==task.left)
      return editTask(date,task.id,{estimate:{minutes:n,at:task.spent}})
  }
  return <div className="plan-adjust">
    <button aria-label="减少五分钟" disabled={task.left<=1} onMouseDown={e=>e.preventDefault()} onClick={()=>save(Math.max(1,Number(draft??task.left)-5))}>−</button>
    <label>还需<input type="number" inputMode="numeric" min={1} max={1440} step={1} aria-label={task.title+'还需多少分钟'}
      value={draft??(task.left || '')} placeholder="待估" onFocus={e=>e.target.select()} onChange={e=>setDraft(e.target.value)}
      onBlur={e=>save(e.target.valueAsNumber)} onKeyDown={e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape')setDraft(null)}}/>分钟</label>
    <button aria-label="增加五分钟" disabled={task.left>=1440} onMouseDown={e=>e.preventDefault()} onClick={()=>save(Math.min(1440,Number(draft??task.left)+5))}>＋</button>
    {task.estimate && <button onClick={()=>editTask(date,task.id,{estimate:undefined})}>自动</button>}
    {draft!==null && (!Number.isInteger(+draft)||+draft<1||+draft>1440) && <small>请输入 1–1440 的整数，做完可直接勾选。</small>}
  </div>
}

export function TaskList({ date, perspective, compact=false, onAdd, onDelete }) {
  const {people,cloud,saving}=useSpace()
  const {getDay,toggleTask,editTask,moveTask,data}=useDaily()
  const {fitness}=useFitness()
  const study=getDay(date).study
  const [error,setError]=useState('')
  const [link,setLink]=useState(null)
  const tasks=study.tasks.filter(t=>perspective==='both' || t.owner===perspective || t.owner==='shared')
  const workouts=fitness.records.filter(r=>r.date===date && r.user==='me' && !study.tasks.some(t=>t.workout===r.id))
  const candidates=tasks.filter(t=>t.owner==='me' && !t.done && !t.deferred)
  const target=candidates.find(t=>t.id===link?.taskId)
  const closeLink=()=>setLink(null)
  if(!tasks.length) return <div className="dr-empty-tasks"><p>这一天还没安排任务。</p>{compact && perspective!=='partner' && <button onClick={onAdd}>＋ 添加任务</button>}</div>
  return <div className="dr-task-list">
    {!compact && workouts.length>0 && candidates.length>0 && <button className="plan-link"
      onClick={()=>setLink({taskId:candidates.length===1?candidates[0].id:null})}>
      <Dumbbell size={15}/>关联已完成的训练
    </button>}
    {(compact?tasks.slice(0,3):tasks).map(raw=>{
      const t=taskProgress(raw,study,raw.owner==='partner'?'partner':'me')
      const readOnly=cloud && t.owner==='partner'
      const personal=t.owner==='me' && !compact
      const active=data.timer?.taskId===t.id && ['running','paused'].includes(data.timer.status)
      const workout=fitness.records.find(w=>w.id===t.workout && w.user===t.owner && w.date===date)
      const owner=t.owner==='shared'?'共同':people[t.owner].label
      return <div key={t.id} className="plan-entry">
        <div className={'dr-task '+(t.done?'done':'')}>
          <button className="dr-task-toggle" disabled={readOnly||!!t.deferred||saving} role="checkbox" aria-checked={t.done}
            aria-label={'完成任务：'+t.title} onClick={()=>toggleTask(date,t.id)}>
            <span>{t.done && <Check size={12}/>}</span>
            <div><p>{t.priority && <b className="plan-star">★ </b>}{t.title}</p>
              <small>{owner} · {t.deferred?'已顺延':t.done?'已完成':'预计 '+duration(t.durationMin)}
              {t.spent>0 && ' · 已专注 '+duration(t.spent)}{t.continuous && !t.done && ' · 连续'}
              {workout?' · 已关联训练 '+duration(workout.durationMin):t.workout?' · 训练记录已移除':''}</small>
            </div>
          </button>
          {personal && !t.done && <button className="plan-move" disabled={saving || active} onClick={async()=>{
            setError('')
            if(!await moveTask(date,t.id)) setError('请核对剩余时间、计时状态和次日任务，已开始的任务不能撤回。')
          }}>{t.deferred?'撤销顺延':'顺延'}</button>}
          {!compact && !readOnly && !t.deferred && <button className="dr-task-delete" aria-label={'删除任务：'+t.title} onClick={()=>onDelete(t)}><Trash2 size={14}/></button>}
        </div>
        {personal && !t.done && !t.deferred && !active && <Remaining date={date} task={t}/>}
      </div>
    })}
    {error && <p className="form-error" role="alert">{error}</p>}
    {link && <Sheet title={target?'关联并完成任务':'选择对应任务'} onClose={closeLink}
      subtitle={target?target.title+' · 选择当天的一次训练，时长只记录一次。':undefined}>
      {!candidates.length || !workouts.length ? <p>任务或训练已更新，请重新选择。</p> :
        target ? workouts.map(w=><button className="action-row" key={w.id} disabled={saving} onClick={async()=>{
          if(await editTask(date,target.id,{workout:w.id,done:true})) closeLink()
        }}>{w.customContent || w.mainTag || '训练'} · {duration(w.durationMin)}</button>) :
        candidates.map(t=><button className="action-row" key={t.id} onClick={()=>setLink({taskId:t.id})}>{t.title}</button>)}
    </Sheet>}
  </div>
}

export function Study({ date, onDate, perspective, onPerspective, onAdd, onGoal, onDelete, onFocus, onBack, onFeedback }) {
  const {data,getDay}=useDaily()
  const {cloud}=useSpace()
  const study=getDay(date).study
  const tasks=study.tasks.filter(t=>perspective==='both'||t.owner===perspective||t.owner==='shared')
  const today=date===dateKey(new Date())
  return <div className="dr-page page-enter">
    <DailyHeader title="任务清单" onBack={onBack} onFeedback={onFeedback}/>
    <div className="dr-page-body">
      <div className="dr-detail-controls"><DailyDate date={date} onChange={onDate} compact/><Perspective value={perspective} onChange={onPerspective}/></div>
      <section className="dr-card"><StudyProgress date={date} study={study} perspective={perspective}/></section>
      <section className="dr-card">
        <div className="dr-section-heading"><h3>{today?'今日任务清单':'当日任务清单'}</h3><span>{tasks.filter(t=>t.done).length} / {tasks.length} 已完成</span></div>
        <TaskList date={date} perspective={perspective} onAdd={onAdd} onDelete={onDelete}/>
        {(!cloud || perspective!=='partner') && <button className="dr-dashed-add" onClick={onAdd}><Plus size={15}/>{today?'添加今日任务':'添加任务'}</button>}
      </section>
      <section className="dr-card">
        <div className="plan-line"><strong>近 7 日专注</strong>{perspective!=='partner' && <button onClick={onGoal}>专注目标 <ChevronRight size={13}/></button>}</div>
        <StudyBars data={data} date={date}/>
        <button className="dr-focus-entry" onClick={onFocus}><span className="dr-focus-entry-icon"><Timer size={22}/></span><div><h3>开启番茄钟</h3><p>关联任务，记录实际投入的时间。</p></div><ChevronRight size={15}/></button>
      </section>
      <p className="dr-page-footnote">按计划时长显示完成比例，斜纹表示已投入。勾选不会增加专注时长。</p>
    </div>
  </div>
}
