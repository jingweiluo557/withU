// Production build, two isolated Chrome profiles, PGlite with the actual migration.
// Auth sessions, the Storage HTTP responses and transport are simulated locally.
import test from 'node:test'
import assert from 'node:assert/strict'
import { build, preview } from 'vite'
import { chromium, expect } from '@playwright/test'
import { alice, bob, createDb, rpc } from './cloud-db.js'
import { mkdir } from 'node:fs/promises'

test('Cloud build in /withU/ with two separate accounts', {timeout:160000}, async t=>{
  process.env.VITE_PAGES_BASE='/withU/'
  process.env.VITE_SUPABASE_URL='https://withutest.supabase.co'
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture'
  const outDir='outputs/cloud-build'
  await mkdir('outputs/with-u',{recursive:true})
  await build({logLevel:'error',build:{outDir}})
  const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:4181,strictPort:true}})
  t.after(()=>server.httpServer.close())
  const db=await createDb()
  t.after(()=>db.close())
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const root='http://127.0.0.1:4181/withU/'
  const errors=[]
  let pic
  async function open(user) {
    const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Shanghai'})
    const page=await context.newPage()
    page.setDefaultTimeout(14000)
    page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
    await context.routeWebSocket('wss://withutest.supabase.co/**',()=>{})
    await page.route('https://withutest.supabase.co/**', async route=>{
      const req=route.request()
      const path=new URL(req.url()).pathname
      if(path.startsWith('/storage/v1/object/sign/') && req.method()==='GET') return route.fulfill({contentType:'image/png',body:pic})
      if(path.startsWith('/storage/v1/object/sign/'))return route.fulfill({json:{signedURL:'/object/sign/withu/test.png?token=fixture'}})
      if(path.startsWith('/storage/v1/object/'))return route.fulfill({json:{Key:path,Id:'test'}})
      if(!path.includes('/rpc/')) return route.fulfill({status:401,json:{error:'unexpected'}})
      try{
        const data=await rpc(db,user,path.split('/').pop(),req.postDataJSON())
        await route.fulfill({contentType:'application/json',body:JSON.stringify(data??null)})
      }catch(e){console.error('RPC',e.message);await route.fulfill({status:400,json:{message:e.message}})}
    })
    if(user) await page.addInitScript(uid=>{
      const token= btoa(JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+3600}))
      const session={access_token:'e30.'+token+'.YQ',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:uid,app_metadata:{provider:'github'}}}
      localStorage.setItem('sb-withutest-auth-token',JSON.stringify(session))
    },user)
    await page.addInitScript(()=>{
      const old=window.setInterval
      window.setInterval=(fn,dt,...args)=>old(fn,dt===10000?1250:dt,...args)
    })
    await page.goto(root)
    return page
  }
  const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
  const snap=(p,name)=>p.screenshot({path:'outputs/with-u/cloud-'+name+'.png',animations:'disabled'})
  const guest=await open()
  await expect(guest.getByText('使用 GitHub 登录')).toBeVisible()
  await snap(guest,'login')
  pic=await guest.screenshot({clip:{x:10,y:10,width:25,height:25}})
  const photo={name:'a.png',mimeType:'image/png',buffer:pic}
  await guest.close()
  const a=await open(alice), b=await open(bob)
  await click(a,'创建空间')
  await a.getByLabel('我的昵称').fill('小桃')
  await click(a,'创建并生成邀请码')
  const code=await a.locator('.invitation').innerText()
  await snap(a,'invite')
  await click(b,'输入邀请码加入')
  await b.getByLabel('我的昵称').fill('阿白')
  await b.getByLabel('12 位邀请码').fill(code)
  await click(b,'加入空间')
  await expect(b.locator('.person-name').last()).toHaveText('小桃')
  await expect(a.locator('.person-name').last()).toHaveText('阿白',{timeout:13000})
  await snap(a,'home')
  const go=(p,url)=>p.goto(root+'#/'+url)
  await go(a,'qa/30');await go(b,'qa/30')
  await click(a,'写下答案')
  await a.getByLabel('我的答案').fill('双人同步测试')
  await click(a,'保存答案')
  await expect(b.locator('.qa-partner-answer')).toContainText('双人同步测试',{timeout:13000})
  await go(a,'diary');await go(b,'diary/list')
  await click(a,'写日记');await click(a,'选择开心')
  await a.getByLabel('日记内容').fill('今天也要早点休息')
  await click(a,'收藏这份心情')
  await expect(b.locator('.diary-card')).toContainText('今天也要早点休息',{timeout:13000})
  await expect.poll(async()=>(await rpc(db,alice,'space_snapshot')).rows.diary_reads.length).toBe(1)
  await b.locator('.entry-actions button').first().click()
  await b.getByLabel('评论内容').fill('晚安')
  await click(b,'保存评论')
  await expect(b.locator('.comment')).toContainText('晚安')
  await b.keyboard.press('Escape')
  await go(a,'daily');await go(b,'daily')
  await click(a,'开始我的训练');await click(a,'开始计时')
  await expect(a.getByLabel('我的训练计时')).toBeVisible()
  await a.reload()
  await expect(a.getByLabel('我的训练计时')).toBeVisible()
  await expect(b.getByLabel('他的训练计时')).toBeVisible({timeout:13000})
  await expect(b.getByLabel('结束他的训练')).toHaveCount(0)
  await click(a,'结束我的训练')
  await expect(a.locator('.ft-person-status').first()).toContainText('今日已练')
  await a.locator('.dr-meal-cell').first().click()
  await a.getByLabel('上传三餐图片').setInputFiles(photo)
  await expect(a.locator('.dr-meal-cell img')).toHaveCount(1).catch(async err=>{
    console.log('meal error',await a.locator('.toast').textContent(),(await rpc(db,alice,'space_snapshot')).rows.meal_records)
    throw err
  })
  await expect(b.locator('.dr-meal-cell img')).toHaveCount(1,{timeout:13000})
  await b.reload()
  await expect(b.locator('.dr-meal-cell img')).toBeVisible()
  assert.equal(await b.locator('.dr-meal-cell img').evaluate(el=>el.naturalWidth),25)
  assert.equal(await b.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('with-u.')).length),0)
  await click(a,'记录体重')
  await expect(a.getByLabel('他的体重（kg）')).toHaveCount(0)
  await a.getByLabel('我的体重（kg）').fill('56.75')
  await click(a,'保存今日体重')
  await expect(b.locator('.dr-weight-card')).toContainText('56.75',{timeout:10000})
  await go(a,'daily/focus')
  await click(a,'换背景')
  await a.getByLabel('上传番茄钟背景').setInputFiles(photo)
  await expect(a.locator('.dr-focus-page')).toHaveClass(/dr-bg-custom/)
  await click(a,'开始专注')
  await expect(a.getByText('暂停一下',{exact:true})).toBeVisible()
  await a.reload()
  await expect(a.getByText('暂停一下',{exact:true})).toBeVisible()
  await go(a,'album');await go(b,'album')
  await a.getByLabel('上传照片').setInputFiles(photo)
  await expect(b.locator('.cloud-photos img')).toBeVisible({timeout:10000})
  await expect(b.getByLabel('删除照片')).toHaveCount(0)
  await go(a,'us');await click(a,'我的资料')
  await a.getByLabel('我的昵称').fill('桃桃')
  await click(a,'保存资料')
  await expect(a.locator('.us-card')).toContainText('桃桃')
  await snap(a,'settings')
  assert.deepEqual(errors,[])
  const snapA=await rpc(db,alice,'space_snapshot')
  assert.equal(snapA.rows.fitness_records.length,1)
  assert.equal(snapA.rows.fitness_active.length,0)
  assert.equal(snapA.rows.diary_reads.length,1)
  assert.match(snapA.rows.meal_records[0].payload.path,/\/meal\//)
})
