import test from 'node:test'
import assert from 'node:assert/strict'
import { sleepEntry, sleepLength, sleepState, intervalMinutes, nightOf } from '../src/lib/sleep.js'
import { createDb, rpc, alice, bob, eve } from './cloud-db.js'

const day='2026-12-31'
const am=t=>new Date('2027-01-01T'+t)
const pm=t=>new Date(day+'T'+t)
const row=(bed,wake)=>sleepEntry(day,bed,wake,am('17:00')).row

test('Late bedtimes and partial records stay with one night across New Year',()=>{
  assert.equal(nightOf(am('01:00')),day)
  assert.equal(intervalMinutes(row('01:00','09:00')),480)
  assert.equal(sleepLength(intervalMinutes(row('23:46','07:32'))),'7小时46分钟')
  assert.equal(intervalMinutes(row('','09:00')),null)
  assert.equal(intervalMinutes(row('23:00','')),null)
  for(const pair of [['',''],['00:05','00:05'],['03:45','03:20'],['23:00','09:01'],['25:40','']]){
    assert.ok(sleepEntry(day,...pair,am('09:00')).error)
  }
})
test('Missing punches do not imply rest and a stale night stops suppressing plans',()=>{
  assert.equal(sleepState({},am('07:00')).plan,'')
  assert.equal(sleepState({},am('01:30')).action,'bed')
  assert.equal(sleepState({[day]:row('01:00','')},am('01:02')).action,null)
  assert.equal(sleepState({[day]:row('01:00','')},am('09:00')).action,'wake')
  assert.equal(sleepState({},am('09:00')).action,'wake')
  const log={[day]:row('23:46','')}
  assert.equal(sleepState(log,pm('23:50')).action,null)
  assert.equal(sleepState(log,am('07:00')).plan,'还没起床')
  assert.equal(sleepState(log,am('14:00')).asleep,false)
  assert.equal(sleepState(log,am('14:00')).plan,'未记起床')
  assert.equal(sleepState(log,am('22:00')).action,'bed')
  log[day]=row('23:46','07:32')
  assert.equal(sleepState(log,am('08:00')).plan,'')
  assert.equal(sleepState(log,am('08:00')).action,null)
  assert.equal(sleepState(log,am('19:00')).actionNight,'2027-01-01')
})
test('Nightly rows are readable by the couple and writable only by their author',async t=>{
  const db=await createDb()
  t.after(()=>db.close())
  const manage=(user,action,invite)=>rpc(db,user,'manage_space',{action,nick:'A',since_day:'2024-01-01',invite})
  await manage(bob,'join',await manage(alice,'create'))
  await manage(eve,'create')
  const write=(user,change)=>rpc(db,user,'space_commit',{changes:[change]})
  const change={table:'study_days',id:'sleep/'+day,payload:row('23:46','')}
  await write(alice,change)
  const read=async user=>(await rpc(db,user,'space_snapshot')).rows.study_days
  const other=(await read(bob))[0]
  assert.deepEqual(other.payload,change.payload)
  assert.deepEqual(await read(eve),[])
  await assert.rejects(write(bob,{...change,...other,op:'delete'}),/STALE_OR_FORBIDDEN/)
  await assert.rejects(write(bob,{...change,...other,payload:row('22:00','06:30')}),/STALE_OR_FORBIDDEN/)
  await write(alice,{...change,...other,payload:row('23:46','07:32')})
  await assert.rejects(write(alice,{...change,...other,op:'delete'}),/STALE_OR_FORBIDDEN/)
})

test('a second bedtime stays on the first night',()=>{
  const first=row('22:00','02:00')
  const state=sleepState({[day]:first},am('02:05'))
  assert.equal(state.again,true)
  assert.equal(state.action,'bed')
  assert.equal(state.actionNight,day)
})
