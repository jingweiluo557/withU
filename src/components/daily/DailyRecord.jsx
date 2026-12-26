import { useSpace } from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, Camera, ChevronRight, Dumbbell, Flower2, Plus, Scale, Timer, Trash2 } from 'lucide-react'
import { dateKey } from '../../lib/diary.js'
import { navigate } from '../../hooks/useAppRoute.js'
import { useDaily } from '../../context/DailyContext.jsx'
import { Sheet } from '../Sheet.jsx'
import {QuickEntry} from './DailyShared.jsx'
import { Dashboard } from './Dashboard.jsx'
import { Meals } from './Meals.jsx'
import { MealEditor } from './MealEditor.jsx'
import { Study } from './Study.jsx'
import { Pomodoro } from './Pomodoro.jsx'
import { Weight } from './Weight.jsx'
import { Period } from './Period.jsx'
import { GoalForm, TaskForm, WeightForm } from './DailyForms.jsx'
import { Garden } from '../Garden.jsx'
import { FitnessDetail } from '../fitness/FitnessDetail.jsx'
import { FitnessCalendar } from '../fitness/FitnessCalendar.jsx'
import { FitnessDialogs } from '../fitness/FitnessDialogs.jsx'
import './daily.css'
import './focus.css'
import '../fitness/fitness.css'

export function DailyRecord({ path, notify, onFeedback }) {
  const {people}=useSpace()
  const { removeTask, cycle } = useDaily()
  const [date, setDate] = useState(()=>window.history.state?.journalDay||dateKey(new Date()))
  const [planId,setPlanId]=useState('')
  const [perspective, setPerspective] = useState('both')
  const [sheet, setSheet] = useState(null)
  const lastToday=useRef(dateKey(new Date()))
  useEffect(()=>{
    if (path==='/daily/garden' || path==='/daily/focus') return
    function rollover() {
      const today=dateKey(new Date())
      const previous=lastToday.current
      if (previous===today || document.hidden || document.querySelector('[role="dialog"]') ||
          document.activeElement?.matches('input,textarea,select')) return
      lastToday.current=today
      // Keep a manually selected historical day and any unfinished form intact.
      setDate(current=>current===previous?today:current)
    }
    rollover()
    const interval=setInterval(rollover,30000)
    document.addEventListener('visibilitychange',rollover)
    return ()=>{clearInterval(interval);document.removeEventListener('visibilitychange',rollover)}
  },[path,sheet])
  useEffect(() => setSheet(null), [path])
  const go = (page) => navigate(page ? `/daily/${page}` : '/daily')
  const shared = { date, onDate: setDate, perspective, onPerspective: setPerspective, onBack: () => go(), onFeedback, notify }
  const onMeal = options => setSheet({ type: 'meal', date, ...options })
  const onTask = () => setSheet({ type: 'task', date })
  const onGoal = (day = date) => setSheet({ type: 'goal', date: typeof day === 'string' ? day : date })
  const onWeight = () => setSheet({ type: 'weight', date })
  let page
  if (path === '/daily') page = <Dashboard {...shared} onBack={() => navigate('/')} onMore={() => setSheet({ type: 'more' })} go={go} onMeal={onMeal} onTask={onTask} onGoal={() => onGoal()} onWeight={onWeight} onFitnessAction={setSheet}/>
  else if (path === '/daily/garden') page=<Garden/>
  else if (path === '/daily/meals') page = <Meals {...shared} onMeal={onMeal}/>
  else if (path === '/daily/study') page = <Study {...shared} onTrain={id=>{setPlanId(id);setPerspective('me');go('fitness')}} onAdd={onTask} onEdit={task => setSheet({ type: 'task', date, task })} onDelete={task => setSheet({ type: 'delete-task', date, task })} onFocus={() => go('focus')}/>
  else if (path === '/daily/focus') page = <Pomodoro {...shared} onGoal={onGoal}/>
  else if (path === '/daily/fitness') page = <FitnessDetail {...shared} planId={planId} onPlan={setPlanId} go={go} onAction={setSheet}/>
  else if (path === '/daily/fitness/calendar') page = <FitnessCalendar {...shared} go={go} onAction={setSheet}/>
  else if (path === '/daily/weight') page = <Weight {...shared} onAdd={onWeight}/>
  else if (path === '/daily/period') page = <Period {...shared}/>
  else page = <div className="dr-not-found"><h2>这一页小日常，还没写到这里。</h2><button className="soft-button" onClick={() => go()}>回到每日记录<ChevronRight size={15}/></button></div>

  const inline=path==='/daily/period'||path==='/daily/weight'||path.startsWith('/daily/fitness')
  const quick=path!=='/daily/garden'&&(path!=='/daily/period'||cycle.editable)
  return <><QuickEntry.Provider value={inline&&quick?()=>setSheet({type:'quick'}):null}>{page}</QuickEntry.Provider>{!inline&&quick && <button className="dr-fab" onClick={() => setSheet({ type: 'quick' })} aria-label="每日记录快捷打卡"><Plus size={24} strokeWidth={1.5}/></button>}
    {sheet?.type.startsWith('fitness-') && <FitnessDialogs sheet={sheet} onChange={setSheet} onClose={() => setSheet(null)} notify={notify}/>}
    {sheet?.type === 'meal' && <MealEditor {...sheet} onClose={() => setSheet(null)} notify={notify}/>}
    {sheet?.type === 'task' && <TaskForm date={sheet.date} task={sheet.task} perspective={perspective} onClose={() => setSheet(null)} notify={notify}/>}
    {sheet?.type === 'goal' && <GoalForm date={sheet.date} perspective={perspective} onClose={() => setSheet(null)} notify={notify}/>}
    {sheet?.type === 'weight' && <WeightForm date={sheet.date} onClose={() => setSheet(null)} notify={notify}/>}
    {sheet?.type === 'quick' && <Sheet title={date===dateKey(new Date())?'给今天，添一笔小日常':'给 '+date+' 补一笔'} subtitle="每件平凡小事，都值得被认真收藏。" onClose={() => setSheet(null)}><div className="dr-quick-menu">{[{ icon: Camera, label: '记三餐', detail: '写几句或拍张照', action: () => { setSheet(null); go('meals') } }, { icon: BookOpen, label: '加任务', detail: '安排学习、训练或生活事务', action: onTask }, { icon: Timer, label: '开番茄钟', detail: '留一段心无旁骛的时间', action: () => { setSheet(null); go('focus') } }, { icon: Dumbbell, label: '记健身', detail: '收藏今天的每一份认真', action: () => setSheet({ type: 'fitness-form', mode: 'manual', date, user: !cloud && perspective === 'partner' ? 'partner' : 'me' }) }, { icon: Scale, label: '记体重', detail: '温柔记录每一点变化', action: onWeight }, { icon: Flower2, label: people.me.gender==='female'?'记生理期':people.me.gender==='male'?'她的生理期':'生理期记录', detail: people.me.gender==='female'?'把照顾自己放在心上':cycle.editable?'帮她记录经期':'查看经期日历', action: () => { setSheet(null); go('period') } }].map(({ icon: Icon, label, detail, action }) => <button key={label} onClick={action}><span><Icon size={22} strokeWidth={1.3}/></span><div><b>{label}</b><small>{detail}</small></div><ChevronRight size={16}/></button>)}</div></Sheet>}
    {sheet?.type === 'delete-task' && <Sheet title="移除这个任务？" subtitle="已累计的专注时长会保留。" onClose={() => setSheet(null)}><p className="delete-preview">{sheet.task.title}</p><button className="primary-button danger-button" onClick={async () => { if (await removeTask(sheet.date, sheet.task.id)) { setSheet(null); notify('这项任务已移除') } }}><Trash2 size={15}/>确认移除</button><button className="cancel-button" onClick={() => setSheet(null)}>再留一会儿</button></Sheet>}
    {sheet?.type === 'more' && <Sheet title="我们的小日常" subtitle="三餐、任务、身体记录，都在这里慢慢收藏。" onClose={() => setSheet(null)}><p className="dr-storage-note">{cloud?'记录与照片同步到双人空间，专注背景仅自己可见。':'记录只保存在此浏览器，三餐和专注背景使用本地图片。浏览器空间有限，清除站点数据也会清除这些记录。'}</p><button className="cancel-button" onClick={() => { setDate(dateKey(new Date())); setSheet(null); notify('已经回到今天啦') }}>回到今天</button></Sheet>}
  </>
}
