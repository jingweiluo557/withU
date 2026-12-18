import { compressImage } from '../../lib/compressImage.js'
import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { useSpace, useImage } from '../../context/SpaceContext.jsx'
import { uploadImage, removeImage } from '../../services/media.js'
import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, Moon, Sunrise, Sun, Plus } from 'lucide-react'
import { Sheet } from '../Sheet.jsx'
import { useDaily } from '../../context/DailyContext.jsx'
import { MEALS, mealParts, readImage } from '../../lib/daily.js'
import { DailyDate, DailyHeader, Perspective, PersonLabel } from './DailyShared.jsx'

function MealPhoto({path,...props}) {
  const url=useImage(path)
  return url?<img {...props} decoding="async" loading="lazy" src={url}/>:<span>正在加载照片…</span>
}
const MEAL_ICONS = [Sunrise, Sun, Moon]

export function MealsGrid({ date, perspective, onMeal, detailed = false }) {
  const pronoun=usePartnerLabel()
  const {cloud}=useSpace()
  const { getDay } = useDaily()
  const meals = getDay(date).meals
  const owners = perspective === 'both' ? ['me', 'partner'] : [perspective]
  return <div className={`dr-meals-grid ${detailed ? 'detailed' : ''}`}>
    <div/>
    {MEALS.map((meal, index) => {
      const Icon = MEAL_ICONS[index]
      return <div className="dr-meal-label" key={meal.id}><Icon size={12}/>{meal.label}</div>
    })}
    {owners.map(owner => <div className="dr-meal-row" key={owner}>
      <PersonLabel owner={owner}/>
      {MEALS.map(meal => {
        const {path,text} = mealParts(meals[owner][meal.id])
        const label = (owner === 'me' ? '我的' : pronoun+'的') + meal.label
        const readOnly = cloud && owner === 'partner'
        return <button key={meal.id} className={`dr-meal-cell${path ? ' has-photo' : ''}${text ? ' has-note' : ''}`}
          onClick={() => onMeal(owner, meal.id)}
          aria-label={label+'，'+(readOnly ? '查看记录' : path || text ? '编辑记录' : '记一餐')}>
          {path && <MealPhoto path={path} alt={label+'打卡图片'}/>}
          {text && <span className="meal-note">{text}</span>}
          {!path && !text && <>{!readOnly && <Plus size={19}/>}<span>还没记呢～</span></>}
        </button>
      })}
    </div>)}
  </div>
}

export function MealEditor({ date, owner, meal, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const room=useSpace()
  const { getDay, setMeal } = useDaily()
  const current = mealParts(getDay(date).meals[owner][meal])
  const [base] = useState(current)
  const [note,setNote] = useState(base.text)
  const [file,setFile] = useState(null)
  const [remove,setRemove] = useState(false)
  const [preview,setPreview] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const upload = useRef(null), camera = useRef(null)
  const label = (owner === 'me' ? '我的' : pronoun+'的') + MEALS.find(item => item.id === meal).label
  const text = note.trim()
  const image = !remove && base.path
  const changed = current.text !== base.text || current.path !== base.path
  const empty = !file && !image && !text
  const hadRecord = !!(base.path || base.text)
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  },[file])

  function choose(e) {
    const selected = e.target.files?.[0]
    e.target.value = ''
    if (!selected) return
    setError('')
    setFile(selected)
  }

  async function save(e) {
    e.preventDefault()
    if (busy || changed || (empty && !hadRecord)) return
    setBusy(true)
    setError('')
    try {
      let path = image || null
      if (file) path = room.cloud ? await uploadImage(room,file,'meal')
        : await readImage(await compressImage(file,{edge:1200,maxBytes:280 * 1024}))
      if (!await setMeal(date,owner,meal,text ? {path,text} : path)) {
        setError('保存失败，内容已保留，请重试。')
        return
      }
      onClose()
      notify(empty ? '这一餐的记录已删除' : '这一餐已记下 ♡')
      if (room.cloud && base.path && base.path !== path) await removeImage(base.path).catch(e => notify(e.message))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (room.cloud && owner === 'partner') return <Sheet title={label} onClose={onClose}>
    {current.path && <MealPhoto path={current.path} className="dr-meal-preview" alt={label}/>}
    {current.text && <p className="meal-caption">{current.text}</p>}
    {!current.path && !current.text && <p className="cloud-note">{pronoun}还没记录这一餐。</p>}
  </Sheet>
  return <Sheet title={label} subtitle="写几句话，或留一张照片。" onClose={() => !busy && onClose()}>
    <form className="dr-form meal-form" onSubmit={save}>
      <label>吃了什么<textarea value={note} disabled={busy} rows={3} maxLength={300}
        placeholder="比如，番茄鸡蛋面，加了一颗荷包蛋" onChange={e=>setNote(e.target.value)}/></label>
      <input className="sr-only" type="file" ref={upload} accept="image/jpeg,image/png,image/webp,image/gif" onChange={choose} aria-label="上传三餐图片"/>
      <input className="sr-only" type="file" ref={camera} accept="image/*" capture="environment" onChange={choose} aria-label="拍摄三餐图片"/>
      {file ? preview && <img src={preview} className="dr-meal-preview" alt="待保存的照片"/> :
        image && <MealPhoto className="dr-meal-preview" path={image} alt={label}/>}
      <div className="meal-actions">
        <button type="button" onClick={()=>camera.current?.click()} disabled={busy}><Camera size={17}/>拍照</button>
        <button type="button" onClick={()=>upload.current?.click()} disabled={busy}><ImagePlus size={17}/>从相册选</button>
      </div>
      {(file || base.path) && <button className="meal-remove" type="button" disabled={busy}
        onClick={()=>{setError('');if(file) setFile(null);else setRemove(!remove)}}>
        {file ? '取消选图' : remove ? '恢复图片' : '删除图片'}
      </button>}
      {(error || changed) && <p className="form-error" role="alert">{changed ? '记录已有更新，请重新打开后再编辑。' : error}</p>}
      <button className="primary-button" disabled={busy || changed || (empty && !hadRecord)}>
        {busy ? '保存中…' : empty && hadRecord ? '确认删除这餐记录' : '保存这一餐'}
      </button>
    </form>
  </Sheet>
}

export function Meals({ date, onDate, perspective, onPerspective, onMeal, onBack, onFeedback }) {
  return <div className="dr-page page-enter"><DailyHeader title="今日三餐" onBack={onBack} onFeedback={onFeedback}/><div className="dr-page-body"><div className="dr-detail-controls"><DailyDate date={date} onChange={onDate} compact/><Perspective value={perspective} onChange={onPerspective}/></div><div className="dr-detail-intro"><span className="handwritten">a little taste of today</span><h2>把好好吃饭，<br/>变成我们的日常。</h2></div><section className="dr-card"><MealsGrid date={date} perspective={perspective} onMeal={onMeal} detailed/></section><p className="dr-page-footnote">点餐格，文字和照片都能记。</p></div></div>
}
