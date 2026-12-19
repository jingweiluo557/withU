import test from 'node:test'
import assert from 'node:assert/strict'
import {alice,createDb,rpc} from './cloud-db.js'
import {createTimer,resumeTimer,pausedTimer,finishTimer} from '../src/lib/daily.js'
import {defaultPomodoroSettings} from '../src/data/dailyMock.js'
import {project,changesFor} from '../src/adapters/model.js'

test('old clients cannot clear the day, pause without ranges or settle without details',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  await rpc(db,alice,'manage_space',{action:'create',nick:'测试',since_day:'2024-01-01'})
  const read=async()=>project(await rpc(db,alice,'space_snapshot'),alice)
  const save=changes=>rpc(db,alice,'space_commit',{changes})
  const date='2026-12-19',start=+new Date(date+'T12:00')
  const timer=resumeTimer(createTimer(defaultPomodoroSettings,'up','',start),start)
  const row={table:'study_days',id:date,payload:{targetMin:180,focusedMin:30,pomodoroCount:1}}
  await assert.rejects(save([row]),/FOCUS_REFRESH_REQUIRED/)
  await save([{table:'study_sessions',id:'current',payload:timer}])
  let model=await read()
  const stopped=pausedTimer(timer,start+1800000)
  const {ranges,...legacy}=stopped
  const pause=payload=>changesFor(model,'daily',{...model.daily,timer:payload})
  await assert.rejects(save(pause(legacy)),/FOCUS_REFRESH_REQUIRED/)
  await assert.rejects(save([...pause({...legacy,status:'completed'}),row]),/FOCUS_REFRESH_REQUIRED/)
  assert.equal((await read()).daily.timer.status,'running')
  await save(pause(stopped))
  model=await read()
  const settled=finishTimer(model.daily,start+1900000,true)
  await save(changesFor(model,'daily',settled))
  model=await read()
  const current=model.rows.study_days.find(d=>d.id===date)
  const update=payload=>save([{...row,version:current.version,payload}])
  await assert.rejects(update({...row.payload,pomodoroCount:2,focusedMin:60}),/FOCUS_REFRESH_REQUIRED/)
  await assert.rejects(update({...row.payload,sessions:[]}),/FOCUS_REFRESH_REQUIRED/)
  await assert.rejects(save([{...row,op:'delete',version:current.version}]),/FOCUS_REFRESH_REQUIRED/)
  await update({...current.payload,targetMin:90,order:['a']})
  assert.deepEqual((await read()).daily.days[date].study.sessions,settled.days[date].study.sessions)
  const workout={id:'workout/test',ranges:[[start,start+600000]]}
  const training={table:'study_days',id:'2026-12-20',payload:{...row.payload,pomodoroCount:0,sessions:[workout]}}
  await save([training])
  const ver=(await read()).rows.study_days.find(d=>d.id===training.id).version
  await save([{...training,version:ver,payload:{...training.payload,sessions:[],focusedMin:0}}])
})
