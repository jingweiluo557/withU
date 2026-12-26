import { useSpace } from '../../context/SpaceContext.jsx'
import { useState } from 'react'
import { Activity, Check, ChevronDown, Dumbbell, Flower2, Pencil, Play } from 'lucide-react'
import { Sheet } from '../Sheet.jsx'
import { FITNESS_GROUPS } from '../../data/fitnessMock.js'
import { extraTags, fitnessOption, isSpecialCategory, trainingIds, validateContent } from '../../lib/fitness.js'
import { dateKey } from '../../lib/diary.js'

function OptionGroup({ label, options, categories, toggle }) {
  const cardio = options[0].kind === 'cardio'
  const special = isSpecialCategory(options[0].id)
  const custom = options[0].id === 'custom'
  const count = options.filter(item => categories.includes(item.id)).length
  const [expanded, setExpanded] = useState(() => !cardio || count > 0)
  const Icon = cardio ? Activity : special ? Flower2 : custom ? Pencil : Dumbbell
  const heading = <><span><Icon size={17} aria-hidden="true"/></span>{label}</>
  return <div role="group" aria-label={label} className={cardio ? 'ft-aerobic' : special ? 'ft-tags' : custom ? 'ft-other' : ''}>
    {cardio ? <button type="button" className="ft-group-name" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>
      {heading}<small>{count ? '已选 ' + count + ' 项' : expanded ? '收起' : '展开'}</small>
      <ChevronDown size={15} aria-hidden="true"/>
    </button> : <h3 className="ft-group-name">{heading}{special && <small>单独记录</small>}</h3>}
    {expanded && <div className="ft-options">{options.map(({ id, label }) =>
      <button type="button" key={id} aria-pressed={categories.includes(id)} onClick={() => toggle(id)}>
        <Check size={12} aria-hidden="true"/>{label}
      </button>
    )}</div>}
  </div>
}

export function ContentSelectSheet({ mode = 'manual', user = 'me', date = dateKey(new Date()), record, plan, onSave, onClose }) {
  const {cloud,people}=useSpace()
  const [owner, setOwner] = useState(cloud?'me':record?.user || user)
  const [selectedDate, setSelectedDate] = useState(record?.date || date)
  const [categories, setCategories] = useState(() => record ? trainingIds(record) : plan ? ['custom'] : [])
  const category = categories[0]
  const [customContent, setCustomContent] = useState(plan?.title.slice(0,80) || record?.customContent || (record?.category === 'custom' ? record.mainTag : ''))
  const [subTags, setSubTags] = useState(() => record ? extraTags(record).join('，') : '')
  const [duration, setDuration] = useState(String(record?.durationMin || 30))
  const [start,setStart]=useState(record?.startTime ? new Date(record.startTime).toTimeString().slice(0,5) : '')
  const [distance, setDistance] = useState(record?.distanceKm == null ? '' : String(record.distanceKm))
  const [steps, setSteps] = useState(record?.steps == null ? '' : String(record.steps))
  const [note, setNote] = useState(record?.note || '')
  const [error, setError] = useState('')
  const special = isSpecialCategory(category)
  const live = mode === 'start' || mode === 'active'
  const title = mode === 'start' ? '开始一小段训练' : mode === 'active' ? '调整训练内容' : mode === 'edit' ? '编辑健身记录' : '补录一份认真'

  function toggle(id) {
    setError('')
    setCategories(current => {
      if (current.includes(id)) return current.filter(value => value !== id)
      if (isSpecialCategory(id) || (plan && current.length===1 && current[0]==='custom' && customContent===plan.title)) return [id]
      return [...current.filter(value => !isSpecialCategory(value)),id]
    })
  }

  async function submit(event) {
    event.preventDefault()
    const content = { category, categories, customContent, subTags: subTags.split(/[,，、]/).map((tag) => tag.trim()).filter(Boolean),
      distanceKm: distance === '' ? null : Number(distance), steps: steps === '' ? null : Number(steps), note }
    const message = validateContent(content)
    if (message) { setError(message); return }
    if (!live && (!selectedDate || selectedDate > dateKey(new Date()))) { setError('请选择今天或之前的日期。'); return }
    if (!live && !special && (!Number.isInteger(Number(duration)) || Number(duration) < 1 || Number(duration) > 1440)) { setError('时长请填写 1–1440 分钟的整数。'); return }
    const startTime=!live && !special && start ? new Date(selectedDate+'T'+start).getTime() : null
    const unchanged=record && selectedDate===record.date && Number(duration)===record.durationMin &&
      Math.floor(startTime/60000)===Math.floor(record.startTime/60000)
    if(startTime!=null && !unchanged && startTime+Number(duration)*60000>Date.now())return setError('训练结束时间不能晚于现在。')
    const result = await onSave({ ...content, taskId:(live || (selectedDate===date && owner==='me'))?plan?.id:undefined, startTime, id: record?.id, user: owner, date: live ? dateKey(new Date()) : selectedDate, durationMin: Number(duration) })
    if (typeof result === 'string') setError(result)
  }

  return <Sheet title={title} onClose={onClose} className="ft-content-sheet"><form className="dr-form ft-form" onSubmit={submit}>
    {record && !special && (selectedDate!==record.date || owner!==record.user) &&
      <p className="ft-form-hint">保存后，原来的训练计划会解除关联，训练和专注时长会移到新的日期或成员名下。</p>}
    {plan && <p className="ft-form-hint">{live || (selectedDate===date && owner==='me')?'关联计划 · '+plan.title:'日期或成员已变更，将单独记录这次训练。'}</p>}
    {!live && <div className="dr-form-row"><label>记录给谁<select value={owner} onChange={(event) => setOwner(event.target.value)}><option value="me">我 · {people.me.name}</option>{!cloud && <option value="partner">{people.partner.label} · {people.partner.name}</option>}</select></label><label>训练日期<input aria-label="训练日期" type="date" value={selectedDate} max={dateKey(new Date())} onChange={(event) => setSelectedDate(event.target.value)} required/></label></div>}
    <fieldset className="ft-picker">
      <legend>训练内容 <small>可多选 · 已选 {categories.length} 项</small></legend>
      {FITNESS_GROUPS.map(group => {
        const options = group.items.filter(item => ((mode !== 'active' && !plan) || !isSpecialCategory(item.id)) && (item.id !== 'period' || people.me.gender === 'female'))
        return options.length > 0 && <OptionGroup key={group.label} label={group.label}
          options={options} categories={categories} toggle={toggle}/>
      })}
    </fieldset>
    {categories.includes('custom') && <label>自定义训练<input aria-label="自定义训练" value={customContent} onChange={(event) => setCustomContent(event.target.value)} maxLength={80} placeholder="比如，今天一起打网球" required/></label>}
    {special ? <p className="ft-form-hint">这一天会标记为「{fitnessOption(category).label}」，不计训练时长。</p> : !live && <label>训练时长（分钟）<input aria-label="训练时长（分钟）" type="number" min={1} max={1440} step={1} value={duration} onChange={(event) => setDuration(event.target.value)} required/></label>}
    {!live && !special && <label>开始时间（选填）<input type="time" value={start} onChange={e=>setStart(e.target.value)}/><small>{start?'将按实际时段计入花园，重叠时间只算一次。':'只计训练与专注统计。补上开始时间，才能去重并参与花园生长。'}</small></label>}
    {!live && (record?.startTime || (!special && start)) && <p className="ft-form-hint">更改专注时段会重算花园，后续开花与已点亮的图鉴可能变化。</p>}
    {!special && <details className="ft-extra-fields"><summary>细分内容、距离与备注</summary><div className="ft-extra-body"><label>细分内容<input aria-label="细分内容" value={subTags} onChange={(event) => setSubTags(event.target.value)} maxLength={150} placeholder="用逗号分隔，例如卧推、飞鸟"/></label><div className="dr-form-row"><label>距离（km）<input type="number" min={.01} max={1000} step={.01} aria-label="训练距离（km）" value={distance} onChange={(event) => setDistance(event.target.value)}/></label><label>步数<input type="number" min={1} max={200000} step={1} aria-label="训练步数" value={steps} onChange={(event) => setSteps(event.target.value)}/></label></div><label>备注<textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="可选，留一点今天的感受"/></label></div></details>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button" type="submit">{mode === 'start' && !special ? <Play size={15}/> : <Check size={15}/>} {special ? '保存日常标签' : mode === 'start' ? '开始计时' : mode === 'active' ? '更新训练内容' : '保存健身记录'}</button><button className="cancel-button" type="button" onClick={onClose}>取消</button>
  </form></Sheet>
}
