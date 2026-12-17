import test from 'node:test'
import assert from 'node:assert/strict'
import { careFor, changePeriod, periodDayType, periodSummary } from '../src/lib/cycle.js'

const current={id:'first',start:'2028-02-27',end:null}
const period={records:[current],cycleDays:28,durationDays:7}
const today='2028-04-02'
test('seven inclusive days cross a leap day, late days never wrap and future starts are ignored',()=>{
  assert.equal(periodSummary(period,'2028-02-26').day,0)
  assert.equal(periodSummary(period,'2028-03-04').active,true)
  assert.equal(periodSummary(period,'2028-03-05').active,false)
  assert.equal(periodDayType(period,'2028-02-29',today),'predicted')
  assert.equal(periodSummary(period,'2028-03-26').until,0)
  assert.equal(periodSummary(period,today).until,-7)
  assert.equal(periodSummary(period,today).phase,-1)
  assert.equal(periodDayType(period,'2028-04-23',today),'')
  assert.equal(period.records[0].end,null)
})
test('estimates remain correctable, real dates win and edits cannot overlap',()=>{
  const start={action:'start',id:'second',start:'2028-03-26'}
  const next=changePeriod(period,start,today).period
  assert.equal(next.records[0].estimated,true)
  assert.equal(next.records[0].end,'2028-03-04')
  assert.equal(next.records[1].end,null)
  const edit={...current,action:'edit',end:'2028-02-29'}
  const corrected=changePeriod(next,edit,today).period
  assert.equal(periodDayType(corrected,'2028-02-29',today),'recorded')
  assert.equal(periodSummary(corrected,'2028-03-01').active,false)
  assert.ok(changePeriod(next,{...edit,end:'2028-03-26'},today).error)
  assert.ok(changePeriod(next,{...start,start:'2028-04-03'},today).error)
  assert.ok(changePeriod(next,{...start,start:'2028-03-30'},today).error)
  assert.ok(changePeriod(next,{...edit,end:null},today).error)
  assert.equal(changePeriod(period,{id:current.id,action:'remove'},today).period.lastStart,null)
})
test('history, manual override, uncertain dates, and care in both views',()=>{
  const history={...period,records:['2027-12-01','2027-12-31','2028-01-30','2028-02-27'].map(start=>({start}))}
  assert.equal(periodSummary(history,today).length,30)
  assert.equal(periodSummary({...history,manual:true},today).length,28)
  assert.equal(periodSummary({...history,records:history.records.slice(1)},today).automatic,false)
  for(const [date,i] of [['2028-02-27',0],['2028-03-05',1],['2028-03-12',2],['2028-03-23',3]]){
    const s=periodSummary(history,date)
    assert.equal(s.phase,i)
    assert.ok(careFor(s,{},true).advice)
    assert.notEqual(careFor(s,{},true).advice,careFor(s,{},false).advice)
    assert.match(careFor(s,{sleep:'没睡好'},true).advice,/没睡好/)
  }
  history.records[1].start='2027-12-15'
  assert.equal(periodSummary(history,'2028-03-12').phase,-1)
})
