import {test,expect} from '@playwright/test'

const click=(p,name)=>p.getByRole('button',{name,exact:true}).first().click()
const snap=(page,k)=>page.screenshot({path:'outputs/book-'+k+'.png',animations:'disabled'})
test.beforeEach(async({page})=>{
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
})
test('shared notebook, both perspectives and discovery actions',async({page:p})=>{
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('/')
  await p.locator('.wu-open').click()
  await expect(p.locator('.wu-spread')).toContainText('任务')
  await snap(p,'day')
  await click(p,'回忆月历')
  await expect(p.locator('.wu-month')).toBeVisible()
  await snap(p,'month')
  await click(p,'2026-12-14')
  await p.locator('.wu-spread button').nth(2).click()
  await expect(p).toHaveURL(/daily\/study$/)
  await expect(p.locator('.task-date')).toContainText(/2026\s*\.\s*12\s*\.\s*14/)
  await p.goto('/discover')
  await snap(p,'discovery')
  await p.locator('.wu-wide').click()
  await click(p,'想一起')
  await expect(p.locator('.wu-card')).toContainText('电台')
  await snap(p,'card')
  await click(p,'关闭弹窗')
  await p.setViewportSize({width:320,height:620})
  for(const name of ['此刻的我们','那一天','一起有空','吃点什么','小心愿','纪念日','彼此的信','时光年册']){
    await p.locator('.wu-picks button').filter({hasText:name}).click()
    await expect(p.getByRole('dialog')).toBeVisible()
    if(name==='一起有空'){await click(p,'分享我的时间');await expect(p.locator('.wu-paper')).toContainText('19:00')}
    if(name==='纪念日'){await p.getByLabel('纪念日名称').fill('第一次见面');await p.getByLabel('纪念日期').fill('2026-12-18');await click(p,'添加纪念日');await expect(p.getByRole('dialog')).toContainText('还有 3 天')}
    if(name==='小心愿'){await p.getByLabel('新的心愿').fill('看海');await click(p,'添加心愿');await expect(p.locator('.wish-list')).toContainText('看海')}
    if(name==='此刻的我们'){
      await p.locator('input[type=file]').first().setInputFiles({name:'moment.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')})
      await expect(p.locator('.wu-pair img')).toBeVisible()
    }
    expect(await p.getByRole('dialog').evaluate(el=>el.scrollWidth-el.clientWidth),name).toBeLessThan(3)
    await click(p,'关闭弹窗')
  }
  expect(errors).toEqual([])
})
test('template, short workout discard, pause, and sleep validation',async({page:p})=>{
  await p.goto('/daily/study')
  await click(p,'添加今日任务')
  await p.getByLabel('想认真做的一件事').fill('数学')
  await p.getByText('存为常用任务',{exact:false}).click()
  await click(p,'关闭弹窗')
  await click(p,'添加今日任务')
  await p.getByText('我的常用任务',{exact:false}).click()
  await p.getByText('数学 · 30 分钟').click()
  await expect(p.getByLabel('想认真做的一件事')).toHaveValue('数学')
  await p.goto('/daily/fitness')
  await click(p,'开始我的训练');await click(p,'胸');await click(p,'开始计时')
  await p.clock.fastForward(33000)
  await click(p,'结束我的训练');await click(p,'放弃这次训练')
  await expect(p.getByLabel('我的训练计时')).toHaveCount(0)
  await p.goto('/')
  await p.locator('[data-owner=me] .sleep-stamp').click()
  await p.locator('.sleep-date input').fill('2026-12-12');await click(p,'补记我的时间')
  await p.locator('input[type=time]').first().fill('22:30')
  await p.locator('input[type=time]').last().fill('22:20')
  await click(p,'保存')
  await expect(p.getByRole('alert')).toContainText('23小时50分钟')
  await click(p,'确认保存')
  await expect(p.locator('.sleep-card').first()).toContainText('23小时50分钟')
})

test('bookmarks return to the original garden letters and retain our notes',async({page:p})=>{
  await p.goto('/')
  await p.evaluate(()=>{
    const start=Date.parse('2026-12-05T10:00:00+08:00')
    const sessions=[{id:'one',ranges:[[start,start+1800000]]}]
    const study={targetMin:180,partnerTargetMin:180,focusedMin:30,partnerFocusedMin:30,pomodoroCount:1,tasks:[],sessions,partnerSessions:sessions}
    const meals={breakfast:null,lunch:null,dinner:null}
    const day={study,meals:{me:meals,partner:meals}}
    localStorage.setItem('with-u.daily.v1',JSON.stringify({version:1,days:{'2026-12-05':day},weight:[],
      period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},timer:null,creditedSessions:[],
      pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  })
  for(const week of [false,true]){
    if(!week){
      await p.goto('/daily/garden')
      await click(p,'打开花园信箱')
    }
    if(week){
      await click(p,'‹ 信箱')
      await p.locator('.mail-link').first().click()
      await p.locator('.wl-item:not([data-preview])').first().click()
    }else{
      await expect(p.locator('.envelope').first()).toBeVisible()
      await p.locator('.envelope').first().click()
    }
    const note=week?'这周一起努力了':'本期的第一朵'
    await p.locator('.wu-quiet summary').click()
    await p.getByLabel('我的后记').fill(note)
    await click(p,'写在信末')
    await click(p,'收藏信件')
    await p.goto('/discover')
    await p.locator('.wu-book .wu-foot').click()
    await click(p,'重读原信')
    await expect(p.locator(week?'.wl-sheet':'.garden-book .post')).toBeVisible()
    await p.locator('.wu-quiet summary').click()
    await expect(p.getByLabel('我的后记')).toHaveValue(note)
  }
})

test('the first joint session stays chronological across archived gardens',async({page:p})=>{
  await p.goto('/')
  await p.evaluate(()=>{
    const days={}
    for(const date of ['2026-02-03','2026-06-21','2026-12-15']){
      const start=Date.parse(date+'T08:00:00+08:00')
      const sessions=[{id:date,ranges:[[start,start+1800000]]}]
      const study={targetMin:180,partnerTargetMin:180,focusedMin:30,partnerFocusedMin:30,pomodoroCount:1,tasks:[],sessions,partnerSessions:sessions}
      const meals={breakfast:null,lunch:null,dinner:null}
      days[date]={study,meals:{me:meals,partner:meals}}
    }
    localStorage.setItem('with-u.daily.v1',JSON.stringify({version:1,days,weight:[],
      period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},timer:null,creditedSessions:[],
      pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  })
  await p.goto('/discover')
  await p.locator('.wu-picks button').filter({hasText:'时光年册'}).click()
  await expect(p.getByRole('dialog')).toContainText('2026-02-03 · 今年第一次一起专注')
  await expect(p.getByRole('dialog')).toContainText('花园里开过 3 朵花')
  await snap(p,'year')
})
