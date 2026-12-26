import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import { GripVertical, Check, ChevronRight, Dumbbell, Plus, SlidersHorizontal, Timer, Trash2, MoreHorizontal, CalendarArrowUp, Pencil } from 'lucide-react'
import { useSpace } from '../../context/SpaceContext.jsx'
import { useDaily } from '../../context/DailyContext.jsx'
import { useFitness } from '../../context/FitnessContext.jsx'
import { CatAvatar } from '../Illustrations.jsx'
import { Sheet } from '../Sheet.jsx'
import { dateKey } from '../../lib/diary.js'
import { presenceFor, previewMinutes, studyPreview } from '../../lib/activity.js'
import { duration, planFor, taskInUse, taskProgress, timeAdvice, usualHours } from '../../lib/planner.js'
import { DailyDate, DailyHeader, Perspective } from './DailyShared.jsx'
import { StudyBars } from './DailyCharts.jsx'
import { FocusHistory } from './FocusHistory.jsx'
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

function PersonPlan({study,owner,sleep,timer,activity,date}) {
  const {people}=useSpace()
  const {tasks,total,done,percent,rest}=planFor(study,owner)
  const label=people[owner].label
  const linked=timer?.taskId && timer.date===date && tasks.find(t=>t.id===timer.taskId)
  const training=activity?.kind==='training' && activity.date===date ? activity : null
  const inTraining=training && tasks.find(t=>t.id===training.taskId)
  const active=linked || tasks.find(t=>!t.done && !t.deferred && t.spent)
  const live=linked && !sleep && (timer.paused?'已暂停':'专注中')
  const recent=done.slice().sort((a,b)=>(b.completedAt||0)-(a.completedAt||0))[0]?.title
  const empty=training?'临时训练':rest?'今天休息':sleep || '还没安排'
  return <div className={'plan-person '+owner}>
    <CatAvatar variant={people[owner].color} size={39} label={label}/>
    <div>
      <div className="plan-line"><strong>{label}</strong>
        <span>{total?'计划 '+duration(total)+' · '+done.length+'/'+tasks.length+' 项':empty}</span>
        <b title="按已勾选任务的预计时长计算">{total?percent+'%':'—'}</b>
      </div>
      <div className="plan-track" role="progressbar" aria-label={label+'的任务完成度'} aria-valuenow={percent}
        aria-valuetext={total?percent+'%':empty}>
        {tasks.map(t=><i key={t.id} style={{flex:t.durationMin}} className={t.done?'done':''}>
          {!t.done && <em style={{width:Math.min(100,100*(t.spent+previewMinutes(t,timer,date)+previewMinutes(t,training,date))/t.durationMin)+'%'}}/>}
        </i>)}
      </div>
      {training && <p className="plan-training"><Dumbbell size={13}/> 训练中 · {inTraining?.title||training.title} · {training.time}</p>}
      {total>0 && <>
        {recent && <p>已完成 · {recent}</p>}
        {!training && (sleep || live || active || !recent) && <p>{sleep && sleep+' · '}{live ? live+' · '+linked.title+' · '+timer.time :
          active ? active.title+' 已投入 '+duration(active.spent) : !recent?'还没有完成项':''}</p>}
        {tasks.some(t=>t.deferred) && <p>已顺延 {tasks.filter(t=>t.deferred).length} 项</p>}
      </>}
    </div>
  </div>
}

export function StudyProgress({ study, perspective, date, compact=false, onFocus }) {
  const {data,setRest}=useDaily()
  const {fitness}=useFitness()
  const [edit,setEdit]=useState(false)
  const [now,setNow]=useState(()=>new Date())
  const ticking=!!(data.timer?.running || data.partnerTimer?.running || fitness.active.me || fitness.active.partner)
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
  const training=self.activity?.kind==='training'?self.activity:null
  const preview=studyPreview(study,self.timer,date)
  const showAdvice=mine && today && !self.state.asleep
  const report=showAdvice && !training && timeAdvice(preview,now.getHours()*60+now.getMinutes(),hoursFor(data.schedule,date))
  const both=perspective==='both'
  const complete=both && ['me','partner'].every(owner=>planFor(study,owner).percent===100)
  return <div className="plan-overview">
    {!compact && <div className="plan-line"><strong>{today?'今天的计划':'当日计划'}</strong>
      <div className="plan-tools">

        {mine && today && <button onClick={()=>setEdit(true)}><SlidersHorizontal size={15}/>时间偏好</button>}
      </div>
    </div>}
    {mine && <PersonPlan study={study} owner="me" sleep={today && self.state.plan} timer={self.timer} activity={self.activity} date={date}/>}
    {(both || !mine) && <PersonPlan study={study} owner="partner" sleep={today && partner.state.plan} timer={partner.timer} activity={partner.activity} date={date}/>}
    {complete && <div className="plan-pair"><CatAvatar variant="ginger" size={30} label=""/>♥<CatAvatar variant="cream" size={30} label=""/> 一起完成啦</div>}
    {!compact && showAdvice && training && <section className="plan-note free">
      <strong>{training.taskId?'训练进度已同步':'这次训练也算专注'}</strong>
      <p>{training.taskId?'结束训练后，按实练时间记入专注，并勾选原计划。':'结束后会自动补上一项已完成的训练，时长计入专注。'}
        {self.timer?.kind==='focus' && self.timer.paused && '番茄钟已暂停，练完可以继续。'}</p>
    </section>}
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

function SortGrip({task,ids,save}) {
  const drag=useRef(null)
  function move(to){
    const order=ids.slice(),from=ids.indexOf(task.id)
    if(from===to || to<0 || to>=ids.length)return
    order.splice(from,1)
    order.splice(to,0,task.id)
    save(order)
  }
  function finish(e){
    if(!drag.current)return
    const {row,target}=drag.current
    row.style.transform=''
    row.classList.remove('moving')
    drag.current=null
    if(e.type==='pointerup')move(target)
  }
  return <button className="task-grip" aria-label={'排序：'+task.title} onKeyDown={e=>{
    if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();move(ids.indexOf(task.id)+(e.key==='ArrowDown'?1:-1))}
  }} onPointerDown={e=>{
    if(e.button!==0 || !e.isPrimary)return
    const row=e.currentTarget.closest('.plan-entry')
    const centers=Array.from(row.parentElement.querySelectorAll('.task-grip'),el=>{
      const box=el.getBoundingClientRect()
      return box.top+box.height/2
    })
    drag.current={row,y:e.clientY,centers,target:ids.indexOf(task.id)}
    row.classList.add('moving')
    e.currentTarget.setPointerCapture(e.pointerId)
  }} onPointerMove={e=>{
    const d=drag.current
    if(!d)return
    d.row.style.transform='translateY('+(e.clientY-d.y)+'px)'
    d.target=d.centers.reduce((best,v,j)=>Math.abs(v-e.clientY)<Math.abs(d.centers[best]-e.clientY)?j:best,0)
  }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}><GripVertical size={16}/></button>
}

function TaskActions({task, onMove, onEdit, onDelete}) {
  const [placement,setPlacement] = useState(null)
  const trigger = useRef(null)
  const wrap = useRef(null)
  const {saving} = useSpace()
  useEffect(()=>{
    if (!placement) return
    function outside(event) {
      if (!wrap.current?.contains(event.target)) setPlacement(null)
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return ()=>{
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  },[placement])
  function close() {
    setPlacement(null)
    trigger.current.focus({preventScroll:true})
  }
  function toggle() {
    if (placement) return close()
    const box = trigger.current.getBoundingClientRect()
    const bottom = document.querySelector('.bottom-nav')?.getBoundingClientRect().top ?? window.innerHeight
    setPlacement(bottom-box.bottom < 154 && box.top > bottom-box.bottom ? 'above' : 'below')
    trigger.current.focus({preventScroll:true})
  }
  function choose(action) {
    close()
    action(task)
  }
  return <div className="task-actions" ref={wrap} onKeyDown={e=>{
    if (placement && e.key==='Escape') { e.preventDefault(); close() }
  }}>
    <button ref={trigger} className="task-more" aria-label={'更多操作：'+task.title} aria-expanded={!!placement} onClick={toggle}>
      <MoreHorizontal size={19}/>
    </button>
    {placement && <div role="group" aria-label="任务操作" className={'task-options '+placement}>
      {onMove && <button disabled={saving} onClick={()=>choose(onMove)}><CalendarArrowUp size={15}/>{task.deferred?'撤销顺延':'顺延'}</button>}
      {!task.deferred && <>
        <button disabled={saving} onClick={()=>choose(onEdit)}><Pencil size={15}/>编辑</button>
        <button className="task-remove" disabled={saving} onClick={()=>choose(onDelete)}><Trash2 size={15}/>删除</button>
      </>}
    </div>}
  </div>
}

export function TaskList({ onTrain, date, perspective, compact=false, onAdd, onEdit, onDelete }) {
  const {people,cloud,saving}=useSpace()
  const {getDay,toggleTask,editTask,moveTask,data,sortTasks}=useDaily()
  const {fitness}=useFitness()
  const study=getDay(date).study
  const [moveError,setMoveError]=useState(null)
  const [link,setLink]=useState(null)
  const tasks=study.tasks.filter(t=>perspective==='both' || t.owner===perspective || t.owner==='shared')
  const [fold,setFold]=useState(null)
  const finished=tasks.filter(t=>t.done).length
  const key=date+'/'+perspective
  const [initial]=useState(()=>finished)
  const folded=!compact && finished>0 && (fold?.key===key?fold.closed:initial>=5 && finished<=initial)
  const visible=folded?tasks.filter(t=>!t.done):tasks
  const sortable=tasks.filter(t=>t.owner!=='partner').map(t=>t.id)
  const ids=visible.filter(t=>t.owner!=='partner').map(t=>t.id)
  const reorder=order=>{
    let i=0
    return sortTasks(date,sortable.map(id=>ids.includes(id)?order[i++]:id))
  }
  const workouts=fitness.records.filter(r=>r.date===date && r.user==='me' && !study.tasks.some(t=>t.owner==='me' && t.workout===r.id))
  const candidates=tasks.filter(t=>t.kind==='fitness' && t.owner==='me' && !t.workout && !t.done && !t.deferred && t.id!==fitness.active.me?.taskId && !(t.id===data.timer?.taskId && ['running','paused'].includes(data.timer.status)))
  const target=candidates.find(t=>t.id===link?.taskId)
  const closeLink=()=>setLink(null)
  async function defer(task) {
    setMoveError(null)
    if(!await moveTask(date,task.id)) setMoveError({
      id:task.id, message:task.deferred?'次日任务已修改或开始，无法撤销顺延。':'请先检查剩余时间和计时状态。'
    })
  }
  if(!tasks.length) return <div className="dr-empty-tasks"><p>这一天还没安排任务。</p>{compact && perspective!=='partner' && <button onClick={onAdd}>＋ 添加任务</button>}</div>
  return <div className="dr-task-list">
    {!compact && workouts.length>0 && candidates.length>0 && <button className="plan-link"
      onClick={()=>setLink({taskId:candidates.length===1?candidates[0].id:null})}>
      <Dumbbell size={15}/>关联已完成的训练
    </button>}
    {!compact && finished>0 && <button className="wu-fold" aria-expanded={!folded} onClick={()=>setFold({key,closed:!folded})}>
      <Check size={14}/> 已完成 {finished} 项 <span>{folded?'展开':'收起'}</span><ChevronRight size={14}/>
    </button>}
    {(compact?tasks.slice(0,3):visible).map(raw=>{
      const t=taskProgress(raw,study,raw.owner==='partner'?'partner':'me')
      const readOnly=cloud && t.owner==='partner'
      const personal=t.owner==='me' && !compact
      const wrongLink=t.workout && t.kind!=='fitness'
      const training=t.kind==='fitness' || !!t.workout
      const active=taskInUse(t,data,fitness)
      const canMove=personal && !training && !t.done
      const workout=fitness.records.find(w=>w.id===t.workout && w.user===t.owner && w.date===date)
      const owner=t.owner==='shared'?'共同':people[t.owner].label
      return <div key={t.id} className="plan-entry">
        <div className={'dr-task '+(t.done?'done':'')}>
          <button className="dr-task-toggle" disabled={readOnly||!!t.deferred||saving||(training && active)} role="checkbox" aria-checked={t.done}
            aria-label={'完成任务：'+t.title} onClick={()=>{if(folded)setFold({key,closed:false});toggleTask(date,t.id)}}>
            <span>{t.done && <Check size={12}/>}</span>
            <div><p>{t.priority && <b className="plan-star">★ </b>}{t.title}</p>
              <small>{owner} · {t.deferred?'已顺延':t.done?'已完成':'预计 '+duration(t.durationMin)}
              {!workout && t.spent>0 && ' · 已专注 '+duration(t.spent)}{t.continuous && !t.done && ' · 连续'}
              {wrongLink?' · 训练关联待核对':workout?' · 已关联训练 '+duration(workout.durationMin):t.workout?' · 训练记录已移除':''}</small>
            </div>
          </button>
          {personal && training && !t.done && !t.deferred && !t.workout && date===dateKey(new Date()) &&
            <button className="go-train" disabled={!!fitness.active.me && !active} onClick={()=>onTrain(t.id)}>{active?'训练中':fitness.active.me?'稍后练':'去训练'}</button>}
          {!compact && !readOnly && !active && (canMove || !t.deferred) &&
            <TaskActions task={raw} onMove={canMove ? defer : null} onEdit={onEdit} onDelete={onDelete}/>}
          {!compact && t.owner!=='partner' && ids.length>1 && <SortGrip task={t} ids={ids} save={reorder}/>}
        </div>
        {personal && wrongLink && <button className="plan-link" disabled={saving || active}
          onClick={()=>editTask(date,t.id,{workout:undefined,trainingMin:undefined,done:false,completedAt:undefined})}>
          解除误关联并恢复待办
        </button>}
        {personal && !wrongLink && (!training || t.workout) && !t.done && !t.deferred && !active && <Remaining date={date} task={t}/>}
        {moveError?.id===t.id && <p className="form-error" role="alert">{moveError.message}</p>}
      </div>
    })}
    {link && <Sheet title={target?'关联并完成任务':'选择对应任务'} onClose={closeLink}
      subtitle={target?target.title+' · 选择当天的一次训练，时长只记录一次。':undefined}>
      {!candidates.length || !workouts.length ? <p>任务或训练已更新，请重新选择。</p> :
        target ? workouts.map(w=><button className="action-row" key={w.id} disabled={saving} onClick={async()=>{
          if(await editTask(date,target.id,{workout:w.id,trainingMin:w.durationMin,done:true,completedAt:Date.now()})) closeLink()
        }}>{w.customContent || w.mainTag || '训练'} · {duration(w.durationMin)}</button>) :
        candidates.map(t=><button className="action-row" key={t.id} onClick={()=>setLink({taskId:t.id})}>{t.title}</button>)}
    </Sheet>}
  </div>
}

export function Study({ onTrain, date, onDate, perspective, onPerspective, onAdd, onEdit, onDelete, onFocus, onBack, onFeedback }) {
  const {data,getDay}=useDaily()
  const {cloud}=useSpace()
  const heading=useRef(null)
  const [history,setHistory]=useState(false)
  const topBeforeChange=useRef(null)
  // Only reserve the shortcut's lane when the filter actually passes behind it.
  useLayoutEffect(()=>{
    const title=heading.current
    const fab=document.querySelector('.dr-fab')
    if (!fab) return
    function avoidShortcut(){
      const row=title.getBoundingClientRect(), button=fab.getBoundingClientRect()
      title.classList.toggle('near-shortcut',row.bottom>button.top-5 && row.top<button.bottom+5)
    }
    const resize=new ResizeObserver(avoidShortcut)
    resize.observe(title.closest('.dr-page-body'))
    resize.observe(fab)
    window.addEventListener('scroll',avoidShortcut,{passive:true})
    window.addEventListener('resize',avoidShortcut)
    avoidShortcut()
    return ()=>{
      resize.disconnect()
      window.removeEventListener('scroll',avoidShortcut)
      window.removeEventListener('resize',avoidShortcut)
    }
  },[])
  function switchView(view){
    if(view===perspective)return
    topBeforeChange.current=heading.current.getBoundingClientRect().top
    onPerspective(view)
  }
  useLayoutEffect(()=>{
    const before=topBeforeChange.current
    topBeforeChange.current=null
    if(before==null)return
    // The plan above the list can gain or lose several rows on a switch.
    const top=heading.current.getBoundingClientRect().top
    const target=Math.max(24,Math.min(before,window.innerHeight-220))
    if(window.scrollY>0 || top>window.innerHeight-145)window.scrollBy({top:top-target,behavior:'instant'})
  },[perspective])
  const study=getDay(date).study
  const tasks=study.tasks.filter(t=>perspective==='both'||t.owner===perspective||t.owner==='shared')
  const today=date===dateKey(new Date())
  return <div className="dr-page page-enter">
    <DailyHeader action={<button className="plan-focus" onClick={onFocus}><Timer size={15}/>番茄钟</button>} title="任务清单" onBack={onBack} onFeedback={onFeedback}/>
    <div className="dr-page-body">
      <div className="dr-detail-controls task-date"><DailyDate date={date} onChange={onDate}/></div>
      <section className="dr-card"><StudyProgress date={date} study={study} perspective={perspective} onFocus={onFocus}/></section>
      <section className="dr-card">
        <div className="dr-section-heading task-list-title" ref={heading}>
          <div><h3>{today?'今日任务清单':'当日任务清单'}</h3>
            <small>{tasks.filter(t=>t.done).length} / {tasks.length} 已完成</small>
          </div>
          <Perspective value={perspective} onChange={switchView}/>
        </div>
        <TaskList key={date+'/'+perspective} onTrain={onTrain} date={date} perspective={perspective} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete}/>
        {(!cloud || perspective!=='partner') && <button className="dr-dashed-add" onClick={onAdd}><Plus size={15}/>{today?'添加今日任务':'添加任务'}</button>}
      </section>
      <section className="dr-card">
        <div className="plan-line"><strong>近 7 日专注</strong><button onClick={()=>setHistory(true)}>历史专注 <ChevronRight size={13}/></button></div>
        <StudyBars data={data} date={date}/>
      </section>
      {history && <FocusHistory data={data} date={date} onClose={()=>setHistory(false)}/>}
      <p className="dr-page-footnote">按计划时长显示完成比例，斜纹表示已投入。勾选不会增加专注时长。</p>
    </div>
  </div>
}
