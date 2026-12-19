import {useId, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {blade, shoot, star} from './gardenArt.js'

// Shared with the original 160 × 102 anniversary frame. Only short sections
// cover the stem, so it alternates between the front and back of the frame.
export const frameCurve='M71 90C46 86 13 68 12 41C11 19 30 6 49 10'
const sides=[0,1]
const height=163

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
function strand(d,delay,ms,weight){
  const guide=document.createElementNS('http://www.w3.org/2000/svg','path')
  guide.setAttribute('d',d)
  const length=guide.getTotalLength()
  return {d,delay,ms,weight,point:t=>guide.getPointAtLength(t*length)}
}

function route({width,sx,sy,cy,edge,rootY},side){
  const pt=(x,y)=>[(x-80)*sx,cy+(y-51)*sy].join(' ')
  const start=pt(-1,48),end=pt(54,86),tight=width<345
  const root=strand('M'+(-edge)+' '+rootY+' C'+(-edge+(tight?5:12))+' 52 '+(-81*sx-(tight?6:13))+' 66 '+start,0,390,1.68)
  const climb=strand('M'+start+' C'+[pt(13,47),pt(21,38),pt(12,34)].join(' ')+
    ' C'+[pt(5,30),pt(11,17),pt(25,17)].join(' ')+' C'+[pt(34,17),pt(34,5),pt(46,7)].join(' '),390,1060,1.39)
  const down=strand('M'+start+' C'+[pt(-3,65),pt(23,57),pt(26,69)].join(' ')+
    ' C'+[pt(29,86),pt(44,90),end].join(' '),390,1120,1.68)
  const curl=strand('M'+end+' C'+[pt(65,82),pt(70,100),pt(60,100)].join(' ')+
    ' C'+[pt(52,100),pt(55,91),pt(60,95)].join(' '),1510,480,1.24)
  // The second stem is mirrored. Give its tip a different arc to braid the two.
  const link=strand('M'+end+(side
    ? 'C-31 117-14 145 6 137C20 132 34 130 43 135Q50 141 42 144Q36 145 38 140'
    : 'C-36 117-32 131-4 133C17 135 26 148 41 140Q48 136 44 131Q40 128 38 133'),1510,1020,1.63)
  return {root,climb,down,curl,link}
}

function Stem({path,portion=1}){
  return <path className="vine-path" d={path.d} strokeWidth={path.weight} pathLength="1"
    strokeDasharray="1 1" strokeDashoffset={1-portion}
    style={{'--delay':path.delay+'ms','--duration':path.ms*portion+'ms'}}/>
}

// Only the garden's fixed illustrations and numeric indices enter SVG markup.
function Growth({path,t,kind,html,index=0}){
  const p=path.point(t)
  const flower=kind!=null
  return <g transform={'translate('+p.x+' '+p.y+')'}>
    <g className="vine-growth" style={{'--delay':(path.delay+t*path.ms+(flower?150:0))+'ms'}}>
      <g className={flower?'twig':undefined} data-vine-bloom={kind}
        style={flower?{'--lag':(-index*.6)+'s'}:undefined} dangerouslySetInnerHTML={{__html:html}}/>
    </g>
  </g>
}

function Leaves({path,spots,portion=1}){
  return spots.map(([t,angle,size],i)=>t<=portion &&
    <Growth key={i} path={path} t={t} html={blade(0,0,angle,size,i)}/>)
}

// Keep the first three roses on their own branches as later flowers open.
// Additional blooms alternate in height and shrink on busy days.
function roses({climb,down},side,tight,count){
  const places=[
    [climb,side ? .48 : .41,side?13:12,-7],
    [down,side ? .66 : .74,side?14:15,-10],
    [down,side ? .20 : .14,14,tight?1:-9],
    [climb,.83,10,1],
    [down,.45,11,tight?-7:-13],
    [climb,.19,12,5],
  ]
  if(count<=places.length)return places.slice(0,count)
  const upper=Math.floor(count*.45)
  return Array.from({length:count},(_,i)=>i<upper
    ? [climb,.17+.72*i/(upper-1),i%2?10:15,i%2?2:-7]
    : [down,.1+.78*(i-upper)/(count-upper-1),i%2?10:16,i%2?-4:-11])
}

function Flowers({side,paths,solo,shared,tight}){
  const places=roses(paths,side,tight,solo.length)
  // Put the newest shared blossom at the crossing, the others to either side.
  const pairs=Math.floor(shared.length/2)
  return <>
    {solo.map((b,i)=>{
      const [path,t,h,a]=places[i]
      const size=Math.min(.55,.55*Math.sqrt(3/solo.length))
      return <Growth key={b.at} path={path} t={t} kind={b.k} index={i+side}
        html={shoot(b.k,h,a,size,null,i+side)}/>
    })}
    {shared.map((b,i)=>{
      const center=shared.length%2===1 && !i
      const j=i-shared.length%2
      if((center?1:j%2)!==side)return null
      const slot=Math.floor(j/2)
      const t=center ? .455 : pairs===1 ? (side ? .255 : .265) : .39-.27*slot/(pairs-1)
      const h=center?15:pairs===1?11:slot%2?9:15
      const size=(center ? .58 : .51)*Math.min(1,Math.sqrt(4/shared.length))
      return <Growth key={b.at} path={paths.link} t={t} kind={b.k} index={i+4}
        html={shoot(b.k,h,center?-1:slot%2?2:-4,size,null,i+4)}/>
    })}
  </>
}

export function HomeVines({book,together,growing}){
  const host=useRef(null)
  const frame=useFrame(host)
  const mask=useId().replaceAll(':','')+'-frame'
  const routes=useMemo(()=>frame && sides.map(side=>route(frame,side)),[frame])
  const {current:d,today,me}=book
  const time=[0,0,0]
  for(const r of d.runs)if(r.day===today)time[r.type]+=r.b-r.a
  const joint=together || time[2]>0
  const active=sides.map(i=>joint || time[i]>0 || growing[i===me?0:1])
  const flowers=d.records.filter(b=>b.day===today)
  const shared=flowers.filter(b=>b.type===2).reverse()
  const w=frame?.width
  return <span ref={host} aria-hidden="true" className={'home-vines'+(me?' mirrored':'')}
    data-empty={!active.some(Boolean)} data-joined={joint}>
    {frame && <svg viewBox={'0 0 '+w+' '+height} className="w-vine" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x={-w/2} y="0" width={w} height={height}>
          <rect x={-w/2} width={w} height={height} fill="white"/>
          {sides.map(i=><path key={i} d={frameCurve} stroke="black" strokeDasharray="0 36 22 23 15 300" strokeWidth="3.3"
            transform={'translate(0 '+frame.cy+') scale('+(i?-frame.sx:frame.sx)+' '+frame.sy+') translate(-80 -51)'}/>)}
        </mask>
      </defs>
      {routes.map((paths,i)=>{
        const transform='translate('+w/2+' 0) scale('+(i?-1:1)+' 1)'
        if(!active[i]){
          const x=-frame.edge,y=frame.rootY,mid=(x-81*frame.sx)/2
          return <g key={i} transform={transform}>
            <path d={'M'+x+' '+y+' Q'+mid+' 61 '+(-81*frame.sx+9)+' 55'} stroke="#d59591" strokeWidth="1.2" strokeDasharray="2 6"/>
            <g dangerouslySetInnerHTML={{__html:star(mid+3,56,.65)}}/>
          </g>
        }
        const {root,climb,down,link,curl}=paths
        const solo=flowers.filter(b=>b.type===i)
        const portion=joint || solo.length?1:.34+.66*Math.min(1,time[i]/1800000)
        return <g key={i} className="joining" transform={transform}>
          <g stroke={i?'#719165':'#799360'} mask={'url(#'+mask+')'}>
            <Stem path={root}/>
            <Stem path={climb} portion={portion}/>
            <Stem path={down} portion={portion}/>
            {joint?<Stem key="link" path={link}/>:portion===1 && <Stem key="curl" path={curl}/>}
          </g>
          <Leaves path={root} spots={frame.edge>94?[[.37,-52,.46],[.69,144,.47]]:[[.45,-45,.4]]}/>
          <Leaves path={climb} portion={portion} spots={[[.23,57,.39],[.46,-60,.5],[.68,126,.46],[.91,-30,.41]]}/>
          <Leaves path={down} portion={portion} spots={[[.16,-115,.52],[.36,33,.44],[.58,-142,.52],[.77,14,.48],[.96,141,.41]]}/>
          {portion>=.55 && <Growth path={down} t={.55} html='<path transform="rotate(36) scale(.81)" d="M0 0C-8 1-11 11-4 13C3 15 5 7 0 7Q-3 7-2 10" stroke="var(--fern)" stroke-width="1.18"/>'/>}
          {joint?<Leaves path={link} spots={[[.135,-105,.52],[.32,144,.46],[.61,i?150:46,.49],[.79,i?20:142,.41]]}/>
            :portion===1 && <Leaves path={curl} spots={[[.24,68,.45]]}/>}
          <Flowers paths={paths} side={i} solo={solo} shared={shared} tight={w<345}/>
        </g>
      })}
    </svg>}
  </span>
}
