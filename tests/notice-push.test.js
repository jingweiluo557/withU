import test from 'node:test'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { alice,bob,createDb,rpc,asUser } from './cloud-db.js'
import { dispatch } from '../supabase/functions/notice-push/dispatch.js'

const endpointRegex = /^[a-z0-9_-]{1,120}$/

test('notice pushes are queued only for the partner and only for miss/question',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  await db.exec('reset role; create role service_role')
  await db.exec(await readFile(new URL('../supabase/migrations/005_timer_push.sql',import.meta.url),'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/007_notice_push.sql',import.meta.url),'utf8'))
  await db.exec("insert into withu_private.timer_push_config(public_key) values(repeat('a',87)); set role authenticated")
  const code=await rpc(db,alice,'manage_space',{action:'create',nick:'阿狸',since_day:'2024-01-01'})
  await rpc(db,bob,'manage_space',{action:'join',nick:'小熊',invite:code})
  const sub={keys:{p256dh:'a'.repeat(87),auth:'a'.repeat(22)}}
  const register=(uid,endpoint,enabled=true)=>asUser(db,uid,'select public.timer_push_device($1,$2)',
    [JSON.stringify({...sub,endpoint}),enabled])
  await register(alice,'https://web.push.apple.com/alice')
  await register(bob,'https://web.push.apple.com/bob')
  await assert.rejects(asUser(db,alice,'select * from withu_private.notice_push_queue'),/permission denied/)
  await assert.rejects(asUser(db,alice,'select * from public.claim_notice_pushes()'),/permission denied/)

  const notice=(id,kind,extra={})=>rpc(db,alice,'space_commit',{changes:[{table:'notifications',id,
    payload:{kind,message:'hi',sentAt:Date.now(),...extra}}]})
  async function queue(){
    await db.exec('reset role')
    const rows=(await db.query('select * from withu_private.notice_push_queue order by queued_at,notice_id')).rows
    await db.exec('set role authenticated')
    return rows
  }
  async function claim(){
    return db.transaction(async tx=>{
      await tx.exec('set local role service_role')
      return (await tx.query('select * from public.claim_notice_pushes()')).rows
    })
  }
  async function finish(device_id,claim_id,result){
    return db.transaction(async tx=>{
      await tx.exec('set local role service_role')
      await tx.query('select public.finish_notice_push($1,$2,$3)',[device_id,claim_id,result])
    })
  }

  await notice('n1','miss')
  assert.equal((await queue()).length,1)
  // A repeated id is rejected by compare-and-swap, so the trigger never runs twice.
  await assert.rejects(notice('n1','miss'),/STALE_OR_FORBIDDEN/)
  assert.equal((await queue()).length,1)
  await notice('n2','question',{questionId:'42'})
  await notice('legacy',undefined)
  for(const kind of ['morning','night','fitness-comment']) await notice('n-'+kind,kind)
  assert.equal((await queue()).length,2)
  const rows=await queue()
  assert.ok(rows.every(row=>row.user_id===bob && row.kind!==null))
  assert.equal(rows[0].sender_name,'阿狸')
  assert.equal(rows[1].question_id,'42')
  assert.equal(rows[0].question_id,null)
  assert.ok(endpointRegex.test(rows[1].question_id))

  const batch=await claim()
  assert.equal(batch.length,2)
  assert.ok(batch.every(row=>row.subscription.endpoint==='https://web.push.apple.com/bob'))
  assert.equal(batch.find(row=>row.kind==='question').question_id,'42')
  assert.equal((await claim()).length,0)   // lease held
  await finish(batch[0].device_id,batch[0].claim_id,'sent')
  assert.equal((await claim()).length,0)
  assert.equal((await queue()).filter(row=>row.delivered_at).length,1)

  // Account-level opt-out belongs to the recipient and defaults to on.
  await notice('waiting','miss')
  await rpc(db,bob,'space_commit',{changes:[{table:'user_settings',id:'noticePush',payload:{enabled:false}}]})
  await notice('n3','miss')
  assert.equal((await queue()).length,1)
  assert.ok((await queue())[0].delivered_at)
  assert.equal((await claim()).length,0)
  await db.exec('reset role')
  await db.query("update public.user_settings set payload='{\"enabled\":true}' where id='noticePush'")
  await db.exec('set role authenticated')
  await notice('n4','miss')
  await notice('stale','question')
  const nextBatch=await claim()
  const fresh=nextBatch.find(row=>row.notice_id==='n4')
  assert.ok(fresh && nextBatch.some(row=>row.notice_id==='stale'))
  assert.equal((await queue()).length,3)

  // Old notices, exhausted attempts and expired devices drop out of the queue.
  await db.exec('reset role')
  await db.query("update withu_private.notice_push_queue set attempts=3, retry_at=null where notice_id='n4'")
  await db.query("update withu_private.notice_push_queue set retry_at=null, queued_at=now()-interval '11 minutes' where notice_id='stale'")
  await db.exec('set role authenticated')
  assert.equal((await claim()).length,0)
  const device=batch[1].device_id
  // A forged claim id must not retire a device subscription.
  await finish(device,'00000000-0000-4000-8000-000000000009','expired')
  assert.equal((await queue()).some(row=>row.device===device),true)
  await finish(device,batch[1].claim_id,'expired')
  assert.equal((await queue()).some(row=>row.device===device),true)
  await finish(device,fresh.claim_id,'expired')
  assert.equal((await queue()).some(row=>row.device===device),false)
})

test('notice dispatch keeps content private and acknowledges every claim',async()=>{
  const outcomes=[],payloads=[]
  const data=[1,2,3,4].map(n=>({device_id:n,claim_id:n,notice_id:'x'+n,kind:n===1?'question':'miss',
    question_id:n===1?'42':null,sender_name:'阿狸',
    subscription:{endpoint:n===4?'https://example.org':'https://fcm.googleapis.com/'+n}}))
  const db={rpc:async(name,value)=>{
    if(name==='claim_notice_pushes') return {data}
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
  assert.deepEqual(payloads[0],{type:'notice',id:'x1',kind:'question',questionId:'42',name:'阿狸'})
  assert.ok(!('questionId' in payloads[1]))
  assert.ok(!JSON.stringify(payloads).includes('hi'))
})

test('worker shows a private notice, routes by kind and leaves timer clicks unchanged',async()=>{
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
  await fire('push',{data:{json:()=>({type:'notice',id:'n1',kind:'miss',name:'阿狸',message:'private'})}})
  await fire('push',{data:{json:()=>({type:'notice',id:'n2',kind:'question',name:'阿狸',questionId:'42',question:'private'})}})
  assert.equal(seen.length,2)
  assert.equal(seen[0].title,'阿狸 想你了 ♡')
  assert.equal(seen[1].title,'阿狸 在问答里戳了你一下')
  assert.equal(seen[0].tag,'with-u-notice-n1')
  assert.equal(seen[1].icon,base+'icon-192.png')
  assert.ok(seen.every(notification=>notification.silent===false))
  assert.ok(seen.every(notification=>!('body' in notification)))
  assert.equal(JSON.stringify(seen[1].data),JSON.stringify({type:'notice',kind:'question',questionId:'42'}))
  assert.ok(!JSON.stringify(seen).includes('private'))
  await fire('push',{data:{json:()=>({type:'notice',id:{bad:true},kind:'miss',name:''})}})
  assert.equal(seen.at(-1).title,'TA 想你了 ♡')
  assert.equal(seen.at(-1).tag,'with-u-notice-notice')

  const notification=close=>({close,data:seen[1].data})
  await fire('notificationclick',{notification:notification(()=>{})})
  assert.deepEqual(clicks,[base+'#/qa/42'])
  clients=[{url:base+'#/daily',focus:async()=>clicks.push('focus'),postMessage:event=>clicks.push(event)}]
  await fire('notificationclick',{notification:notification(()=>{})})
  assert.equal(JSON.stringify(clicks.at(-1)),JSON.stringify({type:'open-notice',kind:'question',questionId:'42'}))
  await fire('notificationclick',{notification:{close(){},data:seen[0].data}})
  assert.equal(JSON.stringify(clicks.at(-1)),JSON.stringify({type:'open-notice',kind:'miss',questionId:null}))

  // Existing timer notification and click behaviour must not regress.
  seen.length=0; clicks.length=0; clients=[]
  await fire('push',{data:{json:()=>({type:'timer',id:'a',kind:'focus'})}})
  assert.equal(seen.length,1)
  assert.match(seen[0].title,/专注完成/)
  await fire('notificationclick',{notification:{close(){}}})
  assert.deepEqual(clicks,[base+'#/daily/focus'])
})
