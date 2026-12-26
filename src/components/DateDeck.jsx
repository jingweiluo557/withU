import {useEffect,useState} from 'react'
import {CalendarHeart,Heart,Star,Camera,Mail,BookOpen,Utensils,ChevronRight,Clock3,Flower2} from 'lucide-react'
import {useSpace} from '../context/SpaceContext.jsx'
import {useDaily} from '../context/DailyContext.jsx'
import {useShelf} from '../hooks/useShelf.js'
import {dateKey} from '../lib/diary.js'
import {daysBetween,shiftDate} from '../lib/daily.js'
import {commonSlot,foodIdeas,nextDate,openBook} from '../lib/together.js'
import {clock,minute} from '../lib/planner.js'
import {HappyCat} from './Illustrations.jsx'

const deck=[
  ['sky','10 分钟','交换一片天空','从窗边拍一张此刻的天，找找两张照片里相同的颜色。'],
  ['radio','10 分钟','今晚的私人电台','各挑一首今天想分享的歌，讲讲选它的原因。'],
  ['draw','30 分钟','给对方画一张像','用不惯的那只手，限时画五分钟。签上名字，拍下来交换。'],
  ['walk','30 分钟','沿着同一种颜色散步','出门前选一个颜色，各自在路上找三样东西。'],
  ['dinner','今晚','交换晚餐菜单','一人选一道菜，试着把两种口味做进同一顿饭。'],
  ['film','今晚','客厅里的电影院','一个人选片，一个人准备饮料，关灯以后把手机放远一点。'],
  ['flowers','以后','去逛一次花市','找找你们在花园里一起种出过的花。'],
  ['trip','以后','坐到从没去过的那一站','一起找一家小店，把那天的票根拍进相册。']
]
export function Discovery(){
  const room=useSpace(),photos=room.rows?.photos||[]
  const mine=new Set(photos.filter(r=>r.user_id===room.uid).map(r=>r.payload.pair))
  const waiting=photos.some(r=>r.payload.pair&&!mine.has(r.payload.pair))
  return <section className="secondary-page wu-book page-enter">
    <div className="secondary-heading"><span className="section-eyebrow">A DATE WITH YOU</span><h1>发现一点小美好<span>✧</span></h1></div>
    <button className="wu-wide" onClick={()=>openBook('deck')}>
      <span className="wu-tabsign">今晚 · 双人翻牌</span><strong>要不要一起<br/>浪费一点时间？</strong>
      <span className="wu-duet" aria-hidden="true"><HappyCat variant="cream"/><HappyCat variant="ginger"/></span>
      <span className="wu-start">挑一张约会卡 <ChevronRight size={14}/></span>
    </button>
    <div className="wu-picks">{[
      ['moments',Camera,'此刻的我们',waiting?'有张照片等你回应':'交换眼前的风景'],['past',BookOpen,'那一天','翻一页旧时光'],
      ['slot',Clock3,'一起有空','对一下今天的时间'],['food',Utensils,'吃点什么','从吃过的里面抽'],
      ['wishes',Star,'小心愿','给期待一个日期'],['events',CalendarHeart,'纪念日','数数还有几天'],
      ['mail',Mail,'彼此的信','给未来的我们'],['year',Flower2,'时光年册','一起走过的日子']
    ].map(([key,Icon,title,hint])=><button key={key} onClick={()=>openBook(key)}><Icon size={21}/><strong>{title}</strong><small>{hint}</small></button>)}</div>
    <button className="wu-foot" onClick={()=>openBook('pins')}><Heart size={16}/> 我的收藏夹 <ChevronRight size={16}/></button>
  </section>
}
export function Wishes(){
  const shelf=useShelf('wishes',false,'wishes')
  const [text,set]=useState(''),[date,plan]=useState(''),[editing,select]=useState(null),[del,ask]=useState(null)
  const today=dateKey(new Date())
  function reset(){set('');plan('');select(null);ask(null)}
  async function add(e){
    e.preventDefault()
    if(!text.trim())return
    if(editing&&shelf.rows.find(r=>r.key===editing.key)?.updated!==editing.updated)return
    if(await shelf.write(editing?.key||crypto.randomUUID(),{text:text.trim(),date,done:editing?.done||false,completed:editing?.completed||null},editing?.uid))reset()
  }
  return <div className="wu-page">
    <form onSubmit={add}><input value={text} onChange={e=>set(e.target.value)} aria-label="新的心愿" maxLength={100} placeholder="一起去……"/>
      <details open={!!date||undefined}><summary>安排日期 · {date||'可以以后再定'}</summary>
        <input type="date" aria-label="心愿日期" value={date} onChange={e=>plan(e.target.value)}/></details>
      <div className="wu-tools"><button className="wu-primary" disabled={shelf.busy||!text.trim()}>{editing?'保存心愿':'添加心愿'}</button>
        {editing&&<button type="button" onClick={reset}>取消修改</button>}</div></form>
    {editing&&shelf.rows.find(r=>r.key===editing.key)?.updated!==editing.updated&&<p role="alert">这条心愿刚有变化，请取消后重新选择。</p>}
    <div className="wish-list wu-wishes">{shelf.rows.map(r=><article key={r.key}>
      <button className={r.done?'done':''} disabled={shelf.busy} onClick={()=>shelf.write(r.key,{text:r.text,date:r.date||'',done:!r.done,completed:r.done?null:today},r.uid)}>
        <span>{r.done?'✓':''}</span>{r.text}</button>
      <div className="wu-tools"><small>{r.done?'完成于 '+(r.completed||'以前'):r.date||'待安排'}</small>
        <button onClick={()=>{select(r);set(r.text);plan(r.date||'');ask(null)}}>编辑</button>
        <button disabled={shelf.busy} onClick={async()=>{if(del!==r.key)return ask(r.key)
          if(await shelf.write(r.key,null,r.uid))reset()
        }}>{del===r.key?'确认删除':'删除'}</button></div></article>)}</div>
    {shelf.error&&<p role="alert">{shelf.error}</p>}</div>
}
export function DateDeck(){
  const picks=useShelf('picks'),wishes=useShelf('wishes',false,'wishes')
  const [i,turn]=useState(0)
  const cards=[...deck,...wishes.rows.filter(r=>!r.done&&!deck.some(item=>item[2]===r.text)).map(r=>['wish-'+r.key,'小心愿',r.text,'把你们写过的心愿，变成下一次约会。'])]
  const [key,time,title,note]=cards[i%cards.length]
  const yes=(k,t,who)=>picks.rows.some(r=>r.by===who&&r.key===k&&r.title===t)
  const mine=yes(key,title,'me')
  function addMatch(k,name){
    // Equal snapshots give both people the same logical id, even on simultaneous taps.
    const ids=new Set(wishes.rows.map(w=>w.key))
    let n=1
    while(ids.has('date-'+k+'-'+n))n++
    return wishes.write('date-'+k+'-'+n,{text:name,done:false})
  }
  const matches=cards.filter(([k,,t])=>yes(k,t,'me')&&yes(k,t,'partner'))
  return <>
    <article className="wu-paper wu-card" key={key}><small>{time} · {i%cards.length+1} / {cards.length}</small>
      <HappyCat variant={i%2?'ginger':'cream'}/><h3>{title}</h3><p>{note}</p>
      <div className="wu-tools"><button onClick={()=>turn((i+cards.length-1)%cards.length)}>上一张</button>
        <button className="wu-primary" aria-pressed={mine} disabled={picks.busy} onClick={async()=>{
          if(await picks.write(key,mine?null:{title})&&!mine&&!yes(key,title,'partner'))turn(i+1)
        }}><Heart size={15} fill={mine?'currentColor':'none'}/>{mine?'已选':'想一起'}</button>
        <button onClick={()=>turn(i+1)}>换一张</button></div>
    </article>
    <p>{picks.error||wishes.error||'双方都选中才在这里揭晓。想改主意，点一下已选。'}</p>
    {matches.map(([k,,name])=><div className="wu-paper" key={k}><b>原来你也想呀 · {name}</b>
       {wishes.rows.some(r=>r.text===name&&!r.done)?<button onClick={()=>openBook('wishes')}>去安排日期 ›</button>:
         <button disabled={wishes.busy} onClick={()=>addMatch(k,name)}>加入小心愿 ＋</button>}</div>)}
    <button className="wu-foot" onClick={()=>openBook('slot')}>看看什么时候都有空 ›</button>
  </>
}
export function Slots(){
  const shelf=useShelf('free'),room=useSpace()
  const [now,tick]=useState(()=>new Date())
  useEffect(()=>{
    const update=()=>tick(new Date()),timer=setInterval(update,30000)
    document.addEventListener('visibilitychange',update)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update)}
  },[])
  const today=dateKey(now),[selected,day]=useState(null)
  const date=selected===null||selected&&selected<today?today:selected
  const mine=shelf.rows.find(r=>r.date===date&&r.by==='me')
  const [draft,edit]=useState(null)
  const a=draft?.date===date?draft.a:clock(mine?.from??1140),b=draft?.date===date?draft.b:clock(mine?.to??1260)
  const current=date===today?now.getHours()*60+now.getMinutes():0
  const common=commonSlot(shelf.rows,date,current)
  const mistake=!a||!b?'':a>=b?'结束时间要晚于开始时间。':minute(b)<=current?'这段时间已经过去了，换一段吧。':''
  const changed=draft?.date===date&&draft.version!==mine?.updated
  const change=(a,b)=>edit({date,a,b,version:draft?.date===date?draft.version:mine?.updated})
  return <div className="wu-paper"><h3>{common===null?'等两个人都填好':common||'暂时没有重叠的空档'}</h3>
    <p>只分享你愿意留出来的时间，每天一段。按同一时区填写，今天只算接下来的时间。</p>
    <input type="date" aria-label="有空的日子" min={today} value={date} onChange={e=>{day(e.target.value);edit(null)}}/>
    {['me','partner'].map(w=>{const r=shelf.rows.find(v=>v.date===date&&v.by===w)
      return <p key={w}>{room.people[w].label}　{r?clock(r.from)+' – '+clock(r.to):'还没填'}</p>})}
    <div className="wu-times"><input type="time" aria-label="开始有空" value={a} onChange={e=>change(e.target.value,b)}/><input type="time" aria-label="有空结束" value={b} onChange={e=>change(a,e.target.value)}/></div>
    {mistake&&<p role="alert">{mistake}</p>}
    {changed&&<p role="alert">时间已在另一台设备更新。<button onClick={()=>edit(null)}>查看新时间</button></p>}
    <div className="wu-tools"><button className="wu-primary" disabled={!date||date<today||!a||!b||!!mistake||changed||shelf.busy} onClick={async()=>{if(await shelf.write(date,{date,from:minute(a),to:minute(b)}))edit(null)}}>{mine?'更新时间':'分享我的时间'}</button>
      {mine&&<button disabled={shelf.busy||changed} onClick={async()=>{if(await shelf.write(date,null))edit(null)}}>撤回</button>}</div>{shelf.error}</div>
}
export function Dinner(){
  const {data}=useDaily()
  const list=foodIdeas(data.days)
  const [i,pick]=useState(()=>Math.floor(Math.random()*list.length))
  const item=list[i%list.length]
  return <div className="wu-paper wu-card"><Utensils/><h3>{item?.text||'还没记过吃的'}</h3>
    <p>{item?'翻到 '+item.date+' 的餐桌':'给三餐写下菜名，就可以在这里抽啦。'}</p>
    {list.length>1&&<button className="wu-primary" onClick={()=>pick((i+1+Math.floor(Math.random()*(list.length-1)))%list.length)}>换一道</button>}</div>
}
export function Events(){
  const shelf=useShelf('events'),[text,set]=useState(''),[date,day]=useState(''),[annual,repeat]=useState(true)
  const today=dateKey(new Date()),{days}=useSpace()
  const first=shiftDate(today,1-days)
  return <>
    <article className="wu-paper"><h3>在一起的第 {days} 天</h3><p>相遇纪念日 · {first}</p></article>
    {shelf.rows.slice().sort((a,b)=>nextDate(a,today).localeCompare(nextDate(b,today))).map(r=>{
      const left=daysBetween(today,nextDate(r,today))
      return <article key={r.key} className="wu-paper"><b>{r.text} · {left===0?'就是今天':left>0?'还有 '+left+' 天':'已过 '+(-left)+' 天'}</b><p>{r.date}{r.annual?' · 每年':''}</p>
        {r.by==='me'&&<button onClick={()=>{if(window.confirm('移除这条纪念日？'))shelf.write(r.key,null)}}>移除</button>}</article>})}
    <form onSubmit={async e=>{e.preventDefault();if(text.trim()&&date&&await shelf.write(crypto.randomUUID(),{text:text.trim(),date,annual})){set('');day('')}}}>
      <input aria-label="纪念日名称" placeholder="生日、下一次见面…" maxLength={55} required value={text} onChange={e=>set(e.target.value)}/>
      <input type="date" aria-label="纪念日期" required value={date} onChange={e=>day(e.target.value)}/>
      <div className="wu-tools"><label><input type="checkbox" checked={annual} onChange={e=>repeat(e.target.checked)}/> 每年</label>
      <button className="wu-primary" disabled={shelf.busy}>添加纪念日</button></div></form>{shelf.error}</>
}
