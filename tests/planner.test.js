import test from 'node:test'
import assert from 'node:assert/strict'
import { recentEffort, gapsFor, timeAdvice, taskProgress, planFor, taskInUse } from '../src/lib/planner.js'
import { focusHistory } from '../src/lib/focus.js'
import { linkTraining } from '../src/lib/trainingLink.js'
import { createTimer,finishTimer,getDay } from '../src/lib/daily.js'
import { initialDailyRecords } from '../src/data/dailyMock.js'

const task=(durationMin,extra={})=>({id:'a',owner:'me',durationMin,title:'上肢训练',kind:'fitness',continuous:true,...extra})
const prefs={end:'22:30',blocks:[['21:25','21:50']]}
test('history uses credited daily minutes, zero fills past gaps and stops at today',()=>{
  const days={
    '2023-12-31':{study:{focusedMin:400}},
    '2024-01-31':{study:{focusedMin:22,partnerFocusedMin:5}},
    '2024-02-01':{study:{focusedMin:4,partnerFocusedMin:42,work:{task:99}}},
    '2024-02-29':{study:{focusedMin:47,partnerFocusedMin:18}},
    '2024-03-01':{study:{focusedMin:999,partnerFocusedMin:999}}
  }
  const month=focusHistory(days,'2024-02','2024-02-29')
  assert.equal(month.length,29)
  assert.deepEqual(month.points[1],{key:'2024-02-02',me:0,partner:0})
  assert.deepEqual(month.totals,{me:51,partner:60})
  assert.equal(focusHistory(days,'2023-02','2024-02-29').points.length,28)
  assert.equal(focusHistory(days,'2024-02','2024-02-01').points.length,1)
  const year=focusHistory(days,'2024','2024-02-29')
  assert.equal(year.length,12)
  assert.equal(year.points.length,2)
  assert.deepEqual(year.points[1],{key:'2024-02',me:51,partner:60})
  assert.deepEqual(year.totals,{me:73,partner:65})
})
test('a shared task is protected during either timer and a training plan during its workout',()=>{
  const fitness={active:{}},data={partnerTimer:{status:'paused',taskId:'a'}}
  assert.ok(taskInUse(task(30,{owner:'shared'}),data,fitness))
  assert.ok(!taskInUse(task(30),data,fitness))
  assert.ok(taskInUse(task(30),{timer:{status:'running',taskId:'a'}},fitness))
  assert.ok(taskInUse(task(30),data,{active:{me:{taskId:'a'}}}))
})
test('manual edits on a generated task survive revisions to its workout',()=>{
  const date='2026-12-15'
  const record={id:'abc',category:'legs',durationMin:45,user:'me',date}
  const initial={active:{},records:[record]}
  const data=linkTraining({days:{}},{active:{},records:[]},initial)
  Object.assign(data.days[date].study.tasks[0],{title:'晚饭后运动',durationMin:50})
  const revised=linkTraining(data,initial,{active:{},records:[{...record,durationMin:60,note:'完成'}]})
  const [item]=revised.days[date].study.tasks
  assert.equal(item.title,'晚饭后运动')
  assert.equal(item.durationMin,50)
  assert.equal(item.trainingMin,60)
  assert.equal(revised.days[date].study.focusedMin,60)
})
test('feasibility formats available and needed time without empty units',()=>{
  const calc=(available,needed)=>timeAdvice({tasks:[task(needed)]},1350-available).calc
  assert.equal(calc(125,60),'22:30 前还可用 2 小时 5 分钟，计划还需 1 小时。')
  assert.equal(calc(59,95),'22:30 前还可用 59 分钟，计划还需 1 小时 35 分钟。')
  assert.equal(calc(0,10),'22:30 前还可用 0 分钟，计划还需 10 分钟。')
})

test('overlapping or elapsed appointments and fragmented slots',()=>{
  assert.deepEqual(gapsFor(1260,{...prefs,blocks:[['21:40','21:50'],['21:25','21:45'],['18:00','19:00']]}),[[1260,1285],[1310,1350]])
  const summary=timeAdvice({tasks:[task(45)]},1260,prefs)
  assert.equal(summary.available,65)
  assert.match(summary.title,/空档/)
  assert.match(timeAdvice({tasks:[task(32),task(31)]},1260,prefs).title,/排不开/)
  assert.equal(timeAdvice({tasks:[task(45)]},1260).available,90)
  assert.equal(timeAdvice({tasks:[task(45)]},1351).available,0)
})
test('planned weights, independent shared effort, manual estimates and rest',()=>{
  const study={tasks:[task(45,{done:true}),task(55,{id:'b',owner:'shared'})],work:{b:20},partnerWork:{b:7}}
  assert.equal(planFor(study,'me').percent,45)
  assert.equal(planFor(study,'partner').tasks[0].left,48)
  assert.equal(taskProgress(task(40,{id:'b',estimate:{minutes:17,at:12}}),study).left,9)
  assert.equal(planFor({rest:true,tasks:[]},'me').rest,true)
  assert.match(timeAdvice({...study,work:{b:60}},1260).title,/预计/)
  assert.equal(planFor({...study,work:{b:60}},'me').percent,45)
})
test('two linked sessions credit once each and legacy auto-completion preference cannot change task state',()=>{
  const now=Date.parse('2026-12-15T10:00:00+08:00')
  let state=initialDailyRecords
  for(const [i,min] of [25,5].entries()){
    const timer={...createTimer({...state.pomodoroSettings,autoComplete:true,focusMin:min},'focus','task-words',now),running:true,endsAt:now}
    state=finishTimer({...state,timer},now)
    const study=getDay(state,timer.recordDate).study
    assert.equal(study.work['task-words'],i===0?25:30)
    assert.equal(study.tasks.find(t=>t.id==='task-words').done,false)
    assert.equal(finishTimer(state,now),state)
  }
})

test('effort suggestions use three recent personal completions, never plans or partner effort',()=>{
  const sample=(n,fields={})=>({study:{tasks:[task(100,{done:true,trainingMin:n,...fields})]}})
  const days={1:sample(100),2:sample(22),3:sample(27),4:sample(50,{owner:'partner'}),
    5:sample(11),6:sample(80,{done:false}),7:sample(60,{deferred:true}),8:sample(99)}
  assert.deepEqual(recentEffort(days,'8',' 上肢训练 ',true),{count:3,minutes:20})
  assert.equal(recentEffort(days,'2','上肢训练',true),null)
  assert.equal(recentEffort(days,'8','上肢训练',false),null)
})
