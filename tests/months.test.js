import test from 'node:test'
import assert from 'node:assert/strict'
import {createDb,rpc,alice,bob,eve} from './cloud-db.js'
import {SupabaseAdapter} from '../src/adapters/SupabaseAdapter.js'
test('month sync keeps the same rows as a full read, including deletes, edits and private settings',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  const call=(user,method,args)=>rpc(db,user,method,args)
  const invite=await call(alice,'manage_space',{action:'create',nick:'A',since_day:'2024-01-01'})
  await call(bob,'manage_space',{action:'join',nick:'B',invite})
  const adapter=new SupabaseAdapter(null,alice)
  adapter.rpc=(name,args)=>call(alice,name,args)
  const write=(user,...changes)=>call(user,'space_commit',{changes})
  const wish={table:'wishes',id:'xyz',payload:{text:'开花'}}
  await write(alice,...Array.from({length:400},(_,i)=>({table:'notifications',id:'note'+i,payload:{kind:'miss'}})))
  let state=await adapter.read()
  assert.ok(adapter.months)
  assert.equal(await adapter.read(state.space.revision),null)
  await write(bob,wish,{table:'user_settings',id:'secret',payload:{text:'private'}})
  state=await adapter.read(state.space.revision)
  assert.equal(state.rows.user_settings.length,0)
  assert.equal(state.rows.wishes.length,1)
  const rev=state.space.revision
  await write(bob,{...wish,version:state.rows.wishes[0].version,payload:{text:'散步'}})
  const tags=Object.fromEntries([...adapter.months.keys()].map(k=>[k,true]))
  const result=await call(alice,'space_months',{known:rev,tags})
  assert.equal(result.parts.notifications[0][1],null)
  assert.equal(result.parts.wishes[0][1][0].payload.text,'散步')
  state=await adapter.read(rev)
  assert.deepEqual(state.rows,(await call(alice,'space_snapshot')).rows)
  await write(bob,{...wish,version:state.rows.wishes[0].version,op:'delete'})
  state=await adapter.read(state.space.revision)
  assert.equal(state.rows.wishes.length,0)
  assert.deepEqual(await call(eve,'space_months',{known:null,tags}),{unbound:true})
  adapter.rpc=(name,args)=>{if(name==='space_months')throw Object.assign(Error(),{code:'PGRST202'});return call(alice,name,args)}
  assert.deepEqual((await adapter.read(state.space.revision)).rows,state.rows)
  assert.equal(adapter.legacy,true)
})
