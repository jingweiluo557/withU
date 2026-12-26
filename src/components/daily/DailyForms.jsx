import {usePartnerLabel, useSpace} from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { useState } from 'react'
import { Check, Heart, Plus, ChevronDown, SlidersHorizontal, Star, Clock } from 'lucide-react'
import { Sheet } from '../Sheet.jsx'
import { useDaily } from '../../context/DailyContext.jsx'
import { useFitness } from '../../context/FitnessContext.jsx'
import {useShelf} from '../../hooks/useShelf.js'
import { taskInUse, recentEffort, duration as describe } from '../../lib/planner.js'

export function TaskForm({ date, task, perspective, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const { saving } = useSpace()
  const { addTask, editTask, getDay, data } = useDaily()
  const { fitness } = useFitness()
  const [title, setTitle] = useState(task?.title ?? '')
  const [duration, setDuration] = useState(String(task?.durationMin ?? 30))
  const [owner, setOwner] = useState(task?.owner ?? (!cloud && perspective==='partner'?'partner':'me'))
  const [expanded,setExpanded]=useState(false)
  const [training,setTraining]=useState(false)
  const [priority,setPriority]=useState(!!task?.priority)
  const [continuous,setContinuous]=useState(!!task?.continuous)
  const [error, setError] = useState('')
  // A deferred remainder or a recorded workout may exceed the usual input limit.
  const maxMinutes = Math.max(480, task?.durationMin ?? 0)
  const shelf=useShelf('templates',true)
  const effort=owner==='me'&&recentEffort(data.days,date,title,task?task.kind==='fitness':training)
  async function keep(){
    const minutes=Number(duration)
    if(!title.trim() || !Number.isInteger(minutes)||minutes<1||minutes>480)return setError('请先填好任务名和 1–480 分钟的预计时长。')
    const template={title:title.trim(),minutes,training,priority,continuous}
    const existing=shelf.rows.find(r=>r.title===template.title && r.training===training)
    if(await shelf.write(existing?.key||crypto.randomUUID(),template)){
      setError('');notify('已收进常用任务')
    }
  }
  const changedDuration = task && Number(duration)!==task.durationMin
  async function submit(event) {
    event.preventDefault()
    const fields = { title:title.trim(), durationMin:Number(duration), priority, continuous }
    if (!fields.title || !Number.isInteger(fields.durationMin) || fields.durationMin<1 || fields.durationMin>maxMinutes) {
      return setError(`写下任务名称，预计时长填 1–${maxMinutes} 分钟的整数吧。`)
    }
    if (task) {
      const current = getDay(date).study.tasks.find(t=>t.id===task.id)
      if (!current || current.deferred || taskInUse(current,data,fitness) ||
          ['owner','kind','title','durationMin','priority','continuous','workout'].some(key=>current[key]!==task[key])) {
        return setError('任务状态已变化，请关闭后重新打开。')
      }
      if (changedDuration) fields.estimate = undefined
      if (!await editTask(date,task.id,fields)) return setError('修改未保存，请稍后重试。')
    } else if (!await addTask(date,{...fields,owner,kind:training && owner==='me'?'fitness':undefined})) return
    onClose()
    notify(task ? '任务已更新' : '今天的小目标，已认真记下 ♡')
  }
  return <Sheet title={task?'编辑任务':'给今天一个小目标'} subtitle={task?date:`${date} · 一点点认真，也会有回响。`} onClose={onClose}>
    <form className="dr-form" onSubmit={submit}>
    {!task&&owner==='me'&&shelf.rows.length>0&&<div className="wu-tools"><details><summary>我的常用任务 · {shelf.rows.length}</summary>
      {shelf.rows.map(r=><div key={r.key}><button type="button" onClick={()=>{
        setTitle(r.title);setDuration(String(r.minutes));setTraining(r.training);setPriority(r.priority);setContinuous(r.continuous);setError('')
      }}>{r.training?'训练 · ':''}{r.title} · {describe(r.minutes)}</button>
      <button type="button" aria-label={'移除模板 '+r.title} onClick={()=>shelf.write(r.key,null)}>移除</button></div>)}
    </details></div>}
    <label>想认真做的一件事<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="比如，读完喜欢的那一章" maxLength={100} required/></label>
    <div className="dr-form-row"><label>预计时长（分钟）<input type="number" value={duration} onChange={(event) => setDuration(event.target.value)} min={1} max={maxMinutes} required/></label>
      {!task && <label>这是谁的小目标<select value={owner} onChange={(event) => setOwner(event.target.value)}><option value="me">我的</option>{!cloud && <option value="partner">{pronoun}的</option>}<option value="shared">共同的</option></select></label>}
    </div>
    {effort&&<div className="wu-tools"><small>最近 {effort.count} 次同名任务，平均投入 {describe(effort.minutes)}</small>
      {effort.minutes<=maxMinutes&&effort.minutes!==Number(duration)&&<button type="button" className="wu-action" onClick={()=>setDuration(String(effort.minutes))}>采用</button>}</div>}
    {!task&&owner==='me'&&title.trim()&&<div className="wu-tools"><button type="button" disabled={saving} onClick={keep}>＋ 存为常用任务</button></div>}
    {shelf.error&&<small role="alert">{shelf.error}</small>}
    {changedDuration && task.estimate && <p className="local-hint">修改预计时长后，会按已投入的时间重新计算剩余分钟。</p>}
    {!task && owner==='me' && <label className="dr-checkbox-label task-sport"><input type="checkbox" checked={training} onChange={e=>setTraining(e.target.checked)}/>设为训练计划</label>}
    <div className="task-extras">
      <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        <SlidersHorizontal size={15}/>更多设置
        <small>{[priority && '今日优先',continuous && '连续完成'].filter(Boolean).join(' · ') || '选填'}</small>
        <ChevronDown size={16}/>
      </button>
      {expanded && <div>
        <label><input type="checkbox" checked={priority} onChange={e=>setPriority(e.target.checked)}/><Star size={15}/>今日优先</label>
        <label><input type="checkbox" checked={continuous} onChange={e=>setContinuous(e.target.checked)}/><Clock size={15}/>需要连续完成</label>
      </div>}
    </div>
    {owner==='shared' && <p className="local-hint">共同任务计入两人的计划，一人勾选即共同完成。专注时长各自累计。</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button" type="submit" disabled={saving}>{task?<><Check size={16}/>保存修改</>:<><Plus size={16}/>添加任务</>}</button>
    <button className="cancel-button" type="button" onClick={onClose}>取消</button>
  </form></Sheet>
}

export function GoalForm({ date, perspective, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const { getDay, setGoal } = useDaily()
  const study = getDay(date).study
  const [hours, setHours] = useState(String((!cloud && perspective === 'partner' ? study.partnerTargetMin : study.targetMin) / 60))
  const [owner, setOwner] = useState(cloud?'me':perspective)
  return <Sheet title="留一点时间，给成长" subtitle="目标可以很小，按自己的节奏就好。" onClose={onClose}><form className="dr-form" onSubmit={async (event) => { event.preventDefault(); const minutes = Math.round(Number(hours) * 60); if (minutes >= 5 && minutes <= 1440 && await setGoal(date, minutes, owner)) { onClose(); notify('专注目标已更新') } }}><label>每天想专注多久（小时）<input aria-label="目标时长（小时）" type="number" value={hours} onChange={(event) => setHours(event.target.value)} min={.1} max={24} step={.1} required/></label><label>应用到<select value={owner} onChange={(event) => setOwner(event.target.value)}><option value="me">我的目标</option>{!cloud && <><option value="partner">{pronoun}的目标</option><option value="both">我们共同的目标</option></>}</select></label><button className="primary-button" type="submit"><Check size={16}/>保存目标</button></form></Sheet>
}

export function WeightForm({ date, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const { data, setWeight, removeWeight } = useDaily()
  const [removing,confirmRemove]=useState(false)
  const existing = data.weight.find((record) => record.date === date)
  const [expected]=useState(existing?.me)
  const [me, setMe] = useState(existing?.me?.toFixed(2) || '')
  const [partner, setPartner] = useState(cloud?'':existing?.partner?.toFixed(2) || '')
  const [error, setError] = useState('')
  return <Sheet title="记下今天的体重" subtitle={`${date} · 只是温柔记录，每一个你都很好。`} onClose={onClose}><form className="dr-form" onSubmit={async (event) => {
    event.preventDefault()
    const valid = (value) => value === '' || Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= 500
    if ((!me && !partner) || !valid(me) || !valid(partner)) { setError('至少填一位的体重，数值需大于 0 且不超过 500kg。'); return }
    if (await setWeight(date, me ? Number(Number(me).toFixed(2)) : null, partner ? Number(Number(partner).toFixed(2)) : null)) { onClose(); notify('今天的小变化，已收藏 ♡') }
  }}><div className="dr-form-row"><label>我的体重（kg）<input aria-label="我的体重（kg）" type="number" value={me} onChange={(event) => setMe(event.target.value)} step="0.01" min="0.01" max="500" placeholder="53.50"/></label>{!cloud && <label>{pronoun}的体重（kg）<input aria-label={pronoun+"的体重（kg）"} type="number" value={partner} onChange={(event) => setPartner(event.target.value)} step="0.01" min="0.01" max="500" placeholder="68.20"/></label>}</div><p className="dr-form-note"><Heart size={12}/>{cloud?'仅更新你自己的体重。':'留空的一方会保留当天已有记录。'}</p>{error && <p className="form-error" role="alert">{error}</p>}<button className="primary-button" type="submit"><Check size={16}/>保存今日体重</button>{expected!=null&&<button type="button" className="cancel-button" onClick={async()=>{
      if(!removing)return confirmRemove(true)
      if(await removeWeight(date,expected)){onClose();notify('已移除这天我的体重')}else setError('数据有变化，请重新打开核对。')
    }}>{removing?'确认移除 '+date+' 我的体重':'移除我的体重'}</button>}<button className="cancel-button" type="button" onClick={onClose}>取消</button></form></Sheet>
}
