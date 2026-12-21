// Shared contract for the flower atlas. Main-controller owned: data + art lookup only.
// The eight batch modules own the drawn heads and the original short verses.
import {FLOWERS as B1, SHAPE as S1} from '../components/atlas/batch1.js'
import {FLOWERS as B2, SHAPE as S2} from '../components/atlas/batch2.js'
import {FLOWERS as B3, SHAPE as S3} from '../components/atlas/batch3.js'
import {FLOWERS as B4, SHAPE as S4} from '../components/atlas/batch4.js'
import {FLOWERS as B5, SHAPE as S5} from '../components/atlas/batch5.js'
import {FLOWERS as B6, SHAPE as S6} from '../components/atlas/batch6.js'
import {FLOWERS as B7, SHAPE as S7} from '../components/atlas/batch7.js'
import {FLOWERS as B8, SHAPE as S8} from '../components/atlas/batch8.js'

export const DAY = 86400000
export const LEGACY_KIND_COUNT = 8
export const LEGACY_JOINT_COUNT = 6
export const NEW_FLOWER_COUNT = 64
export const KIND_COUNT = LEGACY_KIND_COUNT + NEW_FLOWER_COUNT
export const JOINT_POOL = LEGACY_JOINT_COUNT + NEW_FLOWER_COUNT

// Trial switch day for the enlarged shared pool. Local calendar, same day-index
// space as garden.js dayIndex. Codex must review before this goes live.
export const ATLAS_SWITCH_DAY = Date.UTC(2026, 11, 28) / DAY

// The original eight names and verses are preserved verbatim.
export const LEGACY_TONE = ['香槟玫瑰','绯粉玫瑰','洋甘菊','勿忘我','向日葵','铃兰','洋桔梗','双生花']
export const LEGACY_WORDS = ['遇见你，刚刚好','心动又多了一天','有你在，我很安心','小事也想一起记得',
  '你在的方向，有光','幸福又来敲门了','喜欢你，日复一日','各自生长，彼此相依']

export const ATLAS_BATCH_SHAPES = ['钟形','蝶形','杯盏','垂串','穗状','放射','层瓣','异形']
export const ATLAS_BATCH_NAMES = [
  ['风铃草','钓钟柳','龙胆','沙参','贝母','蓝铃花','倒挂金钟','毛地黄'],
  ['香豌豆','蝶豆','三色堇','飞燕草','耧斗菜','荷包牡丹','凤仙花','金鱼草'],
  ['郁金香','番红花','银莲花','嚏根草','秋水仙','桔梗','白头翁','仙客来'],
  ['紫藤','蓝花楹','金链花','垂丝海棠','曼陀罗','凌霄','炮仗花','球兰'],
  ['风信子','羽扇豆','薰衣草','蛇鞭菊','毛蕊花','一枝黄花','蜀葵','穗花婆婆纳'],
  ['非洲菊','波斯菊','矢车菊','雏菊','玛格丽特','松果菊','蓝目菊','蒲公英'],
  ['牡丹','芍药','山茶','康乃馨','大丽花','百日草','鸡蛋花','睡莲'],
  ['鹤望兰','马蹄莲','兜兰','红掌','昙花','珙桐','金鱼吊兰','西番莲'],
]

const batches = [
  {batch:1,shape:S1,list:B1},
  {batch:2,shape:S2,list:B2},
  {batch:3,shape:S3,list:B3},
  {batch:4,shape:S4,list:B4},
  {batch:5,shape:S5,list:B5},
  {batch:6,shape:S6,list:B6},
  {batch:7,shape:S7,list:B7},
  {batch:8,shape:S8,list:B8},
]

// k = 8 .. 71. Legacy kinds 0..7 are never re-numbered.
export const ATLAS = batches.flatMap(({batch,shape,list}) => list.map((flower,i) => ({
  k: LEGACY_KIND_COUNT + (batch-1)*8 + i,
  batch, shape,
  name: flower.name,
  verse: flower.verse,
  head: flower.head,
})))

export const KIND_NAMES = [...LEGACY_TONE, ...ATLAS.map(f=>f.name)]
export const KIND_VERSES = [...LEGACY_WORDS, ...ATLAS.map(f=>f.verse)]
export const ATLAS_SHAPES = ATLAS.map(f=>f.shape)
export const ATLAS_BATCHES = ATLAS.map(f=>f.batch)

export const kindName = k => KIND_NAMES[k] ?? LEGACY_TONE[0]
export const kindVerse = k => KIND_VERSES[k] ?? LEGACY_WORDS[0]
const classicShapes=['层瓣','层瓣','放射','放射','放射','钟形','层瓣','异形']
export const kindShape = k => classicShapes[k] ?? ATLAS[k-LEGACY_KIND_COUNT]?.shape
export const kindBatch = k => k<LEGACY_KIND_COUNT ? 0 : (ATLAS[k-LEGACY_KIND_COUNT]?.batch ?? 0)
export const flowerHead = k => k<LEGACY_KIND_COUNT ? '' : (ATLAS[k-LEGACY_KIND_COUNT]?.head ?? '')
export const atlasEntry = k => k<LEGACY_KIND_COUNT ? null : (ATLAS[k-LEGACY_KIND_COUNT] ?? null)
export const jointKinds = Array.from({length:JOINT_POOL},(_,i)=>2+i)

// Same coordinate space as gardenArt.js artIcon: -22 -21 44 43, stem + two leaves + head.
const green='var(--petiole,#6b8e5a)'
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x,y,s,a=1,r=0)=>group('translate('+x+' '+y+') rotate('+r+') scale('+a+')',s)
const path=(d,fill='none',stroke='none',width=1)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const swish=(d,color='var(--stem)',w=1.8)=>path(d,'none',color,w)
const blade=(x,y,a,z,i)=>at(x,y,path('M0 0Q-9-6 0-18Q8-7 0 0',i%2?'var(--fern,#a2b878)':'var(--leaf,#78945f)'),z,a)

export function atlasArtIcon(k,w=36){
  const head=k<LEGACY_KIND_COUNT?'':flowerHead(k)
  return '<svg viewBox="-22 -21 44 43" width="'+w+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'
    +swish('M0 1Q-2 10 1 18',green,1.8)+blade(0,16,-54,.8,0)+blade(0,13,53,.68,1)+head+'</svg>'
}

// Large, unscaled head for the atlas detail view and the local preview page.
export function atlasArtLarge(k){
  return '<svg viewBox="-24 -25 48 34" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'
    +swish('M0 1Q-2 11 1 16',green,1.8)+flowerHead(k)+'</svg>'
}
