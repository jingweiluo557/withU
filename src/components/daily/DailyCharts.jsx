import {useState} from 'react'
import {duration} from '../../lib/planner.js'
import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { studyTrend, weightInRange } from '../../lib/daily.js'

export function StudyBars({ data, date, compact = false }) {
  const pronoun=usePartnerLabel()
  const trend = studyTrend(data, date)
  const [index,select]=useState(6)
  const max=180*Math.max(1,Math.ceil(Math.max(...trend.flatMap(t=>[t.meMin,t.partnerMin]))/180))
  const avg=k=>duration(Math.round(trend.reduce((n,v)=>n+v[k],0)/7))
  const describe=v=>v.date.slice(5).replace('-','/')+'　我 '+duration(v.meMin)+' · '+pronoun+' '+duration(v.partnerMin)
  return <div className={'dr-study-chart '+(compact?'compact':'')}>
    <div className="dr-chart-legend"><span><i/>我 · 日均 {avg('meMin')}</span><span><i className="partner"/>{pronoun} · 日均 {avg('partnerMin')}</span></div>
    <div className="focus-week" role="group" aria-label="近7日双人专注时长柱状图">
      {[0,1,2,3].map(n=><span key={n} style={{bottom:n*100/3+'%'}}><small>{n*max/180}h</small></span>)}
      {trend.map((v,i)=><button key={v.date} aria-pressed={index===i} aria-label={describe(v)}
        onPointerEnter={()=>select(i)} onFocus={()=>select(i)} onClick={()=>select(i)}>
        <i style={{height:v.meMin*100/max+'%'}}/><i style={{height:v.partnerMin*100/max+'%'}}/>
        <small>{v.date.slice(5).replace('-','/')}</small>
      </button>)}
    </div><p className="focus-detail">{describe(trend[index])}</p>
  </div>
}

export function WeightChart({ data, date, range = 30, perspective = 'both', compact = false }) {
  const pronoun=usePartnerLabel()
  const records = weightInRange(data, date, range)
  const owners = perspective === 'both' ? ['me', 'partner'] : [perspective]
  const values = records.flatMap((record) => owners.map((owner) => record[owner])).filter(Number.isFinite)
  if (!values.length) return <div className="dr-chart-empty">这一段趋势，等下一次记录慢慢连起来。</div>
  const low = Math.floor(Math.min(...values) - .5), high = Math.ceil(Math.max(...values) + .5)
  const height = compact ? 92 : 178, left = 35, right = 340, top = 10, bottom = height - 23
  const y = (value) => top + (high - value) / (high - low) * (bottom - top)
  const x = (index) => left + (records.length === 1 ? .5 : index / (records.length - 1)) * (right - left)
  return <div className="dr-weight-chart"><svg viewBox={`0 0 355 ${height}`} role="img" aria-label={`近${range}天双人体重趋势，粉线是我，蓝线是${pronoun}，单位千克`}>{[0, .5, 1].map((ratio) => <g key={ratio}><path d={`M${left} ${top + ratio * (bottom - top)}H${right}`} stroke="#ece2db" strokeDasharray="3 5"/><text x="2" y={top + ratio * (bottom - top) + 3} fontSize="8" fill="#baa698">{(high - ratio * (high - low)).toFixed(1)}</text></g>)}{owners.map((owner) => {
    const points = records.map((record, index) => Number.isFinite(record[owner]) ? { x: x(index), y: y(record[owner]), value: record[owner], date: record.date } : null)
    const path = points.map((point, index) => point ? `${!index || !points[index - 1] ? 'M' : 'L'}${point.x},${point.y}` : '').join(' ')
    const color = owner === 'me' ? '#c5929d' : '#9eafb9'
    return <g key={owner}><path d={path} stroke={color} strokeWidth="2" fill="none" strokeLinejoin="round"/>{points.filter(Boolean).map((point) => <circle key={point.date} cx={point.x} cy={point.y} r={records.length > 10 ? 1.7 : 2.5} fill={color}><title>{point.date} {owner === 'me' ? '我' : pronoun}：{point.value.toFixed(2)} kg</title></circle>)}</g>
  })}<text x={left} y={height - 3} fontSize="8" fill="#b7a293">{records[0].date.slice(5).replace('-', '/')}</text><text x={right} y={height - 3} textAnchor="end" fontSize="8" fill="#b7a293">{records.at(-1).date.slice(5).replace('-', '/')}</text></svg>{!compact && <div className="dr-chart-legend"><span><i/>我</span><span><i className="partner"/>{pronoun}</span><small>单位 kg</small></div>}</div>
}
