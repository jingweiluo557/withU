import { useState } from 'react'
import { ChevronLeft, ChevronRight, ChartNoAxesCombined } from 'lucide-react'
import { usePartnerLabel } from '../../context/SpaceContext.jsx'
import { dateKey, monthKey, parseDate, dayLabel } from '../../lib/diary.js'
import { duration } from '../../lib/planner.js'
import { focusHistory } from '../../lib/focus.js'
import { Sheet } from '../Sheet.jsx'
import './focusHistory.css'

const owners = ['me','partner']

function HistoryPlot({series, yearly, labels, index, select}) {
  const {points,length} = series
  const chosen = points[index]
  const stamp = yearly ? (index+1)+'月' : dayLabel(chosen.key)
  const peak = Math.max(...points.flatMap(p=>[p.me,p.partner]))
  const step = peak<=45 ? 15 : peak<=90 ? 30 : Math.ceil(peak/180)*60
  const ticks = yearly ? [1,3,5,7,9,12] : [1,5,10,15,20,25,length]
  const x = i => i*100/(length-1)
  const y = value => (1-value/(step*3))*100
  const detail = owners.map(owner=>labels[owner]+' '+duration(chosen[owner]))
  function pointAt(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const i = Math.round((event.clientX-box.left)/box.width*(length-1))
    select(Math.max(0, Math.min(i,points.length-1)))
  }
  function onKey(event) {
    const actions = { ArrowRight:index+1, ArrowUp:index+1, ArrowLeft:index-1, ArrowDown:index-1, Home:0, End:points.length-1 }
    if (!Object.hasOwn(actions,event.key)) return
    event.preventDefault()
    select(Math.max(0, Math.min(actions[event.key],points.length-1)))
  }
  return <>
    <div className="history-plot" role="slider" aria-label={yearly?'逐月查看双人专注时长':'逐日查看双人专注时长'}
      aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={index+1}
      aria-valuetext={[stamp,...detail].join('，')} tabIndex={0} onKeyDown={onKey}
      onPointerDown={e=>{if(e.isPrimary){ e.currentTarget.setPointerCapture(e.pointerId); pointAt(e) }}}
      onPointerMove={e=>{if(e.pointerType==='mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) pointAt(e)}}>
      {[0,1,2,3].map(n=><div key={n} className="history-grid" style={{bottom:n*100/3+'%'}}>
        <span>{step<60 ? n*step+'分' : n*step/60+'h'}</span>
      </div>)}
      {ticks.map(n=><span key={n} className="history-tick" style={{left:x(n-1)+'%'}}>{n}{yearly?'月':'日'}</span>)}
      <i className="history-cursor" style={{left:x(index)+'%'}}/>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {owners.map(owner=><polyline key={owner} className={owner} vectorEffect="non-scaling-stroke"
          points={points.map((point,i)=>x(i)+','+y(point[owner])).join(' ')}/>)}
      </svg>
      {owners.map(owner=><i key={owner} className={'history-pin '+owner}
        style={{top:y(chosen[owner])+'%',left:x(index)+'%'}}/>)}
    </div>
    <div className="history-detail">
      <button aria-label={yearly?'前一月数据':'前一日数据'} disabled={index===0} onClick={()=>select(index-1)}><ChevronLeft size={16}/></button>
      <div aria-live="polite">
        <b>{stamp}</b>
        {owners.map((owner,i)=><span key={owner} className={owner}>{detail[i]}</span>)}
      </div>
      <button aria-label={yearly?'后一月数据':'后一日数据'} disabled={index===points.length-1} onClick={()=>select(index+1)}><ChevronRight size={16}/></button>
    </div>
  </>
}

export function FocusHistory({data,date,onClose}) {
  const labels = { me:'我', partner:usePartnerLabel() }
  const [yearly,setYearly] = useState(false)
  const [month,setMonth] = useState(date.slice(0,7))
  const [day,setDay] = useState(Number(date.slice(-2)))
  const today = dateKey(new Date())
  const period = yearly ? month.slice(0,4) : month
  const unit = yearly?'年':'月'
  const series = focusHistory(data.days,period,today)
  const index = Math.min(yearly?Number(month.slice(-2)):day,series.points.length)-1
  const current = today.startsWith(period)
  function move(offset) {
    const d = parseDate(month+'-01')
    d.setMonth(d.getMonth()+offset*(yearly?12:1))
    const target = monthKey(d)
    setMonth(target>today ? today.slice(0,7) : target)
    setDay(31)
  }
  function select(i) {
    if (yearly) setMonth(series.points[i].key)
    else setDay(i+1)
  }
  return <Sheet title="历史专注" className="focus-history" onClose={onClose}>
    <div className="history-toolbar">
      <div className="history-date">
        <button aria-label={yearly?'上一年':'上个月'} onClick={()=>move(-1)}><ChevronLeft size={17}/></button>
        <strong>{yearly?period+' 年':period.replace('-','.')}</strong>
        <button aria-label={yearly?'下一年':'下个月'} disabled={current} onClick={()=>move(1)}><ChevronRight size={17}/></button>
      </div>
      <div className="history-switch" role="group" aria-label="专注统计范围">
        <button aria-pressed={!yearly} onClick={()=>setYearly(false)}>按月</button>
        <button aria-pressed={yearly} onClick={()=>setYearly(true)}>按年</button>
      </div>
    </div>
    <div className="history-totals">
      {owners.map(owner=><div className={owner} key={owner}>
        <span>{labels[owner]} · {unit}累计</span>
        <strong>{duration(series.totals[owner])}</strong>
      </div>)}
    </div>
    {series.totals.me || series.totals.partner ?
      <HistoryPlot series={series} yearly={yearly} labels={labels} index={index} select={select}/> :
      <p className="history-empty"><ChartNoAxesCombined size={30} strokeWidth={1.4}/>{yearly?'这一年':'这个月'}还没有专注记录</p>}
  </Sheet>
}
