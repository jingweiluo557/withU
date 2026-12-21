import {memo} from 'react'
import {movingHead} from './gardenArt.js'
import './flowerMotion.css'

// SVG comes only from our fixed vector plates. The bell offsets are art metadata.
export const Blossom=memo(function Blossom({kind}){
  return <g className="moving-head" dangerouslySetInnerHTML={{__html:movingHead(kind)}}/>
})

const fleckPath='M0 -3.3Q.45 -.5 2.5 0Q.48 .3 0 3.3Q-.3 .5 -2.5 0Q-.45 -.35 0 -3.3Z'
export function Pollen(){
  return <g className="pollen-mist" aria-hidden="true">
    {[-65,58,-23].map((a,j)=>
      <g key={a} transform={'translate(0 -6) rotate('+a+')'}>
        <g className="mote" style={{'--float':(j%2?-23:-19)+'px','--lag':(660+j*94)+'ms'}}>
          {j%3===1?<path d={fleckPath} fill="#e4ad52" transform="scale(.66)"/>:
          <circle r={j%2?.82:1.1} fill={j%2?'#fff2bd':'#eab45e'}/>}
        </g>
      </g>)}
  </g>
}

export function FlowerStudy({kind}){
  return <svg viewBox="-24 -25 48 40" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 2Q-2 10 1 18" stroke="var(--petiole,#789359)" strokeWidth="1.8"/>
    <g className="unfurl" style={{'--opening':'0ms'}}><Blossom kind={kind}/></g>
  </svg>
}
