import test from 'node:test'
import assert from 'node:assert/strict'
import {meadowLayout} from '../src/components/gardenLayout.js'
import {field} from '../src/components/gardenArt.js'

test('hill positions survive new arrivals, snapshots and a replay of the same records',()=>{
  const records=Array.from({length:1850},(_,i)=>Object.freeze({k:i%72}))
  const layout=meadowLayout(records)
  const counts=Array(72).fill(0)
  assert.equal(layout.length,records.length)
  for(const [i,p] of layout.entries()){
    assert.equal(p.k,records[i].k)
    assert.equal(p.pos,counts[p.k]++)
    assert.ok(p.x>0&&p.x<400&&p.y>50&&p.y<260)
    if(p.k<2)assert.equal(p.x<200,p.k===0)
    if(!p.pos)assert.equal(p.distant,false)
  }
  for(const n of [0,1,12,114,266,299,1147,1414,1801]){
    assert.deepEqual(meadowLayout(records.slice(0,n)),layout.slice(0,n))
  }
  assert.ok(layout.slice(300).every(p=>p.distant))
  assert.ok(layout.some(p=>p.distant&&p.y<78))
  for(const right of [false,true]){
    const shoulder=layout.filter(p=>!p.distant&&(p.x>200)===right && p.y>164&&p.y<204)
    assert.ok(shoulder.length>=7)
  }
})

test('a long solo streak spreads over its own bank and leaves full-size targets for late discoveries',()=>{
  for(const k of [0,1]){
    const records=Array.from({length:360},()=>({k}))
    records.push({k:1-k},{k:71})
    const layout=meadowLayout(records)
    const roses=layout.filter(p=>p.k===k&&!p.distant)
    assert.ok(roses.every(p=>k===0?p.x<170:p.x>230))
    for(const y of [90,130,170,210])assert.ok(roses.filter(p=>p.y>=y&&p.y<y+40).length>=10)
    assert.ok(layout.slice(-2).every(p=>!p.distant))
    const html=field({seed:41,records},'hill',true)
    assert.equal(html.match(/data-pos="/g).length,records.length)
    assert.equal(html.match(/data-kind="/g).length,3)
    assert.doesNotMatch(html,/undefined|NaN/)
  }
})
