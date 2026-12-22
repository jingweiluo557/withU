import test from 'node:test'
import assert from 'node:assert/strict'
import {gardenBook,gardenFor,dayIndex,gardenClock} from '../src/lib/garden.js'
import {gardenRules,TIERS,tierOf,nextNew,chooseKind,collectionReplay,PREVIEW_AT} from '../src/lib/gardenRarity.js'
import {ATLAS_BATCH_SHAPES,kindShape,flowerHead,jointKinds} from '../src/lib/flowerAtlas.js'
import {weeklyLetters} from '../src/lib/weeklyLetter.js'
import {createDb,rpc,alice,bob} from './cloud-db.js'
import {project} from '../src/adapters/model.js'

const EXPANSION_AT=Date.parse('2026-12-28T00:00:00+08:00')
const TRIAL_AT=Date.parse('2026-12-29T00:00:00+08:00')
const rules={spaceId:'local',startAt:TRIAL_AT}
const half=1800000,day=86400000
const pair=(start,n)=>[0,1].map(side=>[side,start,start+half*n])
const replay=(log,now=TRIAL_AT+8*day)=>gardenBook(log,now,undefined,rules)
const real=b=>[...b.letters.filter(l=>l.category==='花期').reverse(),b.current].flatMap(p=>p.records)

test('72 unique stable ids, eight families, staggered bell and final petal heads',()=>{
  assert.deepEqual(TIERS.map(t=>[t.kinds.length,t.weight]),[[2,0],[32,55],[22,30],[12,12],[4,3]])
  const all=TIERS.flatMap(t=>t.kinds).sort((a,b)=>a-b)
  assert.deepEqual(all,[0,1,...jointKinds])
  assert.deepEqual(TIERS[4].kinds,[7,21,63,68])
  assert.deepEqual(ATLAS_BATCH_SHAPES.map(shape=>all.filter(k=>kindShape(k)===shape).length),[9,8,8,8,8,11,11,9])
  for(const k of all.slice(8))assert.match(flowerHead(k),k<16?/data-bell=.*data-delay=/:/matrix\(.*data-fx=.*--phase:/)
})

test('the release preserves a partial joint bloom and draws at the cutoff even before Dec 28',()=>{
  const cfg=gardenRules({cloud:true,space:{id:'ours'}})
  assert.equal(cfg.spaceId,'ours')
  assert.equal(cfg.startAt,PREVIEW_AT)
  const start=cfg.startAt-2*half
  const past=gardenBook(pair(start,1.5),cfg.startAt-1,undefined,cfg)
  assert.equal(past.collection.enabled,false)
  const after=gardenBook(pair(start,72),cfg.startAt+70*half,undefined,cfg)
  assert.equal(after.collection.ordinal,71)
  assert.deepEqual(after.current.records[0],past.current.records[0])
  assert.equal(after.current.records[1].at,cfg.startAt)
  assert.ok(after.current.records.slice(1).some(r=>r.k>=8))
  assert.equal(collectionReplay({...cfg,startAt:null},TRIAL_AT).state.enabled,false)
})

test('a later release replays both legacy sequences across Beijing midnight',()=>{
  assert.equal(collectionReplay({...rules,spaceId:null},TRIAL_AT).state.enabled,false)
  assert.equal(gardenClock(TRIAL_AT-1),'23:59')
  assert.equal(gardenClock(TRIAL_AT),'00:00')
  const before=[...pair(EXPANSION_AT-day,12),...pair(EXPANSION_AT+half,4)]
  const legacy=gardenBook(before,TRIAL_AT)
  const current=replay(before,TRIAL_AT)
  assert.deepEqual(real(current),real(legacy))
  const c=current.collection
  assert.ok(c.seen.has(7))
  assert.equal(c.ordinal+c.repeats+c.streak+c.dry,0)
  const later=replay([...before,...pair(TRIAL_AT+half,100-c.shared)])
  assert.equal(later.collection.shared,70)
  assert.deepEqual(real(later).slice(0,16),real(legacy))
})

test('tier intervals, missing-only weighted selection, streak and all three guarantees together',()=>{
  const {state:c,settle}=collectionReplay(rules,TRIAL_AT)
  assert.deepEqual([0,.54999,.55,.84999,.85,.9699,.97].map(n=>tierOf[chooseKind(c,n,0)]),[1,1,2,2,3,3,4])
  assert.equal(nextNew(c),1)
  for(const k of [...TIERS[1].kinds,...TIERS[2].kinds,7,21,63])settle({type:2,k,at:TRIAL_AT-1})
  assert.equal(chooseKind(c,.99,0),68)
  assert.equal(nextNew(c),5)
  c.streak=4
  assert.equal(nextNew(c),1)
  assert.equal(tierOf[chooseKind(c,.799,0)],3)
  assert.equal(chooseKind(c,.8,0),68)
  c.repeats=30
  c.dry=29
  const event={type:2,day:dayIndex(TRIAL_AT),at:TRIAL_AT+5*half}
  settle({...event,type:0,k:0})
  assert.deepEqual([c.ordinal,c.dry,c.streak,c.repeats],[0,29,4,30])
  settle(event)
  assert.equal(event.k,68)
  assert.deepEqual([c.ordinal,c.dry,c.streak,c.repeats],[1,0,0,30])
  for(let n=0;n<12;n++)settle({...event,at:event.at+(n+1)*half})
  assert.equal(c.shared,70)
  assert.equal(nextNew(c),0)
  assert.equal(c.milestones.length,1)
  settle({...event,type:1,k:1})
  assert.equal(c.milestones.length,2)
  settle({...event})
  assert.equal(c.milestones.length,2)
  assert.equal(chooseKind(c,0,0),2)
})

test('from zero, never >100 shared blooms or >4 consecutive repeats, with a single combined keepsake',()=>{
  let longest=0,firstTreasure=0,maxStreak=0
  for(let id=0;id<1000;id++){
    const {state:c,settle}=collectionReplay({...rules,spaceId:'space-'+id},TRIAL_AT)
    settle({type:0,k:0});settle({type:1,k:1})
    let n=0,precious=false
    while(c.shared<70){
      const at=TRIAL_AT+(++n)*half
      const entry={type:2,day:dayIndex(at),at}
      settle(entry)
      if(!precious && tierOf[entry.k]===4){precious=true;firstTreasure=Math.max(firstTreasure,n)}
      maxStreak=Math.max(c.streak,maxStreak)
      assert.ok(n<=100 && c.dry<=29 && c.repeats<=30 && c.streak<=4)
    }
    longest=Math.max(longest,n)
    assert.equal(c.milestones.length,1)
    assert.ok(c.milestones[0].jointComplete && c.milestones[0].complete)
  }
  assert.deepEqual([firstTreasure,maxStreak,longest],[30,4,100])
})

test('continuous across months and seasons, duplicate ranges, edits and snapshots never count twice',()=>{
  const a=TRIAL_AT+half,b=TRIAL_AT+7*day
  const log=[...pair(a,15),...pair(b,11),[0,b,b+half]]
  const book=replay(log),continuous=replay(pair(a,26))
  assert.deepEqual(real(book).map(r=>r.k),real(continuous).map(r=>r.k))
  assert.deepEqual(real(replay([...log].reverse())),real(book))
  const letter=book.letters.find(l=>l.category==='月度')
  assert.deepEqual(letter.records,real(book).slice(0,15))
  const before=structuredClone(book.collection)
  weeklyLetters(book,b+12*half)
  assert.deepEqual(book.collection,before)
  assert.equal(book.collection.ordinal,26)
  const shorter=replay([...pair(a,14),...pair(b,11)])
  assert.equal(shorter.collection.ordinal,25)
  assert.deepEqual(real(shorter).map(r=>r.k),real(book).slice(0,25).map(r=>r.k))
  assert.deepEqual(replay(log),book)
})

test('two SQL accounts sync the same garden after an offline snapshot and a later partner write',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  const manage=(uid,action,invite)=>rpc(db,uid,'manage_space',{action,nick:'A',since_day:'2024-01-01',invite})
  await manage(bob,'join',await manage(alice,'create'))
  const read=async uid=>project(await rpc(db,uid,'space_snapshot'),uid)
  const write=(uid,offset)=>rpc(db,uid,'space_commit',{changes:[{
    table:'study_days',id:'2026-12-29',payload:{focusedMin:630,sessions:[
      {id:'timer/a',ranges:[[TRIAL_AT+offset*half,TRIAL_AT+(offset+21)*half]]},
    ]},
  }]})
  const grow=m=>gardenFor(m.daily,m.fitness,m.people.me.role==='owner',TRIAL_AT+day,{...rules,spaceId:m.space.id})
  await write(alice,0)
  const offline=await read(alice)
  await write(bob,1)
  const b=grow(await read(bob))
  assert.equal(grow(offline).collection.ordinal,0)
  const a=grow(await read(alice))
  assert.equal(a.collection.ordinal,20)
  assert.notEqual(a.me,b.me)
  assert.deepEqual(a.collection,b.collection)
  assert.deepEqual(a.current.records,b.current.records)
  assert.deepEqual(a.collection,grow(await read(alice)).collection)
})
