import { periodView } from '../../lib/profile.js'
import { useSpace, Avatar } from '../../context/SpaceContext.jsx'
import { BookOpen, ChevronRight, Flower2, Scale, Timer, Utensils } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { PEOPLE, dayLabel } from '../../lib/diary.js'
import { periodSummary } from '../../lib/daily.js'
import { CatAvatar } from '../Illustrations.jsx'
import { AddButton, CardHeading, DailyDate, DailyHeader, DailyStillLife, Perspective } from './DailyShared.jsx'
import { MealsGrid } from './Meals.jsx'
import { StudyBars, WeightChart } from './DailyCharts.jsx'
import { StudyProgress, TaskList } from './Study.jsx'
import { WeightValues } from './Weight.jsx'
import { FitnessCard } from '../fitness/FitnessCard.jsx'

export function Dashboard({ date, onDate, perspective, onPerspective, onBack, onFeedback, onMore, go, onMeal, onTask, onGoal, onWeight, onFitnessAction, notify }) {
  const {people:PEOPLE}=useSpace()
  const { data, getDay } = useDaily()
  const day=getDay(date)
  const cycle=periodView(data,PEOPLE.me.gender)
  const period=periodSummary(cycle.period,date)
  return <div className="dr-page dr-dashboard page-enter"><DailyHeader onBack={onBack} onFeedback={onFeedback} onMore={onMore}/><div className="dr-page-body"><div className="dr-couple-and-view"><div className="dr-couple-names">{['me', 'partner'].map((owner) => <div key={owner}><Avatar owner={owner} size={25}/><span>{PEOPLE[owner].name}</span><small>{PEOPLE[owner].label}</small></div>)}</div><div><Perspective value={perspective} onChange={onPerspective}/><DailyDate date={date} onChange={onDate} compact/></div></div><section className="dr-dashboard-intro"><span className="section-eyebrow">OUR ORDINARY, LOVELY DAYS</span><h2>把今天，<br/>好好收藏<span>。</span></h2><DailyStillLife/></section>
      <section className="dr-card dr-meals-card"><CardHeading icon={Utensils} title="今日三餐" onOpen={() => go('meals')}><button className="dr-card-link" onClick={() => go('meals')}>图片打卡<ChevronRight size={12}/></button></CardHeading><MealsGrid date={date} perspective={perspective} onMeal={onMeal}/></section>
      <section className="dr-card dr-study-card"><CardHeading icon={BookOpen} title="学习规划与完成" onOpen={() => go('study')}><button className="dr-tomato-button" onClick={() => go('focus')}><Timer size={13}/>番茄钟</button><AddButton label="添加学习任务" onClick={onTask}/></CardHeading><StudyProgress study={day.study} perspective={perspective} onGoal={onGoal}/><TaskList date={date} perspective={perspective} compact onAdd={onTask}/><button className="dr-all-tasks" onClick={() => go('study')}>看看今日的全部小目标<ChevronRight size={12}/></button><StudyBars data={data} date={date} compact/></section>
      <FitnessCard date={date} perspective={perspective} onAction={onFitnessAction} go={go} notify={notify}/>
      <section className="dr-card dr-weight-card"><CardHeading icon={Scale} title="体重记录" onOpen={() => go('weight')}><AddButton label="记录体重" onClick={onWeight}/></CardHeading><WeightValues data={data} date={date} compact/><button className="dr-dashboard-chart" onClick={() => go('weight')} aria-label="查看双人体重趋势"><WeightChart data={data} date={date} compact/></button></section>
      <section className="dr-card dr-period-card"><CardHeading icon={Flower2} title={cycle.title} onOpen={() => go('period')}>{cycle.editable?<AddButton label="记录生理期" onClick={() => go('period')}/>:<span className="cycle-readonly">仅查看</span>}</CardHeading><button className="dr-period-summary" onClick={() => go('period')}><div><span>{cycle.needsProfile?'请先在「我的资料」选择性别':!period.nextStart ? (cycle.editable?'还没有记录':'她还没有记录') : period.active ? <>经期第 <b>{period.day}</b> 天</> : <>距离下次预计 <b>{period.until}</b> 天</>}</span>{period.nextStart && <p>下次预计 {dayLabel(period.nextStart)}</p>}</div><span className="dr-period-petals"><Flower2 size={35} strokeWidth={.9}/></span></button></section>
    </div></div>
}
