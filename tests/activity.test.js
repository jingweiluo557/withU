import test from 'node:test'
import assert from 'node:assert/strict'
import { presenceFor, timerView, previewMinutes, studyPreview } from '../src/lib/activity.js'
import { planFor } from '../src/lib/planner.js'

const date='2026-12-18'
const now=new Date(date+'T09:30:00')
const task={id:'review',owner:'partner',title:'统计复习册',durationMin:30}
const timer={mode:'focus',recordDate:date,taskId:'review',totalSec:1500,remainingSec:1500,
  status:'running',running:true,endsAt:+now+900000}
const data={days:{[date]:{study:{tasks:[task]}}},timer:null,partnerTimer:timer}
const idle={active:{}}

test('Remote focus is scoped to the correct person, linked task, and night',()=>{
  assert.equal(timerView(data,'me',now),null)
  const live=timerView(data,'partner',now)
  assert.equal(live.title,'统计复习册')
  assert.equal(live.time,'剩余 15:00')
  assert.equal(previewMinutes(task,live,date),10)
  assert.equal(previewMinutes(task,live,'2026-12-17'),0)
  assert.equal(previewMinutes({...task,done:true},live,date),0)
  assert.equal(timerView(data,'partner',timer.endsAt),null)
  assert.equal(timerView({...data,timer},'me',now).title,'')
  const paused={...timer,status:'paused',running:false,remainingSec:900,endsAt:null}
  assert.equal(timerView({...data,partnerTimer:paused},'partner',+now+999999).elapsed,600)
  assert.equal(timerView({...data,partnerTimer:{...timer,mode:'short'}},'partner',now).title,'')
})

test('Time estimates preview a session without changing saved work or percent',()=>{
  const study={tasks:[{...task,owner:'me',estimate:{at:5,minutes:20}}],work:{review:5}}
  const preview=studyPreview(study,timerView(data,'partner',now),date)
  const plan=planFor(preview,'me')
  assert.equal(plan.percent,0)
  assert.equal(plan.tasks[0].left,10)
  assert.equal(study.work.review,5)
  assert.equal(studyPreview(study,null,date),study)
})

test('A later bedtime wins, a new workout after a missed wake is visible, and no wake is fabricated',()=>{
  const sleep={partner:{'2026-12-17':{bed:+now-1200000,wake:null}}}
  const ctx={...data,sleep,partnerTimer:{...timer,remainingSec:1500,endsAt:+now+60000}}
  assert.equal(presenceFor(ctx,idle,'partner',now).activity,null)
  const fitness={active:{partner:{isTraining:true,startTime:+now-60000,category:'chest'}}}
  const active=presenceFor(ctx,fitness,'partner',now)
  assert.equal(active.activity.kind,'training')
  assert.equal(active.state.asleep,false)
  assert.equal(active.state.action,'wake')
  assert.equal(sleep.partner['2026-12-17'].wake,null)
  assert.equal(presenceFor(data,fitness,'partner',now).activity.kind,'focus')
})

test('a break countdown cannot undo a goodnight punch',()=>{
  const sleep={partner:{'2026-12-17':{bed:+now-1200000,wake:null}}}
  const result=presenceFor({...data,sleep,partnerTimer:{...timer,mode:'short'}},idle,'partner',now)
  assert.equal(result.state.asleep,true)
  assert.equal(result.activity,null)
  assert.equal(result.timer.kind,'break')
})
