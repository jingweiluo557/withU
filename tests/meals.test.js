import test from 'node:test'
import assert from 'node:assert/strict'
import { changesFor, project } from '../src/adapters/model.js'
import { changeDay, getDay, restoreDaily } from '../src/lib/daily.js'
import { editMeals, extrasFor, planText, reviewFor, reviewLine } from '../src/lib/meals.js'
import { alice, bob, createDb, rpc } from './cloud-db.js'

const date = '2026-12-15'
const edit = (data, change) => changeDay(data, date, day => ({ ...day, meals: editMeals(day.meals, change) }))

test('legacy photos, meals, plans, extras and label-only feedback survive a local reload', () => {
  const old = restoreDaily(null)
  const photo = getDay(old, date).meals.me.breakfast
  let data = edit(old, {kind:'plan', text:'多吃蔬菜'})
  data = edit(data, {kind:'extra', value:{path:photo, text:''}})
  data = edit(data, {kind:'review', target:'me', rating:'good', comment:'  '})
  const {meals} = getDay(restoreDaily(JSON.stringify(data)), date)
  assert.equal(planText(meals, 'me'), '多吃蔬菜')
  assert.equal(meals.me.breakfast, photo)
  assert.equal(extrasFor(meals, 'me')[0].path, photo)
  assert.equal(reviewLine(reviewFor(meals,'me','me')), '还不错')
  assert.equal(reviewFor(meals,'partner','me'), undefined)
})

test('meal rows keep both plans, four independent reviews and concurrent snacks across perspectives', async t => {
  const db = await createDb()
  t.after(() => db.close())
  const invite = await rpc(db, alice, 'manage_space', {action:'create', nick:'Alice', since_day:'2026-01-01'})
  await rpc(db, bob, 'manage_space', {action:'join', nick:'Bob', invite})
  const read = async uid => project(await rpc(db,uid,'space_snapshot'),uid)
  const write = (uid, changes) => rpc(db,uid,'space_commit',{changes})
  const change = (model,...edits) => changesFor(model,'daily',edits.reduce(edit,model.daily))
  const record = model => getDay(model.daily,date).meals
  await write(alice, [{table:'meal_records',id:date+'/lunch',payload:{text:'以前的午餐'}}])
  const a = await read(alice), b = await read(bob)
  const first = change(a, {kind:'plan',text:'主食'},
    {kind:'extra',value:{text:'饼干'}},
    {kind:'review',target:'me',rating:'healthy',comment:''},
    {kind:'review',target:'partner',rating:'good',comment:'多喝水'})
  const second = change(b, {kind:'plan',text:'蔬菜'},
    {kind:'review',target:'me',rating:'glutton',comment:''},
    {kind:'review',target:'partner',rating:'snacky',comment:'一起吃'})
  await write(alice, first)
  await write(bob, second)
  await write(alice, change(a, {kind:'extra',value:{text:'拿铁'}}))
  const current = await read(bob)
  const meals = record(current)
  assert.equal(meals.partner.lunch.text,'以前的午餐')
  assert.equal(planText(meals,'me'),'蔬菜')
  assert.equal(planText(meals,'partner'),'主食')
  assert.deepEqual(extrasFor(meals,'partner').map(r=>r.text),['饼干','拿铁'])
  assert.equal(reviewLine(reviewFor(meals,'me','me')),'大馋鬼')
  assert.equal(reviewLine(reviewFor(meals,'me','partner')),'多喝水')
  assert.equal(reviewLine(reviewFor(meals,'partner','me')),'一起吃')
  assert.equal(reviewLine(reviewFor(meals,'partner','partner')),'很健康')
  assert.deepEqual(changesFor(current,'daily',current.daily),[])
  const row = current.rows.meal_records.find(r=>r.user_id===alice && r.id===date+'/review/'+bob)
  await assert.rejects(write(bob,[{...row,table:'meal_records',op:'delete'}]),/STALE_OR_FORBIDDEN/)
  const stale = change(current, {kind:'review',target:'partner',rating:'awesome',comment:''})
  await write(bob, change(current, {kind:'review',target:'partner',rating:'good',comment:''},
    {kind:'review',target:'me',rating:null}, {kind:'plan',text:''}))
  await assert.rejects(write(bob, stale), /STALE_OR_FORBIDDEN/)
  const updated = await read(alice)
  assert.equal(record(updated).reviews.length,3)
  assert.equal(reviewLine(reviewFor(record(updated),'me','partner')),'还不错')
  assert.equal(planText(record(updated),'me'),'主食')
  assert.equal(planText(record(updated),'partner'),'')
  const [one,two] = extrasFor(record(updated),'me')
  await write(alice, change(updated, {kind:'extra', id:one.id, value:null},
    {kind:'extra', id:two.id, value:{path:null,text:'咖啡'}}))
  const [last] = extrasFor(record(await read(bob)),'partner')
  assert.equal(last.text,'咖啡')
  assert.equal(last.createdAt,two.createdAt)
})
