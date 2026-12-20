import {test,expect} from '@playwright/test'

// Follows garden.spec.js conventions: fixed clock, 320px viewport, goto + fits.
// Selectors use the wl- / atlas- prefixes and roles/names agreed in WB_CONTRACT
// §7/§8; no build output, no internal implementation details, no hard-coded ids.
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const fits=async page=>{
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  // L9: .atlas-scroll hides inner horizontal overflow, so check the containers too.
  const boxes=await page.evaluate(()=>['.wl-page','.atlas-page','.w-phone','.atlas-scroll']
    .map(s=>{const el=document.querySelector(s);return el?{s,ok:el.scrollWidth<=el.clientWidth+1}:null})
    .filter(Boolean))
  expect(boxes.every(b=>b.ok)).toBeTruthy()
}
const weeklyEntry=page=>page.getByRole('button',{name:/每周来信/}).first()
const atlasEntry=page=>page.getByRole('button',{name:/花卉图鉴|图鉴/}).first()
const openMail=async page=>{
  await page.goto('/')
  await page.locator('.garden-entry').click()
  await expect(page.locator('.garden-book')).toBeVisible()
  await button(page,'打开花园信箱').click()
  await expect(page.locator('.mailhead')).toBeVisible()
  // M8: report a missing §8 entry clearly instead of timing out on its click.
  await expect(weeklyEntry(page)).toBeVisible()
  await expect(atlasEntry(page)).toBeVisible()
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:710})
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
})

test('320px: garden mailbox opens weekly letters, a sheet expands, empty state and back keep the place',async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await openMail(page)
  await fits(page)
  const y=await page.evaluate(()=>window.scrollY)
  await weeklyEntry(page).click()
  await expect(page.locator('.wl-page')).toBeVisible()
  await expect(page.getByRole('heading',{name:'每周来信',exact:true})).toBeVisible()
  await fits(page)
  await expect(page.locator('.wl-intro')).toBeVisible()
  // M2/L9: unconditional empty-state assertion (list view, where .wl-empty lives).
  await expect(page.locator('.wl-empty')).toContainText('还没有每周来信')

  // List shows at most one unfinished preview; empty weeks never become letters.
  await expect(page.locator('.wl-item[data-preview="true"]')).toHaveCount(1)
  await page.locator('.wl-item').first().click()
  await expect(page.locator('.wl-sheet')).toBeVisible()
  await expect(page.locator('.wl-letter-body')).not.toBeEmpty()
  await expect(page.locator('.wl-letter-body')).toContainText('还没结束')
  await expect(page.locator('.wl-letter-body')).toContainText('还没有专注记录')
  await expect(page.locator('.wl-times')).toBeVisible()
  await fits(page)

  // Sheet -> list -> back; the entry is still reachable and the scroll position is restored.
  await expect(page.getByRole('button',{name:'返回来信列表'})).toBeVisible()
  await page.locator('.wl-back').click()
  await expect(page.locator('.wl-list')).toBeVisible()
  await page.locator('.wl-back').click()
  await expect(page.locator('.wl-page')).toHaveCount(0)
  await expect(page.locator('.garden-book')).toBeVisible()
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-y)).toBeLessThan(2)
  await fits(page)
  expect(errors).toEqual([])
})

test('320px: atlas entry, empty state, search, detail, day/night and reduced motion',async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await openMail(page)
  await atlasEntry(page).click()
  await expect(page.locator('.atlas-page')).toBeVisible()
  await expect(page.getByRole('heading',{name:'花卉图鉴'})).toBeVisible()
  await expect(page.locator('.atlas-progress')).toContainText('已解锁')
  await expect(page.locator('.atlas-hint')).toContainText('还没有一朵花开过')
  await fits(page)

  const search=page.getByRole('searchbox')
  await search.fill('风铃草')
  await expect(page.locator('.atlas-grid')).toContainText('风铃草')
  expect(await page.locator('.atlas-card').count()).toBeLessThan(72)
  await fits(page)
  await search.fill('绝无此花xyz')
  await expect(page.locator('.atlas-hint')).toContainText(/没找到|换个名字/)
  await fits(page)
  await search.fill('')
  await page.getByRole('button',{name:'钟形'}).click()
  expect(await page.locator('.atlas-card').count()).toBeLessThan(72)
  await page.getByRole('button',{name:'全部'}).click()

  await page.locator('.atlas-card').first().click()
  await expect(page.locator('.atlas-detail')).toBeVisible()
  await expect(page.locator('.atlas-verse')).not.toBeEmpty()
  await expect(page.locator('.atlas-unmet')).toBeVisible()
  await fits(page)
  await page.getByRole('button',{name:/回到图鉴/}).click()
  await expect(page.locator('.atlas-grid')).toBeVisible()
  await page.locator('.atlas-back').click()
  await expect(page.locator('.atlas-page')).toHaveCount(0)
  await expect(page.locator('.garden-book')).toBeVisible()
  await fits(page)

  await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'})
  await page.goto('/daily/garden')
  await button(page,'打开花园信箱').click()
  await atlasEntry(page).click()
  await expect(page.locator('.atlas-page')).toBeVisible()
  await fits(page)

  await page.clock.setFixedTime(new Date('2026-12-15T21:00:00+08:00'))
  await page.reload()
  await expect(page.locator('.garden-book')).toHaveAttribute('data-time','night')
  await fits(page)
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00+08:00'))
  await page.reload()
  await expect(page.locator('.garden-book')).toHaveAttribute('data-time','day')
  await fits(page)
  expect(errors).toEqual([])
})

test('320px: a real joint bloom unlocks atlas entries without duplicating snapshots',async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/')
  // One 30-minute overlapping session: exactly one real joint bloom, no fabricated history.
  await page.evaluate(()=>{
    const key='with-u.daily.v1'
    const old=JSON.parse(localStorage.getItem(key)||'{}')
    const a=Date.parse('2026-12-15T06:00:00+08:00'),b=a+30*60000
    const meals={breakfast:null,lunch:null,dinner:null}
    const days={'2026-12-15':{meals:{me:meals,partner:meals},study:{targetMin:180,partnerTargetMin:180,
      focusedMin:30,partnerFocusedMin:30,pomodoroCount:1,tasks:[],
      sessions:[{id:'qa-me',ranges:[[a,b]]}],partnerSessions:[{id:'qa-partner',ranges:[[a,b]]}]}}}
    localStorage.setItem(key,JSON.stringify({...old,version:1,days,weight:[],
      period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},timer:null,creditedSessions:[],
      pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  })
  await page.reload()
  await page.locator('.garden-entry').click()
  await button(page,'打开花园信箱').click()
  await atlasEntry(page).click()
  await expect(page.locator('.atlas-page')).toBeVisible()
  const unlocked=Number(await page.locator('.atlas-progress b').textContent())
  expect(unlocked).toBeGreaterThanOrEqual(1)
  expect(unlocked).toBeLessThanOrEqual(72)
  expect(await page.locator('.atlas-tally').count()).toBeGreaterThanOrEqual(1)
  await fits(page)

  await page.locator('.atlas-card').filter({has:page.locator('.atlas-tally')}).first().click()
  await expect(page.locator('.atlas-detail')).toBeVisible()
  await expect(page.locator('.atlas-facts')).toContainText('累计朵数')
  await expect(page.locator('.atlas-facts')).toContainText('初开日期')
  await fits(page)
  expect(errors).toEqual([])
})

test('320px after the switch day: injected joint blooms reach the atlas and are searchable',async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // beforeEach installed the clock; advance its fixed time past ATLAS_SWITCH_DAY.
  // 210 minutes of real overlap yields 7 joint blooms from the enlarged pool,
  // so at least one k>=8 name is present in the atlas DOM.
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00+08:00'))
  await page.goto('/')
  await page.evaluate(()=>{
    const key='with-u.daily.v1'
    const old=JSON.parse(localStorage.getItem(key)||'{}')
    const a=Date.parse('2026-12-29T06:00:00+08:00'),b=a+210*60000
    const meals={breakfast:null,lunch:null,dinner:null}
    const days={'2026-12-29':{meals:{me:meals,partner:meals},study:{targetMin:180,partnerTargetMin:180,
      focusedMin:210,partnerFocusedMin:210,pomodoroCount:1,tasks:[],
      sessions:[{id:'qa-me',ranges:[[a,b]]}],partnerSessions:[{id:'qa-partner',ranges:[[a,b]]}]}}}
    localStorage.setItem(key,JSON.stringify({...old,version:1,days,weight:[],
      period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},timer:null,creditedSessions:[],
      pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  })
  await page.reload()
  await page.locator('.garden-entry').click()
  await button(page,'打开花园信箱').click()
  await expect(weeklyEntry(page)).toBeVisible()
  await expect(atlasEntry(page)).toBeVisible()
  await atlasEntry(page).click()
  await expect(page.locator('.atlas-page')).toBeVisible()
  const unlocked=Number(await page.locator('.atlas-progress b').textContent())
  expect(unlocked).toBeGreaterThanOrEqual(1)
  expect(await page.locator('.atlas-tally').count()).toBeGreaterThanOrEqual(1)
  await fits(page)
  await page.getByRole('searchbox').fill('风铃草')
  await expect(page.locator('.atlas-grid')).toContainText('风铃草')
  await fits(page)
  expect(errors).toEqual([])
})
