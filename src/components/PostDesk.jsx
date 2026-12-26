import {useState,useEffect} from 'react'
import {Heart,Mail,Send,Bookmark as Flag} from 'lucide-react'
import {useSpace} from '../context/SpaceContext.jsx'
import {useDaily} from '../context/DailyContext.jsx'
import {useShelf} from '../hooks/useShelf.js'
import {dateKey} from '../lib/diary.js'
import {clock,minute} from '../lib/planner.js'
import {Sheet} from './Sheet.jsx'
import {artIcon,tone} from './gardenArt.js'
import './keepsake.css'

const titles={invite:'邀请一起专注',paw:'摸摸脑袋',flower:'寄一枚压花邮票',coffee:'专注小纸条',sunrise:'早安留言',future:'写给未来的我们'}
const prompts={invite:'我先去认真一会儿，你也来吗？',paw:'路过，顺手摸摸你的脑袋。',coffee:'给认真了好一阵的你，留一杯咖啡。'}
export function visiblePost(p,data,now){
  if(p.kind==='future')return dateKey(new Date(now))>=p.open
  if(p.kind==='sunrise')return Object.values(data.sleep?.me||{}).some(r=>r.wake!=null&&r.wake>=Math.floor(p.sentAt/60000)*60000&&r.wake<=now)||now>=p.fallback
  if(!p.session||data.timer?.id!==p.session)return true
  const t=data.timer
  return t.status==='completed'||t.status==='idle'||(t.running&&!t.countUp&&t.endsAt<=now)
}
export function PostMark({post}){
  if(post.kind==='flower'&&Number.isInteger(post.k)&&tone[post.k])
    return <span className="wu-stamp" aria-label={tone[post.k]} dangerouslySetInnerHTML={{__html:artIcon(post.k,35)}}/>
  return null
}
export function PostButton({label,...props}){
  const [open,set]=useState(false)
  return <div className="wu-post"><button type="button" className="wu-post-btn" onClick={()=>set(true)}><Mail size={15}/>{label}</button>
    {open&&<PostComposer {...props} close={()=>set(false)}/>}</div>
}
export function PostComposer({type,flower,session,close}){
  const room=useSpace(),box=useShelf('post',false,'notifications')
  const {data}=useDaily()
  const [text,write]=useState(prompts[type]||'')
  const [open,schedule]=useState('')
  const [sent,show]=useState(false)
  const [error,warn]=useState('')
  const today=dateKey(new Date())
  const flowerName=flower&&tone[flower.k]
  const ready=(!room.cloud||!!room.people.partner.user_id||type==='future')&&(text.trim()||flowerName)&&(type!=='future'||open>today)
  async function send(){
    if(!ready||sent)return
    const now=Date.now(),noon=new Date()
    noon.setHours(12,0,0,0)
    if(+noon<=now)noon.setDate(noon.getDate()+1)
    const t=data.partnerTimer
    const hold=session||(type==='flower'&&t?.mode==='focus'&&t.running?t.id:null)
    const post={kind:type,message:(flowerName?'送你一朵'+flowerName+' · ':'')+(text.trim()||'今天的认真，分你一半。'),sentAt:now}
    if(hold)post.session=hold
    if(type==='future')post.open=open
    if(type==='sunrise')post.fallback=+noon
    if(flower)Object.assign(post,{k:flower.k,bloom:flower.at})
    if(await box.write(crypto.randomUUID(),post))show(true)
    else warn('没能寄出，内容还在，可以稍后再试。')
  }
  return <Sheet title={titles[type]} onClose={close} className="wu-page">
    {sent?<div className="wu-paper" role="status"><Heart size={28}/><h3>{room.cloud?'已收进两个人的信箱':'演示信件已留在本机'}</h3><button onClick={close}>收好</button></div>:
      <div className="wu-paper">
        {flower&&<><PostMark post={{kind:'flower',k:flower.k}}/><b>{flowerName} · {dateKey(new Date(flower.at))}</b><p>原来的花会一直留在花园。</p></>}
        {type==='future'&&<label>拆信日<input type="date" value={open} min={today} onChange={e=>schedule(e.target.value)}/></label>}
        {type==='coffee'&&<div className="wu-tools">{['一杯咖啡','一块小蛋糕','一个猫爪印'].map(s=><button key={s} onClick={()=>write('给认真了好一阵的你，留下'+s+'。')}>{s}</button>)}</div>}
        <textarea aria-label="写一张小纸条" maxLength={500} rows={4} placeholder="有一句话，想留给你…" value={text} onChange={e=>write(e.target.value)}/>
        <p>{!room.cloud?'本地演示，仅在这里保存。':type==='future'?'拆信日前界面只显示信封，内容保存在共享空间。':!ready&&!room.people.partner.user_id?'邀请对方加入后就能寄信。':
          type==='sunrise'?'对方点早安后可见，忘记打卡则到中午展开。':type==='coffee'?'本轮结束后再展示，不打断专注。':'只在站内送达。'}</p>
        {error&&<p role="alert">{error}</p>}
        <button className="wu-primary" onClick={send} disabled={!ready||box.busy}><Send size={14}/> {type==='future'?'封存':'寄出'}</button>
      </div>}
  </Sheet>
}
export function QuietHours(){
  const shelf=useShelf('quiet'),row=shelf.rows.find(r=>r.by==='me')
  const [from,a]=useState(clock(row?.from??1380)),[to,b]=useState(clock(row?.to??480))
  return <details className="wu-quiet"><summary>消息勿扰 · {row?.enabled?clock(row.from)+' – '+clock(row.to):'未开启'}</summary>
    <p>北京时间。双方使用新版时，时段内只留站内消息。番茄钟铃声不变。</p>
    <div className="wu-tools"><input type="time" aria-label="勿扰开始" value={from} onChange={e=>a(e.target.value)}/>至
      <input type="time" aria-label="勿扰结束" value={to} onChange={e=>b(e.target.value)}/>
      <button disabled={shelf.busy||!from||!to||from===to} onClick={()=>shelf.write('hours',{enabled:true,from:minute(from),to:minute(to)})}>保存并开启</button>
      {row&&<button disabled={shelf.busy} onClick={()=>shelf.write('hours',null)}>关闭勿扰</button>}</div>{shelf.error}</details>
}
export function Bookmark({id,label,date,kind}){
  const shelf=useShelf('pins',true),key=kind+'-'+id
  const pinned=shelf.rows.some(r=>r.key===key)
  return <button type="button" className="wu-pin" aria-pressed={pinned} onClick={e=>{e.stopPropagation();shelf.write(key,pinned?null:{label,date,kind})}}>
    <Flag size={14} fill={pinned?'currentColor':'none'}/>{pinned?'已收藏':'收藏'+kind}</button>
}
export function MailDesk({ctx}){
  const {data}=useDaily(),{people}=useSpace()
  const box=useShelf('post',false,'notifications')
  const [limit,more]=useState(12)
  const [now,tick]=useState(Date.now)
  useEffect(()=>{
    const update=()=>tick(Date.now()),timer=setInterval(update,30000)
    document.addEventListener('visibilitychange',update)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  const notes=box.rows.filter(r=>Object.hasOwn(titles,r.kind)&&(r.kind==='future'||r.by==='me'||visiblePost(r,data,now))).reverse()
  return <details className="wu-quiet" open={!!ctx||undefined}><summary>彼此的信 · {notes.length} 封</summary>
    <PostButton type="future" label="写给未来的我们"/>
    {notes.slice(0,limit).map(p=>{
      const locked=p.kind==='future'&&!visiblePost(p,data,now)
      return <article key={p.key} className="wu-paper"><PostMark post={p}/><b>{people[p.by].label} · {titles[p.kind]}</b>
      <p>{locked?p.open+' 拆信':p.message}</p><small>{dateKey(new Date(p.sentAt))}</small>
      {!locked&&<Bookmark kind="信件" id={p.key} date={p.open||dateKey(new Date(p.sentAt))} label={p.message}/>}</article>})}
    {notes.length>limit&&<button className="wu-foot" onClick={()=>more(limit+12)}>再读 12 封</button>}
    {notes.length===0&&<p>寄一朵花，或留句话给未来的你们。</p>}
  </details>
}

export function LetterNote({id}){
  const {people}=useSpace(),shelf=useShelf('letterNotes')
  const rows=shelf.rows.filter(r=>r.key===id),mine=rows.find(r=>r.by==='me')
  const [draft,set]=useState(null)
  return <details className="wu-quiet">
    <summary>信末留白 · {rows.length?rows.length+' 句后记':'写一点后记'}</summary>
    {rows.map(r=><p key={r.by}><b>{people[r.by].label}　</b>{r.text}</p>)}
    <div className="wu-paper">
      <textarea aria-label="我的后记" placeholder="读到这里，又想起了…" rows={2} maxLength={300}
        value={draft??mine?.text??''} onChange={e=>set(e.target.value)}/>
      <div className="wu-tools"><button disabled={shelf.busy||!draft?.trim()} onClick={async()=>{
        if(await shelf.write(id,{text:draft.trim()}))set(null)
      }}>{mine?'更新后记':'写在信末'}</button>
      {mine&&<button disabled={shelf.busy} onClick={async()=>{
        if(window.confirm('移除我的后记？')&&await shelf.write(id,null))set(null)
      }}>移除我的后记</button>}</div>
    </div>{shelf.error}
  </details>
}
