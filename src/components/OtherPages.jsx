import {Discovery,Wishes} from './DateDeck.jsx'
import {Bookmark} from './PostDesk.jsx'
import {openBook,photoDate} from '../lib/together.js'
import {LocalAdapter} from '../adapters/LocalAdapter.js'
import {useSpace,Avatar} from '../context/SpaceContext.jsx'
import {CloudAlbum,SpaceTools,DemoProfile} from './SpaceTools.jsx'
import {Transfer} from './Transfer.jsx'
import { BookHeart, CalendarHeart, ChevronRight, Heart, ImagePlus, Sparkles, Sprout } from 'lucide-react'
import { useRef, useState } from 'react'
import { useDiary } from '../context/DiaryContext.jsx'
import { Flower, LetterScene } from './Illustrations.jsx'

export const Discover=Discovery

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
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">A POCKET FULL OF MEMORIES</span><h1>我们的时光相册<span>♡</span></h1></div><div className="album-banner"><CameraDecor/><div><p>已收藏 <b>{photos.length}</b> 个小瞬间</p></div></div><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={addPhoto} aria-label="上传照片"/><div className="photo-grid"><button className="upload-photo" onClick={() => input.current?.click()}><ImagePlus size={31} strokeWidth={1.3}/><strong>收藏一张照片</strong></button>{photos.map((photo) => <figure className="photo-card" key={photo.id}><img src={photo.url} alt={`收藏于 ${photo.date} 的回忆照片`}/><figcaption>{photo.date} <Bookmark id={photo.id} kind="照片" label="相册里的那天" date={photoDate(photo.date)}/></figcaption></figure>)}</div>{!photos.length && <div className="album-empty"><LetterScene/><p>第一张照片，就从今天开始吧。</p></div>}<p className="diary-footnote">仅本地保存 · 图片 ≤ 2MB</p></div>
}

function CameraDecor() { return <span className="camera-decor"><ImagePlus size={35} strokeWidth={1.2}/><span>✧</span></span> }

export function Us({ openDiary, openPlaceholder, notify }) {
  const {people,days,cloud}=useSpace()
  const { entries } = useDiary()
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">JUST THE TWO OF US</span><h1>很高兴，日常里有你<span>♡</span></h1></div><section className="us-card"><div className="us-avatars"><Avatar owner="me" size={75}/><Heart size={25} strokeWidth={1.3}/><Avatar owner="partner" size={75}/></div><h2>{cloud?people.me.name:'Toooooast'} <span>&</span> {cloud?people.partner.name:'Eaaaaaaat'}</h2><p>今天也是喜欢你的第 <strong>{days}</strong> 天</p></section><div className="us-stats"><div><b>{entries.filter((e) => e.author === 'me').length}</b><span>我的心情小记</span></div><Heart size={18}/><div><b>{entries.filter((e) => e.author === 'partner').length}</b><span>{people.partner.label}的日常碎片</span></div></div>{cloud ? <SpaceTools notify={notify}/>:<DemoProfile notify={notify}/>}<div className="us-menu"><button onClick={()=>openBook('pins')}><Heart size={20}/><span>我的收藏夹</span><ChevronRight size={17}/></button><button onClick={()=>openBook('year')}><BookHeart size={20}/><span>我们的时光年册</span><ChevronRight size={17}/></button><button onClick={() => openDiary('list')}><BookHeart size={20}/><span>我们的心情日记</span><ChevronRight size={17}/></button><button onClick={() => openBook('events')}><CalendarHeart size={20}/><span>每一个值得纪念的日子</span><ChevronRight size={17}/></button><button onClick={() => openPlaceholder('一起完成的小心愿', '未来的每一件小事，都想和你一起。', 'wish')}><Sparkles size={20}/><span>一起完成的小心愿</span><ChevronRight size={17}/></button></div>{!cloud && <><Transfer notify={notify}/><p className="us-local-note"><Heart size={13}/>此刻的记录，珍藏在这个浏览器里。</p></>}<div className="us-bottom"><Flower/></div></div>
}

export const WishList=Wishes
