import {QuietHours,visiblePost,PostMark} from './PostDesk.jsx'
import {useDaily} from '../context/DailyContext.jsx'
import { useEffect, useRef, useState } from 'react'
import { Bell, ChevronRight, Heart, MessageCircleHeart, MoonStar, Smartphone, Sun } from 'lucide-react'
import { useSpace } from '../context/SpaceContext.jsx'
import { dateKey } from '../lib/diary.js'
import { appLink, followAppLink } from '../hooks/useAppRoute.js'
import { supabase } from '../services/supabase.js'
import { noticeDevice } from '../services/timerPush.js'
import { Sheet } from './Sheet.jsx'
import './notice.css'

function NoteArt({kind}){
  if(kind==='morning')return <Sun size={23}/>
  if(kind==='night')return <MoonStar size={22}/>
  if(kind==='question')return <MessageCircleHeart size={22}/>
  return <svg width="34" height="32" viewBox="0 0 40 38" fill="none" aria-hidden="true">
    <g transform="rotate(-9 20 20)" strokeLinejoin="round" strokeWidth="1.35" stroke="#ad775d">
      <path d="M4 13L19 3Q20 2 22 3L36 14V32H4Z" fill="#edc3a5"/>
      <path d="M8 23V8H32V23" fill="#fffaf0"/>
      <path d="M4 13L20 24L36 14V32H4Z" fill="#ffdfbf"/>
      <path d="M4 32L18 21Q20 19 22 21L36 32" fill="#ffe9cf"/>
      <path d="M20 17C12 13 18 9 20 12C23 9 28 13 20 17Z" fill="#d77878" stroke="none"/>
    </g>
    <path d="M34 0Q34 5 29 6Q34 7 34 12Q35 7 40 6Q35 5 34 0" fill="#d3a555"/>
  </svg>
}

function noteText(p){
  const text=typeof p.message==='string'?p.message:'有一条新消息'
  return p.stamp && (p.kind==='morning'||p.kind==='night')?p.stamp+' · '+text:text
}

export function NoticeCenter({home=false,notify,partnerState,activity,now=Date.now()}){
  const room=useSpace()
  const {partner}=room.people
  const [open,setOpen]=useState(false)
  const [deviceOn,setDeviceOn]=useState(false)
  const [deviceBusy,setDeviceBusy]=useState(false)
  const [checking,setChecking]=useState(false)
  const [accountBusy,setAccountBusy]=useState(false)
  const [hint,setHint]=useState('')
  const noticePush=room.rows?.user_settings.find(r=>r.id==='noticePush')?.payload
  const accountPush=noticePush?.enabled!==false
  useEffect(()=>{
    if(!room.cloud || !open || !accountPush)return
    let active=true
    setChecking(true)
    setDeviceOn(false)
    setHint('')
    noticeDevice(room.uid,supabase).then(value=>{if(active)setDeviceOn(value)})
      .catch(()=>{if(active)setHint('暂时无法确认本机状态，请稍后重试。')})
      .finally(()=>{if(active)setChecking(false)})
    return ()=>{active=false}
  },[room.cloud,room.uid,open,accountPush])
  async function togglePush(){
    if(accountBusy||room.saving)return
    setAccountBusy(true);setHint('')
    if(!await room.put('user_settings','noticePush',{enabled:!accountPush}))setHint('开关没有保存成功，请稍后重试。')
    setAccountBusy(false)
  }
  async function enableDevice(){
    if(deviceBusy)return
    setDeviceBusy(true);setHint('')
    try{setDeviceOn(await noticeDevice(room.uid,supabase,true))}
    catch(e){setHint(e.name==='Error'?e.message:'无法订阅，请检查网络和通知权限。')}
    finally{setDeviceBusy(false)}
  }
  const sending=useRef(false)
  const rows=room.rows?.notifications||[]
  const {data}=useDaily()
  const [category,filter]=useState('全部')
  const [limit,more]=useState(25)
  const last=room.rows?.user_settings.find(r=>r.id==='lastNotice')?.payload
  const pending=[],visible=[]
  for(const row of rows)if(row.user_id!==room.uid){
    if(visiblePost(row.payload,data,now))visible.push(row)
    else pending.push(row.id)
  }
  visible.reverse()
  // A letter can open after more recent greetings have already been read.
  const newlyOpened=new Set(last?.pending||[])
  const inbox=[...visible.filter(r=>newlyOpened.has(r.id)),...visible.filter(r=>!newlyOpened.has(r.id))]
  const groups={'作息':['morning','night','sunrise'],'专注':['invite','coffee','flower','fitness-comment'],'问答':['question']}
  const matches=inbox.filter(r=>category==='全部'||(category==='心意'?!Object.values(groups).flat().includes(r.payload.kind):groups[category].includes(r.payload.kind)))
  const latest=inbox[0]
  const sentDay=latest && dateKey(new Date(latest.payload.sentAt??latest.updated_at))
  const displayDay=sentDay && sentDay!==dateKey(new Date(now))?sentDay.slice(5).replace('-','/')+' · ':''
  const seenIndex=visible.findIndex(r=>r.id===last?.id)
  // If the last opened greeting was withdrawn, older messages stay read.
  const unread=visible.filter((r,i)=>newlyOpened.has(r.id)||(seenIndex>=0?i<seenIndex:!last?.at||r.updated_at>last.at)).length
  const today=room.questions?.at(-1)
  const online=room.online?.[partner.role]
  const visited=online || (partner.last_active && dateKey(new Date(partner.last_active))===dateKey(new Date(now)))
  const resting=partnerState?.asleep
  const busy=activity && !activity.paused && ['focus','training'].includes(activity.kind)
  const status=resting?'在休息':busy?'正在'+(activity.kind==='focus'?'专注':'训练'):online?'在线':visited?'今天来过啦':'今天还没来呢'
  const invite=!visited && !busy && !resting
  const recent=rows.findLast(r=>r.user_id===room.uid && r.payload.kind==='miss')
  const age=Date.now()-(recent?.payload.sentAt??0)
  const sent=recent && age>=0 && age<60000
  async function send(){
    if(!room.cloud)return notify('演示模式，未实际发送。')
    if(sending.current || room.saving || sent)return
    sending.current=true
    try{
      await room.nudge(invite?'想你啦，有空来看看吧':'刚刚又想你了 ♡',notify,{kind:'miss'})
    }finally{sending.current=false}
  }
  function show(){
    filter('全部');more(25)
    setOpen(true)
    if(unread)room.put('user_settings','lastNotice',{id:visible[0].id,at:visible[0].updated_at,pending})
  }
  return <>
    {home?<div className="pair-notes" role="region" aria-label="两人的消息">
      <button className="note-preview" onClick={show} aria-label={unread?'站内提醒，'+unread+' 条未读':'站内提醒'}>
        <span className="note-art" data-kind={latest?.payload.kind} aria-hidden="true">
          {latest?.payload.kind==='flower'?<PostMark post={latest.payload}/>:<NoteArt kind={latest?.payload.kind}/>} {unread>0 && <i>{unread>9?'9+':unread}</i>}
        </span>
        <span className="note-body">
          <strong>{partner.label}{status}<ChevronRight size={12}/></strong>
          <span aria-live="polite">{latest?displayDay+noteText(latest.payload):partnerState?.stamp || '还没有新消息'}</span>
        </span>
      </button>
      <button className="send-heart" onClick={send} disabled={room.saving || !!sent}>
        <Heart size={14} fill="currentColor"/>{sent?'已送达':invite?'戳戳'+partner.label:'想你了'}
      </button>
    </div>:<button onClick={show}><Bell size={14}/>站内提醒{unread>0 && ' · '+unread+' 条未读'}</button>}
    {open && <Sheet title="站内提醒" onClose={()=>setOpen(false)}>
      {room.cloud && <div className="cloud-list notice-push">
        <div className="notice-push-card">
          <span className="note-art" aria-hidden="true"><Smartphone size={19}/></span>
          <div className="notice-push-text"><b>手机提醒</b><small>早安、晚安、想念和问答</small></div>
          <button className={`notice-push-switch ${accountPush?'on':''}`} role="switch"
            aria-checked={accountPush} aria-label="手机提醒开关" disabled={accountBusy||deviceBusy||room.saving}
            onClick={togglePush}><span/></button>
        </div>
        {accountPush && !deviceOn && <button className="notice-push-enable" disabled={checking||deviceBusy} onClick={enableDevice}>
          {deviceBusy?'正在开启…':'开启本机手机通知'}
        </button>}
        {hint && <p role="status">{hint}</p>}
        <p className="notice-push-note">{!accountPush?'所有设备已关闭，不影响番茄钟和站内消息。':deviceOn?'本机已开启，锁屏只显示昵称和提醒类型。':'每台设备需开启一次，与番茄钟共用本机订阅。'}</p>
      </div>}
      <QuietHours/>
      <div className="wu-tools">{['全部','心意','作息','专注','问答'].map(c=><button key={c} aria-pressed={c===category} onClick={()=>{filter(c);more(25)}}>{c}</button>)}</div>
      <ul className="cloud-list pair-inbox">
        {matches.slice(0,limit).map(({id,payload:p,updated_at})=>{
          const question=p.kind==='question' && room.questions?.find(q=>q.id===p.questionId)
          const content=<><b>{partner.name}</b><PostMark post={p}/><p>{noteText(p)}</p>
            {p.kind==='invite'&&<a href={appLink('/daily/focus')} onClick={e=>{followAppLink(e);setOpen(false)}}>去番茄钟，自己开始 ›</a>}
            <time>{new Date(updated_at).toLocaleString('zh-CN')}{question?' · 查看问题 ›':''}</time></>
          return <li key={id}>
            <span className="note-art" data-kind={p.kind} aria-hidden="true"><NoteArt kind={p.kind}/></span>
            {question?<a href={appLink('/qa/'+question.id)} onClick={e=>{followAppLink(e);setOpen(false)}}>{content}</a>:<div>{content}</div>}
          </li>
        })}
        {matches.length>limit&&<li><button className="wu-foot" onClick={()=>more(limit+25)}>更早的消息</button></li>}
        {today && ['全部','问答'].includes(category) && <li><a href={appLink('/qa/'+today.id)} onClick={e=>{followAppLink(e);setOpen(false)}}>
          <b>今日一问 · 第 {today.id} 天</b><p>{today.question}</p>
          <time>{today.date} · {today.answers.me?'查看答案':'去回答'} ›</time>
        </a></li>}
        {!matches.length && !(today&&['全部','问答'].includes(category)) && <li>暂时还没有提醒。</li>}
      </ul>
    </Sheet>}
  </>
}
