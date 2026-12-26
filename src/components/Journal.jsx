import {useState,useEffect} from 'react'
import {ArrowLeft,ChevronRight,ChevronLeft,Camera,CalendarDays,Flower2} from 'lucide-react'
import {useImage,useSpace,Avatar} from '../context/SpaceContext.jsx'
import {useDiary} from '../context/DiaryContext.jsx'
import {useDaily} from '../context/DailyContext.jsx'
import {useQa} from '../context/QaContext.jsx'
import {useFitness} from '../context/FitnessContext.jsx'
import {useBook} from './Garden.jsx'
import {Sheet} from './Sheet.jsx'
import {artIcon,tone} from './gardenArt.js'
import {DateDeck,Dinner,Events,Slots,Wishes} from './DateDeck.jsx'
import {Bookmark,MailDesk,visiblePost} from './PostDesk.jsx'
import {useShelf} from '../hooks/useShelf.js'
import {navigate} from '../hooks/useAppRoute.js'
import {shiftDate,daysBetween,MEALS,mealParts} from '../lib/daily.js'
import {dateKey,monthDays,parseDate} from '../lib/diary.js'
import {flowerDays,dayText,openBook,photoDate,nextDate} from '../lib/together.js'
import {duration} from '../lib/planner.js'
import {clockText} from '../lib/sleep.js'
import {trainingTitle} from '../lib/fitness.js'
import {uploadImage,removeImage} from '../services/media.js'
import {LocalAdapter} from '../adapters/LocalAdapter.js'
import {extrasFor} from '../lib/meals.js'

const labels={today:'双人手帐',calendar:'回忆月历',pins:'我的收藏夹',year:'我们的时光年册',deck:'约会翻牌',past:'那一天的我们',moments:'此刻的我们',events:'纪念日',slot:'一起有空',food:'今天吃什么',wishes:'小心愿',mail:'彼此的信'}
const owners=['me','partner']
function Photo({path,alt='当天的照片'}){
  const src=useImage(path)
  return src?<img src={src} alt={alt} loading="lazy"/>:<span>照片加载中</span>
}
function Sprout({k}){
  return <span className="wu-flower" aria-label={tone[k]} dangerouslySetInnerHTML={{__html:artIcon(k,29)}}/>
}
function album(room){
  if(room.cloud)return room.rows.photos.map(r=>({...r.payload,id:r.user_id+'-'+r.id,by:r.user_id===room.uid?'me':'partner'}))
  try{return JSON.parse(LocalAdapter.getItem('with-u.photos.v1')||'[]').map(p=>({...p,path:p.url,date:photoDate(p.date),by:'me'}))}
  catch{return []}
}
function usePages(){
  const room=useSpace(),{data}=useDaily(),{fitness}=useFitness(),book=useBook()
  const today=dateKey(new Date(book.now))
  const {entries}=useDiary(),{questions}=useQa()
  const localMoments=useShelf('moments')
  const photos=room.cloud?album(room):[...album(room),...localMoments.rows.map(r=>({...r,id:r.key}))],events=useShelf('events').rows,wishes=useShelf('wishes',false,'wishes').rows
  const notes=useShelf('post',false,'notifications').rows.filter(n=>['sunrise','coffee','flower','paw','future'].includes(n.kind)&&
    (visiblePost(n,data,book.now)||(n.by==='me'&&n.kind!=='future')))
  const archive=flowerDays(book),blooms=archive.flatMap(p=>p.records),runs=archive.flatMap(p=>p.runs)
  const pages=new Map()
  function put(key,type,value){
    if(!key)return
    if(!pages.has(key))pages.set(key,{})
    const page=pages.get(key)
    ;(page[type]??=[]).push(value)
  }
  for(const e of entries)put(e.date,'entries',e)
  for(const q of questions)if(q.answers.me||q.answers.partner)put(q.date,'questions',q)
  for(const p of photos)put(p.date,'photos',p)
  for(const b of blooms)put(dayText(b.day),'flowers',b)
  for(const n of notes)if(n.sentAt)put(n.open||dateKey(new Date(n.sentAt)),'notes',n)
  for(const w of wishes)for(const d of new Set([w.date,w.completed]))put(d,'wishes',w)
  for(const e of events){
    put(e.date,'events',e)
    if(e.annual){
      const year=Number(today.slice(0,4))
      for(let y=Math.max(Number(e.date.slice(0,4))+1,year-10);y<=year;y++){
        const recurrence=nextDate(e,y+'-01-01')
        if(recurrence.startsWith(y+'-')&&recurrence<=today)put(recurrence,'events',e)
      }
    }
  }
  for(const [d,day] of Object.entries(data.days)){
    for(const who of owners)for(const {id} of MEALS){
      const {path,text}=mealParts(day.meals?.[who]?.[id])
      if(path||text)put(d,'meals',{path,text,who})
    }
    for(const who of owners)for(const extra of extrasFor(day.meals||{},who))put(d,'meals',{...extra,who})
    if(day.study?.focusedMin||day.study?.partnerFocusedMin||day.study?.tasks?.length||day.study?.rest||day.study?.partnerRest)put(d,'plans',day.study)
  }
  for(const who of owners)for(const row of Object.values(data.sleep?.[who]||{})){
    if(row.wake)put(dateKey(new Date(row.wake)),'wakes',{who,at:row.wake})
  }
  for(const t of fitness.specialDays)put(t.date,'breaks',t)
  for(const t of fitness.records)put(t.date,'training',t)
  return {today,room,data,fitness,pages,runs,blooms,events,photos,entries,questions,wishes}
}
function SecondAnswer({q}){
  const shelf=useShelf('again'),room=useSpace()
  const [answer,set]=useState('')
  return <article className="wu-paper"><b>{q.question}</b>
    {owners.map(w=>q.answers[w]&&<p key={w}>{room.people[w].label} · {q.answers[w].text}</p>)}
    {shelf.rows.filter(r=>r.question===q.date).map(v=><p key={v.key}>{v.day} · {room.people[v.by].label}又写下<br/>{v.text}</p>)}
    <details><summary>再答一次，保留原来的回答</summary>
      <textarea aria-label="重温回答" value={answer} maxLength={500} onChange={e=>set(e.target.value)}/>
      <button className="wu-primary" disabled={!answer.trim()||shelf.busy} onClick={async()=>{if(await shelf.write(crypto.randomUUID(),{question:q.date,text:answer.trim(),day:dateKey(new Date())}))set('')}}>写下新的回答</button>
    </details>{shelf.error}</article>
}
function Day({ctx,date,go,close}){
  const {room,data,fitness,pages,today}=ctx
  const page=pages.get(date)||{},day=data.days[date],study=day?.study
  function meals(w){
    return MEALS.map(m=>{
      const {text,path}=mealParts(day?.meals?.[w]?.[m.id])
      return <span key={m.id}>{m.label[0]} · {text||(path?'有照片':'未记')}</span>
    }).concat(extrasFor(day?.meals||{},w).map(e=><span key={e.id}>加餐 · {e.text||'有照片'}</span>))
  }
  function task(w){
    const list=study?.tasks?.filter(t=>t.owner===w||t.owner==='shared')||[]
    const focus=study?.[w==='me'?'focusedMin':'partnerFocusedMin']||0
    const last=list.filter(t=>t.done).sort((a,b)=>(b.completedAt||0)-(a.completedAt||0))[0]
    return <>{list.length?<><span>完成 {list.filter(t=>t.done).length} / {list.length}</span>{last?'✓ '+last.title:list.find(t=>!t.deferred)?.title||'已顺延'}</>:study?.[w==='me'?'rest':'partnerRest']?'计划休息':'未安排'}{focus>0&&<span>专注 {duration(focus)}</span>}</>
  }
  function exercise(w){
    const list=fitness.records.filter(r=>r.date===date&&r.user===w)
    if(list.length)return list.map(r=><span key={r.id}>{trainingTitle(r)} · {duration(r.durationMin)}</span>)
    if(date===today&&fitness.active[w])return '训练中'
    return fitness.specialDays.find(r=>r.date===date&&r.user===w)?.type||study?.tasks?.find(t=>t.owner===w&&t.kind==='fitness'&&!t.done&&!t.deferred)?.title||'未记录'
  }
  const wake=w=>{
    const row=data.sleep?.[w]?.[shiftDate(date,-1)]
    const at=page.wakes?.filter(t=>t.who===w).sort((a,b)=>a.at-b.at)[0]?.at
    return at?clockText(at)+' 起床':row?.bed&&date===today&&!row.wake?'未记起床':'未记录'
  }
  function jump(route){close();navigate('/daily/'+route,{journalDay:date})}
  const together=ctx.runs.filter(r=>dayText(r.day)===date&&r.type===2).reduce((n,r)=>n+r.b-r.a,0)
  return <>
    <div className="wu-turn"><button aria-label="前一天" onClick={()=>go('today',shiftDate(date,-1),true)}><ChevronLeft/></button>
      <button onClick={()=>go('calendar',date)}><CalendarDays size={16}/>{date}{date===today?' · 今天':''}</button>
      <button disabled={date>=today} aria-label="后一天" onClick={()=>go('today',shiftDate(date,1),true)}><ChevronRight/></button></div>
    <div className="wu-spread">
      <div><i>♡</i>{owners.map(w=><b key={w}><Avatar owner={w} size={31}/>{room.people[w].label}</b>)}</div>
      {[['早安',wake],['三餐',meals,'meals'],['任务',task,'study'],['训练',exercise,'fitness']].map(([label,render,path])=>
        <button key={label} disabled={!path} onClick={()=>jump(path)}><i>{label}{path?' ›':''}</i>
          {owners.map(w=><div key={w}>{render(w)}</div>)}</button>)}
    </div>
    <button className="wu-foot" onClick={()=>jump('garden')}><Flower2 size={16}/> 当天 {page.flowers?.length||0} 朵 · 一起 {duration(Math.floor(together/60000))} ›</button>
    <div className="wu-petals">{page.flowers?.slice(0,12).map(f=><Sprout key={f.at+'-'+f.type} k={f.k}/>)}</div>
    {page.events?.map(e=><p key={e.key}>✧ {e.text}</p>)}
    {page.wishes?.map(w=><p key={w.key}>{w.completed===date?'✓ 实现了':'约好了'} · {w.text}</p>)}
    <div className="wu-photos">{[...page.photos||[],...(page.meals||[]).filter(m=>m.path)].map((p,i)=><Photo key={i} path={p.path}/>)}</div>
    {page.entries?.map(e=><article className="wu-paper" key={e.id}><b>{room.people[e.author].label}的日记</b><p>{e.text}</p>
      <Bookmark kind="日记" id={e.id} label={e.date+' · 心情日记'} date={e.date}/></article>)}
    {page.questions?.map(q=><SecondAnswer key={q.date} q={q}/>)}
    {page.notes?.map(n=><article className="wu-paper" key={n.key}>{n.kind==='flower'&&<Sprout k={n.k}/>}<b>{room.people[n.by].label}留下的信</b><p>{n.message}</p></article>)}
    <div className="wu-tools"><button onClick={()=>go('calendar',date)}>回忆月历</button><button onClick={()=>go('past')}>翻看那一天</button><button onClick={()=>go('year',date)}>时光年册</button></div>
  </>
}
function Month({ctx,date,go}){
  const [month,set]=useState(parseDate(date))
  const move=n=>set(new Date(month.getFullYear(),month.getMonth()+n,1))
  return <><div className="wu-turn"><button aria-label="上月" onClick={()=>move(-1)}>‹</button>
    <b>{month.getFullYear()} 年 {month.getMonth()+1} 月</b>
    <button aria-label="下月" disabled={dateKey(month).slice(0,7)>=ctx.today.slice(0,7)} onClick={()=>move(1)}>›</button></div>
    <div className="wu-month">{[...'一二三四五六日'].map(s=><small key={s}>{s}</small>)}
      {monthDays(month).map((key,i)=>{
        if(!key)return <span key={i}/>
        const p=ctx.pages.get(key),photo=p?.photos?.[0]||p?.meals?.find(m=>m.path),flower=p?.flowers?.at(-1)
        return <button key={key} aria-label={key} disabled={key>ctx.today} onClick={()=>go('today',key)}>
          <small>{+key.slice(-2)}</small>
          {photo?<Photo path={photo.path}/>:flower?<Sprout k={flower.k}/>:p?<i>{p.wishes?'☆':p.events?'✧':'♡'}</i>:null}
        </button>})}</div><p>选一天，翻开当时的照片、日记、花和问答。</p></>
}
function memoryLine(p){
  const study=p.plans?.[0]
  const workout=p.training?.[0]
  const text=p.entries?.[0]?.text||p.questions?.[0]?.question||p.wishes?.[0]?.text||p.events?.[0]?.text||
    p.notes?.[0]?.message||p.meals?.find(m=>m.text)?.text||study?.tasks?.[0]?.title
  if(text)return text
  if(workout)return trainingTitle(workout)+' · '+duration(workout.durationMin)
  if(study?.focusedMin||study?.partnerFocusedMin)return '那天的专注 · 我 '+duration(study.focusedMin||0)+'，对方 '+duration(study.partnerFocusedMin||0)
  if(p.wakes?.length)return clockText(p.wakes[0].at)+'，记下了一声早安。'
  if(p.breaks?.length||study?.rest||study?.partnerRest)return '那天给自己留了休息的时间。'
  return '那天，留下了一点小小的痕迹。'
}
function Past({ctx,go}){
  const options=[...ctx.pages.keys()].filter(d=>d<ctx.today).sort().reverse()
  const [date,set]=useState(()=>options.find(d=>d.slice(5)===ctx.today.slice(5))||options[0])
  if(!date)return <p>记录过的日子，会在这里重逢。</p>
  const p=ctx.pages.get(date)||{},pic=p.photos?.[0]||p.meals?.find(m=>m.path)
  return <article className="wu-paper"><small>{daysBetween(date,ctx.today)} 天前 · {date}</small>
    {pic&&<div className="wu-polaroid"><Photo path={pic.path}/></div>}
    {p.flowers?.length>0&&<p><Sprout k={p.flowers[0].k}/> 那天开了 {p.flowers.length} 朵花。</p>}
    <p>{memoryLine(p)}</p>
    <div className="wu-tools"><button className="wu-primary" onClick={()=>go('today',date)}>回到这一天</button>
      {options.length>1&&<button onClick={()=>set(options.filter(d=>d!==date)[Math.floor(Math.random()*(options.length-1))])}>再翻一次</button>}</div></article>
}
function Pins({ctx,go,close}){
  const shelf=useShelf('pins',true),[limit,more]=useState(16)
  return <>{!shelf.rows.length&&<p>日记、照片、问答和来信里的书签，都会放在这儿。</p>}
    {shelf.rows.slice(-limit).reverse().map(r=><div key={r.key} className="wu-paper"><small>{r.kind} · {r.date}</small>
      <p>{r.label}</p>
      {r.kind==='照片'&&ctx.photos.some(p=>'照片-'+p.id===r.key)&&<div className="wu-polaroid"><Photo path={ctx.photos.find(p=>'照片-'+p.id===r.key).path}/></div>}
      <div className="wu-tools">
        {/^信件-(week|花期|月度)-\d+$/.test(r.key)&&<button className="wu-primary" onClick={()=>{
          close()
          navigate('/daily/garden',{savedLetter:r.key.slice(3)})
        }}>重读原信</button>}
        {r.date&&<button onClick={()=>go('today',r.date)}>翻开当天</button>}
      <button onClick={()=>shelf.write(r.key,null)}>移除收藏</button></div></div>)}
    {shelf.rows.length>limit&&<button className="wu-foot" onClick={()=>more(limit+16)}>翻看更早的收藏</button>}</>
}
function Year({ctx,date,go}){
  const [year,set]=useState(date.slice(0,4))
  const days=[...ctx.pages.keys()].filter(d=>d.startsWith(year)&&d<=ctx.today).sort()
  const blooms=ctx.blooms.filter(b=>dayText(b.day).startsWith(year))
  const joint=ctx.runs.filter(r=>r.type===2&&dayText(r.day).startsWith(year))
  const total=Math.floor(joint.reduce((n,r)=>n+r.b-r.a,0)/60000)
  const first=joint[0]
  const count=key=>days.reduce((n,d)=>n+(ctx.pages.get(d)[key]?.length||0),0)
  return <><div className="wu-turn"><button disabled={Number(year)<=1000} aria-label="上一年" onClick={()=>set(String(+year-1))}>‹</button>
    <b>{year} · 在一起的日子</b><button aria-label="下一年" disabled={year>=ctx.today.slice(0,4)} onClick={()=>set(String(+year+1))}>›</button></div>
    <article className="wu-paper"><h3>有记录的 {days.length} 天</h3>
      <p>留下 {count('entries')} 篇日记、{count('photos')} 张照片，回答过 {count('questions')} 道问题。</p>
      <p>一起专注 {duration(total)}，花园里开过 {blooms.length} 朵花。</p>
      <div className="wu-petals">{[...new Set(blooms.map(b=>b.k))].slice(0,8).map(k=><Sprout key={k} k={k}/>)}</div>
      {first&&<p>{dayText(first.day)} · 今年第一次一起专注</p>}
      {blooms.length>=100&&<p>{dayText(blooms[99].day)} · 第 100 朵花</p>}
      {total>=6000&&<p>一起走过了 100 小时的专注时光。</p>}</article>
    {Array.from({length:12},(_,i)=>{
      const keys=days.filter(d=>+d.slice(5,7)===i+1)
      if(!keys.length)return null
      const d=keys.find(k=>ctx.pages.get(k).photos)||keys.find(k=>ctx.pages.get(k).entries)||keys[0]
      const p=ctx.pages.get(d)
      return <button className="wu-monthlink" key={i} onClick={()=>go('calendar',d)}>
        {p.photos?<Photo path={p.photos[0].path}/>:p.flowers?.length?<Sprout k={p.flowers[0].k}/>:<CalendarDays size={23}/>}
        <span>{i+1} 月 · {keys.length} 天<small>{p.entries?.[0]?.text||p.questions?.[0]?.question||p.wishes?.[0]?.text||'这一月的我们'}</small></span><ChevronRight size={16}/></button>
    })}</>
}

async function localImage(file){
  if(!file.type.startsWith('image/')||file.size>2*1024*1024)throw Error('请选择 2MB 以内的图片。')
  return new Promise((resolve,reject)=>{
    const r=new FileReader()
    r.onerror=()=>reject(Error('读取失败，请重试。'))
    r.onload=()=>resolve(r.result)
    r.readAsDataURL(file)
  })
}
function Moments({ctx}){
  const {room}=ctx
  const photos=useShelf('moments',false,room.cloud?'photos':undefined)
  const [busy,setBusy]=useState(false),[error,warn]=useState('')
  const [limit,more]=useState(8)
  const pairs=new Map()
  for(const row of photos.rows)if(row.pair){
    if(!pairs.has(row.pair))pairs.set(row.pair,{})
    pairs.get(row.pair)[row.by]=row
  }
  async function upload(e,pair){
    const file=e.target.files?.[0]
    if(!file||busy)return
    e.target.value='';setBusy(true);warn('')
    try{
      const path=room.cloud?await uploadImage(room,file,'photo'):await localImage(file)
      if(!await photos.write(pair,{pair,path,date:dateKey(new Date()),at:Date.now()})){
        // A lost response can still mean the row was saved. Never delete its photo blindly.
        throw Error('暂时无法确认保存结果，请刷新核对后再试。')
      }
    }catch(err){warn(err.message)}finally{setBusy(false)}
  }
  const pick=(key,label)=><label className="wu-cam"><Camera size={18}/>{label}
    <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy||photos.busy}
      onChange={e=>upload(e,key||crypto.randomUUID())}/></label>
  return <><p>一人一张，拼成此刻。{room.cloud?'照片也会进入相册。':'演示照片只保存在本机。'}</p>
    {pick(null,'我先拍一张')}
    {busy&&<p>正在冲印…</p>}{error&&<p role="alert">{error}</p>}
    {[...pairs].sort(([,a],[,b])=>Math.max(b.me?.at||0,b.partner?.at||0)-Math.max(a.me?.at||0,a.partner?.at||0)).slice(0,limit).map(([id,pair])=><article className="wu-paper" key={id}>
      <b>{(pair.me||pair.partner).date}</b>
      <div className="wu-pair">{owners.map(w=><div className="wu-polaroid" key={w}>{pair[w]?
        <><Photo path={pair[w].path}/><small>{room.people[w].label} · {clockText(pair[w].at)}</small></>:
        w==='me'?pick(id,'回应这一刻'):<small>等另一半的风景</small>}</div>)}</div>
      {pair.me&&<button onClick={async()=>{
        if(window.confirm('移除我的这张照片？')&&await photos.write(id,null)&&room.cloud)
          await removeImage(pair.me.path).catch(err=>warn(err.message))
      }}>移除我的照片</button>}</article>)}
    {pairs.size>limit&&<button className="wu-foot" onClick={()=>more(limit+8)}>翻看更早的合照</button>}</>
}
const pages={today:Day,calendar:Month,past:Past,year:Year,pins:Pins,deck:DateDeck,food:Dinner,events:Events,slot:Slots,wishes:Wishes,mail:MailDesk,moments:Moments}
export function Journal({stack,update}){
  const {page,date}=stack.at(-1)
  const View=pages[page]
  const withHistory=['today','calendar','past','pins','year'].includes(page)
  const room=useSpace()
  const close=()=>update([])
  const go=(page,date,replace=false)=>update(s=>[...(replace?s.slice(0,-1):s),{page,date}])
  return <Sheet key={page+(date||'')} className="wu-page" title={labels[page]} onClose={close}>
    {stack.length>1&&<button className="wu-back" onClick={()=>update(stack.slice(0,-1))}><ArrowLeft size={14}/> {labels[stack.at(-2).page]}</button>}
    {withHistory?<HistoryPage View={View} date={date} close={close} go={go}/>:
      <View ctx={{room}} date={date} close={close} go={go}/>}
  </Sheet>
}
function HistoryPage({View,date,...props}){
  const ctx=usePages()
  return <View ctx={ctx} date={date||ctx.today} {...props}/>
}
export function JournalHost(){
  const [stack,update]=useState([])
  useEffect(()=>{
    const open=e=>{if(Object.hasOwn(pages,e.detail.page))update(s=>[...s,e.detail])}
    window.addEventListener('with-u:book',open)
    return ()=>window.removeEventListener('with-u:book',open)
  },[])
  return stack.length>0?<Journal stack={stack} update={update}/>:null
}
