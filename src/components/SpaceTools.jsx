import { appLink, followAppLink } from '../hooks/useAppRoute.js'
import { GenderField } from './GenderField.jsx'
import { useRef, useState } from 'react'
import { Bell, Copy, Heart, ImagePlus, LogOut, RefreshCw, Settings, Trash2 } from 'lucide-react'
import { useImage, useSpace, Avatar } from '../context/SpaceContext.jsx'
import { dateKey } from '../lib/diary.js'
import { uploadImage, removeImage } from '../services/media.js'
import { logout } from '../services/supabase.js'
import { Sheet } from './Sheet.jsx'
import { Transfer } from './Transfer.jsx'

export function DemoProfile({notify}) {
  const {people,setGender}=useSpace()
  const [open,toggle]=useState(false)
  return <div className="room-tools">
    <button onClick={()=>toggle(true)}><Settings size={16}/>我的资料</button>
    {open && <Sheet title="我的资料" onClose={()=>toggle(false)}>
      <form className="cloud-fields" onSubmit={e=>{
        e.preventDefault()
        try {setGender(new FormData(e.currentTarget).get('gender'));toggle(false);notify('资料已更新 ♡')}
        catch {notify('浏览器未能保存这次修改')}
      }}>
        <GenderField value={people.me.gender}/>
        <button className="primary-button">保存资料</button>
      </form>
    </Sheet>}
  </div>
}

export function SpaceTools({notify,home=false}) {
  const room=useSpace()
  const [dialog,set]=useState('')
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  const {me,partner}=room.people
  const canInvite=me.role==='owner' && !partner.user_id
  const messages=room.rows.notifications.filter(r=>r.user_id!==room.uid).reverse()
  const last=room.rows.user_settings.find(r=>r.id==='lastNotice')?.payload.id
  async function action(fn) {
    if(busy)return
    wait(true);fail('')
    try {await fn()} catch(e) {fail(e.message?.includes('图片')?e.message:'未完成操作，请检查网络后重试。')}
    finally {wait(false)}
  }
  async function submit(e) {
    e.preventDefault()
    const fields=new FormData(e.currentTarget)
    await action(async()=>{
      const file=fields.get('file')
      const photo=file?.size?await uploadImage(room,file,'avatar'):me.avatar
      await room.manage('profile',{gender_value:fields.get('gender'),nick:fields.get('nickname').trim(),since_day:fields.get('date'),photo})
      if(me.avatar && photo!==me.avatar) await removeImage(me.avatar)
      set('');notify('资料已更新 ♡')
    })
  }
  const unread=messages.length>0 && messages[0].id!==last
  if(home && !canInvite && !unread && !dialog) return null
  return <div className="room-tools">
    {!home && !me.gender && <p>在「我的资料」选择性别，更新称呼和经期视图。</p>}
    {canInvite && <><div className="tool-row"><b>邀请另一半</b>
      <button disabled={busy} onClick={()=>action(()=>room.manage('invite'))}>{room.invitation?'换一个邀请码':'生成邀请码'}</button></div>
      {room.invitation && <><div className="tool-row"><strong className="invitation">{room.invitation}</strong>
        <button onClick={()=>action(async()=>{await navigator.clipboard.writeText(room.invitation);notify('邀请码已复制')})}><Copy size={15}/>复制</button></div>
        <p>24 小时内有效，仅能使用一次。请私下分享给对方。</p></>}
    </>}
    {!home && <div className="tool-row"><button onClick={()=>set('profile')}><Settings size={16}/>我的资料</button>
      <button disabled={busy} onClick={()=>action(async()=>{if(await room.refresh())notify('同步完成')})}><RefreshCw size={15}/>立即同步</button>
      <button onClick={()=>set('logout')}><LogOut size={15}/>退出</button></div>}
    {(!home||unread) && <button onClick={()=>{set('messages');if(unread)room.put('user_settings','lastNotice',{id:messages[0].id})}}><Bell size={14}/>{unread?'收到一份新的想念':'站内提醒'}</button>}
    {!home && <Transfer notify={notify}/>}
    {error && !dialog && <p role="alert">{error}</p>}
    {dialog==='profile' && <Sheet title="我的资料" onClose={()=>set('')}><form className="cloud-fields" onSubmit={submit}>
      <Avatar owner="me" size={58}/><label>更新头像<input type="file" name="file" accept="image/png,image/jpeg,image/webp"/></label>
      <label>我的昵称<input name="nickname" defaultValue={me.name} maxLength={24} required/></label>
      <GenderField value={me.gender}/>
      <label>在一起的第一天<input type="date" name="date" required defaultValue={room.space.together_since} max={dateKey(new Date())} disabled={me.role!=='owner'}/></label>
      {error && <p role="alert">{error}</p>}<button className="primary-button" disabled={busy}>保存资料</button></form></Sheet>}
    {dialog==='messages' && <Sheet title="站内提醒" onClose={()=>set('')}><ul className="cloud-list">
      {room.questions.length>0 && <li><a href={appLink('/qa/'+room.questions.at(-1).id)} onClick={e=>{followAppLink(e);set('')}}>
        <b>今日一问 · 第 {room.questions.at(-1).id} 天</b><p>{room.questions.at(-1).question}</p>
        <time>{room.questions.at(-1).date} · {room.questions.at(-1).answers.me?'查看答案':'去回答'} ›</time>
      </a></li>}
      {messages.length?messages.map(r=><li key={r.id}>{partner.name} · {r.payload.message}<time>{new Date(r.updated_at).toLocaleString('zh-CN')}</time></li>):!room.questions.length && <li>暂时还没有提醒。</li>}
    </ul></Sheet>}
    {dialog==='logout' && <Sheet title="退出当前设备？" onClose={()=>set('')}><p className="cloud-note">重新用同一个 GitHub 账号登录，就会回到你们的空间。</p>
      <button className="primary-button" onClick={()=>action(async()=>{const {error}=await logout();if(error)throw error})}>确认退出</button>
      <button className="cancel-button" onClick={()=>set('')}>取消</button>{error && <p role="alert">{error}</p>}</Sheet>}
  </div>
}

function Picture({row,remove}) {
  const src=useImage(row.payload.path)
  return <figure className="cloud-photos">{src?<img src={src} alt={row.payload.date} loading="lazy"/>:<span>加载中…</span>}
    {remove && <button onClick={remove} aria-label="删除照片"><Trash2 size={14}/></button>}<figcaption>{row.payload.date}</figcaption></figure>
}
export function CloudAlbum({notify}) {
  const room=useSpace(), input=useRef(null)
  const [busy,wait]=useState(false)
  const [photo,select]=useState(null)
  async function add(event) {
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    wait(true)
    try{
      const path=await uploadImage(room,file,'photo')
      if(await room.put('photos',crypto.randomUUID(),{path,date:dateKey(new Date())})) notify('照片已收藏 ♡')
    }catch(e){notify(e.message)}
    finally{wait(false)}
  }
  return <div className="secondary-page page-enter"><div className="secondary-heading"><span className="section-eyebrow">A POCKET FULL OF MEMORIES</span><h1>我们的时光相册<span>♡</span></h1></div>
    <input ref={input} type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,image/gif" onChange={add} aria-label="上传照片"/>
    <div className="photo-grid"><button className="upload-photo" disabled={busy} onClick={()=>input.current.click()}><ImagePlus size={30}/>{busy?'正在上传…':'收藏一张照片'}</button>
      {[...room.rows.photos].reverse().map(row=><Picture key={row.id} row={row} remove={row.user_id===room.uid?()=>select(row):null}/>)}</div>
    <p className="diary-footnote">仅空间成员可见 · 原图 ≤ 15 MB</p>
    {photo && <Sheet title="移除这张照片？" onClose={()=>select(null)}><button className="primary-button" onClick={async()=>{
      if(await room.put('photos',photo.id,null)){select(null);await removeImage(photo.payload.path).catch(e=>notify(e.message))}
    }}>确认删除</button><button className="cancel-button" onClick={()=>select(null)}>取消</button></Sheet>}
  </div>
}

export function CloudWishes() {
  const room=useSpace()
  const [text,set]=useState('')
  return <><div className="wish-list">{room.rows.wishes.map(({id,payload,user_id})=><button key={id} className={payload.done?'done':''}
    onClick={()=>room.put('wishes',id,{...payload,done:!payload.done},user_id)}><span>{payload.done?'✓':''}</span>{payload.text}<Heart size={12}/></button>)}</div>
    <form className="wish-form" onSubmit={async e=>{e.preventDefault();if(text.trim() && await room.put('wishes',crypto.randomUUID(),{text:text.trim(),done:false}))set('')}}>
      <input aria-label="新的心愿" placeholder="还有什么想一起做的事？" value={text} onChange={e=>set(e.target.value)} maxLength={100}/><button disabled={!text.trim()}>＋</button>
    </form></>
}
