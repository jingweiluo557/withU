import test from 'node:test'
// Existing local start/end fixtures use the garden's shared Beijing calendar.
process.env.TZ='Asia/Shanghai'
import assert from 'node:assert/strict'
import {gardenBook,stats,gardenFor} from '../src/lib/garden.js'
import {createTimer,finishTimer,pausedTimer,resumeTimer} from '../src/lib/daily.js'
import {createEmptyDay,defaultPomodoroSettings} from '../src/data/dailyMock.js'
import {linkTraining} from '../src/lib/trainingLink.js'
import {intervalMinutes,sleepRow,sleepEntry,validSleep,canSaveSleep,punchSleep} from '../src/lib/sleep.js'

const day='2026-12-31',at=t=>+new Date(day+'T'+t),min=60000
test('recovered overlap and later real minutes stay distinct and agree in both views',()=>{
  const a=at('09:00'),b=at('10:00'),c=at('11:00')
  const one=[{estimated:true,ranges:[[a+min,a+30*min],[b,b+min]]},{ranges:[[c,c+min]]}]
  const two=[{ranges:[[a,a+30*min],[b,b+min],[c,c+min]]}]
  for(const first of [true,false]){
    const study=first?{sessions:one,partnerSessions:two}:{sessions:two,partnerSessions:one}
    const d=gardenFor({days:{[day]:{study}}},{active:{}},first,c+min).current
    assert.deepEqual(stats(d).minutes,[31,32,31])
    assert.deepEqual(stats(d).flowers,[0,0,1])
    assert.equal(d.partial[2],min)
    assert.ok(d.records[0].parts.every(p=>p.estimated))
    assert.ok(!d.runs.at(-1).estimated)
  }
})
test('overlap, midnight, carry across month, automatic and two-party closures',()=>{
  const a=at('23:40'),b=a+60*min
  const log=[[0,a,b],[0,a+min,b],[1,a+25*min,b]]
  const book=gardenBook(log,b)
  assert.deepEqual(stats(book.current).minutes,[60,35,35])
  assert.deepEqual(stats(book.current).flowers,[0,0,1])
  assert.equal(book.current.partial[0],25*min)
  assert.equal(book.letters[0].category,'月度')
  assert.deepEqual(stats(book.letters[0]).minutes,[20,0,0])
  assert.equal(book.letters[0].snapshot.records.length,0)
  assert.equal(gardenBook(log,+new Date('2027-01-04T23:59')).current.span,5)
  assert.equal(gardenBook(log,+new Date('2027-01-05T00:00')).letters[0].category,'花期')
  const vote={[a]:b+1000}
  assert.equal(gardenBook(log,b+2000,[{},vote]).current.records.length,1)
  assert.equal(gardenBook(log,b+2000,[vote,vote]).current.records.length,0)
  assert.equal(gardenBook([...log,[1,b+3000,b+2000000]],b+2000000,[vote,vote]).current.records.length,1)
})
test('no cap on stored blooms and no swapping rose colors between partners',()=>{
  const a=at('08:00'),b=a+200*30*min
  const book=gardenBook([[1,a,b]],b)
  assert.equal(book.current.records.length,200)
  const study={sessions:[{ranges:[[a,a+30*min]]}]}
  const me=gardenFor({days:{[day]:{study}}},{active:{}},true,b-199*30*min)
  const them=gardenFor({days:{[day]:{study:{partnerSessions:study.sessions}}}},{active:{}},false,b-199*30*min)
  assert.deepEqual(me.current,them.current)
})
test('a checked task retains late timer credit, pauses excluded, days split and no double credit',()=>{
  const start=at('23:30'),days={[day]:createEmptyDay()}
  days[day].study.tasks=[{id:'t',owner:'me',title:'A',done:true,durationMin:20}]
  let timer=resumeTimer(createTimer(defaultPomodoroSettings,'up','t',start),start)
  timer=resumeTimer(pausedTimer(timer,start+10*min),start+20*min)
  const data=finishTimer({timer,days,creditedSessions:[]},start+55*min,true)
  assert.equal(data.days[day].study.work.t,45)
  assert.equal(data.days[day].study.focusedMin,20)
  assert.equal(data.days['2027-01-01'].study.focusedMin,25)
  assert.equal(finishTimer(data,start+56*min,true),data)
})
test('matching, changing, removing and ad hoc training preserve old totals and exclude duplicated minutes',()=>{
  const start=at('12:00'),d=createEmptyDay()
  d.study.focusedMin=80
  d.study.sessions=[{id:'timer/1',ranges:[[start,start+30*min]]}]
  d.study.tasks=[{id:'x',owner:'me',durationMin:45,kind:'fitness',title:'腿',done:false}]
  const base={days:{[day]:d}}
  const workout={id:'f',user:'me',category:'legs',taskId:'x',date:day,startTime:start+15*min,endTime:start+55*min,durationMin:40}
  const empty={records:[],active:{}},a={...empty,records:[workout]}
  const next=linkTraining(base,empty,a)
  const s=next.days[day].study
  assert.equal(s.focusedMin,105)
  assert.equal(s.tasks.length,1)
  assert.equal(s.tasks[0].done,true)
  assert.equal(s.tasks[0].durationMin,45)
  const b={...empty,records:[{...workout,endTime:start+75*min,durationMin:60}]}
  const edited=linkTraining(next,a,b)
  assert.equal(edited.days[day].study.focusedMin,125)
  const removed=linkTraining(edited,b,empty)
  assert.equal(removed.days[day].study.focusedMin,80)
  assert.equal(removed.days[day].study.tasks[0].done,false)
  const free={...empty,records:[{...workout,taskId:null}]}
  const temp=linkTraining(base,empty,free)
  assert.equal(temp.days[day].study.tasks.length,2)
  assert.equal(linkTraining(temp,free,empty).days[day].study.tasks.length,1)
})
test('sleep gaps, same-evening wake, stale edits and overlapping segments',()=>{
  const now=new Date('2027-01-02T12:00')
  const row=(a,b)=>sleepEntry(day,a,b,now).row
  const a=row('21:00','23:00'),b=row('23:30','02:00'),c=row('03:00','07:00')
  const full=sleepRow([a,b,c])
  assert.equal(intervalMinutes(full),510)
  assert.equal(validSleep(sleepRow([a,row('22:00','01:00')])),false)
  assert.equal(canSaveSleep({[day]:full},day,c,c,+now),false)
  assert.equal(intervalMinutes(punchSleep(sleepRow([a,b,{...c,wake:null}]),'wake',c.wake)),510)
})

test('a midnight split keeps every full minute in the garden and chart, including after a correction',()=>{
  const start=at('23:50:30'),end=start+30*min
  const workout={id:'f',user:'me',category:'legs',date:day,startTime:start,endTime:end,durationMin:30}
  const empty={records:[],active:{}},full={...empty,records:[workout]}
  const next=linkTraining({days:{}},empty,full,end)
  assert.deepEqual(Object.values(next.days).map(d=>d.study.focusedMin),[9,21])
  const {current,today}=gardenFor(next,full,true,end)
  assert.equal(stats(current,today,today).minutes[0],21)
  assert.equal(stats(current).flowers[0],1)
  const undo=linkTraining(next,full,empty,end)
  assert.deepEqual(Object.values(undo.days).map(d=>d.study.focusedMin),[0,0])
})

test('an elapsed countdown settles at its deadline when a workout begins',()=>{
  const start=at('11:00'),after=start+35*min
  const timer=resumeTimer(createTimer({...defaultPomodoroSettings,focusMin:25},'focus','',start),start)
  const empty={records:[],active:{}},active={...empty,active:{me:{startTime:after,isTraining:true}}}
  const next=linkTraining({timer,days:{},creditedSessions:[]},empty,active,after)
  assert.equal(next.timer.status,'completed')
  assert.equal(next.days[day].study.focusedMin,25)
  assert.equal(gardenFor(next,active,true,after+5*min).current.records.length,1)
})

test('editing a workout cannot resurrect a deleted task or reassign revision time',()=>{
  const workout={id:'w',user:'me',category:'legs',taskId:'x',date:day,durationMin:30}
  const old={records:[workout],active:{}}
  const revised={records:[{...workout,durationMin:40}],active:{}}
  const initial=linkTraining({days:{}},{records:[],active:{}},old)
  for(const tasks of [[],[{id:'x',title:'复习备考',owner:'me',workout:'w',trainingMin:30,done:false}]]){
    initial.days[day].study.tasks=tasks
    const study=linkTraining(initial,old,revised).days[day].study
    assert.equal(study.focusedMin,40)
    assert.deepEqual(study.tasks,tasks)
  }
})

test('an old paused zero countdown settles once on resume',()=>{
  const a=at('09:00'),b=a+25*min
  const timer=resumeTimer(createTimer({...defaultPomodoroSettings,focusMin:25},'focus','',a),a)
  const resumed=resumeTimer(pausedTimer(timer,b),b+min)
  const next=finishTimer({days:{},timer:resumed,creditedSessions:[]},b+min)
  assert.equal(next.timer.status,'completed')
  assert.equal(next.days[day].study.focusedMin,25)
  assert.equal(finishTimer(next,b+2*min),next)
})

test('month illustration includes all seasons and completed votes survive a corrected start',()=>{
  const late=at('09:00'),early=late-8*86400000
  const votes={[late]:late+60*min}
  const book=gardenBook([[0,early,early+30*min],[1,late+min,late+31*min]],at('23:00')+120*min,[votes,votes])
  assert.equal(book.current.records.length,0)
  assert.equal(book.letters.filter(l=>l.category==='花期').length,2)
  const month=book.letters.find(l=>l.category==='月度')
  assert.deepEqual(month.snapshot.records.map(r=>r.k),[0,1])
  assert.equal(stats(month).total,2)
})

test('a partner joining at 29:30 prevents a phantom personal rose in the first minute',()=>{
  const a=at('10:00')
  const clock=startedAt=>({running:true,countUp:true,mode:'focus',startedAt})
  for(const sec of [1805,1829,1831,3570]){
    const b=gardenFor({days:{},timer:clock(a),partnerTimer:clock(a+1770000)},{active:{}},true,a+sec*1000)
    assert.deepEqual(stats(b.current).flowers,[0,0,sec===3570?1:0])
    assert.equal(b.current.partial[0],1770000)
  }
})

test('sealing a garden twice in a day keeps the full daily view without duplicating later flowers',()=>{
  const a=at('08:00'),b=at('11:00'),c=at('13:00')
  const votes={[a]:a+40*min,[b]:b+40*min}
  const book=gardenBook([[0,a,a+30*min],[1,a,a+30*min],[0,b,b+30*min],[1,c,c+30*min]],at('15:00'),[votes,votes])
  assert.deepEqual(stats(book.current).flowers,[0,1,0])
  assert.deepEqual(stats(book.daily,book.today).flowers,[1,1,1])
  assert.deepEqual(stats(book.daily,book.today).minutes,[60,60,30])
})

test('discardable timers and workouts cannot briefly unlock a flower',()=>{
  const a=at('08:00'),start=at('10:00')
  const days={test:{study:{sessions:[{ranges:[[a,a+1790000]]}]}}}
  for(const workout of [false,true]){
    const timer=workout?null:{mode:'focus',countUp:true,running:true,startedAt:start}
    const active=workout?{me:{isTraining:true,startTime:start}}:{}
    for(const secs of [20,59,60]){
      const book=gardenFor({days,timer},{active},true,start+secs*1000)
      assert.equal(book.current.records.length,secs>=60?1:0)
    }
  }
})
