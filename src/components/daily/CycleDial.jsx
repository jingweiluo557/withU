import { CatAvatar } from '../Illustrations.jsx'
import { phaseAt, phases } from '../../lib/cycle.js'
import { dayLabel } from '../../lib/diary.js'

const colors=['#e995a6','#96bfa6','#b7a1d1','#eeb468']
const colorFor=i=>colors[i] || '#dfd6ce'

export function CycleDial({status:s,large,helping}) {
  const size=s.length
  const days=Array.from({length:size},(_,i)=>phaseAt(s,i+1))
  const arcs=[]
  days.forEach((p,i)=>{
    if(i===0 || p!==days[i-1]) arcs.push({p,i,count:1})
    else arcs.at(-1).count++
  })
  // Keep a hollow pin at the boundary until the next actual start is recorded.
  const pending=!s.latest || s.day>size
  const angle=pending?0:360*(s.day-1)/size
  const headline=!s.latest?'从第一天记起':s.active?(helping?'她的':'')+'经期第 '+s.day+' 天'+(s.estimated?' · 估计':''):
    s.until<0?'已过预计日 '+(-s.until)+' 天':s.until===0?'预计今天开始':s.phase<0?'周期第 '+s.day+' 天':phases[s.phase]+' · 估计'
  const sub=!s.latest?'空心指针 · 等待记录开始日':s.active?dayLabel(s.latest.start)+' 开始 · '+(s.latest.end&&!s.latest.estimated?'至':'预计至')+dayLabel(s.end):
    s.until<=0?dayLabel(s.nextStart)+' 为预计日 · 等待确认':'周期第 '+s.day+' 天 · 下次约 '+dayLabel(s.nextStart)
  return <>
    <div className={'cycle-now'+(large?' expanded':'')}>
      <div className="cycle-dial" role="img" aria-label={s.latest?'周期第 '+s.day+' 天，参考周期 '+size+' 天':'暂无周期记录'}>
        <svg viewBox="-110 -110 220 220" aria-hidden="true">
          {arcs.map(({p,i,count})=>{
            const gap=Math.min(0.038,count/size*0.55)
            return <circle key={i} r="83" fill="none" stroke={colorFor(p)} strokeWidth={large?15:17}
              strokeLinecap="round" pathLength={1} strokeDasharray={(count/size-gap)+' 1'}
              transform={'rotate('+(-90+360*((i-.5)/size+gap/2))+')'}/>
          })}
          {large && s.latest && days.map((_,i)=><circle data-day={i+1} key={i} cy="-83" r={Math.min(3.6,155/size)}
            fill="#fffcf4" transform={'rotate('+360*i/size+')'}/>)}
        </svg>
        <CatAvatar label="周期" size={80}/>
        <svg className="cycle-needle" viewBox="-110 -110 220 220" aria-hidden="true">
          <g transform={'rotate('+angle+')'} className={pending?'waiting':'located'}>
            <path d="M0 -50V-84" stroke="#fffcf5" strokeWidth="12" strokeLinecap="round"/>
            <path d="M0 -50V-84" stroke="#b94463" strokeWidth="6" strokeLinecap="round"/>
            <circle cy="-50" r="5" fill="#e87f94" stroke="#fffcf5" strokeWidth="2"/>
            <circle cy="-83" r="19" fill="#fffcf5" stroke="#b94463" strokeWidth="3"/>
            <path d="M0 -73C-23 -87 -7 -99 0 -90C7 -99 23 -87 0 -73Z" fill={pending?'none':'#d95776'}
              stroke="#bc3f61" strokeWidth={pending?3:1.5} strokeLinejoin="round" transform={'rotate('+(-angle)+' 0 -83)'}/>
          </g>
        </svg>
      </div>
      <div className="cycle-title"><h2>{headline}</h2><p>{sub}</p></div>
    </div>
    {large && s.latest && <div className="cycle-key">{phases.map((label,i)=>
      days.includes(i) && <span key={label} className={s.phase===i?'chosen':''}><i style={{background:colors[i]}}/>{label}</span>)}
    </div>}
  </>
}
