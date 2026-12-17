import {LocalAdapter} from '../adapters/LocalAdapter.js'
import {useSpace,Avatar} from '../context/SpaceContext.jsx'
import {CloudAlbum,CloudWishes,SpaceTools,DemoProfile} from './SpaceTools.jsx'
import {Transfer} from './Transfer.jsx'
import { ArrowUpRight, BookHeart, CalendarHeart, Check, ChevronRight, Heart, ImagePlus, MapPin, Sparkles, Sprout } from 'lucide-react'
import { useRef, useState } from 'react'
import { useDiary } from '../context/DiaryContext.jsx'
import { CatAvatar, Flower, LetterScene } from './Illustrations.jsx'

export function Discover({ openDiary, openPlaceholder }) {
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">MORE MOMENTS TOGETHER</span><h1>发现一点小美好<span>✧</span></h1></div><div className="discover-hero"><span className="handwritten">a date with you</span><h2>把时间，<br/>浪费在喜欢的事上。</h2><Flower className="discover-flower"/><span className="discover-number">01 / 03</span></div><div className="section-title"><h2>两个人的灵感清单</h2><Sparkles size={15}/></div>{[{ icon: Sprout, title: '和 UU 一起，计划下一次心动', text: '周末去哪儿？让小期待有个着落。', color: 'yellow', action: () => openPlaceholder('UU AI规划小助手', 'UU AI规划小助手正在开发中，敬请期待～') }, { icon: BookHeart, title: '给彼此，一点被理解的温柔', text: '从今天的心情，走近你的世界。', color: 'pink', action: () => openDiary('calendar') }, { icon: MapPin, title: '100 件想和你一起做的小事', text: '看日落、逛花市、一起做一顿饭……', color: 'green', action: () => openPlaceholder('一起完成的小心愿', '一件件小事，慢慢变成我们的回忆。', 'wish') }].map(({ icon: Icon, title, text, color, action }) => <button className="discover-item" key={title} onClick={action}><span className={`discover-item-icon ${color}`}><Icon size={23} strokeWidth={1.5}/></span><div><h3>{title}</h3><p>{text}</p></div><ArrowUpRight size={17}/></button>)}</div>
}

export function Album({notify}) {
  const {cloud}=useSpace()
  return cloud?<CloudAlbum notify={notify}/>:<LocalAlbum notify={notify}/>
}
function LocalAlbum({ notify }) {
  const input = useRef(null)
  const [photos, setPhotos] = useState(() => { try { const value = JSON.parse(LocalAdapter.getItem('with-u.photos.v1') || '[]'); return Array.isArray(value) ? value.filter((p) => p && typeof p.id === 'string' && typeof p.url === 'string' && p.url.startsWith('data:image/')) : [] } catch { return [] } })
  const addPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) { notify('请选择 JPG、PNG、WebP 或 GIF 图片'); return }
    if (file.size > 2 * 1024 * 1024) { notify('选一张小于 2MB 的照片吧，给小回忆留点空间。'); return }
    const reader = new FileReader()
    reader.onerror = () => notify('这张照片没有读成功，再试一次吧。')
    reader.onload = () => {
      const next = [...photos, { id: crypto.randomUUID(), url: reader.result, date: new Date().toLocaleDateString('zh-CN') }]
      try { LocalAdapter.setItem('with-u.photos.v1', JSON.stringify(next)); setPhotos(next); notify('一张小回忆，已收藏到本机相册 ♡') } catch { notify('本机存储空间不够了，试试更小的照片。') }
    }
    reader.readAsDataURL(file)
  }
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">A POCKET FULL OF MEMORIES</span><h1>我们的时光相册<span>♡</span></h1></div><div className="album-banner"><CameraDecor/><div><p>已收藏 <b>{photos.length}</b> 个小瞬间</p></div></div><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={addPhoto} aria-label="上传照片"/><div className="photo-grid"><button className="upload-photo" onClick={() => input.current?.click()}><ImagePlus size={31} strokeWidth={1.3}/><strong>收藏一张照片</strong></button>{photos.map((photo) => <figure className="photo-card" key={photo.id}><img src={photo.url} alt={`收藏于 ${photo.date} 的回忆照片`}/><figcaption>{photo.date} <Heart size={10}/></figcaption></figure>)}</div>{!photos.length && <div className="album-empty"><LetterScene/><p>第一张照片，就从今天开始吧。</p></div>}<p className="diary-footnote">仅本地保存 · 图片 ≤ 2MB</p></div>
}

function CameraDecor() { return <span className="camera-decor"><ImagePlus size={35} strokeWidth={1.2}/><span>✧</span></span> }

export function Us({ openDiary, openPlaceholder, notify }) {
  const {people,days,cloud}=useSpace()
  const { entries } = useDiary()
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">JUST THE TWO OF US</span><h1>很高兴，日常里有你<span>♡</span></h1></div><section className="us-card"><div className="us-avatars"><Avatar owner="me" size={75}/><Heart size={25} strokeWidth={1.3}/><Avatar owner="partner" size={75}/></div><h2>{cloud?people.me.name:'Toooooast'} <span>&</span> {cloud?people.partner.name:'Eaaaaaaat'}</h2><p>今天也是喜欢你的第 <strong>{days}</strong> 天</p></section><div className="us-stats"><div><b>{entries.filter((e) => e.author === 'me').length}</b><span>我的心情小记</span></div><Heart size={18}/><div><b>{entries.filter((e) => e.author === 'partner').length}</b><span>{people.partner.label}的日常碎片</span></div></div>{cloud ? <SpaceTools notify={notify}/>:<DemoProfile notify={notify}/>}<div className="us-menu"><button onClick={() => openDiary('list')}><BookHeart size={20}/><span>我们的心情日记</span><ChevronRight size={17}/></button><button onClick={() => openPlaceholder('我们的纪念日', '从在一起的第一天，到每一次值得记住的心动。纪念日功能正在准备中～')}><CalendarHeart size={20}/><span>每一个值得纪念的日子</span><ChevronRight size={17}/></button><button onClick={() => openPlaceholder('一起完成的小心愿', '未来的每一件小事，都想和你一起。', 'wish')}><Sparkles size={20}/><span>一起完成的小心愿</span><ChevronRight size={17}/></button></div>{!cloud && <><Transfer notify={notify}/><p className="us-local-note"><Heart size={13}/>此刻的记录，珍藏在这个浏览器里。</p></>}<div className="us-bottom"><Flower/></div></div>
}

export function WishList({notify}) {
  const {cloud}=useSpace()
  return cloud?<CloudWishes/>:<LocalWishList notify={notify}/>
}
function LocalWishList({ notify }) {
  const [wishes, setWishes] = useState(() => { try { const saved = JSON.parse(LocalAdapter.getItem('with-u.wishes.v1') || 'null'); return Array.isArray(saved) && saved.every((w) => typeof w.id === 'string' && typeof w.text === 'string' && typeof w.done === 'boolean') ? saved : [{ id: 'a', text: '一起去看一次海边日落', done: false }, { id: 'b', text: '给对方做一顿热乎乎的晚餐', done: true }, { id: 'c', text: '拍一张属于这个冬天的合照', done: false }] } catch { return [] } })
  const [text, setText] = useState('')
  const update = (next) => { try { LocalAdapter.setItem('with-u.wishes.v1', JSON.stringify(next)); setWishes(next) } catch { notify('本机存储暂时不可用，请稍后重试。') } }
  return <><div className="wish-list">{wishes.map((wish) => <button className={wish.done ? 'done' : ''} key={wish.id} onClick={() => update(wishes.map((item) => item.id === wish.id ? { ...item, done: !item.done } : item))}><span>{wish.done && <Check size={13}/>}</span>{wish.text}<Heart size={13}/></button>)}</div><form className="wish-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { update([...wishes, { id: crypto.randomUUID(), text: text.trim(), done: false }]); setText('') } }}><input aria-label="新的心愿" placeholder="还有什么想一起做的事？" value={text} onChange={(e) => setText(e.target.value)} maxLength={100}/><button type="submit" aria-label="添加心愿" disabled={!text.trim()}>＋</button></form><p className="local-hint">小心愿只保存在此浏览器。</p></>
}
