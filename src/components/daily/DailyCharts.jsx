import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { studyTrend, weightInRange } from '../../lib/daily.js'

export function StudyBars({ data, date, compact = false }) {
  const pronoun=usePartnerLabel()
  const trend = studyTrend(data, date)
  const max = Math.max(180, ...trend.flatMap((item) => [item.meMin, item.partnerMin]))
  const chartHeight = compact ? 85 : 115
  return <div className={`dr-study-chart ${compact ? 'compact' : ''}`}><div className="dr-chart-legend"><span><i/>我</span><span><i className="partner"/>{pronoun}</span><small>近 7 日 · 分钟</small></div><svg viewBox={`0 0 350 ${chartHeight + 29}`} role="img" aria-label="近7日双人专注时长柱状图">{[.33, .66, 1].map((ratio) => <path key={ratio} d={`M9 ${chartHeight - chartHeight * ratio + 5}H342`} stroke="#eee3dc" strokeDasharray="3 4"/>)}{trend.map((item, index) => {
    const x = 21 + index * 47
    return <g key={item.date}><rect x={x} y={chartHeight - item.meMin / max * (chartHeight - 9)} width="11" height={item.meMin / max * (chartHeight - 9)} rx="4" fill="#c99da3"><title>{item.date} 我：{item.meMin} 分钟</title></rect><rect x={x + 14} y={chartHeight - item.partnerMin / max * (chartHeight - 9)} width="11" height={item.partnerMin / max * (chartHeight - 9)} rx="4" fill="#b5c1c5"><title>{item.date} {pronoun}：{item.partnerMin} 分钟</title></rect><text x={x + 12} y={chartHeight + 22} textAnchor="middle" fontSize="9" fill="#b5a094">{item.date.slice(5).replace('-', '/')}</text></g>
  })}</svg><table className="sr-only"><caption>近7日专注时长</caption><thead><tr><th>日期</th><th>我（分钟）</th><th>{pronoun}（分钟）</th></tr></thead><tbody>{trend.map((row) => <tr key={row.date}><td>{row.date}</td><td>{row.meMin}</td><td>{row.partnerMin}</td></tr>)}</tbody></table></div>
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
