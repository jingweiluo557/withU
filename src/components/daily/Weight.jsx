import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { useState } from 'react'
import { Plus, Scale } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { DailyDate, DailyHeader, PersonLabel } from './DailyShared.jsx'
import { WeightChart } from './DailyCharts.jsx'

export function WeightValues({ data, date, compact = false }) {
  return <div className={`dr-weight-values ${compact ? 'compact' : ''}`}>{['me', 'partner'].map((owner) => {
    const latest = [...data.weight].filter((record) => record.date <= date && Number.isFinite(record[owner])).sort((a, b) => b.date.localeCompare(a.date))[0]
    return <div key={owner}><PersonLabel owner={owner}/><p>{latest ? latest[owner].toFixed(2) : '—'}<small>kg</small></p>{!compact && <span>{latest ? `${latest.date === date ? '当天记录' : '最近记录'} · ${latest.date.slice(5).replace('-', '/')}` : '等第一份记录'}</span>}</div>
  })}</div>
}

export function Weight({ date, onDate, onAdd, onBack, onFeedback }) {
  const pronoun=usePartnerLabel()
  const { data } = useDaily()
  const [range, setRange] = useState(30)
  const [perspective, setPerspective] = useState('both')
  const history = [...data.weight].filter((record) => record.date <= date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  return <div className="dr-page page-enter"><DailyHeader title="体重记录" onBack={onBack} onFeedback={onFeedback}/><div className="dr-page-body"><DailyDate date={date} onChange={onDate}/><div className="dr-detail-intro"><span className="handwritten">a gentle note to yourself</span><h2>小小变化，<br/>温柔记录就好。</h2></div><section className="dr-card"><WeightValues data={data} date={date}/><button className="primary-button dr-weight-add" onClick={onAdd}><Plus size={15}/>添加当日体重</button></section><section className="dr-card"><div className="dr-section-heading"><h3>我们的变化曲线</h3><div className="dr-range-switch">{[7, 30].map((value) => <button className={range === value ? 'active' : ''} key={value} onClick={() => setRange(value)}>{value}天</button>)}</div></div><div className="dr-chart-filter">{[{ id: 'both', label: '双人' }, { id: 'me', label: '只看我' }, { id: 'partner', label: '只看'+pronoun }].map((item) => <button key={item.id} className={perspective === item.id ? 'active' : ''} onClick={() => setPerspective(item.id)}>{item.label}</button>)}</div><WeightChart data={data} date={date} range={range} perspective={perspective}/></section><section className="dr-card"><div className="dr-section-heading"><h3>最近的小记录</h3><Scale size={16}/></div><div className="dr-weight-table"><div><span>日期</span><span>我 · kg</span><span>{pronoun} · kg</span></div>{history.map((record) => <div key={record.date}><span>{record.date.replaceAll('-', '.')}</span><span>{record.me?.toFixed(2) || '—'}</span><span>{record.partner?.toFixed(2) || '—'}</span></div>)}{!history.length && <p className="dr-chart-empty">点一下上方按钮，记下第一笔吧。</p>}</div></section></div></div>
}
