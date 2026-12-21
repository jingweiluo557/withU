import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { cloud } from '../../services/supabase.js'
import { useState } from 'react'
import { Check, PenLine, Plus, Trash2 } from 'lucide-react'
import { useFitness } from '../../context/FitnessContext.jsx'
import { dateKey, dayLabel } from '../../lib/diary.js'
import { fitnessSummary, isSpecialCategory, trainingTitle } from '../../lib/fitness.js'
import { Sheet } from '../Sheet.jsx'
import { PersonLabel } from '../daily/DailyShared.jsx'
import { ContentSelectSheet } from './ContentSelectSheet.jsx'
import { FitnessStatus } from './FitnessCard.jsx'
import { RecordTags } from './FitnessShared.jsx'

function FitnessDay({ date, onChange, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const { fitness } = useFitness()
  const future = date > dateKey(new Date())
  return <Sheet title={`${dayLabel(date)} · 我们的训练`} onClose={onClose} className="ft-day-sheet"><div className="ft-day-details">{['me', 'partner'].map((user) => {
    const summary = fitnessSummary(fitness, date, user)
    const records = [...summary.records, ...summary.specialDays.map((item) => ({ ...item, user, special: true }))]
    return <section key={user}><div className="ft-day-person"><PersonLabel owner={user} name/>{!future && (!cloud || user==='me') && <button onClick={() => onChange({ type: 'fitness-form', mode: 'manual', user, date, returnDate: date })} aria-label={`补录${user === 'me' ? '我' : pronoun}当天的训练`}><Plus size={15}/></button>}</div>{summary.active && <FitnessStatus date={date} owner={user} notify={notify} onAction={(action) => onChange({ ...action, returnDate: date })}/>}<div>{records.map((record) => <div className="ft-day-record" key={record.id}><div>{!record.special && <strong>{record.durationMin}<small>min</small></strong>}<RecordTags record={record} metrics={fitness.settings.showMetrics}/>{record.note && <p className="ft-record-note">{record.note}</p>}</div>{(!cloud || user==='me') && <div className="ft-record-actions"><button aria-label={`编辑${record.id}`} onClick={() => onChange({ type: 'fitness-form', mode: 'edit', record, user, date, returnDate: date })}><PenLine size={14}/></button><button aria-label={`删除${record.id}`} onClick={() => onChange({ type: 'fitness-delete', record, returnDate: date })}><Trash2 size={14}/></button></div>}</div>)}</div>{!summary.active && !records.length && <p className="ft-day-empty">{future ? '这一天，还在路上。' : '这一天还没有记录。'}</p>}</section>
  })}</div></Sheet>
}

function Settings({ onClose, notify }) {
  const { fitness, setSettings } = useFitness()
  const [start, setStart] = useState(fitness.settings.weekStartsOn)
  const [metrics, setMetrics] = useState(fitness.settings.showMetrics)
  return <Sheet title="健身月历设置" onClose={onClose}><form className="dr-form" onSubmit={async (event) => { event.preventDefault(); if (await setSettings({ weekStartsOn: Number(start), showMetrics: metrics })) { onClose(); notify('月历设置已保存') } }}><label>每周从哪天开始<select value={start} onChange={(event) => setStart(event.target.value)}><option value={1}>星期一</option><option value={0}>星期日</option></select></label><label className="dr-checkbox-label"><input type="checkbox" checked={metrics} onChange={(event) => setMetrics(event.target.checked)}/><span>在月历中显示距离与步数</span></label><button className="primary-button" type="submit"><Check size={16}/>保存月历设置</button></form></Sheet>
}

export function FitnessDialogs({ sheet, onChange, onClose, notify }) {
  const { fitness, start, updateActive, save, remove } = useFitness()
  function returnToDay() { sheet.returnDate ? onChange({ type: 'fitness-day', date: sheet.returnDate }) : onClose() }
  if (sheet.type === 'fitness-day') return <FitnessDay date={sheet.date} onChange={onChange} onClose={onClose} notify={notify}/>
  if (sheet.type === 'fitness-settings') return <Settings onClose={onClose} notify={notify}/>
  if (sheet.type === 'fitness-delete') return <Sheet title="移除这一份训练记录？" subtitle={sheet.record.startTime?"删除后会重算专注时段，后续开花与已点亮的图鉴可能变化。":"删除后，当天摘要与月历统计会同步更新。"} onClose={returnToDay}><p className="delete-preview">{sheet.record.date} · {trainingTitle(sheet.record)}{sheet.record.durationMin ? ` · ${sheet.record.durationMin}min` : ''}</p><button className="primary-button danger-button" onClick={async () => { if (await remove(sheet.record.id)) { returnToDay(); notify('这份记录已移除') } }}><Trash2 size={15}/>删除健身记录</button><button className="cancel-button" onClick={returnToDay}>取消</button></Sheet>
  if (sheet.type === 'fitness-form') return <ContentSelectSheet key={`${sheet.mode}-${sheet.record?.id || sheet.user}-${sheet.date}`} {...sheet} onClose={returnToDay} onSave={async (values) => {
    let success
    if (sheet.mode === 'start' && !isSpecialCategory(values.category)) {
      if (fitness.active[values.user]) return '这一位正在训练中，先结束当前训练吧。'
      success = await start(values.user, values)
    } else if (sheet.mode === 'active') success = await updateActive(values.user, values)
    else success = await save(values)
    if (success) { returnToDay(); notify(sheet.mode === 'start' && !isSpecialCategory(values.category) ? '计时开始，按自己的节奏来 ♡' : '健身记录已保存') }
    else return '这次记录未能保存，请检查连接或可用空间后再试。'
  }}/>
  return null
}
