import {PostButton,MailDesk,Bookmark,LetterNote} from './PostDesk.jsx'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ChevronRight} from 'lucide-react'
import {useSpace} from '../context/SpaceContext.jsx'
import {useDaily} from '../context/DailyContext.jsx'
import {useFitness} from '../context/FitnessContext.jsx'
import {navigate} from '../hooks/useAppRoute.js'
import {gardenFor,stats,stamp,gardenClock as clockText} from '../lib/garden.js'
import {duration} from '../lib/planner.js'
import {gardenRules,firstVerse,TIERS,tierOf} from '../lib/gardenRarity.js'
import {Sheet} from './Sheet.jsx'
import {artIcon,countByKind,field,listenGarden,movingHead,postBox,sprout,tone,words} from './gardenArt.js'
import './garden.css'
import {WeeklyLetter} from './WeeklyLetter.jsx'
import {FlowerAtlas} from './FlowerAtlas.jsx'

// Presentation receipts only. Starting a fresh document never celebrates old flowers.
const observedSince=Date.now()
const presented=new Set()
function useDebut(book,space,spaceId,home){
  const [batch,setBatch]=useState(null)
  const {collection,active,today}=book
  const latest=book.current.records.findLast(r=>r.type===2 && r.day===today)?.at
  const pending=space.cloud && (space.saving || space.syncInterrupted)
  useEffect(()=>{
    if(!home || pending || active.some(Boolean) || !collection.enabled || !latest)return
    const fresh=collection.firsts.filter(r=>r.type===2 && r.at>observedSince &&
      r.day===today && !r.parts.some(p=>p.estimated) && !presented.has(spaceId+'/'+book.me+'/'+r.k))
    if(!fresh.length)return
    for(const r of fresh)presented.add(spaceId+'/'+book.me+'/'+r.k)
    setBatch({latest,spaceId,flowers:fresh.sort((a,b)=>tierOf[b.k]-tierOf[a.k] || b.at-a.at)})
  },[home,pending,active,collection,spaceId,today,book.me,latest])
  // A later repeat replaces the headline even if the home page stays open.
  if(!batch || batch.latest!==latest || batch.spaceId!==spaceId)return []
  return batch.flowers.filter(b=>collection.firsts.some(r=>r.day===today && r.k===b.k && r.at===b.at))
}

export function useBook(home=false){
  const {data}=useDaily()
  const {fitness}=useFitness()
  const space=useSpace()
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    const update=()=>setNow(Date.now())
    const interval=setInterval(update,5000)
    window.addEventListener('pageshow',update)
    document.addEventListener('visibilitychange',update)
    return ()=>{clearInterval(interval);window.removeEventListener('pageshow',update);document.removeEventListener('visibilitychange',update)}
  },[])
  const first=!space.cloud || space.people.me.role==='owner'
  const {spaceId,startAt}=gardenRules(space)
  const book=useMemo(()=>gardenFor(data,fitness,first,Date.now(),{spaceId,startAt}),[data,fitness,first,now,spaceId,startAt])
  const debut=useDebut(book,space,spaceId,home)
  const owners=first?['me','partner']:['partner','me']
  const names=[...owners.map(o=>space.people[o].label),'一起']
  return {...book,names,space,now,debut}
}

// These fragments come exclusively from gardenArt, never from stored user text.
function Art({html,cls}){
  return <span className={cls} dangerouslySetInnerHTML={{__html:html}}/>
}


export function GardenEntry({book,together,selected}){
  const {current:d,today,letters}=book
  const t=stats(book.daily,today)
  const active=book.active.map((s,i)=>s && s!=='已暂停' ? i : -1).find(i=>i>=0)
  const [details,show]=useState(false)
  const {debut}=book
  const first=selected && debut.some(b=>b.at===selected.at)
  return <div className="home-bloom">
    {selected && <>
      <div className="bloom-title" aria-live="polite">
        <Art html={artIcon(selected.k,23)}/>
        <span>一起种出了{tone[selected.k]}</span>
      </div>
      <i>{first && firstVerse[selected.k] || words[selected.k]}</i>
      {!!debut.length && <button className="debut" onClick={()=>show(true)}>
        <b>初见{debut.length>1?' · '+debut.length+' 种':' · '+tone[debut[0].k]} ›</b>
      </button>}
    </>}
    {details && debut.length>0 && <Sheet title="初见 · 一起种出的花" onClose={()=>show(false)}>
      {debut.map(({k})=><div className="debut-row" key={k}>
        <Art html={artIcon(k,54)}/><div>{tone[k]} · {TIERS[tierOf[k]].name}<p>{firstVerse[k]||words[k]}</p></div>
      </div>)}
    </Sheet>}
    {together && !selected && <span>一起发芽啦</span>}
    {together && !selected && <small>再一起专注 {Math.ceil((1800000-d.partial[2])/60000)} 分钟开花</small>}
    {t.total || t.minutes[2] ? <small>
      {t.total>0 && <span>今天 {t.total} 朵</span>}
      {t.total>0 && t.minutes[2]>0 && ' · '}
      {t.minutes[2]>0 && <span>一起 {duration(t.minutes[2]).replaceAll(' ','')}</span>}
    </small> : !together && <small>{active!=null?'再专注 '+Math.ceil((1800000-d.partial[active])/60000)+' 分钟开玫瑰'
      :!d.id && letters.length?'花园有来信':d.records.length?'本期已开 '+d.records.length+' 朵':'专注 30 分钟开一朵花'}</small>}
    <button type="button" className="garden-entry" onClick={()=>navigate('/daily/garden')}>
      我们的小花园 <ChevronRight size={13} aria-hidden="true"/>
    </button>
  </div>
}

// Unfold only the newly added flower heads in the live meadow. The archived
// SVGs and already open flowers keep the shared static <use> definitions.
function unfoldNew(node,before,after){
  if(!before || matchMedia('(prefers-reduced-motion: reduce)').matches)return
  let i=0
  for(const item of node.querySelectorAll('[data-stalk]')){
    const k=Number(item.dataset.stalk),head=item.querySelector('[data-pos]')
    if(after[k]<=before[k] || Number(head.dataset.pos)<before[k])continue
    if(head.classList.contains('hill-dot')){
      head.classList.add('hill-appear')
      continue
    }
    const petals=document.createElementNS('http://www.w3.org/2000/svg','g')
    petals.setAttribute('class','moving-head unfurl')
    item.style.setProperty('--opening',Math.min(600,65*i++)+'ms')
    item.classList.add('hill-growing')
    petals.innerHTML=movingHead(k)
    head.querySelector('use').replaceWith(petals)
  }
}

function Field({d,tag='main',onPick,mail}){
  const ref=useRef(null),actions=useRef({})
  actions.current={onPick,mail}
  // The same counts can arrive in a different order after a correction.
  // Repaint the correct positions, but celebrate only added flowers.
  const previous=useRef(null)
  const counts=countByKind(d),mix=d.records.map(r=>r.k).join(',')
  const html=useMemo(()=>field(d,tag,!!onPick),[tag,d.seed,mix,!!onPick])
  useEffect(()=>{
    if(!onPick)return
    const node=document.createElement('div')
    node.className='garden-media'
    node.innerHTML=html
    node.classList.add('flower-study')
    if(previous.current && previous.current.id===d.id)unfoldNew(node,previous.current.counts,counts)
    previous.current={id:d.id,counts}
    ref.current.append(node)
    listenGarden(node,(...args)=>actions.current.onPick(...args),()=>actions.current.mail())
    return ()=>node.remove()
  },[html,!!onPick])
  return onPick?<div ref={ref} className="garden-media"/>:<Art html={html} cls="garden-media"/>
}

function Days({d,names}){
  const [page,setPage]=useState(0)
  const count=Math.ceil(d.span/7),p=Math.min(page,count-1)
  const end=d.last-p*7
  return <details className="days"><summary>看看那些日子 · {d.span} 天</summary>
    <p className="subtitle">分钟 · 朵数　个人时长含一起，个人花只计独自</p>
    <div className="calrow"><span>日期</span>{names.map((n,i)=><span key={i}>{n}</span>)}<span>共开</span></div>
    {Array.from({length:Math.min(7,end-d.first+1)},(_,j)=>{
      const t=stats(d,end-j,end-j)
      return <div className="calrow" key={j}><span>{stamp(end-j).replace(' 月 ','/').replace(' 日','')}</span>
        {t.minutes.map((m,i)=><span key={i}>{m} · {t.flowers[i]}</span>)}<span>{t.total}</span></div>
    })}
    {count>1 && <div className="navrow"><button disabled={p>=count-1} onClick={()=>setPage(p+1)}>‹ 更早</button>{p+1} / {count}
      <button disabled={!p} onClick={()=>setPage(p-1)}>更近 ›</button></div>}
  </details>
}

function GardenDuration({minutes}){
  const hours=Math.floor(minutes/60),rest=minutes%60
  return <strong className="garden-duration" aria-label={duration(minutes)}>
    {hours>0 && <span>{hours} <em>小时</em></span>}
    {hours>0 && rest>0 && ' '}
    {(!hours || rest>0) && <span>{rest} <em>分钟</em></span>}
  </strong>
}

function Summary({book,pick}){
  const {current:d,today,names,me,votes,active,space}=book
  const {voteGarden}=useDaily()
  const [all,setAll]=useState(false)
  const mine=votes[me][d.id],other=votes[1-me][d.id]
  const t=all?stats(d):stats(book.daily,today)
  return <>
    <div className="caption"><div className="switch">{['今天','本期'].map((s,j)=>
      <button key={s} aria-pressed={all===!!j} onClick={()=>setAll(!!j)}>{s}</button>)}</div>
      <div className="capcount">本期 {d.records.length} 朵{d.records.length>0 && <button onClick={()=>pick(d.records.at(-1).k)}>逐朵看 ›</button>}</div>
    </div>
    <div className={'cols'+(t.minutes.some(m=>m>=6000)?' long-hours':'')}>{names.map((n,j)=>{
      const item=(all?d:book.daily).records.filter(v=>v.type===j && (all || v.day===today)).at(-1),k=item?.k??j
      return <button key={j} disabled={!item || !d.records.includes(item)} onClick={()=>pick(k)}>
        <Art html={artIcon(k)}/><span className="garden-grower">{n}{active[j] && <b> · {active[j]}</b>}</span><GardenDuration minutes={t.minutes[j]}/>
        <small>{j===2?'合种':'独自'} {t.flowers[j]} 朵</small>
        <Art html={sprout(d.partial[j]/60000)} cls="garden-media"/>
        <small className="opening">还差 {Math.ceil(30-d.partial[j]/60000)} 分钟</small>
      </button>
    })}</div>
    <p className="footnote">{all?'本期':'今天'}共开 {t.total} 朵 · 个人时长含共同专注</p>
    {all && <Days d={d} names={names}/>}
    <details className="rule"><summary>花期与归档</summary>
      <p>独自和一起分别攒满 30 分钟开花，花苞在本期内跨天保留。训练算专注，暂停不计时。没有起止时间的补录只计入日常统计。</p>
      <p>花期与周报按北京时间计算。调整已有专注时段会重算后续开花和图鉴。</p>
      <p>连续三个完整自然日都没有专注，花期截至最后专注日，自动写信。月末另寄一封，不打断生长。</p>
      {d.id && <><p>{mine?'等对方确认后收藏。':other?'对方想提前收藏本期。':'两人都同意后，可以提前收藏本期。'}{active.some(Boolean)&&'请先结束计时。'}</p>
        <button disabled={space.saving || !mine&&active.some(Boolean)} onClick={()=>voteGarden(d.id,!mine)}>
          {mine?'撤回请求':other?'同意收藏本期':'提前收藏本期'}</button></>}
    </details>
  </>
}

function Detail({d,selection,pick,names}){
  const k=selection.k,list=d.records.filter(r=>r.k===k)
  const i=Math.min(selection.i??list.length-1,list.length-1),r=list[i]
  const row=useRef(null)
  useEffect(()=>{
    const el=row.current,btn=el?.querySelector('[aria-pressed=true]')
    if(btn)el.scrollLeft=btn.offsetLeft-el.offsetLeft-(el.clientWidth-btn.clientWidth)/2
  },[k])
  if(!r)return <button onClick={()=>pick(-1)}>返回统计</button>
  return <div>
    <div className="caption"><b>{tone[k]} · {names[r.type]}</b><button onClick={()=>pick(-1)}>收起 ×</button></div>
    <i className="verse">{words[k]}</i>
    <PostButton type="flower" flower={r} label="把这朵花送给你"/>
    <div className="flowerrow" ref={row}>{tone.map((name,j)=>{
      const count=d.records.filter(v=>v.k===j).length
      return count>0 && <button key={j} aria-label={name} aria-pressed={k===j} onClick={()=>pick(j)}><Art html={artIcon(j)}/>{count} 朵</button>
    })}</div>
    <div className="navrow"><button disabled={!i} onClick={()=>pick(k,i-1)}>‹ 前一朵</button>
      <select className="flower-jump" aria-label="选择花朵" value={i} onChange={e=>pick(k,+e.target.value)}>
        {list.map((v,j)=><option key={j} value={j}>{j+1} / {list.length}　{stamp(v.day)}</option>)}</select>
      <button disabled={i>=list.length-1} onClick={()=>pick(k,i+1)}>后一朵 ›</button>
    </div>
    <div className="info">{stamp(r.day)}　{r.parts.some(p=>p.estimated)?'含补记时段':clockText(r.at)+' 开花'} · 共 30 分钟
      <p className="piece">{r.parts.map(p=>stamp(p.day)+'　'+clockText(p.a)+' – '+clockText(p.b)+(p.estimated?'（估算）':'')).join('\n')}</p>
    </div>
  </div>
}

const title=d=>d.category==='月度'?(new Date(d.last*86400000).getUTCMonth()+1)+' 月的花田':stamp(d.first)+' 开始的花期'
function Letter({d,names}){
  const s=stats(d),last=d.records.at(-1)
  return <article className="post"><Field d={d.snapshot||d} tag="memory"/>
    <p className="subtitle">{d.snapshot?'这个月一起养过的花':'这一期最后的花园'}</p>
    <div className="addr"><div><span className="meta">To us,</span><p className="w-small">{stamp(d.first)} — {stamp(d.last)}</p></div>
      {last && <Art html={artIcon(last.k)}/>}</div>
    {last && <div className="letterpress">{tone[last.k]} <i className="verse">{words[last.k]}</i></div>}
    <p className="note">{s.days?'有 '+s.days+' 天，我们在同一段时间里各自忙碌。':'那些各自努力的时刻，也留在了这片小花田里。'}
      {s.total?'小路两旁，一共留下了 '+s.total+' 朵花。':'这次没等到花开，嫩芽也值得收藏。'}</p>
    <div className="stats">
      {names.map((n,i)=><div key={i}>{n} · {i===2?'合种':'独自'} {s.flowers[i]} 朵<GardenDuration minutes={s.minutes[i]}/></div>)}
      <div>日均共同 · 含休息日<GardenDuration minutes={Math.floor(s.minutes[2]/d.span)}/></div>
    </div><Days d={d} names={names}/>
  </article>
}

const letterKey=d=>d.category+'-'+(d.id||d.first)

export function Garden(){
  const book=useBook(),{current,letters,today,names}=book
  const [saved,selectLetter]=useState(()=>window.history.state?.savedLetter||'')
  const [page,setPage]=useState(()=>saved.startsWith('week-')?'weekly':saved?'letter':'garden')
  const index=page==='letter'?letters.findIndex(l=>letterKey(l)===saved):-1
  const [selection,choose]=useState(null)
  const hour=new Date(book.now).getHours()
  const natural=hour>=18||hour<6?'night':'day'
  const [preview,setPreview]=useState(null)
  const light=preview?.light??natural
  function toggleLight(){
    const now=Date.now(),hour=new Date(now).getHours()
    setPreview(prev=>prev?null:{light:hour>=18||hour<6?'day':'night',until:now+5000})
  }
  useEffect(()=>{
    if(!preview)return
    const restore=()=>{if(Date.now()>=preview.until)setPreview(null)}
    const timeout=setTimeout(()=>setPreview(null),Math.max(0,preview.until-Date.now()))
    document.addEventListener('visibilitychange',restore)
    return ()=>{clearTimeout(timeout);document.removeEventListener('visibilitychange',restore)}
  },[preview])
  const d=page==='letter'?letters[index]:current
  useEffect(()=>{
    if(page==='letter' && !d){setPage('mail');choose(null);selectLetter('')}
  },[page,d])
  useEffect(()=>{
    if(!['garden','mail','letter','weekly','atlas'].includes(page)){setPage('mail');choose(null);selectLetter('')}
  },[page])
  const pick=(k,i)=>choose(k<0?null:{k,i})
  function go(to,i=0){setPreview(null);choose(null);setPage(to);selectLetter(to==='letter'&&letters[i]?letterKey(letters[i]):'')}
  const home=page==='garden'
  return <div className="dr-page"><div className="dr-page-body">
    <div className="garden-book" data-time={light}><div className="w-shell"><div className="w-phone">
      {page!=='weekly' && page!=='atlas' && <div className="w-row w-head">
        <button onClick={()=>home?navigate('/'):go(page==='letter'||page==='weekly'||page==='atlas'?'mail':'garden')}>‹ {home?'首页':page==='letter'||page==='weekly'||page==='atlas'?'信箱':'花园'}</button>
        <div className="w-brand">with u<i>.</i></div>
        {home && <span className="today">今天开了 {stats(book.daily,today).total} 朵</span>}
      </div>}
      {home?<><div className="bar"><h2>我们的小花园</h2><small>{stamp(today)} · {d.id?'花期第 '+d.span+' 天':'等你们开始'}</small></div>
        <div className="garden-landscape">
          <Field d={d} onPick={pick} mail={()=>go('mail')}/>
          <button type="button" className="sky-hit" onClick={toggleLight}
            aria-label={preview?'恢复当前昼夜':light==='night'?'预览白天 5 秒':'预览夜晚 5 秒'}
            title={preview?'点一下恢复':light==='night'?'看看白天的花园':'看看夜晚的花园'}/>
        </div>
        {!selection && <Summary book={book} pick={pick}/>}
      </>:page==='mail'?<>
        <div className="mailhead"><Art html={postBox}/><div><h2>花园信箱</h2><p>{letters.length?'花期与月度来信 · '+letters.length+' 封':'花期结束或月末，会收到第一封信。'}</p></div></div>
        <MailDesk/>
        <div className="mail-links">
          <button type="button" className="mail-link" onClick={()=>go('weekly')}>每周来信 <ChevronRight size={13} aria-hidden="true"/></button>
          <button type="button" className="mail-link" onClick={()=>go('atlas')}>花卉图鉴 <ChevronRight size={13} aria-hidden="true"/></button>
        </div>
        {letters.map((l,i)=><button className="envelope" key={i} onClick={()=>go('letter',i)}>
          <Field tag={'stamp'+i} d={l.snapshot||l}/><span><small>{l.category} · {new Date(l.last*86400000).getUTCFullYear()}</small><b>{title(l)}</b>
          {l.span} 天 · {l.records.length} 朵花</span></button>)}
      </>:page==='weekly'?<WeeklyLetter book={book} initialWeek={saved.slice(5)} onBack={()=>go('mail')}/>
      :page==='atlas'?<FlowerAtlas book={book} onBack={()=>go('mail')}/>
      :page==='letter'&&d&&<>
        <div className="navrow"><button disabled={index===letters.length-1} onClick={()=>go('letter',index+1)}>‹ 早一封</button>
          {d.category}来信<button disabled={!index} onClick={()=>go('letter',index-1)}>晚一封 ›</button></div>
        <Letter d={d} names={names}/><Bookmark id={letterKey(d)} label={title(d)} date={new Date(d.last*86400000).toISOString().slice(0,10)} kind="信件"/>
        <LetterNote key={letterKey(d)} id={letterKey(d)}/>
        {!selection && !!d.records.length && <div className="caption"><button onClick={()=>pick(d.records.at(-1).k)}>查看花朵 ›</button></div>}
      </>}
      {selection && (home || page==='letter') && d && <Detail d={d} names={names} selection={selection} pick={pick}/>}
    </div></div></div>
  </div></div>
}
