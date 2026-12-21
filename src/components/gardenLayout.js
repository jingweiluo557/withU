// Coordinates in the garden's 400 × 260 viewBox. Layout only consumes the
// chronological kinds. Never draw another kind or change a record to fill a gap.
export const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
export const seq=seed=>()=>((seed=seed*16807%2147483647)/2147483647)

// Patches measured from the outside of each bank: x, depth, width, height.
const banks=[
  [[119,171,28,21],[53,141,29,16],[28,200,22,27],[127,125,31,20],
   [91,195,40,23],[52,111,35,18],[129,208,16,29],[68,162,35,17],
   [21,121,23,22],[106,105,46,17],[16,159,20,24],[85,130,20,19],
   [73,226,34,21],[39,237,29,20],[117,242,37,18],[138,148,20,20]],
  [[104,161,27,18],[44,187,32,20],[88,123,33,20],[131,141,15,24],
   [39,147,38,18],[17,225,23,25],[123,188,23,18],[67,202,31,17],
   [142,110,32,21],[37,102,29,22],[97,104,32,15],[14,163,27,25],
   [88,242,38,16],[119,215,17,22],[60,160,31,17],[62,119,27,16]],
]
const firstFlowers=[[117,171],[79,220],[298,224],[283,162],[60,142],[127,180],
  [301,158],[53,154],[354,185],[65,226],[262,132],[35,187]]
const uphillStart=118, distantStart=266
// Past this point the distant marks are smaller than the gap between petals.
const scatterStart=1800
const sizeAt=y=>.105+.48*Math.pow(clamp((y-63)/165,0,1),.57)
export function sideLimit(y,side){
  if(y<92)return side?146+(y-62)*.72:167+8*Math.cos(y/6)
  if(y<119)return 168-.65*(y-92)
  if(y<170)return 151-6*Math.sin((y-119)/51*Math.PI)
  return (side?132:143)-Math.max(0,y-211)*.26
}

// A few arrivals on the way up the slope stay close to the path. These are
// preferred positions, not extra flowers. Solo roses stay on their own bank.
const pockets=new Map([
  [135,[60,184,.48]],[143,[315,181,.44]],[147,[98,175,.49]],[162,[47,177,.43]],
  [165,[378,186,.50]],[193,[72,196,.46]],[205,[344,175,.41]],[212,[46,195,.50]],
  [218,[105,185,.49]],[226,[301,179,.43]],[240,[66,172,.39]],[244,[366,191,.46]],
  [266,[55,198,.43]],[269,[93,192,.44]],[274,[329,178,.39]],[280,[89,166,.41]],
  [287,[310,194,.43]],[288,[57,175,.41]],[294,[380,175,.42]],[298,[103,165,.41]],
])
const onBank=(x,side)=>side?400-Math.min(x,400-x):Math.min(x,400-x)

// Only nearby neighbours can overlap. Use squared distance until the final
// score so long, uninterrupted seasons don't scan the entire meadow per trial.
function neighbourhood(){
  const bins=new Map()
  const cell=(x,y)=>Math.floor(x/32)+16*Math.floor(y/32)
  function add(p){
    const key=cell(p.x,p.y)
    if(!bins.has(key))bins.set(key,[])
    bins.get(key).push(p)
  }
  function clearance(x,y,z){
    const key=cell(x,y)
    let distance=Infinity
    for(const offset of [-17,-16,-15,-1,0,1,15,16,17]){
      const neighbours=bins.get(key+offset)
      if(!neighbours)continue
      for(const p of neighbours){
        const dx=p.x-x,dy=(p.y-y)*1.08
        distance=Math.min(distance,(dx*dx+dy*dy)/((z+p.z)**2))
      }
    }
    return Math.sqrt(distance)
  }
  return {add,clearance}
}

function tuckIn(p,near){
  const [target,y,z]=pockets.get(p.i)
  const x=p.k<2?onBank(target,p.k):target
  // The actual mix of roses and shared blooms can leave this spot occupied.
  // Try small offsets before falling back to the original uphill position.
  for(const [dx,dy] of [[0,0],[5,-3],[-6,2],[2,7],[-2,-8],[9,6],[-10,-5],[12,-4],[-12,5]]){
    if(near.clearance(x+dx,y+dy,z)>=10){
      return {...p,x:x+dx,y:y+dy,z,stem:.76+.16*p.wave/6,distant:false}
    }
  }
  return p
}

export function meadowLayout(records){
  // The same prefix must give the same positions on both devices, in
  // snapshots and after a new bloom. No randomness depends on the final count.
  const random=seq(792623),patches=[0,0],counts=new Map()
  const slope=neighbourhood()
  let lastSide=0,patch=0,remaining=0
  return records.map(({k},i)=>{
    const pos=counts.get(k)??0
    counts.set(k,pos+1)
    const rose=k<2
    if(!rose && !remaining){
      lastSide=1-lastSide
      patch=patches[lastSide]++%banks[lastSide].length
      remaining=2+Math.floor(random()*4)
    }
    if(!rose)remaining--
    const side=rose?k:lastSide
    // A solo streak doesn't advance the shared patches. Let the roses climb
    // their own slope in small groups instead of piling up at one elevation.
    const ownPatch=rose && pos>=18
    const cluster=ownPatch?(Math.floor((pos-18)/3)*5+1)%banks[side].length:patch
    const [center,depth,width,height]=banks[side][cluster]
    const depthRoll=random(),scale=.86+random()*.25,jitter=random()*.08
    const stage=rose?Math.max(i,2*pos):i
    const early=stage<uphillStart,far=stage>=distantStart
    const progress=early?0:clamp((stage-uphillStart)/(distantStart-1-uphillStart)+jitter,0,1)
    const horizon=clamp((stage-distantStart+1)/900,0,1)
    let target=depth
    if(rose && pos<18)target=210+random()*31
    else if(far)target=80+depthRoll*40-horizon*21
    else if(!early)target=(1-progress)*depth+progress*(85+depthRoll*46)
    if(far && depthRoll<.14)target=110+random()*31-horizon*10

    // A first sighting always gets a full-size, selectable head, even when
    // thousands of earlier blooms have already reached the horizon.
    const debut=pos===0
    const trials=i<270?26:(i<scatterStart||debut?7:1)
    const goal=early?12.7:far?7.8:11.5
    let best=-Infinity,point
    for(let j=0;j<trials;j++){
      let y=target+(random()+random()-1)*(far?19:rose&&!ownPatch?15:height*1.48)
      if(early&&!rose&&patch>=12&&patch<15&&y>212)y-=8
      y=clamp(y,early?83:far?60:78,242)
      let u=center+(random()+random()-1)*width*1.56
      if((rose&&(!ownPatch||far))||progress>.57||j>16)u=7+random()*(sideLimit(y,side)-13)
      if(far){
        const ridge=62-5.7*Math.cos(u/46)+1.8*Math.sin(u/13)
        y=Math.max(ridge+random()*2,y+3.5*Math.sin(u*.124+side)+2*Math.cos(u*.17))
      }
      if(debut && far)y=rose?205+random()*35:96+random()*61
      u=clamp(u,8,sideLimit(y,side))
      let x=side?400-u:u
      const fixed=j===0 && firstFlowers[i]
      if(fixed){
        x=rose?onBank(fixed[0],side):fixed[0]
        y=fixed[1]
      }
      const z=sizeAt(y)*scale*(rose?1.02:i<6?1.125:early?1.05:.96)
      const air=trials===1?Infinity:slope.clearance(x,y,z)
      const score=Math.min(air,goal)-j*.083+(air>goal-2&&air<goal+5?.38:0)
      if(score>best){best=score;point={x,y,z}}
      if((fixed && air>=10) || (air>goal && air<goal+6) || (air>=goal && j>=5))break
    }
    const p={...point,k,pos,i,tilt:(random()-.5)*37,wave:random()*6,stem:.79+random()*.42,
      distant:!debut&&(far||point.y<81)}
    const placed=pockets.has(i)?tuckIn(p,slope):p
    // Keep a breathing space uphill when a flower fills a lower pocket.
    // Reserve its actual position too, so later petals won't cover it.
    if(i<scatterStart||debut)slope.add(point)
    if(placed!==p)slope.add(placed)
    return placed
  })
}
