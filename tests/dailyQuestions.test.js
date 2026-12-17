import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {beijingDay,localQuestions,cloudQuestions} from '../src/lib/questions.js'
import {partnerLabel,periodView} from '../src/lib/profile.js'
import bank from '../src/data/dailyQuestions.json' with {type:'json'}

test('midnight in Shanghai and distinct answers after a full cycle',async()=>{
  assert.equal(beijingDay(Date.parse('2026-12-31T15:59:59Z')),'2026-12-31')
  assert.equal(beijingDay(Date.parse('2026-12-31T16:00:00Z')),'2027-01-01')
  const sql=await readFile('supabase/migrations/002_daily_and_profiles.sql','utf8')
  assert.deepEqual(JSON.parse(sql.split('$bank$')[1]),bank)
  assert.equal(new Set(bank).size,120)
  const initial=localQuestions(null,'2026-01-01')
  initial.questions[0].answers.me={text:'hello',updatedAt:'2026-01-01T01:00:00Z'}
  const after=localQuestions(initial,'2026-05-01')
  assert.equal(after.questions.length,121)
  assert.equal(after.questions[0].question,after.questions[120].question)
  assert.equal(after.questions[0].answers.me.text,'hello')
  assert.equal(after.questions[120].answers.me,null)
})
test('old answers do not leak into the first question, users see opposite perspectives',()=>{
  const rows={daily_questions:[{day_no:1,published_on:'2026-01-01',prompt:'test'}],qa_answers:[
    {id:'1',user_id:'a',payload:{text:'earlier'}},{id:'20260101',user_id:'b',payload:{text:'new'}}]}
  const {archive,questions}=cloudQuestions(rows,'a')
  assert.equal(archive.length,1)
  assert.equal(archive[0].answers.me.text,'earlier')
  assert.equal(questions[0].answers.me,null)
  assert.equal(questions[0].answers.partner.text,'new')
  assert.equal(cloudQuestions(rows,'b').questions[0].answers.me.text,'new')
})
test('viewer gender determines labels, data owner and editability',()=>{
  const data={period:{id:1},partnerPeriod:{id:2}}
  assert.equal(partnerLabel('male'),'她')
  assert.equal(partnerLabel('female'),'他')
  assert.equal(partnerLabel(null),'对方')
  assert.equal(periodView(data,'male').period.id,2)
  assert.equal(periodView(data,'female').period.id,1)
  assert.equal(periodView(data,'female').editable,true)
  assert.equal(periodView(data,'male').editable,false)
  assert.equal(periodView(data,'male',{user_id:'b',gender:'male'}).editable,false)
  assert.equal(periodView(data,'male',{user_id:'b',gender:null}).editable,false)
  const shared=periodView(data,'male',{user_id:'b',gender:'female'})
  assert.equal(shared.editable,true)
  assert.equal(shared.period,data.partnerPeriod)
  assert.equal(shared.key,'partnerPeriod')
  assert.equal(periodView({period:data.period},'male').period,data.period)
  assert.equal(periodView(data,null).editable,false)
})
