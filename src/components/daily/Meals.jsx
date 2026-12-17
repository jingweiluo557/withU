import { compressImage } from '../../lib/compressImage.js'
import {usePartnerLabel} from '../../context/SpaceContext.jsx'
import { useSpace, useImage } from '../../context/SpaceContext.jsx'
import { uploadImage, removeImage } from '../../services/media.js'
import { useRef, useState } from 'react'
import { Camera, ImagePlus, Moon, Sunrise, Sun, Trash2 } from 'lucide-react'
import { Sheet } from '../Sheet.jsx'
import { useDaily } from '../../context/DailyContext.jsx'
import { MEALS, readImage } from '../../lib/daily.js'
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
  return <div className={`dr-meals-grid ${detailed ? 'detailed' : ''}`}><div/>{MEALS.map((meal, index) => { const Icon = MEAL_ICONS[index]; return <div className="dr-meal-label" key={meal.id}><Icon size={12}/>{meal.label}</div> })}{owners.map((owner) => <div className="dr-meal-row" key={owner}><PersonLabel owner={owner}/>{MEALS.map((meal) => <button key={meal.id} className={`dr-meal-cell ${meals[owner][meal.id] ? 'has-photo' : ''}`} onClick={() => onMeal(owner, meal.id)} aria-label={`${owner === 'me' ? '我的' : pronoun+'的'}${meal.label}${meals[owner][meal.id] ? '，查看或更换图片' : '，上传图片'}`}>
    {meals[owner][meal.id] ? <><MealPhoto path={meals[owner][meal.id]} alt={`${owner === 'me' ? '我的' : pronoun+'的'}${meal.label}打卡图片`}/>{detailed && (!cloud || owner==='me') && <span className="dr-photo-change">更换</span>}</> : <><Camera size={detailed ? 22 : 18} strokeWidth={1.3}/><span>还没记呢～</span></>}
  </button>)}</div>)}</div>
}

export function MealEditor({ date, owner, meal, onClose, notify }) {
  const pronoun=usePartnerLabel()
  const room=useSpace()
  const { getDay, setMeal } = useDaily()
  const image = getDay(date).meals[owner][meal]
  const upload = useRef(null), camera = useRef(null)
  const [busy, setBusy] = useState(false)
  const label = `${owner === 'me' ? '我的' : pronoun+'的'}${MEALS.find((item) => item.id === meal).label}`
  async function change(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || busy) return
    setBusy(true)
    try {
      const next = room.cloud ? await uploadImage(room,file,'meal')
        : await readImage(await compressImage(file,{edge:1200,maxBytes:280 * 1024}))
      if (await setMeal(date, owner, meal, next)) {
        if(room.cloud && image) await removeImage(image)
        onClose(); notify('这一餐的美好，已收藏 ♡') } }
    catch (error) { notify(error.message) }
    finally { setBusy(false) }
  }
  if(room.cloud && owner==='partner') return <Sheet title={label} onClose={onClose}>{image?<MealPhoto path={image} className="dr-meal-preview" alt={label}/>:<p className="cloud-note">{pronoun}还没记录这一餐。</p>}</Sheet>
  return <Sheet title={`${label} · 图片打卡`} subtitle="一张照片，留住今天好好吃饭的瞬间。" onClose={onClose}><input className="sr-only" type="file" ref={upload} accept="image/jpeg,image/png,image/webp,image/gif" onChange={change} aria-label="上传三餐图片"/><input className="sr-only" type="file" ref={camera} accept="image/*" capture="environment" onChange={change} aria-label="拍摄三餐图片"/>{image && <MealPhoto className="dr-meal-preview" path={image} alt={label}/>}<button className="action-row" onClick={() => camera.current?.click()} disabled={busy}><Camera size={19}/>拍照</button><button className="action-row" onClick={() => upload.current?.click()} disabled={busy}><ImagePlus size={19}/>{busy ? '正在收藏…' : '上传图片'}</button>{image && <button className="action-row danger" onClick={async () => { if (await setMeal(date, owner, meal, null)) { onClose(); notify('图片已移除'); if(room.cloud) await removeImage(image).catch(e=>notify(e.message)) } }} disabled={busy}><Trash2 size={19}/>删除图片</button>}<button className="cancel-button" onClick={onClose}>取消</button><p className="local-hint">{room.cloud?'仅空间成员可见 · 自动压缩 · 原图 ≤ 15 MB':'仅保存到此浏览器 · 自动压缩 · 原图 ≤ 15 MB'}</p></Sheet>
}

export function Meals({ date, onDate, perspective, onPerspective, onMeal, onBack, onFeedback }) {
  return <div className="dr-page page-enter"><DailyHeader title="今日三餐" onBack={onBack} onFeedback={onFeedback}/><div className="dr-page-body"><div className="dr-detail-controls"><DailyDate date={date} onChange={onDate} compact/><Perspective value={perspective} onChange={onPerspective}/></div><div className="dr-detail-intro"><span className="handwritten">a little taste of today</span><h2>把好好吃饭，<br/>变成我们的日常。</h2></div><section className="dr-card"><MealsGrid date={date} perspective={perspective} onMeal={onMeal} detailed/></section><p className="dr-page-footnote">点空白处上传图片，点照片可更换或删除。</p></div></div>
}
