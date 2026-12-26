import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, PencilLine, Trash2 } from 'lucide-react'
import { useDaily } from '../../context/DailyContext.jsx'
import { useImage, useSpace } from '../../context/SpaceContext.jsx'
import { MEALS, mealParts, readImage } from '../../lib/daily.js'
import { RATINGS, extrasFor, planText, reviewFor } from '../../lib/meals.js'
import { compressImage } from '../../lib/compressImage.js'
import { uploadImage, removeImage } from '../../services/media.js'
import { Sheet } from '../Sheet.jsx'
import { MealCat } from './MealCat.jsx'

export function MealPhoto({ path, ...props }) {
  const url = useImage(path)
  return url ? <img {...props} decoding="async" loading="lazy" src={url}/> : <span>正在加载照片…</span>
}

const CONFLICT = '记录已有更新，请重新打开后再编辑。'
const FAILED = '保存失败，内容已保留，请重试。'

function ConfirmRemove({ title, onConfirm, onCancel, busy, error }) {
  return <Sheet title={title} onClose={() => !busy && onCancel()}>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="primary-button danger-button" onClick={onConfirm} disabled={busy}>确认删除</button>
    <button className="cancel-button" onClick={onCancel} disabled={busy}>取消</button>
  </Sheet>
}

function NoteEditor({ meals, date, kind, owner, onClose, notify }) {
  const { saveDiet } = useDaily()
  const { people } = useSpace()
  const review = kind === 'review'
  const mine = owner === 'me'
  const current = review ? reviewFor(meals, owner, 'me') : planText(meals, 'me')
  const [base] = useState(current)
  const [rating, setRating] = useState(base?.rating)
  const [text, setText] = useState((review ? base?.comment : base) || '')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const changed = review ? (base?.updatedAt !== current?.updatedAt || base?.rating !== current?.rating ||
    base?.comment !== current?.comment) : base !== current
  const title = review ? '评价'+(mine ? '自己' : people[owner].label)+'的饮食' : '编辑我的饮食规划'
  const remove = review ? '删除我的留言' : '清空我的规划'
  const placeholder = !review ? '比如，午饭多吃一份绿色蔬菜' :
    mine ? '比如，今天有认真吃蔬菜。' : '比如，明天也一起好好吃饭呀～'
  const disabled = busy || changed || (review ? !rating : !text.trim())

  async function save(deleting) {
    if (busy || changed || (!deleting && disabled)) return
    setBusy(true)
    setError('')
    try {
      const saved = await saveDiet(date, review
        ? { kind, target:owner, rating:deleting ? null : rating, comment:text.trim() }
        : { kind, text:deleting ? '' : text.trim() })
      if (!saved) return setError(FAILED)
      onClose()
      notify(deleting ? '已删除' : review ? '留言已保存 ♡' : '饮食规划已更新')
    } catch { setError(FAILED) }
    finally { setBusy(false) }
  }

  if (confirm && !changed) return <ConfirmRemove title={remove+'？'} busy={busy} error={error}
    onConfirm={() => save(true)} onCancel={() => setConfirm(false)}/>
  return <Sheet title={title} className="meal-sheet" onClose={() => !busy && onClose()}>
    <form className="dr-form meal-form" onSubmit={e => { e.preventDefault(); save(false) }}>
      {review && <div className="meal-choices" role="group" aria-label="饮食评价">
        {Object.entries(RATINGS).map(([id, label]) =>
          <button key={id} type="button" className={'meal-'+id} aria-pressed={rating === id}
            disabled={busy} onClick={() => setRating(id)}>
            <MealCat rating={id}/>{label}
          </button>)}
      </div>}
      <label>{review ? '留一句话' : '今天想怎么吃？'}
        <textarea value={text} disabled={busy} rows={2} maxLength={review ? 100 : 160}
          placeholder={placeholder} onChange={e => setText(e.target.value)}/>
      </label>
      {(error || changed) && <p className="form-error" role="alert">{changed ? CONFLICT : error}</p>}
      <button className="primary-button" disabled={disabled}>
        {busy ? '保存中…' : !review ? '保存规划' : base ? '保存修改' : '保存评价'}
      </button>
      {base && <button type="button" className="meal-remove" disabled={busy || changed}
        onClick={() => setConfirm(true)}>{remove}</button>}
    </form>
  </Sheet>
}

export function MealEditor(props) {
  const { getDay } = useDaily()
  const { meals } = getDay(props.date)
  return props.kind === 'review' || props.kind === 'plan'
    ? <NoteEditor {...props} meals={meals}/>
    : <FoodEditor {...props} meals={meals}/>
}

function FoodEditor({ meals, date, owner, meal, kind, id, onClose, notify }) {
  const room = useSpace()
  const { setMeal, saveDiet, data } = useDaily()
  const recent=[...new Set(Object.keys(data.days).filter(d=>d<date).sort().reverse().map(d=>
    mealParts(data.days[d]?.meals?.me?.[meal]).text.trim()).filter(Boolean))].slice(0,5)
  const extra = kind === 'extra'
  const item = extra ? extrasFor(meals, owner).find(entry => entry.id === id) : meals[owner][meal]
  const current = mealParts(item)
  const [base] = useState(current)
  const [editing, setEditing] = useState(!extra || !id)
  const [confirm, setConfirm] = useState(false)
  const [note, setNote] = useState(base.text)
  const [file, setFile] = useState(null)
  const [remove, setRemove] = useState(false)
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const upload = useRef(null), camera = useRef(null)
  const name = extra ? '加餐' : MEALS.find(entry => entry.id === meal).label
  const label = room.people[owner].label + '的' + name
  const text = note.trim()
  const image = !remove && base.path
  const changed = current.text !== base.text || current.path !== base.path || (id && !item)
  const empty = !file && !image && !text
  const hadRecord = !!(base.path || base.text)
  const disabled = busy || changed || (empty && (extra || !hadRecord))
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function choose(e) {
    const selected = e.target.files?.[0]
    e.target.value = ''
    if (!selected) return
    setError('')
    setFile(selected)
  }

  async function save(deleting = false) {
    if (busy || changed || owner !== 'me' || (!deleting && disabled)) return
    setBusy(true)
    setError('')
    try {
      let path = deleting ? null : image || null
      if (file && !deleting) path = room.cloud ? await uploadImage(room,file,'meal')
        : await readImage(await compressImage(file,{edge:1200,maxBytes:280 * 1024}))
      const saved = extra
        ? await saveDiet(date, { kind, id, value:deleting ? null : { path, text } })
        : await setMeal(date,owner,meal,text ? {path,text} : path)
      if (!saved) return setError(FAILED)
      onClose()
      notify(extra ? (deleting ? '加餐已删除' : '加餐已记下 ♡') :
        empty ? '这一餐的记录已删除' : '这一餐已记下 ♡')
      if (room.cloud && base.path && base.path !== path) await removeImage(base.path).catch(e => notify(e.message))
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }

  if (confirm && !changed) return <ConfirmRemove title="删除这条加餐？" busy={busy} error={error}
    onConfirm={() => save(true)} onCancel={() => setConfirm(false)}/>
  if (owner !== 'me' || !editing) return <Sheet title={label} className="meal-sheet" onClose={onClose}>
    {current.path && <MealPhoto path={current.path} className="meal-full-photo" alt={label}/>}
    {current.text && <p className="meal-caption">{current.text}</p>}
    {!current.path && !current.text && <p className="cloud-note">还没记呢～</p>}
    {owner === 'me' && (changed ? <p className="form-error" role="alert">{CONFLICT}</p> :
      <div className="meal-actions">
        <button onClick={() => setConfirm(true)}><Trash2 size={16}/>删除加餐</button>
        <button onClick={() => setEditing(true)}><PencilLine size={16}/>编辑加餐</button>
      </div>)}
  </Sheet>

  return <Sheet title={extra ? (id ? '编辑加餐' : '添加加餐') : label} className="meal-sheet" onClose={() => !busy && onClose()}>
    <form className="dr-form meal-form" onSubmit={e => { e.preventDefault(); save() }}>
      <label>吃了什么<textarea value={note} disabled={busy} rows={2} maxLength={300}
        placeholder={extra ? '写点什么，或留一张照片' : '比如，番茄鸡蛋面，加了一颗荷包蛋'} onChange={e=>setNote(e.target.value)}/></label>
      {!extra && !note && recent.length>0 && <details className="wu-recent"><summary>从常吃的里选</summary>
        {recent.map(s=><button type="button" key={s} disabled={busy} onClick={()=>setNote(s)}>{s}</button>)}
      </details>}
      <input hidden type="file" ref={upload} accept="image/jpeg,image/png,image/webp,image/gif" onChange={choose} aria-label={extra ? '上传加餐图片' : '上传三餐图片'}/>
      <input hidden type="file" ref={camera} accept="image/*" capture="environment" onChange={choose} aria-label={extra ? '拍摄加餐图片' : '拍摄三餐图片'}/>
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
      {(error || changed) && <p className="form-error" role="alert">{changed ? CONFLICT : error}</p>}
      <button className="primary-button" disabled={disabled}>
        {busy ? '保存中…' : extra ? '保存加餐' : empty && hadRecord ? '确认删除这餐记录' : '保存这一餐'}
      </button>
      {extra && id && <button className="meal-remove" type="button" disabled={busy || changed}
        onClick={() => setConfirm(true)}>删除加餐</button>}
    </form>
  </Sheet>
}
