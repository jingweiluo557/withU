import {useLayoutEffect,useMemo,useRef} from 'react'

// Vine geometry in the local coordinate system of the days counter.

const rad=Math.PI/180
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const pt=(x,y)=>({x,y})
const shift=(p,v,a)=>pt(p.x+v.x*a,p.y+v.y*a)
const xy=p=>p.x.toFixed(3)+' '+p.y.toFixed(3)
const move=p=>'translate('+xy(p)+')'
const polar=deg=>pt(Math.sin(deg*rad),-Math.cos(deg*rad))
const heading=p=>Math.atan2(p.x,-p.y)/rad
const normal=(a,b)=>{
  const x=b.x-a.x,y=b.y-a.y,n=Math.hypot(x,y)||1
  return pt(x/n,y/n)
}
const atTime=ms=>({'--at':Math.max(0,ms)+'ms'})
export function curve(d,ms,weight){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d',d)
  const len=path.getTotalLength()
  const pos=t=>path.getPointAtLength(len*clamp(t))
  const vector=t=>normal(pos(t-.015),pos(t+.015))
  return {d,ms,weight,pos,vector,len}
}

// Invert a gentle ease so each leaf grows precisely as the tip passes its node.
const growthEase=t=>t+.68*t*(1-t)*(2*t-1)
function arrival(t){
  let lo=0,hi=1
  for(let i=0;i<12;i++){
    const m=(hi+lo)/2
    if(growthEase(m)<t)lo=m
    else hi=m
  }
  return (lo+hi)/2
}
function Brush({path,portion=1,shade,delay=0,cls='',taper=.56,front=false}){
  const paint=useRef(null),last=useRef(0)
  const points=useMemo(()=>{
    const n=Math.max(8,Math.ceil(path.len/.95))
    return Array.from({length:n+1},(_,i)=>{
      const t=i/n,p=path.pos(t),v=path.vector(t)
      const weight=path.weight*.5*(1-.09*Math.cos(3*Math.PI*t)-taper*Math.pow(t,3))
      return {x:p.x,y:p.y,nx:-v.y*weight,ny:v.x*weight}
    })
  },[path,taper])
  useLayoutEffect(()=>{
    const group=paint.current
    const size=points.length-1,from=last.current
    const duration=Math.max(260,path.ms*Math.abs(portion-from))
    let handle
    function stroke(t){
      const available=t*size
      if(!t){group.style.opacity='0';return}
      group.style.opacity='1'
      const edge=[],back=[]
      for(let i=0;i<=Math.ceil(available);i++){
        const p=points[Math.min(i,size)],q=points[Math.max(0,i-1)]
        const f=clamp(available-i+1)
        const x=q.x+f*(p.x-q.x),y=q.y+f*(p.y-q.y)
        const tip=1-.83*(1-clamp((available-i)/6))**2
        const nx=p.nx*tip,ny=p.ny*tip
        edge.push(xy(pt(x+nx,y+ny)))
        back.push(xy(pt(x-nx,y-ny)))
      }
      const d='M'+edge.join('L')+'L'+back.reverse().join('L')+'Z'
      group.children[0].setAttribute('d',d)
      group.children[1].style.strokeDashoffset=String(1-t)
      if(group.children[2]){
        const tip=path.pos(t),angle=heading(path.vector(t))
        const open=clamp((t-from)*path.len/8)*clamp((portion-t)*path.len/10)
        group.children[2].setAttribute('transform',move(tip)+' rotate('+angle+') scale('+open+')')
      }
      last.current=t
    }
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    if(Math.abs(portion-from)<.0001||motion.matches){
      stroke(portion);return
    }
    const start=performance.now()+delay
    stroke(from)
    function tick(time){
      if(motion.matches){stroke(portion);return}
      const t=clamp((time-start)/duration)
      if(t>0)stroke(from+(portion-from)*growthEase(t))
      if(t<1)handle=requestAnimationFrame(tick)
    }
    handle=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(handle)
  },[points,portion])
  return <g className={cls} ref={paint}>
    <path fill={shade} stroke={front?'#fff9ef':'none'} strokeWidth=".75" strokeDasharray={'0 3 '+Math.max(1,path.len-6)+' '+(path.len+10)} paintOrder="stroke fill"/>
    <path className={cls.startsWith('silk-')?'vine-path':undefined} d={path.d} pathLength="1"
      strokeDasharray="1 2" strokeDashoffset={1-portion} fill="none" stroke="#e2e9a8" opacity=".36" strokeWidth=".32"/>
    {front&&<g transform="scale(0)">
      <path d="M0 1Q-2.4 -1 -1 -5Q1.3 -2 0 1" fill="#a1b772"/>
      <path d="M0 1Q.2 -2.7 2.3 -3.5Q2 -1 0 1" fill="#7c985a"/>
    </g>}
  </g>
}
function Ink({path,portion=1,delay=0,shade,cls}){
  const ink=useRef(null),old=useRef(0)
  useLayoutEffect(()=>{
    const from=old.current
    old.current=portion
    if(from===portion||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const animation=ink.current.animate([{strokeDashoffset:String(1-from),opacity:from?1:0},{strokeDashoffset:String(1-from-(portion-from)*.045),opacity:1,offset:.045},{strokeDashoffset:String(1-portion),opacity:1}],
      {duration:Math.max(220,path.ms*Math.abs(portion-from)),delay,fill:'backwards',easing:'linear'})
    return ()=>{old.current=from;animation.cancel()}
  },[portion])
  return <path ref={ink} className={cls} d={path.d} stroke={shade} strokeWidth={path.weight} pathLength="1"
    strokeDashoffset={1-portion} strokeDasharray="1 2" fill="none"/>
}

// Each leaf starts on a petiole, folds open around that point, and has a
// glint on one side of its midrib. The point stays attached in the wind.
const leafPalette=['#819b60','#adc07b','#779456','#a6b970','#8da664']
function Leaf({p,angle,len,n,delay,flip=1}){
  const time=useRef(delay).current
  const shape=n%3===0?'M0 -.85C-4.3 -3.6 -3.3 -9.6 2.3 -12.1C2.3 -8.1 5.45 -4.2 0 -.85Z':'M0 -1C-3.9 -4.5 -1.7 -9.2 2.8 -12.1C2.25 -8.5 5.2 -4 0 -1Z'
  return <g transform={move(p)+' rotate('+angle+') scale('+flip*len/12+' '+len/12+')'}>
    <g className="leaf-lift" style={{'--breeze':(-n*.96-p.y*.014)+'s'}}>
    <g className="petioled" style={{...atTime(time),'--twist':(n%2?33:-36)+'deg'}}>
      <path d="M0 0Q.1 -2 0 -4" stroke="#7d975e" strokeWidth="1.02"/>
      <path d={shape} fill={leafPalette[n%5]} stroke="#647f46" strokeOpacity=".34" strokeWidth=".43"/>
      <path d="M0 -1.3Q-4 -6.6 2.2 -11.65Q-.5 -6.8 0 -1.3" fill="#e9efad" opacity=".37"/>
      <path d="M0 -1Q-.4 -6 1.46 -9.32M.28 -5.3L-1.34 -7" stroke="#58794f" opacity=".47" strokeWidth=".46"/>
    </g>
    </g>
  </g>
}
function LeafRun({path,spots,portion,when}){
  return spots.map(([t,a,len,num],j)=>t<=portion &&
    <Leaf key={j} p={path.pos(t)} angle={heading(path.vector(t))+a}
      len={len} n={num} flip={a>0?-1:1} delay={when(t)+25}/>)
}
function feeler(path,t,ang,size,hand){
  const p=path.pos(t),v=polar(ang),u=polar(ang+90*hand)
  const to=(x,y)=>xy(shift(shift(p,u,size*x),v,size*y))
  return curve('M'+xy(p)+' C'+to(-.08,.53)+' '+to(-.44,.69)+' '+to(-.21,.94)+
    ' S'+to(.31,.89)+' '+to(.19,.72)+' Q'+to(.07,.59)+' '+to(.015,.75),610,.86)
}

// A smooth fork starts along the parent tangent. At the other end its
// direction is the axis of the calyx, including downward facing blooms.
function fork(path,t,to,angle,weight){
  const p=path.pos(t),v=path.vector(t)
  const distance=Math.hypot(to.x-p.x,to.y-p.y),aim=normal(p,to)
  const sign=v.x*aim.x+v.y*aim.y<-.28?-1:1
  const tangent=normal(pt(0,0),pt(sign*v.x+aim.x*.27,sign*v.y+aim.y*.27))
  const c=shift(p,tangent,Math.min(distance*.45,11))
  const b=shift(to,polar(angle),-Math.min(distance*.47,10.5))
  return curve('M'+xy(p)+' C'+xy(c)+' '+xy(b)+' '+xy(to),clamp(295+distance*9,360,625),weight)
}


export {arrival,atTime,Brush,clamp,feeler,fork,heading,Ink,Leaf,LeafRun,move,normal,polar,pt,shift,xy}
