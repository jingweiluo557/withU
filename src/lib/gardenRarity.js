import {ATLAS_SWITCH_DAY,DAY,JOINT_POOL,KIND_COUNT} from './flowerAtlas.js'

// All garden dates follow the couple's shared calendar (UTC+8), including abroad.
export const GARDEN_OFFSET=8*3600000
export const EXPANSION_AT=ATLAS_SWITCH_DAY*DAY-GARDEN_OFFSET
// Separate from the fixed rotation expansion. A release needs its own agreed instant.
export const RELEASE_AT=null
export const TRIAL_AT=Date.parse('2026-12-29T00:00:00+08:00')
export function gardenRules(space,env=import.meta.env){
  const trial=env?.DEV && (!space.cloud || (env.VITE_IS_TEST_ENV==='true' &&
    env.VITE_SUPABASE_URL==='https://iwfxgceqlqkquqiiohry.supabase.co'))
  return {spaceId:space.cloud?space.space?.id:'local',startAt:trial?TRIAL_AT:RELEASE_AT}
}

// v1 order is part of the shared draw protocol. Keep k stable regardless of UI sorting.
export const TIERS=[
  {name:'专属',weight:0,kinds:[0,1]},
  {name:'普通',weight:55,kinds:[2,3,4,8,9,11,15,16,18,22,23,24,27,29,37,38,40,43,44,45,46,47,48,49,51,52,53,55,59,61,65,67]},
  {name:'精美',weight:30,kinds:[5,6,10,12,13,17,19,25,26,28,30,33,34,35,36,42,50,57,58,60,62,70]},
  {name:'稀有',weight:12,kinds:[14,20,31,32,39,41,54,56,64,66,69,71]},
  {name:'珍藏',weight:3,kinds:[7,21,63,68]},
]
const joint=TIERS.slice(1)
const treasure=TIERS[4]
const ranks=TIERS.flatMap(({kinds},rank)=>kinds.map(k=>[k,rank]))
export const tierOf=Object.fromEntries(ranks)
export const firstVerse={
  7:'各自生长，彼此相依。',21:'今天的想念，也开成了花。',
  63:'各看各的书，也很喜欢这一刻。',68:'正好花开，正好你在。',
}

// Stateless per-event seed, with separate streams for tier and species.
function sample(spaceId,n,stream){
  const key='garden-v1/'+spaceId+'/'+n+'/'+stream
  let x=2166136261
  for(let i=0;i<key.length;i++)x=Math.imul(x^key.charCodeAt(i),16777619)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}

const missing=(tier,seen)=>tier.kinds.some(k=>!seen.has(k))
export function nextNew({seen,streak,repeats,dry,shared}){
  if(shared===JOINT_POOL)return 0
  if(joint.every(t=>missing(t,seen)))return 1
  return Math.min(5-streak,31-repeats,missing(treasure,seen)?30-dry:Infinity)
}

export function chooseKind({seen,shared,dry,repeats,streak},rankRoll,kindRoll){
  const collecting=shared<JOINT_POOL
  const forced=collecting && (repeats>=30 || streak>=4)
  const pool=dry>=29 && missing(treasure,seen)?[treasure]
    :forced?joint.filter(t=>missing(t,seen)):joint
  let roll=rankRoll*pool.reduce((n,t)=>n+t.weight,0)
  const tier=pool.find(t=>(roll-=t.weight)<0)??pool.at(-1)
  const fresh=tier.kinds.filter(k=>!seen.has(k))
  const kinds=fresh.length?fresh:tier.kinds
  return kinds[Math.floor(kindRoll*kinds.length)]
}

// A ledger exists only for this replay. Feed it actual blooms in timeline order,
// never snapshots, budding minutes or render events. Legacy blooms seed ownership only.
export function collectionReplay({spaceId,startAt}={},now){
  const enabled=!!spaceId && Number.isSafeInteger(startAt) && startAt>=EXPANSION_AT && now>=startAt
  const seen=new Set()
  const state={enabled,seen,shared:0,ordinal:0,streak:0,repeats:0,dry:0,milestones:[],firsts:[]}
  function settle(record){
    const together=record.type===2
    const draw=enabled && together && record.at>=startAt && record.day>=ATLAS_SWITCH_DAY
    if(draw){
      const n=++state.ordinal
      record.k=chooseKind(state,sample(spaceId,n,'tier'),sample(spaceId,n,'kind'))
    }
    const k=record.k,fresh=!seen.has(k)
    if(draw && state.shared<JOINT_POOL){
      if(fresh)state.streak=0
      else {state.streak++;state.repeats++}
      if(missing(treasure,seen))state.dry=tierOf[k]===4?0:state.dry+1
    }
    if(!fresh)return
    seen.add(k)
    state.firsts.push(record)
    if(together)state.shared++
    const complete=seen.size===KIND_COUNT
    const jointComplete=together && state.shared===JOINT_POOL
    if(complete || jointComplete)state.milestones.push({day:record.day,at:record.at,complete,jointComplete})
  }
  return {state,settle}
}
