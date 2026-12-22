import {test,expect} from '@playwright/test'
import {createEmptyDay,initialDailyRecords} from '../src/data/dailyMock.js'

const button=(page,name)=>page.getByRole('button',{name,exact:true})
const click=(page,name)=>button(page,name).click()
const fits=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
test.beforeEach(async({page})=>{
  await page.setViewportSize({width:375,height:830})
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
})
test('planned workout routes through training and credits the same task only once',async({page})=>{
  await page.goto('/daily/study')
  await click(page,'添加今日任务')
  await page.getByLabel('想认真做的一件事').fill('下肢训练')
  await page.getByLabel('设为训练计划').check()
  await page.getByRole('dialog').getByRole('button',{name:'添加任务'}).click()
  await button(page,'排序：下肢训练').press('ArrowUp')
  await page.reload()
  await click(page,'去训练')
  await expect(page).toHaveURL(/daily\/fitness$/)
  await expect(page.locator('.training-pick [aria-pressed=true]')).toContainText('下肢训练')
  await click(page,'开始我的训练')
  await click(page,'开始计时')
  await page.clock.fastForward(32*60000)
  await page.goto('/daily/study')
  await expect(page.locator('.plan-person.me .plan-training')).toContainText('训练中 · 下肢训练 · 已练 32 分钟')
  await expect(page.getByRole('checkbox',{name:/下肢训练/})).toBeDisabled()
  await page.waitForFunction(()=>document.getAnimations().every(a=>a.effect?.getTiming().iterations===Infinity||a.playState!=='running'))
  await page.screenshot({path:'outputs/plan-training.png'})
  await click(page,'训练中')
  await click(page,'结束我的训练')
  await page.goto('/daily/study')
  const task=page.getByRole('checkbox',{name:/下肢训练/})
  await expect(task).toBeChecked()
  await expect(task).toContainText('32 分钟')
  await expect(page.locator('.plan-person.me')).toContainText('下肢训练')
  await task.click()
  await expect(task).toContainText('32 分钟')
  await page.locator('.focus-week button').last().hover()
  await expect(page.locator('.focus-detail')).toContainText('3 小时 2 分钟')
  await page.goto('/daily/garden')
  await expect(page.locator('.capcount')).toContainText('1 朵')
  await page.locator('.zone').first().press('Enter')
  await expect(page.locator('.info')).toContainText('开花')
})
test('garden, dynamic flower details, archive, narrow screens and local moonlight',async({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('.sleep-pair .w-vine')).toHaveCount(1)
  await expect(page.locator('.home-vines .twig, .home-vines .joining')).toHaveCount(0)
  await page.locator('.sleep-pair').screenshot({path:'outputs/home-idle.png',animations:'disabled'})
  await page.locator('.garden-entry').click()
  await expect(page.locator('.capcount')).toContainText('0 朵')
  await click(page,'打开花园信箱')
  await expect(page.locator('.mailhead')).toContainText('第一封信')
  await page.evaluate(()=>{
    const days={}
    for(let i=0;i<15;i++){
      const d=new Date('2026-12-15T05:00:00+08:00').getTime()-86400000*i
      const date=new Date(d+28800000).toISOString().slice(0,10)
      const meals={breakfast:null,lunch:null,dinner:null}
      days[date]={meals:{me:meals,partner:meals},study:{targetMin:180,partnerTargetMin:180,focusedMin:390,partnerFocusedMin:390,pomodoroCount:1,tasks:[],
        sessions:[{id:'a',ranges:[[d,d+390*60000]]}],partnerSessions:[{id:'b',ranges:[[d+180*60000,d+570*60000]]}]}}
    }
    const old=JSON.parse(localStorage.getItem('with-u.daily.v1')||'{}')
    localStorage.setItem('with-u.daily.v1',JSON.stringify({...old,version:1,days,weight:[],period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},
      timer:null,creditedSessions:[],pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  })
  await page.clock.setFixedTime(new Date('2026-12-15T17:00:00+08:00'))
  await page.goto('/')
  await expect(page.locator('.home-vines .twig')).toHaveCount(19)
  await expect(page.locator('.home-vines')).toHaveAttribute('data-joined','true')
  await expect(page.locator('.home-bloom')).toContainText('今天 19 朵')
  await page.screenshot({path:'outputs/home-blooms.png',animations:'disabled'})
  await page.setViewportSize({width:320,height:710})
  await fits(page)
  await page.screenshot({path:'outputs/home-blooms-narrow.png',animations:'disabled'})
  await page.setViewportSize({width:375,height:830})
  await page.locator('.garden-entry').click()
  await expect(page.locator('.capcount')).toContainText('285 朵')
  await page.screenshot({path:'outputs/garden-day.png',fullPage:true})
  await click(page,'本期')
  await page.locator('.days summary').click()
  await click(page,'‹ 更早')
  await expect(page.locator('.calrow')).toHaveCount(8)
  await page.setViewportSize({width:320,height:720})
  await fits(page)
  await page.clock.setFixedTime(new Date('2026-12-15T21:00:00+08:00'))
  await page.reload()
  await expect(page.locator('.garden-book')).toHaveAttribute('data-time','night')
  await page.screenshot({path:'outputs/garden-night.png',fullPage:true})
  const durations=page.locator('.cols .garden-duration')
  await expect(durations).toHaveCount(3)
  const aligned=()=>durations.evaluateAll(nodes=>nodes.every(n=>{
    const [h,m]=n.children
    return n.scrollWidth<=n.clientWidth+1 && (!m || Math.abs(h.offsetTop-m.offsetTop)<2)
  }))
  expect(await aligned()).toBe(true)
  await click(page,'本期')
  await fits(page)
  expect(await aligned()).toBe(true)
  await page.screenshot({path:'outputs/garden-season.png'})
  await click(page,'今天')
  await click(page,'逐朵看 ›')
  await expect(page.locator('.info')).toContainText('开花')
  await fits(page)
  await page.clock.setFixedTime(new Date('2027-01-01T08:00:00+08:00'))
  await page.reload()
  await click(page,'打开花园信箱')
  await expect(page.locator('.envelope')).toHaveCount(2)
  await page.locator('.envelope').first().click()
  await expect(page.locator('.post')).toContainText('285 朵')
  await fits(page)
  await page.screenshot({path:'outputs/garden-letter.png',fullPage:true})
  expect(errors).toEqual([])
})
test('two sleep segments exclude waking time and edits cannot silently overlap',async({page})=>{
  await page.setViewportSize({width:320,height:710})
  await page.goto('/daily')
  await click(page,'睡眠记录')
  await click(page,'补记我的时间')
  await click(page,'＋ 再加一段')
  const inputs=page.locator('.sleep-edit input')
  for(const [i,time] of ['23:30','03:00','02:30','07:00'].entries())await inputs.nth(i).fill(time)
  await click(page,'保存')
  await expect(page.getByRole('alert')).toContainText('重叠')
  await inputs.nth(2).fill('03:30')
  await click(page,'保存')
  await expect(page.locator('.sleep-card').first()).toContainText('7小时')
  await fits(page)
})

test('reopening a linked task keeps its actual time and completed summary follows the checkbox',async({page})=>{
  await page.goto('/daily/focus')
  await click(page,'正向计时')
  await page.getByLabel('关联今日任务').click()
  await page.getByRole('dialog').getByRole('button',{name:/背单词 50 个/}).click()
  await click(page,'开始正计时')
  await page.clock.fastForward(52*60000)
  await page.getByRole('button',{name:/结束并保存/}).click()
  await page.goto('/daily/study')
  const task=page.getByRole('checkbox',{name:/背单词 50 个/})
  await expect(task).not.toBeChecked()
  await expect(task).toContainText('52 分钟')
  await task.click()
  await expect(page.locator('.plan-person.me')).toContainText('已完成 · 背单词 50 个')
  await page.reload()
  await expect(task).toBeChecked()
  await task.click()
  await expect(task).toContainText('52 分钟')
  await expect(page.locator('.plan-person.me')).not.toContainText('已完成 · 背单词 50 个')
})

test('starting a workout pauses a linked timer and returning to it never counts training twice',async({page})=>{
  await page.goto('/daily/focus')
  await page.getByLabel('关联今日任务').click()
  await page.getByRole('dialog').getByRole('button',{name:/背单词 50 个/}).click()
  await click(page,'开始专注')
  await page.clock.fastForward(8*60000)
  await page.goto('/daily/fitness')
  await click(page,'开始我的训练')
  await page.getByRole('button',{name:/自定义/}).last().click()
  await page.getByLabel('自定义训练',{exact:true}).fill('公园慢跑')
  await click(page,'开始计时')
  await page.clock.fastForward(21*60000)
  await page.goto('/daily/focus')
  await expect(button(page,'继续专注')).toBeDisabled()
  await page.goto('/daily/study')
  const mine=page.locator('.plan-person.me')
  await expect(mine).toContainText('训练中 · 公园慢跑')
  await expect(mine).not.toContainText('已暂停')
  await page.goto('/daily/garden')
  await expect(page.locator('.garden-grower').first()).toContainText('训练中')
  await expect(page.locator('.cols button').first()).toContainText('29 分钟')
  await page.goto('/daily/fitness')
  await click(page,'结束我的训练')
  await page.goto('/daily/focus')
  await click(page,'继续专注')
  await page.clock.fastForward(2*60000)
  await page.getByRole('button',{name:/提前结束并记录/}).click()
  await page.goto('/daily/study')
  await expect(page.getByRole('checkbox',{name:/公园慢跑/})).toBeChecked()
  const task=page.getByRole('checkbox',{name:/背单词 50 个/})
  await expect(task).not.toBeChecked()
  await expect(task).toContainText('10 分钟')
  await page.goto('/daily/garden')
  await expect(page.locator('.cols button').first()).toContainText('31 分钟')
  await expect(page.locator('.capcount')).toContainText('1 朵')
})

test('sun and moon only preview the other light for five seconds and leave the garden intact',async({page})=>{
  await page.goto('/daily/garden')
  const book=page.locator('.garden-book')
  const field=page.locator('.meadow svg').first()
  const before=await field.innerHTML()
  await click(page,'预览夜晚 5 秒')
  await expect(book).toHaveAttribute('data-time','night')
  await page.clock.fastForward(4000)
  await expect(book).toHaveAttribute('data-time','night')
  await page.clock.fastForward(1100)
  await expect(book).toHaveAttribute('data-time','day')
  await page.clock.fastForward(11*3600000)
  await expect(book).toHaveAttribute('data-time','night')
  await button(page,'预览白天 5 秒').press('Enter')
  await expect(book).toHaveAttribute('data-time','day')
  await click(page,'恢复当前昼夜')
  await expect(book).toHaveAttribute('data-time','night')
  expect((await field.innerHTML())===before).toBe(true)
})

test('midnight resets the home vines while the garden keeps unfinished growth',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const at=(day,m)=>Date.parse('2026-12-'+day+'T06:00:00+08:00')+60000*m
  const yesterday=createEmptyDay(),today=createEmptyDay()
  // Yesterday left 10 and 15 solo minutes and 20 shared minutes in the garden.
  yesterday.study.sessions=[{id:'a',ranges:[[at(15,0),at(15,30)]]}]
  yesterday.study.partnerSessions=[{id:'b',ranges:[[at(15,10),at(15,45)]]}]
  const days={'2026-12-15':yesterday,'2026-12-16':today}
  async function show(){
    await page.evaluate(data=>localStorage.setItem('with-u.daily.v1',JSON.stringify(data)),{...initialDailyRecords,days})
    await page.reload()
  }
  await page.goto('/')
  await show()
  const vines=page.locator('.home-vines')
  await expect(vines.locator('.silk-link')).toHaveCount(2)
  await page.clock.fastForward(14*3600000+10000)
  await expect(vines).toHaveAttribute('data-empty','true')
  await expect(vines.locator('.joining, .bud-stage')).toHaveCount(0)
  await expect(page.locator('.days-pill .pill-heart')).toBeVisible()
  await expect(page.locator('.day-flourish .inner-climb')).toHaveCount(0)

  await page.clock.setFixedTime(new Date(at(16,120)))
  today.study.sessions=[{id:'c',ranges:[[at(16,0),at(16,12)]]}]
  await show()
  await expect(vines.locator('.joining')).toHaveCount(1)
  await expect(vines.locator('.silk-link')).toHaveCount(0)
  const offset=await vines.locator('.silk-climb .vine-path').getAttribute('stroke-dashoffset')
  expect(Number(offset)).toBeCloseTo(.396)
  today.study.partnerSessions=[{id:'d',ranges:[[at(16,12),at(16,20)]]}]
  await show()
  await expect(vines.locator('.joining')).toHaveCount(2)
  await expect(vines.locator('.silk-link')).toHaveCount(0)
  // Only the ten minutes overlapping today complete yesterday's shared bud.
  today.study.partnerSessions[0].ranges=[[at(16,2),at(16,20)]]
  await show()
  await expect(vines.locator('.silk-link')).toHaveCount(2)
  await expect(vines.locator('.twig')).toHaveCount(1)
  await expect(page.locator('.home-bloom')).toContainText('今天 1 朵')
})

test('only overlap joins the vines, separate sessions keep their own roses',async({page})=>{
  const pair=page.locator('.sleep-pair')
  await page.goto('/')
  await expect(pair.locator('.home-vines')).toHaveAttribute('data-empty','true')
  await pair.screenshot({path:'outputs/home-growth-empty.png',animations:'disabled'})
  await page.goto('/daily/study')
  await page.getByRole('checkbox',{name:/背单词/}).click()
  for(const overlap of [-1,0,4,10,30]){
    await page.evaluate(overlap=>{
      const key='with-u.daily.v1',data=JSON.parse(localStorage.getItem(key))
      const study=data.days['2026-12-15'].study
      const at=m=>Date.parse('2026-12-15T06:00:00+08:00')+60000*m
      study.sessions=[{id:'a',ranges:[[at(0),at(overlap<0?12:45)]]}]
      study.partnerSessions=overlap<0?[]:[{id:'b',ranges:[[at(45-overlap),at(overlap===30?60:90)]]}]
      localStorage.setItem(key,JSON.stringify(data))
    },overlap)
    await page.goto('/')
    await expect(pair.locator('.joining')).toHaveCount(overlap<0?1:2)
    await expect(pair.locator('.twig')).toHaveCount(overlap<0?0:overlap===30?1:2)
    if(overlap===30)expect(Number(await pair.locator('.twig').getAttribute('data-vine-bloom'))).toBeGreaterThan(1)
    await expect(pair.locator('.home-vines')).toHaveAttribute('data-joined',String(overlap>0))
    // At 12 minutes the two sides of a solo vine are still growing.
    // Completed solo vines curl back, while shared ones meet under the heart.
    const paths=await pair.locator('.joining').evaluateAll(arms=>arms.map(arm=>
      [...arm.querySelectorAll('.vine-path')].map(p=>Number(p.getAttribute('stroke-dashoffset')))))
    if(overlap<0){
      expect(paths[0]).toHaveLength(3)
      expect(paths[0][1]).toBeCloseTo(.396)
      expect(paths[0][2]).toBeCloseTo(.396)
    }else{
      expect(paths).toEqual([[0,0,0,0],[0,0,0,0]])
      const tips=await pair.locator('.joining').evaluateAll(arms=>arms.map(arm=>{
        const p=[...arm.querySelectorAll('.vine-path')].at(-1)
        return p.getPointAtLength(p.getTotalLength()).matrixTransform(p.getScreenCTM()).x
      }))
      expect(tips[0]>tips[1]).toBe(overlap>0)
    }
    // Finish the SVG brush's requestAnimationFrame pass as well as CSS transitions.
    await page.clock.fastForward(5500)
    await expect.poll(()=>pair.locator('.vine-path').evaluateAll(paths=>paths.every(p=>
      p.style.strokeDashoffset && Math.abs(Number(p.style.strokeDashoffset)-Number(p.getAttribute('stroke-dashoffset')))<.001
    ))).toBe(true)
    await pair.screenshot({path:'outputs/home-growth-'+overlap+'.png',animations:'disabled'})
  }
})

test('window vines follow the original frame through resizes and leave the day count clear',async({page})=>{
  await page.goto('/daily/study')
  await page.getByRole('checkbox',{name:/背单词/}).click()
  await page.clock.setFixedTime(new Date('2026-12-15T16:00:00+08:00'))
  await page.evaluate(()=>{
    const key='with-u.daily.v1',data=JSON.parse(localStorage.getItem(key))
    const study=data.days['2026-12-15'].study
    const at=m=>Date.parse('2026-12-15T06:00:00+08:00')+m*60000
    study.sessions=[{id:'a',ranges:[[at(0),at(180)]]}]
    study.partnerSessions=[{id:'b',ranges:[[at(90),at(270)]]}]
    localStorage.setItem(key,JSON.stringify(data))
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  const pair=page.locator('.sleep-pair')
  await expect(pair.locator('.twig')).toHaveCount(9)
  for(const width of [430,320,375]){
    await page.setViewportSize({width,height:800})
    await expect.poll(()=>pair.evaluate(el=>{
      const svg=el.querySelector('.w-vine')
      return Math.abs(svg.viewBox.baseVal.width-el.getBoundingClientRect().width)
    })).toBeLessThan(1)
    const layout=await pair.evaluate(el=>{
      const days=el.querySelector('.days-pill strong').getBoundingClientRect()
      const petals=[...el.querySelectorAll('.twig>g:last-child')].map(g=>g.getBoundingClientRect())
      const roots=[...el.querySelectorAll('.joining')].map((arm,i)=>{
        const p=arm.querySelector('path')
        const start=p.getPointAtLength(0).matrixTransform(p.getScreenCTM())
        const cat=el.querySelectorAll('.sleep-face')[i].getBoundingClientRect()
        return start.x>=cat.left && start.x<=cat.right && start.y>=cat.top && start.y<=cat.bottom
      })
      return {roots,clear:petals.every(p=>p.width>0 && (p.right<=days.left||p.left>=days.right||p.bottom<=days.top||p.top>=days.bottom))}
    })
    expect(layout).toEqual({roots:[true,true],clear:true})
    await pair.screenshot({path:'outputs/along-frame-'+width+'.png'})
  }
  await pair.locator('.garden-entry').click()
  await expect(page.locator('.capcount')).toContainText('9 朵')
})
