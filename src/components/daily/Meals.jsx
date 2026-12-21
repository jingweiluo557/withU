import { Candy, ChevronRight, MessageCircle, Moon, NotebookPen, PencilLine, Plus, Sun, Sunrise, Utensils } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { Avatar, useSpace } from '../../context/SpaceContext.jsx'
import { MEALS, mealParts } from '../../lib/daily.js'
import { extrasFor, planText, reviewFor, reviewLine } from '../../lib/meals.js'
import { CardHeading, DailyDate, DailyHeader, PersonLabel } from './DailyShared.jsx'
import { MealPhoto } from './MealEditor.jsx'
import { MealCat } from './MealCat.jsx'
import './meals.css'

const MEAL_ICONS = [Sunrise, Sun, Moon]
const BOTH = ['me', 'partner']

function Snacks({ meals, owner, onMeal, onDetail }) {
  const { people } = useSpace()
  const list = extrasFor(meals, owner)
  const compact = !!onDetail
  return <div className={'meal-snacks' + (compact ? ' compact' : '')}>
    <span><Candy size={16}/>加餐</span>
    <div className="meal-bites">
      {!list.length && <span>还没记呢～</span>}
      {(compact ? list.slice(0, 2) : list).map((item, index) => {
        const { path, text } = mealParts(item)
        return <button key={item.id} className="meal-bite"
          aria-label={'查看'+people[owner].label+'的加餐，'+(text || '照片')+'，第'+(index+1)+'条'}
          onClick={() => onMeal({ kind:'extra', owner, id:item.id })}>
          {path && <MealPhoto path={path} alt="加餐照片"/>}
          {text && <span>{text}</span>}
        </button>
      })}
      {compact && list.length > 2 && <button className="meal-more" aria-label="查看全部加餐"
        onClick={() => onDetail('snacks-'+owner)}>+{list.length-2}</button>}
    </div>
    {owner === 'me' && <button className="meal-add" aria-label="添加加餐"
      onClick={() => onMeal({ kind:'extra', owner })}><Plus size={15}/>{!compact && '添加'}</button>}
  </div>
}

function Feedback({ meals, owner, onMeal }) {
  const { people, cloud } = useSpace()
  if (cloud && !people[owner].user_id) return null
  const name = people[owner].label
  const prompt = owner === 'me' ? '写下今天的感受…' : '给'+name+'留句话…'
  return <div className="meal-thread" id={'feedback-'+owner} role="group" aria-label={name+'的饮食留言区'}>
    {[owner, owner === 'me' ? 'partner' : 'me'].map(by => {
      const item = reviewFor(meals, owner, by)
      if (!item && by !== 'me') return null
      const line = item ? reviewLine(item) : prompt
      const description = people[by].label+'对'+(by === owner ? '自己' : name)+'的饮食留言'
      const body = <>
        {item ? <MealCat author={by} rating={item.rating}/> : <Avatar owner={by} size={26}/>}
        <span>{line}</span>
      </>
      return by === 'me'
        ? <button key={by} className={item ? '' : 'meal-prompt'} aria-label={item ? '修改'+description+'，'+line : prompt}
            onClick={() => onMeal({ kind:'review', owner })}>{body}</button>
        : <div key={by} role="group" aria-label={description}>{body}</div>
    })}
  </div>
}

function MealsGrid({ meals, owners, onMeal, onDetail }) {
  const { people } = useSpace()
  return <>
    <div className="dr-meals-grid meal-labels">
      <div/>
      {MEALS.map((meal, index) => {
        const Icon = MEAL_ICONS[index]
        return <div className="dr-meal-label" key={meal.id}><Icon size={15}/>{meal.label}</div>
      })}
    </div>
    {owners.map(owner => <div className="meal-person" key={owner} id={'snacks-'+owner}>
      <div className="dr-meals-grid dr-meal-row">
        {onDetail
          ? <button aria-label={'查看'+people[owner].label+'的饮食'} onClick={() => onDetail('snacks-'+owner)}><PersonLabel owner={owner}/></button>
          : <PersonLabel owner={owner}/>}
        {MEALS.map(({ id, label }) => {
          const { path, text } = mealParts(meals[owner][id])
          const name = people[owner].label + '的' + label
          const readOnly = owner !== 'me'
          return <button key={id} className={'dr-meal-cell'+(path ? ' has-photo' : '')+(text ? ' has-note' : '')}
            onClick={() => onMeal({ kind:'meal', owner, meal:id })}
            aria-label={name+'，'+(readOnly ? '查看记录' : path || text ? '编辑记录' : '记一餐')}>
            {path && <MealPhoto path={path} alt={name+'打卡图片'}/>}
            {text && <span className="meal-note">{text}</span>}
            {!path && !text && <>{!readOnly && <Plus size={19}/>}<span>还没记呢～</span></>}
          </button>
        })}
      </div>
      <Snacks {...{ meals, owner, onMeal, onDetail }}/>
      {!onDetail && <Feedback {...{ meals, owner, onMeal }}/>}
    </div>)}
  </>
}

export function MealsCard({ meals, perspective, onMeal, go }) {
  const owners = perspective === 'both' ? BOTH : [perspective]
  const count = BOTH.reduce((sum, target) => sum + BOTH.filter(by => reviewFor(meals, target, by)).length, 0)
  function onDetail(anchor) {
    go('meals')
    if (anchor) requestAnimationFrame(() => {
      document.getElementById(anchor)?.scrollIntoView({ block:'nearest' })
    })
  }
  return <section className="dr-card dr-meals-card">
    <CardHeading icon={Utensils} title="今日饮食" onOpen={() => onDetail()}>
      <button className="dr-card-link" onClick={() => onDetail()}>查看详情<ChevronRight size={14}/></button>
    </CardHeading>
    <MealsGrid {...{ meals, owners, onMeal, onDetail }}/>
    <div className="meal-summary">
      <button aria-label="查看今日饮食规划" onClick={() => onDetail('meal-plan')}>
        <NotebookPen size={16}/><span>规划 · {planText(meals, owners[0]) || '还没定小目标'}</span>
      </button>
      <button onClick={() => onDetail('feedback-'+owners[0])}><MessageCircle size={15}/>{count ? count+' 条留言' : '留句话'}</button>
    </div>
  </section>
}

export function Meals({ date, onDate, onMeal, onBack }) {
  const { getDay } = useDaily()
  const { people } = useSpace()
  const { meals } = getDay(date)
  return <div className="dr-page meal-page page-enter">
    <DailyHeader title="今日饮食" onBack={onBack} action={<DailyDate date={date} onChange={onDate} compact/>}/>
    <div className="dr-page-body">
      <section className="dr-card meal-plan" id="meal-plan">
        <div>
          <h2><NotebookPen size={17}/>今日饮食规划</h2>
          <button onClick={() => onMeal({ kind:'plan', owner:'me' })}><PencilLine size={14}/>编辑规划</button>
        </div>
        {BOTH.map(owner => {
          const text = planText(meals, owner)
          return <div className="meal-plan-line" key={owner}>
            <Avatar owner={owner} size={24}/><span>{people[owner].label}</span>
            <span className={text ? '' : 'meal-subtle'}>{text || '今天还没定饮食小目标哦～'}</span>
          </div>
        })}
      </section>
      <section className="dr-card dr-meals-card">
        <MealsGrid meals={meals} owners={BOTH} onMeal={onMeal}/>
      </section>
    </div>
  </div>
}
