import {useId,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {kindBatch,kindName} from '../lib/flowerAtlas.js'
import {gardenClock} from '../lib/garden.js'
import {tierOf} from '../lib/gardenRarity.js'
import {Blossom,Pollen} from './Blossom.jsx'
import {arrival,atTime,Brush,clamp,curve,feeler,fork,heading,Ink,Leaf,LeafRun,move,normal,polar,pt,shift,xy} from './VineBrush.jsx'

const frameCurve='M71 90C46 86 13 68 12 41C11 19 30 6 49 10'

// Measure the actual SVG viewport, including the narrow-screen Y stretch.
// A stem always starts inside the avatar, even when the frame stops widening.
function useFrame(host){
  const [frame,setFrame]=useState(null)
  useLayoutEffect(()=>{
    const pair=host.current.parentElement
    const frame=pair.querySelector('.day-flourish')
    const face=pair.querySelector('.sleep-face')
    function measure(){
      const box=pair.getBoundingClientRect()
      const matrix=frame.getScreenCTM()
      if(!matrix || !box.width)return
      const cat=face.getBoundingClientRect()
      const next={width:box.width,sx:matrix.a,sy:matrix.d,cy:matrix.f+51*matrix.d-box.top,
        edge:box.left+box.width/2-cat.right+6,rootY:cat.top+cat.height/2-box.top}
      setFrame(old=>old && Object.keys(next).every(k=>Math.abs(next[k]-old[k])<.01)?old:next)
    }
    measure()
    const observer=new ResizeObserver(measure)
    for(const item of [pair,frame,face])observer.observe(item)
    window.addEventListener('resize',measure)
    return ()=>{
      window.removeEventListener('resize',measure)
      observer.disconnect()
    }
  },[host])
  return frame
}

// Sample the drawn curve by distance. Leaves, flower stems and tendrils all
// get their base point from that same curve instead of an approximate chord.
function route({width,sx,sy,cy,edge,rootY},side){
  const pt=(x,y)=>[(x-80)*sx,cy+(y-51)*sy].join(' ')
  const start=pt(-1,48),end=pt(54,86),tight=width<345
  const root=curve('M'+(-edge)+' '+rootY+' C'+(-edge+(tight?5:12))+' 52 '+(-81*sx-(tight?6:13))+' 66 '+start,510,1.57)
  const climb=curve('M'+start+' C'+[pt(11,49),pt(23,41),pt(13,34)].join(' ')+
    ' C'+[pt(2,27),pt(11,16),pt(23,17)].join(' ')+' C'+[pt(35,18),pt(34,4),pt(47,7)].join(' '),1610,1.58)
  const down=curve('M'+start+' C'+[pt(1,64),pt(23,56),pt(26,69)].join(' ')+
    ' C'+[pt(29,82),pt(41,91),end].join(' '),1520,1.7)
  const curl=curve('M'+end+' C'+[pt(65,82),pt(70,100),pt(60,100)].join(' ')+
    ' C'+[pt(52,100),pt(55,91),pt(60,95)].join(' '),680,1.17)
  // The second stem is mirrored. Give its tip a different arc to braid the two.
  const link=curve('M'+end+(side
    ? 'C-34 119-13 149 5 140C18 134 31 130 39 136C46 142 36 150 34 141'
    : 'C-36 116-32 132-6 134C12 136 24 151 38 142C47 136 38 127 33 134'),1650,1.63)
  return {root,climb,down,curl,link}
}
function Bud({kind}){
  return <g>
    <path d="M0 5C-8 1 -7 -7 0 -11C6 -7 8 1 0 5" fill={kind===0?'#ffbc72':kind===1?'#ed8e8c':'#bed08c'} stroke="#8f7758" strokeWidth=".9"/>
    <path d="M-2 -6L0 -8" stroke="#ffffdf" strokeWidth="1.4"/>
    <path d="M0 6Q-6 3 -6 -4Q-2 -3 0 2Q2 -2 6 -3Q5 4 0 6" fill="#97ac68" stroke="#6a8951" strokeWidth=".7"/>
  </g>
}

// A place is assigned once. Mature flowers never have to move or shrink
// to make room for later ones.
// Tuple: route, fraction of path, petiole length (zero means a node),
// petiole direction, flower tilt and drawing scale.
const roseSlots=[
  ['climb',.455,4.3,-57,-21,.51],
  ['down',.594,2.7,-114,-23,.48],
  ['root',.83,2.4,-22,-14,.44],
  ['down',.844,0,0,-34,.425],
  ['climb',.831,2.45,-12,-11,.455],
  ['down',.22,1.7,-134,9,.40]
]
const commonSlots=[
  [0,.465,5,12,4,.52],
  [0,.19,4,73,-4,.45],
  [1,.16,0,0,10,.46],
  [0,.344,0,0,-12,.455],
  [1,.31,0,0,10,.45],
  [0,.741,0,0,26,.45],
  [1,.835,0,0,12,.456],
  [1,.447,3.7,-160,-14,.418]
]
function Sprig({path,slot,side,when,scale,n,kind,open=true,shared,fresh=false,bloom,selected,pick}){
  const [,raw,distance,bearing,rotation,z]=slot
  const t=raw+(side&&!shared?(n%2?-.024:.028):0)
  const angle=rotation+(side&&!shared?Math.sin(n+1)*7:0)
  const size=z*(.52+.48*scale)
  const origin=path.pos(t)
  const target=distance?shift(origin,polar(bearing),distance*scale):shift(origin,polar(angle),-size*5.8)
  const stem=useMemo(()=>distance?fork(path,t,target,bearing,.87):null,[path,t,distance,bearing,target.x,target.y])
  const start=useRef(when(t)+65+(shared?n*67:n*53)).current
  const withBud=useRef(!open).current
  const budTime=start+(stem?stem.ms-24:60)
  // A bud that arrived before settlement opens on the same node, with no second entry.
  const openTime=withBud?0:budTime+396
  const seed=n+side*7
  return <g transform={move(origin)} data-site={stem?'branch':'node'}>
    <g className={stem?"bough branch":"bough"} style={{'--period':(4.65+.25*(seed%6))+'s','--lag':(-seed*.79)+'s'}}>
    <g transform={move(pt(-origin.x,-origin.y))}>
    {stem&&<Ink path={stem} delay={start} shade="#79955f"/>}
    {stem&&<Leaf p={stem.pos(.25)} angle={bearing+(n%2?77:-70)} len={5.3} n={n+3} flip={side?-1:1} delay={start+135}/>}
    <g transform={move(target)+' rotate('+angle+') scale('+size+')'}>
      <g className="bloom-breeze">
        <g className="seed-cap" style={atTime(budTime)}>
          <path transform={kind>=8&&![6,7].includes(kindBatch(kind))?'scale(.65 .8)':''} d="M0 2C-1.2 -.1 -4.4 -.4 -6.6 -4.7Q-2.3 -4.1 0 -2.2Q3.8 -6 7 -5Q3 .9 0 2Z" fill="#809a5d" stroke="#66824e" strokeWidth=".67"/>
          <path d="M0 .5V-5" stroke="#78935b" strokeWidth="1.45"/>
        </g>
        <g transform="translate(0 -4)">
          <g className="bud-stage" style={atTime(budTime)}>
            <g className={open?'bud-hide':''} style={{'--opening':openTime+'ms'}}><Bud kind={kind}/></g>
          </g>
          {open&&<g key={kind} className="unfurl twig" data-latest={fresh||undefined} data-vine-bloom={kind} style={{'--opening':openTime+'ms'}}>
            <g className="vine-head" data-selected={selected||undefined}>
              <Blossom kind={kind}/>
              {selected && <path className="vine-glint" d="M-13-20Q-12-15-8-14Q-12-13-13-8Q-14-13-18-14Q-14-15-13-20Z" fill="#edb64d" stroke="#fff4c6" strokeWidth="1"/>}
            </g>
            {tierOf[kind]===2 && <Pollen/>}
            {fresh && tierOf[kind]===3 && <circle className="rare-glow" cy="-6" r="4.8" fill="#ffe8a8"/>}
          </g>}
        </g>
      </g>
    </g>
    {bloom && <circle className="bloom-hit" cx={target.x} cy={target.y-size*9} r="12"
      role="button" tabIndex={0} aria-pressed={selected}
      aria-label={gardenClock(bloom.at)+' 开的'+kindName(kind)}
      onClick={()=>pick(bloom.at)} onKeyDown={e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(bloom.at)}
      }}/>}
    </g>
    </g>
  </g>
}
function Runner({root,down,side}){
  const twig=useMemo(()=>{
    const a=root.pos(.08),b=down.pos(.067),v=normal(a,b),normalDir=pt(-v.y,v.x)
    const l=Math.hypot(b.x-a.x,b.y-a.y)
    const lift=clamp(l*.2,3,8.2)*(side?.86:1)
    const cp=(x,y)=>xy(shift(shift(a,v,l*x),normalDir,lift*y))
    return curve('M'+xy(a)+' C'+cp(.26,.01)+' '+cp(.26,1.08)+' '+cp(.59,.32)+
      ' C'+cp(.77,-.09)+' '+cp(.89,-.57)+' '+xy(b),900,1.13)
  },[root,down,side])
  const delay=335+115*side
  return <g>
    <Brush path={twig} delay={delay} shade="#9caf70" taper={.44}/>
    <Leaf p={twig.pos(.365)} angle={heading(twig.vector(.365))+54} len={7.8}
      n={3} delay={delay+arrival(.365)*twig.ms+55}/>
  </g>
}
function Side({f,side,solo,shared,portion,joint,stems,soloBud,jointBud,flowersOnly,mask,debut,selected,pick}){
  const previous=useRef({portion:0,joint:false})
  const before=previous.current
  const s=f.scale
  const {root,down,link}=stems
  useLayoutEffect(()=>{previous.current={portion,joint}},[portion,joint])
  const when=(key,t)=>{
    const path=stems[key],base=before.portion>0
    const stagger=side?115:0
    if(key==='root')return base?0:stagger+arrival(t)*path.ms
    const start=base?0:root.ms+stagger
    const remaining=portion-before.portion
    if(key==='down'||key==='climb')return start+(remaining>0?arrival((t-before.portion)/remaining)*remaining*path.ms:0)
    if(key==='link'&&before.joint)return 0
    return start+(1-before.portion)*down.ms+arrival(t)*path.ms
  }
  const entry=useRef({start:when('climb',0)}).current
  const shade=side?'#718f60':'#78925c'
  const transform='scale('+(side?-1:1)+' 1)'
  const areas=[
    ['root',1,f.edge>94?[[.24,-53,8.6,1],[.635,55,6.8,2]]:[[.35,-47,7.6,0]]],
    ['climb',portion,[[.12,-57,7.9,4],[.246,58,8.3,0],[.36,-52,6.6,1],[.55,58,9.1,2],[.662,-56,8.6,1],[.758,42,8.3,0],[.93,-41,8.1,4]]],
    ['down',portion,[[.13,34,7.9,2],[.314,-56,8.3,1],[.421,38,7.4,4],[.609,-58,6.8,1],[.717,49,8.6,0],[.902,50,6.3,0]]]
  ]
  if(portion===1&&!joint)areas.push(['curl',1,[]])
  if(joint)areas.push(['link',1,[[.09,57,7.7,1],[.207,-58,7.9,2],[.278,51,8.4,0],[.414,-58,6.9,1],[.532,50,5.9,3],[.657,-55,7.2,2],[.716,58,7.4,1],[.82,side?-57:61,6.25,0]]])
  if(!flowersOnly)return <g className="joining" transform={transform}>
    <g mask={'url(#'+mask+')'}>
      {areas.map(([key,p])=><Brush key={key} path={stems[key]} portion={p} shade={shade} front={key!=='root'}
        cls={'silk-'+key} taper={key==='climb'||key==='curl'?.61:key==='link'?.42:.14}
        delay={key==='root'?side*115:key==='climb'||key==='down'?(before.portion?0:entry.start):when(key,0)}/>)}
    </g>
    <Runner root={root} down={down} side={side}/>
    {portion>=.58&&<Brush path={feeler(down,.554,-156,11.1,1)} shade="#8c9f56" delay={when('down',.554)+60}/>}
    {areas.map(([key,p,spots])=><LeafRun key={key} portion={p} path={stems[key]} spots={spots} when={t=>when(key,t)}/>)}
  </g>
  return <g transform={transform}>
    {roseSlots.map((slot,n)=>{
      if(!solo[n] && !(n===solo.length && soloBud))return null
      return <Sprig key={'rose'+n} path={stems[slot[0]]} slot={slot} side={side} kind={side} n={n}
        open={!!solo[n]} when={t=>when(slot[0],t)} scale={s}/>
    })}
    {joint&&commonSlots.map((slot,n)=>{
      const bloom=shared[n]
      if(slot[0]!==side || (!bloom && !(n===shared.length && jointBud)))return null
      return <Sprig shared fresh={!!debut && debut.at===bloom?.at} key={'joint'+n}
        bloom={bloom} selected={!!bloom && bloom===selected} pick={pick}
        path={link} slot={slot} side={side} kind={bloom?.k} n={n}
        open={!!bloom} when={t=>when('link',t)} scale={s}/>
    })}
  </g>
}

// Replace only the oldest occupied slot when the day's visual capacity is exceeded.
function placed(records,capacity){
  const slots=[]
  records.forEach((b,i)=>{slots[i%capacity]=b})
  return slots
}

export function vineGrowth(book,together,growing){
  const {daily:d=book.current,today,me}=book
  const time=[0,0,0]
  for(const run of d.runs)if(run.day===today)time[run.type]+=run.b-run.a
  // The garden carries unfinished minutes across days. Only today's activity
  // can grow the home frame, join its sides or reveal a pending bud.
  const joint=together||time[2]>0
  const active=[0,1].map(i=>joint||time[i]>0||growing[i===me?0:1])
  const flowers=d.records.filter(b=>b.day===today)
  const shared=placed(flowers.filter(b=>b.type===2),commonSlots.length)
  const buds=time.map((ms,i)=>ms>0 && d.partial[i]>0)
  const portions=[0,1].map(i=>!active[i]?0:joint||flowers.some(b=>b.type===i)?1:.34+.66*Math.min(1,time[i]/1800000))
  return {joint,active,flowers,shared,buds,portions,me}
}

// The two arms of the original frame are deliberately independent.
// The left one ends at x=49 and the right one at x=111 in the 160-unit view.
function FrameArm({portion,side}){
  const upper=useMemo(()=>curve('M12 41C11 19 30 6 49 10',1540,1.38),[])
  const lower=useMemo(()=>curve('M12 41C13 68 46 86 71 90',1350,1.34),[])
  const errant=useMemo(()=>curve('M14 55Q6 36 17 23',940,.89),[])
  const fine=useMemo(()=>curve('M28 78Q43 88 60 90',740,.88),[])
  const prev=useRef(0)
  const delay=prev.current?0:575+side*115
  const span=Math.max(0,portion-prev.current)
  const at=(t,ms)=>delay+(span?arrival((t-prev.current)/span)*span*ms:0)
  useLayoutEffect(()=>{prev.current=portion},[portion])
  return <>
    <path d={frameCurve} stroke="#e3a99e" strokeWidth="1.1" opacity={portion?.13:1} className="resting-outline"/>
    {!portion&&<>
      <path d="M17 23Q6 36 14 55M28 78Q43 88 60 90" stroke="#e3a99e" opacity=".55"/>
      <path d="M31 11q-7 0-10-6 7 0 10 6M32 11q-1-8 6-10 0 6-6 10" fill="#e3a99e"/>
    </>}
    {!!portion&&<>
      <Brush cls="inner-climb" path={upper} portion={portion} shade="#91a56c" taper={.28} delay={delay}/>
      <Brush cls="inner-base" path={lower} portion={portion} shade="#9daf76" taper={.35} delay={delay}/>
      <g opacity=".78">
        <Brush path={errant} portion={Math.min(1,portion*1.4)} shade="#a6b67c" delay={delay+85}/>
        {portion>=.54&&<Brush path={fine} portion={clamp((portion-.5)*2.2)} shade="#a1b479" delay={at(.51,lower.ms)}/>}
      </g>
      {portion>=.673&&<Leaf p={upper.pos(.673)} n={1} angle={-57} len={9} delay={at(.673,upper.ms)+40}/>}
      {portion>=.82&&<Leaf p={upper.pos(.82)} n={2} angle={24} len={8.5} flip={-1} delay={at(.82,upper.ms)+55}/>}
      {portion>=.925&&<Leaf p={upper.pos(.925)} n={3} angle={53} len={6} flip={-1} delay={at(.925,upper.ms)+80}/>}
    </>}
    <g transform="translate(5 69)"><path className="trellis-star" d="M0-5.4Q.3-.8 4.2 0Q.4 .7 0 5.6Q-.6 .7-4.2 0Q-.5-.7 0-5.4" fill="#dfaf6b"/></g>
  </>
}
export function OpenFrame({growth}){
  return <svg className="day-flourish" viewBox="0 0 160 102" aria-hidden="true" fill="none" strokeLinecap="round">
    <g><FrameArm portion={growth.portions[growth.me]} side={0}/></g>
    <g transform="translate(160 0) scale(-1 1)"><FrameArm portion={growth.portions[1-growth.me]} side={1}/></g>
  </svg>
}
export function HomeVines({book,together,growth,selected,pick}){
  const host=useRef(null)
  const raw=useFrame(host)
  const mask=useId().replaceAll(':','')+'-trellis'
  const f=useMemo(()=>raw&&({...raw,w:raw.width,scale:clamp((raw.width-10)/375,.69,1.05)}),[raw])
  const routes=useMemo(()=>f&&[route(f,0),route(f,1)],[f])
  const {me,active,joint,flowers,shared,buds,portions}=growth
  return <span ref={host} aria-hidden={!shared.length} className={'home-vines botany'+(me?' mirrored':'')}
    data-live={together} data-empty={!active.some(Boolean)} data-joined={joint}>
    {f&&<svg role="group" aria-label="今天一起种的花" viewBox={(-f.w/2)+' 0 '+f.w+' 163'} className="w-vine" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x={-f.w/2} y="0" width={f.w} height="163">
          <rect x={-f.w/2} width={f.w} height="163" fill="white"/>
          <path d={frameCurve} stroke="black" strokeDasharray="0 36 22 23 15 300" strokeWidth="3.3"
            transform={'translate(0 '+f.cy+') scale('+f.sx+' '+f.sy+') translate(-80 -51)'}/>
        </mask>
      </defs>
      {[false,true].map(flowersOnly=><g key={String(flowersOnly)} className={!flowersOnly && together?'focus-sprouts':undefined}>{[0,1].map(side=>{
        const solo=placed(flowers.filter(b=>b.type===side),roseSlots.length)
        if(!active[side]&&flowersOnly)return null
        if(!active[side])return <g key={side} transform={side?'scale(-1 1)':''}>
          <path d={routes[side].root.d} stroke="#d59591" strokeWidth="1.2" strokeDasharray="2 6"/>
          <path transform={move(routes[side].root.pos(.52))} d="M0 -5Q0 -1 4 0Q0 .6 0 5Q-.6 1 -4 0Q-.5 -.6 0 -5" fill="#efc47d"/>
        </g>
        const portion=portions[side]
        return <Side key={side} debut={book.debut[0]} {...{f,side,solo,shared,joint,portion,flowersOnly,mask,selected,pick}} stems={routes[side]} soloBud={buds[side]} jointBud={buds[2]}/>
      })}</g>)}
      {tierOf[book.debut[0]?.k]===4 && joint &&
        <Convergence key={book.debut[0].at} routes={routes}/>}
    </svg>}
  </span>
}

// Both lights travel on the actual lower stems and meet at the same point.
function Convergence({routes}){
  const lights=useRef(null)
  useLayoutEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    if(motion.matches)return
    const group=lights.current
    // If the vine is still growing, time the meeting to the opening petals.
    const blossom=group.ownerSVGElement.querySelector('[data-latest]')
    const opening=blossom?.getAnimations().find(a=>a.animationName==='wu-unfurl')
    const remaining=opening?opening.effect.getTiming().delay-opening.currentTime:0
    const start=performance.now()+Math.max(0,remaining-380)
    let handle
    function tick(time){
      const t=clamp((time-start)/1100)
      group.style.opacity=String(Math.sin(Math.PI*t))
      const meet=clamp((t-.78)/.22)
      routes.forEach(({link},i)=>{
        const {x,y}=link.pos(.46*t)
        group.children[i].setAttribute('transform',move(pt((i?-x:x)*(1-meet),y*(1-meet)+136*meet)))
      })
      if(t<1 && !motion.matches)handle=requestAnimationFrame(tick)
      else group.style.opacity='0'
    }
    handle=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(handle)
  },[])
  return <g ref={lights} className="trellis-glow" opacity="0">
    {[0,1].map(i=><g key={i}><circle r="6" fill="#ffc66b" opacity=".38"/><circle r="2.6" fill="#fff7be"/></g>)}
  </g>
}
