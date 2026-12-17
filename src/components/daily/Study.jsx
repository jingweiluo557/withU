import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { BookOpen, Check, ChevronRight, Clock3, Plus, Timer, Trash2 } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { formatMinutes, progressPercent } from '../../lib/daily.js'
import { DailyDate, DailyHeader, Perspective } from './DailyShared.jsx'
import { StudyBars } from './DailyCharts.jsx'

export function StudyProgress({ study, perspective, onGoal }) {
  const pronoun=usePartnerLabel()
  const partner = perspective === 'partner'
  const minutes = partner ? study.partnerFocusedMin : study.focusedMin
  const target = partner ? study.partnerTargetMin : study.targetMin
  const percent = progressPercent(minutes, target)
  return <div className="dr-study-progress"><div><span>{partner ? pronoun+'今日学习' : '今日学习'} <strong>{formatMinutes(minutes)}</strong><button disabled={cloud && partner} onClick={onGoal} aria-label="修改学习目标">/ 目标 {formatMinutes(target)}</button></span><b>{percent}<small>%</small></b></div><div className="dr-progress-track" role="progressbar" aria-label="学习目标完成率" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }}/></div>{perspective === 'both' && <p><span className="dr-soft-dot"/>{pronoun}今日专注 {formatMinutes(study.partnerFocusedMin)}</p>}</div>
}

export function TaskList({ date, perspective, compact = false, onAdd, onDelete }) {
  const pronoun=usePartnerLabel()
  const { getDay, toggleTask } = useDaily()
  const tasks = getDay(date).study.tasks.filter((task) => perspective === 'both' || task.owner === perspective || task.owner === 'shared')
  const shown = compact ? tasks.slice(0, 3) : tasks
  if (!tasks.length) return <div className="dr-empty-tasks"><BookOpen size={26} strokeWidth={1.2}/><p>今天的小目标，等你写下第一笔。</p><button onClick={onAdd}><Plus size={13}/>添加一个小目标</button></div>
  return <div className="dr-task-list">{shown.map((task) => <div className={`dr-task ${task.done ? 'done' : ''}`} key={task.id}><button className="dr-task-toggle" disabled={cloud && task.owner==='partner'} role="checkbox" aria-checked={task.done} aria-label={`完成任务：${task.title}`} onClick={() => toggleTask(date, task.id)}><span>{task.done && <Check size={12}/>}</span><div><p>{task.title}</p><small>{task.owner === 'shared' ? '共同' : task.owner === 'partner' ? pronoun : '我'} · {task.done ? '已完成' : `预计 ${formatMinutes(task.durationMin)}`}</small></div></button>{!compact && (!cloud || task.owner!=='partner') && <button className="dr-task-delete" aria-label={`删除任务：${task.title}`} onClick={() => onDelete(task)}><Trash2 size={14}/></button>}</div>)}</div>
}

export function Study({ date, onDate, perspective, onPerspective, onAdd, onGoal, onDelete, onFocus, onBack, onFeedback }) {
  const { data, getDay } = useDaily()
  const study = getDay(date).study
  return <div className="dr-page page-enter"><DailyHeader title="每日学习规划" onBack={onBack} onFeedback={onFeedback}/><div className="dr-page-body"><div className="dr-detail-controls"><DailyDate date={date} onChange={onDate} compact/><Perspective value={perspective} onChange={onPerspective}/></div><div className="dr-detail-intro"><span className="handwritten">small steps, side by side</span><h2>每一点认真，<br/>都在悄悄发光。</h2></div><section className="dr-card"><div className="dr-study-top"><span><Clock3 size={15}/>今天的学习进度</span><button onClick={onGoal}>{cloud?'我的目标':'共同目标'}<ChevronRight size={12}/></button></div><StudyProgress study={study} perspective={perspective} onGoal={onGoal}/><button className="dr-focus-entry" onClick={onFocus}><span className="dr-focus-entry-icon"><Timer size={23} strokeWidth={1.4}/></span><div><h3>开启番茄钟</h3><p>专注时长自动计入学习记录。</p></div><ChevronRight size={15}/></button></section><section className="dr-card"><div className="dr-section-heading"><h3>今日学习清单</h3><span>{study.tasks.filter((task) => task.done).length} / {study.tasks.length} 已完成</span></div><TaskList date={date} perspective={perspective} onAdd={onAdd} onDelete={onDelete}/><button className="dr-dashed-add" onClick={onAdd}><Plus size={15}/>添加今日学习任务</button></section><section className="dr-card"><div className="dr-section-heading"><h3>近 7 日的认真</h3></div><StudyBars data={data} date={date}/></section><p className="dr-page-footnote">勾选任务不会增加专注时长。</p></div></div>
}
