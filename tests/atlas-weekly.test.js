import test from 'node:test'
// Existing local start/end fixtures use the garden's shared Beijing calendar.
process.env.TZ='Asia/Shanghai'
import assert from 'node:assert/strict'
// All packages and the main-controller integration are now on disk. The real
// dependency chain is one-way and acyclic:
//   garden.js -> atlasCompat.js -> flowerAtlas.js -> batch1..8.js
//   weeklyLetter.js -> garden.js / focus.js / flowerAtlas.js
// The batch modules have no imports, so nothing can loop back.
// garden.js is imported eagerly; the rest use test-local dynamic imports so a
// failure stays local to its own case instead of hiding the other assertions.
import {gardenBook,stats,gardenFor,dayIndex,stamp} from '../src/lib/garden.js'

const DAY=86400000,MIN=60000
// Local-calendar day index, independent of the machine's timezone.
const dayOf=(y,m,d)=>dayIndex(new Date(y,m,d,12).getTime())
const noon=day=>{const u=new Date(day*DAY);return new Date(u.getUTCFullYear(),u.getUTCMonth(),u.getUTCDate(),12).getTime()}
// WB_CONTRACT §2 / §6: trial switch day 2026-12-28, a local-calendar Monday.
const SWITCH=dayOf(2026,11,28)

test('historical twin blooms keep the pre-switch 2..7 joint formula and the old gardenBook/stats values',()=>{
  const a=noon(dayOf(2026,11,15))-3*3600000 // 2026-12-15 09:00 local
  const b=a+180*MIN
  assert.ok(dayIndex(a)<SWITCH)
  const book=gardenBook([[0,a,b],[1,a,b]],b)
  const d=book.current
  assert.equal(d.seed,dayIndex(a)+1)
  assert.equal(d.records.length,6)
  assert.deepEqual(stats(d).flowers,[0,0,6])
  assert.deepEqual(stats(d).minutes,[180,180,180])
  const joint=d.records.filter(r=>r.type===2)
  assert.equal(joint.length,6)
  assert.ok(joint.every(r=>Number.isInteger(r.k)&&r.k>=2&&r.k<=7))
  // Per-bloom legacy branch, exactly as garden.js grow() / §6 specify.
  assert.deepEqual(joint.map(r=>r.k),joint.map((_,i)=>2+(i+d.seed)%6))
  assert.deepEqual(book.letters,[])
})

test('overlap statistics, midnight split and the month snapshot match the existing assertions',()=>{
  const day='2026-12-31',at=t=>+new Date(day+'T'+t)
  const A=at('09:00'),B=at('10:00'),C=at('11:00')
  // Same fixture idea as garden.test.js: one side is estimated, overlap is real.
  const one=[{estimated:true,ranges:[[A+MIN,A+30*MIN],[B,B+MIN]]},{ranges:[[C,C+MIN]]}]
  const two=[{ranges:[[A,A+30*MIN],[B,B+MIN],[C,C+MIN]]}]
  for(const first of [true,false]){
    const study=first?{sessions:one,partnerSessions:two}:{sessions:two,partnerSessions:one}
    const d=gardenFor({days:{[day]:{study}}},{active:{}},first,C+MIN).current
    assert.deepEqual(stats(d).minutes,[31,32,31])
    assert.deepEqual(stats(d).flowers,[0,0,1])
    assert.equal(d.partial[2],MIN)
  }
  const a=at('23:40'),b=a+60*MIN
  const log=[[0,a,b],[0,a+MIN,b],[1,a+25*MIN,b]]
  const book=gardenBook(log,b)
  assert.deepEqual(stats(book.current).minutes,[60,35,35])
  assert.deepEqual(stats(book.current).flowers,[0,0,1])
  assert.equal(book.current.partial[0],25*MIN)
  assert.equal(book.letters[0].category,'月度')
  assert.equal(book.letters[0].snapshot.records.length,0)
})

test('both partner views produce the same joint k sequence',()=>{
  const d15=dayOf(2026,11,15),a=noon(d15),b=a+90*MIN
  assert.ok(dayIndex(a)<SWITCH)
  const s1=[{ranges:[[a,b]]}],s2=[{ranges:[[a+30*MIN,b]]}]
  const meData={days:{'2026-12-15':{study:{sessions:s1,partnerSessions:s2}}}}
  const themData={days:{'2026-12-15':{study:{sessions:s2,partnerSessions:s1}}}}
  const mine=gardenFor(meData,{active:{}},true,b)
  const theirs=gardenFor(themData,{active:{}},false,b)
  // The views really are the two different roles, not the same call twice.
  assert.equal(mine.me,0)
  assert.equal(theirs.me,1)
  const jointKs=d=>d.current.records.filter(r=>r.type===2).map(r=>r.k)
  assert.ok(jointKs(mine).length>=2)
  assert.deepEqual(jointKs(mine),jointKs(theirs))
  assert.ok(jointKs(mine).every(k=>Number.isInteger(k)&&k>=2&&k<=7))
  assert.deepEqual(stats(mine.current),stats(theirs.current))
})

test('week boundaries, cross-year week, Monday readability, empty weeks and preview',async()=>{
  const {weekStart,weekEnd,weekRange,weekLabel,weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  assert.equal(weekStart(4),4)
  assert.equal(weekStart(3),-3)
  assert.equal(weekEnd(3),3)
  assert.deepEqual(weekRange(3),[-3,3])
  for(const d of [-10,-3,0,3,4,10,1000,SWITCH,SWITCH+7]){
    const w=weekStart(d)
    assert.ok((w-4)%7===0) // -0 === 0 is fine; strictEqual(-0,0) is not
    assert.ok(w<=d&&d<=w+6)
    assert.equal(weekEnd(d),w+6)
  }
  const d28=SWITCH,d04=SWITCH+7
  assert.equal(dayOf(2027,0,4),d04)
  assert.equal(dayIndex(noon(d28)),d28)
  assert.equal(weekStart(d28),d28)
  assert.equal(weekStart(d04),d04)
  assert.equal(weekEnd(d28),d04-1)
  assert.equal(stamp(d28),'12 月 28 日')
  assert.equal(weekLabel(d28),'12 月 28 日 — 1 月 3 日')

  // Hand-made useBook-shaped fixture; byDay is derived from runs by weeklyLetter.js.
  const at=noon(d28)+2*3600000
  const period={id:'p',category:'花期',first:d28,last:d04-1,
    runs:[{day:d28,type:2,a:at,b:at+30*MIN}],
    records:[{day:d28,k:2,type:2,at:at+30*MIN}],partial:[0,0,0],seed:d28+1,span:7}
  const current={id:'c',first:d04,last:d04,runs:[],records:[],partial:[0,0,0],seed:d04+1,span:1}
  const book={current,letters:[period],today:d04,names:['我','对方','一起'],me:0,now:noon(d04)}

  // Only on the Monday (today === last + 1) is last week's letter complete.
  const onSunday=weeklyLetters(book,noon(d04-1))
  assert.equal(onSunday.letters.length,0)
  assert.equal(onSunday.preview.complete,false)
  assert.equal(onSunday.preview.first,d28)
  assert.ok(onSunday.preview.lines.join('').includes('还没结束'))
  const onMonday=weeklyLetters(book,noon(d04))
  assert.ok(onMonday.letters.some(l=>l.id===String(d28)&&l.complete&&l.hasRecords))
  assert.equal(onMonday.letters[0].last+1,d04)
  assert.equal(onMonday.letters[0].category,'每周')
  assert.equal(onMonday.preview.complete,false)
  assert.equal(onMonday.preview.first,d04)
  assert.equal(onMonday.empty,false)
  assert.ok(onMonday.letters.every(l=>l.lines.length>=3&&l.lines.length<=5))
  assert.ok(onMonday.preview.lines.length>=3&&onMonday.preview.lines.length<=5)

  // A completed week with no records must not produce a letter.
  const later=weeklyLetters(book,noon(d04+7))
  assert.ok(later.weeks.some(w=>w.first===d04&&w.complete&&!w.hasRecords))
  assert.ok(!later.letters.some(l=>l.id===String(d04)))
  assert.ok(later.letters.every(l=>l.hasRecords&&l.complete))
  assert.ok(later.letters.every((l,i,all)=>i===0||all[i-1].first>l.first))
})

test('weekly letters empty state has no letters, an unfinished preview and no fabricated blooms',async()=>{
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const today=dayOf(2026,11,16),now=noon(today)
  const book={current:{id:'c',first:today,last:today,runs:[],records:[],partial:[0,0,0],seed:today+1,span:1},
    letters:[],today,names:['我','对方','一起'],me:0,now}
  const r=weeklyLetters(book,now)
  assert.equal(r.empty,true)
  assert.deepEqual(r.letters,[])
  assert.equal(r.preview.complete,false)
  assert.equal(r.preview.total,0)
  assert.equal(r.preview.hasRecords,false)
  assert.equal(r.preview.moment,null)
  assert.ok(r.preview.lines.join('').includes('还没结束'))
  assert.ok(r.preview.lines.join('').includes('还没有专注记录'))
  assert.ok(r.weeks.every(w=>w.hasRecords===false))
})

test('a backfilled correction on the same book is recomputed and no old values survive',async()=>{
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const today=dayOf(2026,11,16),now=noon(today)
  const a=noon(dayOf(2026,11,15))-3*3600000
  const book={...gardenBook([],now),names:['我','对方','一起'],now}
  const before=weeklyLetters(book,now)
  assert.equal(before.empty,true)
  assert.equal(before.preview.total,0)
  assert.ok(before.preview.lines.join('').includes('还没有专注记录'))
  // Same book object, corrected runs/records/byDay (a backfilled 30-minute session).
  const fixed=gardenBook([[0,a,a+30*MIN]],now)
  book.current=fixed.current
  book.letters=fixed.letters
  const after=weeklyLetters(book,now)
  assert.equal(after.empty,false)
  assert.equal(after.preview.total,1)
  assert.ok(after.preview.total>before.preview.total)
  assert.notDeepEqual(after,before)
  assert.ok(!after.preview.lines.join('').includes('还没有专注记录'))
  assert.ok(after.preview.lines.join('').includes('花语是'))
  assert.ok(after.preview.lines.length>=3&&after.preview.lines.length<=5)
})

test('atlas unlocks: 月度 snapshots never double count across 花期 letters + current',async()=>{
  const {weeklyLetters,weekStart}=await import('../src/lib/weeklyLetter.js')
  const {jointBaseOf}=await import('../src/lib/atlasCompat.js')
  const today=dayOf(2026,11,21),now=noon(today)
  const at=(d,h)=>new Date(2026,11,d,h).getTime()
  const A=at(8,9),B=at(13,9),C=at(20,9)
  // Real gardenBook output: three batches ≥4 days apart → 2 closed 花期 + current.
  const log=[[0,A,A+60*MIN],[1,A,A+60*MIN],[0,B,B+60*MIN],[1,B,B+60*MIN],[0,C,C+30*MIN],[1,C,C+30*MIN]]
  const grown=gardenBook(log,now)
  const realPeriods=grown.letters.filter(l=>l.category==='花期')
  assert.equal(realPeriods.length,2)
  assert.ok(grown.current&&grown.current.records.length>0)
  assert.equal(grown.letters.filter(l=>l.category==='月度').length,0)
  const trusted=[...realPeriods.flatMap(l=>l.records),...grown.current.records]
  // A 月度 snapshot whose records are the same blooms (deliberately duplicated),
  // exactly the shape produced by garden.js:127-135.
  const monthly={id:'m',category:'月度',first:dayOf(2026,11,1),last:dayOf(2026,11,31),
    records:[...trusted,...trusted],runs:[...realPeriods.flatMap(l=>l.runs),...grown.current.runs],
    byDay:grown.current.byDay,snapshot:{records:[...trusted]},span:31}
  const book={...grown,letters:[...grown.letters,monthly],names:['我','对方','一起'],now}
  // FlowerAtlas.jsx is a React component: its {count, first:min day, at:min at,
  // growers:Set(type)} summary口径 is covered by atlas-weekly.spec.js through
  // .atlas-tally / .atlas-facts. Assert the real functions' outputs here instead
  // of re-implementing the component's aggregation (which would be self-proving).
  assert.deepEqual(weeklyLetters(book,now),weeklyLetters({...book,letters:grown.letters},now))
  const r=weeklyLetters(book,now)
  const dedup=new Set(trusted.map(x=>x.at+'|'+x.k+'|'+x.day))
  assert.equal(r.weeks.reduce((n,w)=>n+w.total,0),dedup.size)
  assert.equal(jointBaseOf([monthly]),0)
  assert.equal(jointBaseOf([...realPeriods,monthly]),jointBaseOf(realPeriods))
  assert.equal(jointBaseOf([...realPeriods,...realPeriods]),jointBaseOf(realPeriods))
  assert.equal(jointBaseOf(realPeriods),realPeriods.flatMap(l=>l.records).filter(x=>x.type===2).length)
  // M9: two genuinely completed weeks with records, newest → oldest.
  assert.ok(r.letters.length>=2)
  const firsts=r.letters.map(l=>l.first)
  assert.ok(firsts.every((f,i)=>i===0||firsts[i-1]>f))
  assert.deepEqual(firsts,[weekStart(dayOf(2026,11,20)),weekStart(dayOf(2026,11,8))])
})

test('the 72-kind pool is complete, unique, batched and self-contained',async()=>{
  const A=await import('../src/lib/flowerAtlas.js')
  assert.equal(A.LEGACY_KIND_COUNT,8)
  assert.equal(A.LEGACY_JOINT_COUNT,6)
  assert.equal(A.NEW_FLOWER_COUNT,64)
  assert.equal(A.KIND_COUNT,72)
  assert.equal(A.JOINT_POOL,70)
  assert.equal(A.ATLAS_SWITCH_DAY,SWITCH)
  assert.equal(A.KIND_NAMES.length,72)
  assert.equal(A.KIND_VERSES.length,72)
  assert.equal(A.ATLAS.length,64)
  assert.equal(new Set(A.KIND_NAMES).size,72)
  assert.equal(new Set(A.KIND_VERSES).size,72)
  assert.deepEqual(A.KIND_NAMES.slice(0,8),A.LEGACY_TONE)
  assert.deepEqual(A.KIND_VERSES.slice(0,8),A.LEGACY_WORDS)
  const names=A.ATLAS.map(f=>f.name)
  assert.ok(names.every(n=>typeof n==='string'&&n.length>0&&!A.LEGACY_TONE.includes(n)))
  assert.deepEqual(names,A.ATLAS_BATCH_NAMES.flat())
  assert.deepEqual(A.ATLAS_BATCH_SHAPES,['钟形','蝶形','杯盏','垂串','穗状','放射','层瓣','异形'])
  for(let b=1;b<=8;b++){
    const group=A.ATLAS.filter(f=>f.batch===b)
    assert.equal(group.length,8)
    assert.ok(group.every(f=>f.shape===A.ATLAS_BATCH_SHAPES[b-1]))
    assert.deepEqual(group.map(f=>f.k),Array.from({length:8},(_,i)=>8+8*(b-1)+i))
  }
  assert.ok(A.ATLAS.every((f,i)=>f.k===8+i&&typeof f.verse==='string'&&f.verse.length>0))
  for(let k=8;k<72;k++){
    const head=A.flowerHead(k)
    assert.ok(typeof head==='string'&&head.length>0)
    assert.ok(!/(?:<use\b|<defs\b|<image\b|<script\b|\bid\s*=|\bhref\s*=|\bxlink:|url\(|https?:|data:|\bon[a-z]+\s*=)/i.test(head))
    const icon=A.atlasArtIcon(k)
    assert.ok(/^<svg[^>]*viewBox=/.test(icon))
    assert.ok(/<\/svg>\s*$/.test(icon))
    assert.ok(icon.includes(head))
    assert.ok(!/(?:<use\b|<defs\b|\bid\s*=|\bhref\s*=)/i.test(icon))
  }
  assert.ok(/<\/svg>\s*$/.test(A.atlasArtLarge(8)))
  for(let k=0;k<72;k++){
    assert.equal(A.kindName(k),A.KIND_NAMES[k])
    assert.equal(A.kindVerse(k),A.KIND_VERSES[k])
  }
  assert.equal(A.jointKinds.length,70)
  assert.equal(A.jointKinds[0],2)
  assert.equal(A.jointKinds.at(-1),71)
})

test('determinism across calls and jointBase only affects post-switch joint kinds',async()=>{
  const [A,W,C]=await Promise.all([
    import('../src/lib/flowerAtlas.js'),
    import('../src/lib/weeklyLetter.js'),
    import('../src/lib/atlasCompat.js'),
  ])
  const {weeklyLetters}=W,{jointKind,atlasUnlocked,jointBaseOf}=C
  const today=dayOf(2026,11,16),now=noon(today)
  const a=noon(dayOf(2026,11,15))-3*3600000
  const log=[[0,a,a+30*MIN],[1,a,a+30*MIN]]
  const book={...gardenBook(log,now),names:['我','对方','一起'],now}
  assert.deepEqual(weeklyLetters(book,now),weeklyLetters(book,now))
  assert.deepEqual(gardenBook(log,now),gardenBook(log,now))
  assert.equal(A.ATLAS_SWITCH_DAY,SWITCH)
  const before=SWITCH-1,after=SWITCH,seed=dayOf(2026,11,14)+1
  for(let joint=0;joint<8;joint++)for(const jb of [0,1,7,70]){
    assert.equal(jointKind(before,seed,joint,jb),2+(joint+seed)%6)
  }
  assert.equal(jointKind(before,seed,0,jointBaseOf([])),2+seed%6)
  assert.equal(atlasUnlocked(before),false)
  assert.equal(atlasUnlocked(after),true)
  assert.equal(atlasUnlocked(after+1),true)
  // jointBaseOf's exact accumulation semantics are not asserted here (see WB_QA_NOTES.md).
  const base=jointBaseOf([book.current])
  assert.ok(Number.isFinite(base)&&base>=0)
  assert.equal(jointBaseOf([book.current]),base)
  for(let joint=0;joint<4;joint++){
    const v0=jointKind(after,seed,joint,base)
    const v1=jointKind(after,seed,joint,base+1)
    assert.ok(v0>=2&&v0<=71)
    assert.ok(v1>=2&&v1<=71)
    assert.notEqual(v0,v1)
    assert.equal(v1,jointKind(after,seed,joint+1,base))
  }
})

test('midnight splits land in the right local week for weeklyLetters minutes and blooms',async()=>{
  const {weeklyLetters,weekStart}=await import('../src/lib/weeklyLetter.js')
  const a=+new Date('2026-12-15T23:40'),b=a+60*MIN
  const log=[[0,a,b],[0,a+MIN,b],[1,a+25*MIN,b]]
  const now=noon(dayOf(2026,11,16))
  const book={...gardenBook(log,now),names:['我','对方','一起'],now}
  const w=weeklyLetters(book,now).weeks.find(x=>x.first===weekStart(dayOf(2026,11,15)))
  assert.deepEqual(w.minutes,[60,35,35])
  assert.deepEqual(w.flowers,[0,0,1])
  assert.equal(w.total,1)
  assert.equal(w.blooms.length,1)
  assert.equal(w.blooms[0].day,dayOf(2026,11,16))
  assert.ok(w.blooms[0].k>=2&&w.blooms[0].k<=7)
  assert.equal(w.jointDays,1)
  // Same split across a week boundary: the 25 remaining solo minutes stay in
  // the old week, while the bloom (00:35 on Monday) belongs to the new one.
  const a2=+new Date('2026-12-27T23:40'),b2=a2+60*MIN
  const log2=[[0,a2,b2],[0,a2+MIN,b2],[1,a2+25*MIN,b2]]
  const now2=noon(SWITCH)
  const book2={...gardenBook(log2,now2),names:['我','对方','一起'],now:now2}
  const r2=weeklyLetters(book2,now2)
  const older=r2.weeks.find(x=>x.first===weekStart(SWITCH-1))
  const newer=r2.weeks.find(x=>x.first===SWITCH)
  assert.equal(older.minutes[0],20)
  assert.equal(older.total,0)
  assert.equal(older.blooms.length,0)
  assert.equal(newer.minutes[2],35)
  assert.equal(newer.total,1)
  assert.equal(newer.blooms[0].day,SWITCH)
  assert.ok(newer.blooms[0].k>=2&&newer.blooms[0].k<=71)
})

test('a bud carried across the week is not a bloom: total 0 with real runs',async()=>{
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const today=dayOf(2026,11,16),now=noon(today),at=noon(today)
  const book={current:{id:'c',first:today,last:today,
    runs:[{day:today,type:2,a:at,b:at+25*MIN}],records:[],partial:[0,0,25*MIN],seed:today+1,span:1},
    letters:[],today,names:['我','对方','一起'],me:0,now}
  const r=weeklyLetters(book,now),w=r.preview
  assert.equal(w.total,0)
  assert.equal(w.hasRecords,true)
  assert.equal(w.blooms.length,0)
  assert.deepEqual(w.flowers,[0,0,0])
  assert.deepEqual(w.minutes,[25,25,25])
  assert.ok(w.lines.join('').includes('这周还没有花开'))
  assert.equal(r.letters.length,0)
  assert.equal(r.empty,false)
})

test('several periods on the same day and a solo-only grower stay distinct',async()=>{
  const {weeklyLetters,weekStart}=await import('../src/lib/weeklyLetter.js')
  const d=dayOf(2026,11,15),at=noon(d)-3*3600000
  const solo={id:'s',category:'花期',first:d,last:d,
    runs:[{day:d,type:0,a:at,b:at+30*MIN}],
    records:[{day:d,k:0,type:0,at:at+30*MIN}],partial:[0,0,0],seed:d+1,span:1}
  const joint={id:'j',category:'花期',first:d,last:d,
    runs:[{day:d,type:2,a:at+60*MIN,b:at+90*MIN}],
    records:[{day:d,k:3,type:2,at:at+90*MIN}],partial:[0,0,0],seed:d+1,span:1}
  const today=dayOf(2026,11,23),now=noon(today)
  const book={current:{id:'c',first:today,last:today,runs:[],records:[],partial:[0,0,0],seed:today+1,span:1},
    letters:[solo,joint],today,names:['我','对方','一起'],me:0,now}
  const r=weeklyLetters(book,now),w=r.weeks.find(x=>x.first===weekStart(d))
  assert.equal(w.total,2)
  assert.deepEqual(w.flowers,[1,0,1])
  assert.deepEqual(w.minutes,[60,30,30])
  assert.deepEqual(w.blooms.map(x=>x.k),[0,3])
  assert.equal(w.jointDays,1)
  assert.equal(w.moment.type,2)
  assert.ok(r.letters.some(l=>l.id===String(weekStart(d))&&l.complete))
})

test('both partner views derive identical weeklyLetters',async()=>{
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const d=dayOf(2026,11,15),a=noon(d),b=a+90*MIN
  const s1=[{ranges:[[a,b]]}],s2=[{ranges:[[a+30*MIN,b]]}]
  const me=gardenFor({days:{'2026-12-15':{study:{sessions:s1,partnerSessions:s2}}}},{active:{}},true,b)
  const them=gardenFor({days:{'2026-12-15':{study:{sessions:s2,partnerSessions:s1}}}},{active:{}},false,b)
  assert.equal(me.me,0)
  assert.equal(them.me,1)
  const one=weeklyLetters({...me,names:['我','对方','一起'],now:b},b)
  const two=weeklyLetters({...them,names:['对方','我','一起'],now:b},b)
  assert.deepEqual(two,one)
  assert.ok(one.preview.blooms.length>=2)
  assert.deepEqual(one.preview.blooms.map(x=>x.k),two.preview.blooms.map(x=>x.k))
})

test('a completed letter recomputes minutes, flowers and lines after a correction',async()=>{
  const {weeklyLetters,weekStart}=await import('../src/lib/weeklyLetter.js')
  const w=weekStart(dayOf(2026,11,8)),d=w+1,at=noon(d)+2*3600000
  const period={id:'p',category:'花期',first:w,last:w+6,
    runs:[{day:d,type:2,a:at,b:at+30*MIN}],
    records:[{day:d,k:3,type:2,at:at+30*MIN}],partial:[0,0,0],seed:w+1,span:7}
  const today=dayOf(2026,11,16),now=noon(today)
  const book={current:{id:'c',first:today,last:today,runs:[],records:[],partial:[0,0,0],seed:today+1,span:1},
    letters:[period],today,names:['我','对方','一起'],me:0,now}
  const L0=weeklyLetters(book,now).letters.find(l=>l.first===w)
  assert.ok(L0&&L0.complete)
  assert.equal(L0.total,1)
  // Same book, corrected runs/records: 30 → 60 joint minutes, a second bloom.
  const at2=at+60*MIN
  book.letters=[{...period,runs:[{day:d,type:2,a:at,b:at2}],
    records:[{day:d,k:3,type:2,at:at+30*MIN},{day:d,k:4,type:2,at:at2}]}]
  const L1=weeklyLetters(book,now).letters.find(l=>l.first===w)
  assert.equal(L1.total,2)
  assert.deepEqual(L1.flowers,[0,0,2])
  assert.ok(L1.minutes[2]>L0.minutes[2])
  assert.notDeepEqual(L1.lines,L0.lines)
  assert.ok(!L1.lines.join('').includes('开了 1 朵花'))
})

test('byDay with yyyy-MM-dd string keys is read as per-day floors',async()=>{
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const d=dayOf(2026,11,15),today=dayOf(2026,11,16),now=noon(today)
  const key=new Date(d*DAY).toISOString().slice(0,10)
  assert.equal(key,'2026-12-15')
  const at=noon(d),byDay=[{[key]:30},{[key]:30},{[key]:30}]
  const book={current:{id:'c',first:d,last:d,
    runs:[{day:d,type:2,a:at,b:at+30*MIN}],
    records:[{day:d,k:3,type:2,at:at+30*MIN}],byDay,partial:[0,0,0],seed:d+1,span:1},
    letters:[],today,names:['我','对方','一起'],me:0,now}
  const r=weeklyLetters(book,now)
  assert.deepEqual(r.preview.minutes,[30,30,30])
  assert.equal(r.preview.total,1)
  assert.deepEqual(r.preview.flowers,[0,0,1])
})

test('after the switch day the shared pool advances with jointBase instead of restarting',async()=>{
  const [A,C]=await Promise.all([import('../src/lib/flowerAtlas.js'),import('../src/lib/atlasCompat.js')])
  const {jointKind,jointBaseOf,atlasUnlocked}=C
  const after=A.ATLAS_SWITCH_DAY,seed=dayOf(2026,11,28)+1
  assert.equal(atlasUnlocked(after),true)
  assert.equal(atlasUnlocked(after-1),false)
  const seq=Array.from({length:12},(_,j)=>jointKind(after,seed,j,0))
  assert.ok(seq.every(k=>Number.isInteger(k)&&k>=2&&k<=71))
  assert.equal(new Set(seq).size,12)
  assert.ok(seq.some(k=>k>=8))
  assert.equal(jointKind(after,seed,0,0),jointKind(after,seed,0,0))
  const advanced=Array.from({length:12},(_,j)=>jointKind(after,seed,j,5))
  assert.ok(advanced.every(k=>k>=2&&k<=71))
  assert.notDeepEqual(advanced,seq)
  for(let j=0;j<12;j++)assert.equal(advanced[j],jointKind(after,seed,j+5,0))
  const cycle=Array.from({length:70},(_,i)=>jointKind(after+i*5,seed+i*5,0,i))
  assert.deepEqual([...cycle].sort((a,b)=>a-b),Array.from({length:70},(_,i)=>i+2))
  const p1={records:[{at:1,k:9,day:after,type:2},{at:2,k:10,day:after,type:2}]}
  const p2={records:[{at:3,k:11,day:after+1,type:2}]}
  assert.equal(jointBaseOf([p1]),2)
  assert.equal(jointBaseOf([p1,p2]),3)
  assert.equal(jointBaseOf([p1,p2,p2]),3)
  assert.equal(jointBaseOf([{category:'月度',records:p1.records}]),0)
  assert.notEqual(jointKind(after,seed,0,jointBaseOf([p1])),jointKind(after,seed,0,0))
  // Real gardenBook after the switch day uses jointKind per bloom.
  const {weeklyLetters}=await import('../src/lib/weeklyLetter.js')
  const a=noon(after+1)-3*3600000,now=noon(after+2)
  const grown=gardenBook([[0,a,a+90*MIN],[1,a,a+90*MIN]],now)
  assert.equal(grown.current.records.length,3)
  assert.deepEqual(grown.current.records.map(r=>r.k),
    [0,1,2].map(j=>jointKind(dayIndex(a),grown.current.seed,j,0)))
  assert.ok(grown.current.records.every(r=>r.k>=2&&r.k<=71))
  const book={...grown,names:['我','对方','一起'],now}
  assert.deepEqual(weeklyLetters(book,now),weeklyLetters(book,now))
})

test('all 72 kinds stay reachable in a full meadow, including post-switch joint flowers',async()=>{
  const {field}=await import('../src/components/gardenArt.js')
  const records=Array.from({length:72},(_,k)=>({k}))
  const html=field({seed:41,records},'ab',true)
  assert.equal(new Set([...html.matchAll(/data-kind="(\d+)"/g)].map(m=>m[1])).size,72)
  assert.equal(new Set([...html.matchAll(/data-stalk="(\d+)"/g)].map(m=>m[1])).size,72)
  assert.ok(!/undefined|NaN/.test(html))
})

test('the Dec 19 shared twin flower keeps its original ID even with later records',()=>{
  const d=dayOf(2026,11,19),a=noon(d),b=noon(SWITCH)
  const runs=[0,1].flatMap(i=>[[i,a,a+30*MIN],[i,b,b+30*MIN]])
  const current=gardenBook(runs,noon(SWITCH+1))
  const original=current.letters.find(l=>l.category==='花期').records[0]
  assert.equal(original.k,2+(d+1)%6)
  assert.equal(original.at,a+30*MIN)
})
