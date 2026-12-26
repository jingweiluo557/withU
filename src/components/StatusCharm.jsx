import {PostComposer} from './PostDesk.jsx'
import {useState} from 'react'
import {Check, CircleOff} from 'lucide-react'
import {useDaily} from '../context/DailyContext.jsx'
import {Avatar, useSpace} from '../context/SpaceContext.jsx'
import {avatarMoods} from '../lib/avatarMood.js'
import {Sheet} from './Sheet.jsx'
import './statusCharm.css'

function Sleepy(){
  return <>
    <g stroke="#78639e">
      <path d="M6 11Q-1 -3 -10 13C-9 -12 18 -24 39 8L10 19Z" fill="#ad9bde"/>
      <path d="M-6 5Q3 -5 8 12" fill="none" stroke="#8d76bb"/>
      <path d="M4 14Q14 2 36 2C42 2 44 8 39 10Q17 11 9 21C4 24 0 18 4 14Z" fill="#fffaf0"/>
      <path d="M12-9Q10-2 19-3Q11 4 8-3Q7-7 12-9Z" fill="#ffdf83" stroke="none"/>
      <path d="M25-4L26-1L29 0L26 1L25 3L24 1L21 0L24-1Z" fill="white" stroke="none"/>
      <g className="mc-nod">
        <path d="M-10 10C-6 6-1 12-4 15C-2 21-9 23-11 20C-19 20-19 10-10 10Z" fill="#fffaf4"/>
      </g>
    </g>
    <g className="mc-breathe" stroke="#8495c5" fill="#e3effc" fillOpacity=".85">
      <path d="M16 42C10 34 2 32-3 40C-9 54 10 59 16 42Z"/>
      <path d="M0 42Q1 39 4 39" stroke="white" strokeWidth="2.7"/>
    </g>
    <path className="mc-float" d="M-8 31l5-1-4 6 6-1M-13 23l6-1-5 6 6-1" stroke="#806ba9" strokeWidth="1.9"/>
  </>
}

function Hero(){
  return <>
    <g stroke="#b45337">
      <path className="mc-tails" d="M8 17Q-1 17-12 6L-11 15L-16 17Q-6 23 8 21Q-7 25-10 34L-4 32L-2 39Q1 29 11 23" fill="#ee7655"/>
      <path d="M7 14Q25 6 50 13L51 21Q31 15 7 23Z" fill="#f57b52"/>
      <path d="M12 16Q29 10 46 15" stroke="#ffe9b3" strokeWidth="2.2"/>
      <circle cx="8" cy="19" r="5" fill="#df6242"/>
    </g>
    <g className="mc-flame">
      <path d="M20 5C9-2 22-9 21-16Q30-12 29-6L35-13Q44-3 34 6Z" fill="#ff9460" stroke="#c1703c"/>
      <path d="M22 4L25-6L28 0L34-6L32 5Z" fill="#ffe067"/>
    </g>
    <path d="M19 9L23 3L33 3L38 10L29 22Z" fill="#ffcf54" stroke="#af6339"/>
    <path d="M29 4L24 12H28L26 17L34 9H30L32 4Z" fill="ivory"/>
    <path d="M0 36Q3 55 24 56Q5 49 0 36M2 43Q-7 42-8 35Q0 35 2 43M8 51Q1 54-4 48Q3 45 8 51M16 56Q11 61 5 57Q11 53 16 56" fill="#ffd16b" stroke="#cb8a42" strokeWidth="1"/>
  </>
}

function Fish(){
  return <>
    <g className="mc-swim" stroke="#af6744">
      <path d="M2 6Q-6-3-14 1Q-13 6-8 8Q-13 11-11 16Q-2 16 3 10" fill="#ffab74"/>
      <path d="M7 1Q14-9 23-4L23 1" fill="#f6ac6f"/>
      <path d="M0 6C13-7 30-3 33 6Q36 15 16 15Q5 15 0 10Z" fill="#ffa062"/>
      <path d="M9 1Q5 6 9 13M19 0Q14 7 18 14" stroke="#fff2da" strokeWidth="4"/>
      <circle cx="26" cy="5" r="1.8" fill="#75452f" stroke="none"/>
      <path d="M24 9q2 2 4 0"/>
    </g>
    <g fill="#e6fffd" stroke="#72b3bf">
      <circle className="mc-float" cx="38" cy="-3" r="3.4"/><circle cx="31" cy="-9" r="1.7"/>
      <path d="M-8 41Q-5 52 4 43Q11 51 19 46Q12 58 4 55Q-9 54-8 41Z" fill="#94dce0"/>
      <path d="M-6 50Q-1 57 10 58" />
    </g>
  </>
}

function Miss(){
  return <>
    <g stroke="#b75c68" className="mc-float">
      <path d="M8 14C-20 10-8-10 3-2C10-17 29-4 8 14Z" fill="#f2939e"/>
      <path d="M-4 3Q-4 0 0 1" stroke="#ffe8da" strokeWidth="2.5"/>
      <path d="M24 1Q14-12 25-10Q33-15 32-7Z" fill="#ffc5bd" strokeWidth="1.2"/>
    </g>
    <g transform="rotate(-17 6 45)" stroke="#b67d61">
      <rect x="-9" y="36" width="31" height="21" rx="3" fill="#ffe1c8"/>
      <path d="M-7 55L7 44L20 55" strokeWidth="1"/>
      <path d="M-8 37Q-9 40 6 49Q23 40 21 37Z" fill="#fff8e9"/>
      <path d="M6 51C-4 44 4 40 6 45C11 40 15 46 6 51Z" fill="#dc657b" stroke="none"/>
    </g>
  </>
}

function LowBattery(){
  return <>
    <g className="mc-droop" stroke="#648055">
      <path d="M24 12Q19-13 2-4" strokeWidth="2.2"/>
      <path d="M8-5Q-11-10-10 10Q6 12 8-5Z" fill="#a3c886"/>
      <path d="M19 0Q21-13 34-11Q32 0 19 0Z" fill="#bad998"/>
      <path d="M6-4Q-4-1-7 7" strokeWidth="1.1"/>
    </g>
    <g transform="rotate(13 5 47)" stroke="#797b56">
      <rect x="16" y="42" width="6" height="8" rx="2" fill="#a5b184"/>
      <rect x="-10" y="38" width="28" height="16" rx="4" fill="#fff9e7"/>
      <rect className="mc-pulse" x="-7" y="41" width="6" height="10" rx="1.5" fill="#ef866a" stroke="none"/>
      <path d="M10 41L5 47H9L7 51L14 45H10Z" fill="#d2b261" stroke="none"/>
    </g>
  </>
}

function Proud(){
  return <>
    <g transform="rotate(-19 15 7)" stroke="#b47736">
      <path d="M0 15L-4-3L7 3L14-10L22 2L32-6L29 13Q15 17 0 15Z" fill="#ffcf59"/>
      <path d="M1 9L-1 2L7 6L14-5L21 6L29-1L27 8Z" fill="#ffe894" stroke="none"/>
      <path d="M0 11Q14 9 29 10Q32 10 31 15Q14 14 0 17Q-3 15 0 11Z" fill="#ffc04a"/>
      {[[ -4,-3],[14,-10],[32,-6]].map(([x,y])=><circle key={x} cx={x} cy={y} r="2.6" fill="#fff1ab"/>)}
      <path d="M15 13C3 7 11 1 15 6C19 0 27 7 15 13Z" fill="#f38080" stroke="#bc5961"/>
      <path d="M4 14L7 13.6M23 12H26" stroke="#fff6c4" strokeWidth="2"/>
    </g>
    <g fill="#ffdb68" stroke="#cd883c" strokeWidth="1">
      <path className="mc-spark" d="M1 32Q2 40 8 41Q2 42 1 50Q0 42-6 41Q0 40 1 32Z"/>
      <path d="M11 47L12 51L16 52L12 53L11 57L10 53L6 52L10 51Z"/>
      <path d="M37-9L38-5L42-4L38-3L37 1L36-3L32-4L36-5Z"/>
    </g>
  </>
}

function Teary(){
  return <>
    <g className="mc-cloud" stroke="#6b7fa6">
      <path d="M0 9C-13 9-11-5 0-4C3-16 20-17 23-7C31-10 35-4 34 0C43 2 39 11 32 10Z" fill="#b9c3df"/>
      <path d="M-4 3Q-4-1 3-1Q6-12 16-9" stroke="#eef3ff" strokeWidth="2.3"/>
      <path d="M7 3L10 1M22 3L19 1M12 6Q14 3 16 6" stroke="#576c92"/>
    </g>
    <path className="mc-rain" d="M-3 14L-6 20M5 15L2 21M-3 24L-5 28" stroke="#79abd1" strokeWidth="2.6"/>
    <g className="mc-tear">
      <path d="M17 36C12 37 5 43 8 48C11 55 22 51 19 43Z" fill="#a5dffe" stroke="#6193b8"/>
      <path d="M13 41L11 44" stroke="#fff" strokeWidth="2.3"/>
    </g>
  </>
}

function Loading(){
  return <>
    <g transform="translate(15 3)">
      <circle r="14" fill="#fffaf0" stroke="#9184a8"/>
      <g className="mc-loading" strokeWidth="3.5" stroke="#8571ad">
        {Array.from({length:8},(_,j)=><path key={j} d="M0-6V-10" opacity={.16+.12*j} transform={'rotate('+45*j+')'}/>)}
      </g>
    </g>
    <path className="mc-steam" d="M-4 33C-11 24 1 25-5 16M2 29C-2 23 6 23 2 18" stroke="#a592bc" strokeWidth="2.4"/>
    <g transform="rotate(12 4 47)" stroke="#867391">
      <path d="M-10 45Q-10 41-6 41H11Q16 41 16 46V51Q16 55 11 55H3L-2 59V55H-6Q-10 55-10 51Z" fill="#fff8ec"/>
      {[-3,3,9].map((x,i)=><circle className="mc-pulse" key={x} cx={x} cy="48" r="1.7" stroke="none" fill="#947db7" style={{animationDelay:i*.32+'s'}}/>)}
    </g>
  </>
}

function Hungry(){
  return <>
    <g stroke="#985b3d" strokeWidth="2.3">
      <path d="M18 3L30-15M21 4L38-11"/>
    </g>
    <g stroke="#ad6545">
      <path d="M-1 4Q-3-2 3-3Q4-8 10-7Q14-12 19-8Q25-10 28-4Q34-3 33 4Z" fill="#fffdf4"/>
      <path d="M4 0L6-1M12-5L14-4M23-3L25-2" stroke="#e5c392"/>
      <path d="M12-1C12-7 21-7 21-1Z" fill="#ed7e63" stroke="none"/>
      <path d="M10 13V17H23V13Z" fill="#d06d42"/>
      <path d="M-3 1Q-1 16 16 15Q33 15 35 1Z" fill="#f29669"/>
      <path d="M-1 5H32" stroke="#fff7df" strokeWidth="2.2"/>
      <path d="M16 13C6 8 13 5 16 9C19 5 26 8 16 13Z" fill="#fff4cc" stroke="none"/>
    </g>
    <path className="mc-steam" d="M-7 3Q-3 0-7-5Q-10-9-5-13M2-8Q-2-12 2-16" stroke="#c78256" strokeWidth="2"/>
    <g className="mc-breathe">
      <path d="M23 40Q10 52 18 55Q27 58 23 40Z" fill="#bbebf6" stroke="#71a8ba"/>
      <path d="M19 48L18 51" stroke="white" strokeWidth="2.1"/>
    </g>
  </>
}

function Rest(){
  return <>
    <g stroke="#508270">
      <g className="mc-leaf">
        <path d="M-10 13Q-4-10 23 1Q18 15-10 13Z" fill="#92cbaa"/>
        <path d="M-13 17Q-3 6 18 2M6 5L1 3M-1 9L7 10" strokeWidth="1.3"/>
      </g>
      <path d="M-9 34C8 47 25 52 52 43Q9 79-9 34Z" fill="#74b79b"/>
      <path d="M-9 34Q14 53 52 43Q16 65-9 34Z" fill="#c4e3b1" strokeWidth="1.1"/>
      <path d="M-14 29L-8 35M5 46L12 46M15 51L11 47M24 54L20 50" strokeWidth="1.2"/>
    </g>
    <g stroke="#a37b60" fill="#fff6e6">
      {[14,35].map(x=><g key={x} transform={'translate('+x+' 46)'}>
        <path d="M-5-1C-5-8 6-7 5 0Q4 5 0 4Q-5 5-5-1Z"/>
        <path d="M-1 4V2M2 4V2" strokeWidth="1"/>
      </g>)}
    </g>
    <path className="mc-steam" d="M-13 21H-3Q3 21-1 17M-11 25H-5Q0 25-3 28" stroke="#7bada6" strokeWidth="1.8"/>
  </>
}

function Sprout(){
  return <>
    <g className="mc-grow" stroke="#618543">
      <path d="M21 10Q18 3 19-5" strokeWidth="2.6"/>
      <path d="M19-2Q11-17-5-9Q0 6 19-2Z" fill="#99c96e"/>
      <path d="M19-2Q21-17 37-15Q36 0 19-2Z" fill="#c3de74"/>
      <path d="M6-6L18-2M21-3L30-10" strokeWidth="1.2"/>
    </g>
    <g stroke="#b98a47">
      <path d="M5 6L12 10L16 3L22 9L28 2L32 7L36 4Q36 18 22 19Q9 20 5 6Z" fill="#fff6d6"/>
      <path d="M13 14L15 15M29 12L28 14" stroke="#edb758" strokeWidth="2.6"/>
    </g>
    <g className="mc-revive" fill="#9fcf67" stroke="#568552">
      <path d="M-3 32H4V38H10V45H4V51H-3V45H-9V38H-3Z"/>
      <path d="M-1 35V40H-6" stroke="ivory"/>
    </g>
    <path className="mc-spark" d="M-5 7L-3 13L2 15L-3 17L-5 23L-7 17L-12 15L-7 13Z" fill="#ffdb68" stroke="#d6a143"/>
  </>
}

function Snack(){
  return <>
    <g transform="rotate(-21 10 4)" stroke="#a24f43">
      <path d="M-5-8L-1-5L3-9L7-6L11-9L15-6L20-9L24-6L27-8L25 15L-3 15Z" fill="#e98779"/>
      <path d="M-4-2H26L25 11H-3Z" fill="#ffe0b0" strokeWidth="1.1"/>
      <path d="M11 10C-3 4 6-3 11 3C17-4 24 4 11 10Z" fill="#d36053" stroke="none"/>
    </g>
    <g className="mc-nibble" stroke="#a16439">
      <path d="M-8 39Q-2 30 7 33Q4 40 12 41Q10 47 18 47C16 61-4 63-9 50Q-11 44-8 39Z" fill="#edb66e"/>
      <path d="M-6 43Q-5 38 1 36" stroke="#ffe4a4" strokeWidth="2.5"/>
      <path d="M-3 42L0 41L1 44L-3 45ZM3 52L4 48L8 50L7 53ZM-5 49L-3 51L-5 52Z" fill="#925334" strokeWidth="1"/>
    </g>
    <path d="M20 38L23 39L21 42L18 41ZM25 43L27 44L26 46L24 45Z" fill="#efb35b" stroke="#a36437" strokeWidth=".9"/>
    <path className="mc-crumb" d="M14 40L15 42M20 48L19 49" stroke="#c9894b" strokeWidth="2.7"/>
  </>
}

const art={
  sleepy:Sleepy,hero:Hero,fish:Fish,miss:Miss,empty:LowBattery,star:Proud,
  teary:Teary,loading:Loading,hungry:Hungry,rest:Rest,sprout:Sprout,snack:Snack,
}
export function StatusCharm({mood}){
  if(!mood)return null
  const Art=art[mood.id]
  return <svg className="mood-charm" data-kind={mood.id} viewBox="0 0 60 60" aria-hidden="true"
    fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"><Art/></svg>
}

export function StatusSheet({owner,mood,asleep,close}){
  const mine=owner==='me'
  const {people}=useSpace()
  const {data,setAvatarStatus}=useDaily()
  const [message,compose]=useState(null)
  const partnerClock=data.partnerTimer
  const working=partnerClock?.mode==='focus' && ['running','paused'].includes(partnerClock.status) && (partnerClock.countUp||!partnerClock.running||partnerClock.endsAt>Date.now())
  const [hours,chooseHours]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  async function choose(next){
    if(!mine||busy)return
    if(next===mood&&hours===null)return close()
    setBusy(true)
    setError(false)
    try{
      const now=new Date()
      const until=hours===-1?new Date(now.getFullYear(),now.getMonth(),now.getDate()+1).getTime():hours?Date.now()+hours*3600000:null
      if(await setAvatarStatus(next?.id??null,next?until:null))return close()
    }catch{/* Keep the current selection if the save fails. */}
    setError(true)
    setBusy(false)
  }
  const portrait=(item,size)=><span className="mood-portrait">
    <Avatar garden owner={owner} size={size} asleep={asleep}/>
    <StatusCharm mood={item}/>
  </span>
  if(message)return <PostComposer type={message} session={working?partnerClock.id:null} close={close}/>
  return <Sheet className="mood-sheet" title={mine?'我的状态':people[owner].name+'的状态'}
    subtitle={mine?'点一个戴上，随时可以换。':undefined} onClose={close}>
    {mine?<>
      <div className="wu-tools" aria-label="本次佩戴时长">{[[0,'手动换'],[1,'1 小时'],[3,'3 小时'],[-1,'到今晚']].map(([id,label])=>
        <button key={id} type="button" aria-pressed={(hours??0)===id} onClick={()=>chooseHours(id)}>{label}</button>)}</div>
      <div className="mood-grid">
        {avatarMoods.map(item=><button key={item.id} type="button" disabled={busy}
          aria-pressed={item===mood} aria-label={item.label} onClick={()=>choose(item)}
          style={{'--paper':item.paper,'--ink':item.ink}}>
          {portrait(item,54)}
          <span>{item.label}</span>
          {item===mood&&<Check size={15} className="mood-check" aria-hidden="true"/>}
        </button>)}
      </div>
      <button type="button" className="no-mood" aria-pressed={!mood} disabled={busy} onClick={()=>choose(undefined)}>
        <CircleOff size={15} aria-hidden="true"/>无状态</button>
      {error&&<p role="alert">没能保存，再试一次吧。</p>}
    </>:<div className="mood-peek">
      {portrait(mood,102)}
      <h3>{mood?.label||'还没选状态'}</h3>
      {mood&&<p>{mood.note}</p>}
      <div className="wu-tools"><button onClick={()=>compose('paw')}>摸摸脑袋</button>
        <button onClick={()=>compose(working?'coffee':'invite')}>{working?'留一张专注纸条':'邀请一起专注'}</button></div>
    </div>}
  </Sheet>
}
