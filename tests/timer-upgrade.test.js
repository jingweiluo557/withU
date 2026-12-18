import test from 'node:test'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { alice,bob,createDb,rpc,asUser } from './cloud-db.js'
import { createTimer, resumeTimer, pausedTimer, timerDue, timerSeconds, finishTimer, getDay, studyTrend, restoreDaily } from '../src/lib/daily.js'
import { defaultPomodoroSettings as settings, initialDailyRecords } from '../src/data/dailyMock.js'
import { timerView } from '../src/lib/activity.js'
import { dispatch } from '../supabase/functions/timer-push/dispatch.js'

test('stopwatch keeps fractions across pauses and only credits active time once',()=>{
  const now = new Date('2026-12-15T12:00:00').valueOf()
  const first = resumeTimer(createTimer(settings,'up','task-words',now),now)
  assert.equal(first.endsAt,null)
  assert.equal(timerSeconds(first,now),0)
  const pause = pausedTimer(first,now+59450)
  assert.equal(timerSeconds(pause,now+600000),59)
  const timer = resumeTimer(pause,now+600000)
  const state = restoreDaily(JSON.stringify({...initialDailyRecords,timer}))
  const end = now+660550
  assert.equal(timerSeconds(state.timer,end),120)
  assert.equal(timerView({partnerTimer:timer,days:state.days},'partner',end).time,'已用 02:00')
  const saved = finishTimer(state,end,true)
  const study = getDay(saved,timer.recordDate).study
  assert.equal(study.focusedMin,152)
  assert.equal(study.work['task-words'],2)
  assert.equal(studyTrend(saved,timer.recordDate).at(-1).meMin,152)
  assert.equal(timerSeconds(saved.timer,end+5000),120)
  assert.equal(finishTimer(saved,end+5000,true),saved)
})

test('optional count-up milestone survives a pause and does not cut off a longer run',()=>{
  const start = Date.now()
  const timer = resumeTimer(createTimer({...settings,countUpGoalMin:2},'up'),start)
  const resumed = resumeTimer(pausedTimer(timer,start+45500),start+90000)
  assert.equal(resumed.endsAt,start+164500)
  assert.ok(timerDue(resumed,start+164500))
  const state = {...initialDailyRecords,timer:resumed}
  assert.equal(finishTimer(state,start+200000),state)
  assert.equal(timerSeconds(resumed,start+200000),155)
  assert.equal(resumeTimer(pausedTimer(resumed,start+200000),start+210000).endsAt,null)
})

test('push registration is private, follows the latest deadline and dispatches once',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  await db.exec('reset role; create role service_role')
  await db.exec(await readFile(new URL('../supabase/migrations/005_timer_push.sql',import.meta.url),'utf8'))
  await db.exec("insert into withu_private.timer_push_config(public_key) values(repeat('a',87)); set role authenticated")
  const code=await rpc(db,alice,'manage_space',{action:'create',nick:'测试',since_day:'2024-01-01'})
  await rpc(db,bob,'manage_space',{action:'join',nick:'搭档',invite:code})
  const sub={endpoint:'https://web.push.apple.com/fake',keys:{p256dh:'a'.repeat(87),auth:'a'.repeat(22)}}
  const register=(uid,device,enabled=true)=>asUser(db,uid,'select public.timer_push_device($1,$2)',[JSON.stringify(device),enabled])
  await assert.rejects(register(alice,{...sub,endpoint:'https://example.org/fake'}),/INVALID_DEVICE/)
  await register(alice,sub)
  await register(alice,sub)
  await assert.rejects(register(bob,sub),/RENEW_DEVICE/)
  await register(bob,sub,false)
  await assert.rejects(asUser(db,bob,'select * from withu_private.timer_devices'),/permission denied/)
  await assert.rejects(asUser(db,alice,'select * from public.claim_timer_pushes()'),/permission denied/)
  const write=async payload=>{
    const current=(await rpc(db,alice,'space_snapshot')).rows.study_sessions[0]
    return rpc(db,alice,'space_commit',{changes:[{table:'study_sessions',id:'current',version:current?.version,payload}]})
  }
  async function claim() {
    return db.transaction(async tx=>{
      await tx.exec('set local role service_role')
      return (await tx.query('select * from public.claim_timer_pushes()')).rows
    })
  }
  const timer={id:'one',mode:'focus',running:true,status:'running',endsAt:Date.now()+60000}
  await write(timer)
  assert.equal((await claim()).length,0)
  await write({...timer,running:false,status:'paused',endsAt:null})
  assert.equal((await claim()).length,0)
  await write({...timer,endsAt:Date.now()-1})
  const [delivery]=await claim()
  assert.equal(delivery.kind,'focus')
  assert.equal(delivery.subscription.endpoint,sub.endpoint)
  assert.equal((await claim()).length,0)
  await db.transaction(async tx=>{
    await tx.exec('set local role service_role')
    await tx.query("select public.finish_timer_push($1,$2,'sent')",[delivery.device_id,delivery.claim_id])
  })
  assert.equal((await claim()).length,0)
  await write({...timer,id:'two',mode:'short',status:'completed',running:false,notificationAt:Date.now()-1})
  assert.equal((await claim())[0].kind,'break')
  await write({...timer,id:'three',countUp:true,endsAt:Date.now()-1})
  assert.equal((await claim())[0].kind,'goal')
  await register(alice,sub,false)
  await write({...timer,id:'four',endsAt:Date.now()-1})
  assert.equal((await claim()).length,0)
})

test('dispatch drops expired subscriptions, retries transport failures and keeps messages private',async()=>{
  const outcomes=[],payloads=[]
  const data=[1,2,3,4].map(n=>({device_id:n,session_id:'x',kind:'focus',claim_id:n,
    subscription:{endpoint:n===4?'https://example.org':'https://fcm.googleapis.com/'+n}}))
  const db={rpc:async(name,value)=>{
    if (name==='claim_timer_pushes') return {data}
    outcomes[value.device_id-1]=value.result
    return {}
  }}
  await dispatch(db,async(sub,body)=>{
    payloads.push(JSON.parse(body))
    if(sub.endpoint.endsWith('2')) throw {statusCode:410}
    if(sub.endpoint.endsWith('3')) throw Error('offline')
  })
  assert.deepEqual(outcomes,['sent','expired','retry','expired'])
  assert.equal(payloads.length,3)
  assert.deepEqual(payloads[0],{type:'timer',id:'x',kind:'focus'})
})

test('worker shows a private notification, opens the Pages path and reuses the app',async()=>{
  const listeners={}, seen=[], clicks=[]
  const base='https://example.org/withU/'
  let clients=[]
  const worker={
    location:{href:base+'reminder-worker.js'},
    addEventListener:(type,callback)=>{listeners[type]=callback},
    registration:{scope:base,showNotification:async(title,options)=>seen.push({title,...options})},
    clients:{matchAll:async()=>clients,openWindow:async url=>clicks.push(url)}
  }
  runInNewContext(await readFile(new URL('../public/reminder-worker.js',import.meta.url),'utf8'),{self:worker,URL})
  async function fire(event,fields){
    let done
    listeners[event]({...fields,waitUntil:p=>{done=p}})
    await done
  }
  await fire('push',{data:{json:()=>({type:'unrelated'})}})
  for(const kind of ['focus','goal','break']){
    await fire('push',{data:{json:()=>({type:'timer',id:'a',kind,task:'private'})}})
  }
  assert.equal(seen.length,3)
  assert.ok(seen.every(notification=>notification.silent===false))
  assert.match(seen[0].title,/专注完成/)
  assert.match(seen[1].title,/仍在继续/)
  assert.match(seen[2].title,/休息结束/)
  assert.equal(seen[0].icon,base+'icon-192.png')
  assert.equal(seen[0].tag,'with-u-timer-a')
  assert.ok(!JSON.stringify(seen).includes('private'))
  const notification={close(){}}
  await fire('notificationclick',{notification})
  clients=[{url:base+'#/daily',focus:async()=>clicks.push('focus'),postMessage:event=>clicks.push(event.type)}]
  await fire('notificationclick',{notification})
  assert.deepEqual(clicks,[base+'#/daily/focus','focus','open-timer'])
})
