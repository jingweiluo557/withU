import { test, expect } from '@playwright/test'

const click = (page,name) => page.getByRole('button',{name,exact:true}).click()
const saved = page => page.evaluate(()=>JSON.parse(localStorage.getItem('with-u.daily.v1')))
test.beforeEach(async({page})=>{
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
  await page.clock.pauseAt(new Date('2026-12-15T10:00:10+08:00'))
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    window.notes=0
    window.AudioContext=class {
      constructor(){ window.speaker=this }
      state='running'
      currentTime=0
      async resume(){}
      createOscillator(){ return {connect(){},frequency:{},start(){window.notes++},stop(){}} }
      createGain(){return {connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}}}
    }
  })
})

test('duration presets fill the control width and the stopwatch has no goal banner',async({page})=>{
  await page.goto('/daily/focus')
  for (const width of [320,390,480,1280]) {
    await page.setViewportSize({width,height:900})
    const group=page.getByRole('group',{name:'常用专注时长'})
    const controls=await page.locator('.dr-timer-controls').boundingBox()
    const first=await group.getByRole('button').first().boundingBox()
    const last=await group.getByRole('button').last().boundingBox()
    expect(Math.abs(first.x-controls.x)).toBeLessThan(1)
    expect(Math.abs(last.x+last.width-controls.x-controls.width)).toBeLessThan(1)
    if (width===480) await page.screenshot({path:'outputs/timer/presets-480.png',animations:'disabled'})
  }
  await click(page,'正向计时')
  await expect(page.getByRole('timer')).toHaveText('00:00')
  await expect(page.locator('.timer-goal')).toHaveCount(0)
  await expect(page.getByText(/自由专注|设置目标|下轮目标/)).toHaveCount(0)
  await page.screenshot({path:'outputs/timer/stopwatch.png',animations:'disabled'})
})

test('preview and foreground countdown can both wake a suspended speaker after reload',async({page})=>{
  await page.addInitScript(()=>{
    window.wakes=0
    window.addEventListener('DOMContentLoaded',()=>{
      const Base=window.AudioContext
      window.AudioContext=class extends Base {
        state='suspended'
        async resume(){ this.state='running'; window.wakes++ }
      }
    })
  })
  await page.goto('/daily/focus')
  await click(page,'设置番茄钟时长')
  await expect(page.getByText(/开启锁屏消息提醒|iPhone 请用 Safari|本机订阅立即生效|锁屏时也提醒/)).toHaveCount(0)
  await expect(page.getByText('专注和休息结束时发送系统通知')).toBeVisible()
  await click(page,'试听铃声')
  await expect(page.getByText(/若听不到/)).toBeVisible()
  expect(await page.evaluate(()=>window.notes)).toBe(2)
  await click(page,'关闭弹窗')
  await click(page,'开始专注')
  await page.reload()
  await expect(page.getByRole('timer')).toBeVisible()
  await page.clock.fastForward(25*60000+300)
  await expect(page.locator('.timer-completion')).toContainText('专注完成')
  expect(await page.evaluate(()=>[window.wakes,window.notes])).toEqual([1,2])
})

test('a blocked speaker offers retry without repeating a credit or the bell later',async({page})=>{
  await page.goto('/daily/focus')
  await page.evaluate(()=>{
    const Base=window.AudioContext
    window.AudioContext=class extends Base {
      state='suspended'
      async resume(){
        if (!window.allowAudio) throw Error('blocked')
        this.state='running'
      }
    }
  })
  await click(page,'开始专注')
  await page.clock.fastForward(25*60000+300)
  const retry=page.getByRole('button',{name:/铃声未能自动播放/})
  await expect(retry).toBeVisible()
  expect(await page.evaluate(()=>window.notes)).toBe(0)
  await page.evaluate(()=>{window.allowAudio=true})
  await retry.click()
  expect(await page.evaluate(()=>window.notes)).toBe(2)
  await click(page,'知道了')
  await page.clock.fastForward(5000)
  expect(await page.evaluate(()=>window.notes)).toBe(2)
  expect((await saved(page)).days['2026-12-15'].study.focusedMin).toBe(175)
})

test('the actual Web Audio graph renders both notes with an audible level and no clipping',async({page})=>{
  await page.goto('/daily/focus')
  const peaks=await page.evaluate(async()=>{
    const {ringTimer}=await import('/src/lib/timerReminders.js')
    const ctx=new OfflineAudioContext(1,96000,48000)
    if (!ringTimer(ctx)) throw Error('no audio graph')
    const samples=(await ctx.startRendering()).getChannelData(0)
    const peak=(from,to)=>samples.slice(from*48000,to*48000).reduce((p,x)=>Math.max(p,Math.abs(x)),0)
    return [peak(0,.2),peak(.3,.5),peak(0,2),peak(1.7,2)]
  })
  expect(peaks[0]).toBeGreaterThan(.1)
  expect(peaks[1]).toBeGreaterThan(.1)
  expect(peaks[2]).toBeLessThan(1)
  expect(peaks[3]).toBe(0)
})

test('timer background reaches the navigation and actions scroll clear of the floating controls',async({page})=>{
  await page.goto('/daily/focus')
  const viewport=page.locator('#main-content')
  const fab=page.locator('.dr-fab')
  const nav=page.getByRole('navigation')
  const background=page.locator('.dr-focus-page')
  async function checkBackground(){
    const bar=await nav.boundingBox()
    const area=await viewport.boundingBox()
    const plus=await fab.boundingBox()
    // The fixed navigation may overlap the page when its text increases its height.
    expect(area.y+area.height).toBeGreaterThanOrEqual(bar.y)
    expect(plus.y+plus.height).toBeLessThan(bar.y)
    expect(await background.evaluate((el,y)=>el.contains(document.elementFromPoint(el.getBoundingClientRect().left+5,y)),bar.y-3)).toBe(true)
  }
  await checkBackground()
  await click(page,'开始专注')
  for (const [width,height] of [[320,640],[320,740],[390,844],[1280,800]]) {
    await page.setViewportSize({width,height})
    await checkBackground()
    await expect(page.locator('.timer-pill')).toHaveCount(0)
    const plus=await fab.boundingBox()

    const bottom=plus.y
    for (const selector of ['.dr-timer-controls','.dr-finish-line button','.dr-focus-summary button']) {
      const button=page.locator(selector)
      await button.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      await expect(button).toBeInViewport({ratio:0.95})
      const box=await button.boundingBox()
      expect(box.y+box.height).toBeLessThanOrEqual(bottom+1)
    }
    await checkBackground()
  }
  await expect(page.locator('.timer-pill')).toHaveCount(0)
  await checkBackground()
  await page.screenshot({path:'outputs/timer/floating-plus.png',animations:'disabled'})
  await click(page,'每日记录快捷打卡')
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('the pill snaps to the right above the quick-add button and can return beside it',async({page})=>{
  await page.goto('/daily/focus')
  await click(page,'开始专注')
  await click(page,'记录')
  const pill=page.locator('.timer-pill')
  const fab=page.locator('.dr-fab')
  const frame=page.locator('.timer-frame')
  const drag=async(selector,dx,dy)=>{
    const box=await page.locator(selector).boundingBox()
    const x=box.x+box.width/2, y=box.y+box.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+dx,y+dy,{steps:6})
    await page.mouse.up()
  }
  for(const [width,height] of [[320,640],[390,844],[1280,800]]){
    await page.setViewportSize({width,height})
    const plus=await fab.boundingBox()
    const area=await frame.boundingBox()
    const right=area.x+area.width
    await drag('.timer-open',80,-40)
    await expect(page).toHaveURL(/\/daily$/)
    const above=await pill.boundingBox()
    expect(Math.abs(above.x+above.width-right)).toBeLessThan(1)
    expect(above.x+above.width).toBeGreaterThan(plus.x+plus.width)
    expect(plus.y-above.y-above.height).toBeGreaterThanOrEqual(9)
    expect(plus.y-above.y-above.height).toBeLessThan(12)
    if(width===390){
      await click(page,'首页')
      await click(page,'记录')
      await expect(pill).toBeInViewport()
      await page.screenshot({path:'outputs/timer/above-plus.png',animations:'disabled'})
      await click(page,'每日记录快捷打卡')
      await expect(page.getByRole('dialog')).toBeVisible()
      await click(page,'关闭弹窗')
    }
    await drag('.timer-open',0,78)
    const beside=await pill.boundingBox()
    expect(beside.x+beside.width).toBeLessThan(plus.x)
    expect(Math.abs(beside.y-plus.y)).toBeLessThan(6)
  }
  await click(page,'打开番茄钟')
  await expect(page).toHaveURL(/\/daily\/focus$/)
})

test('a hidden tab cannot consume the foreground bell or duplicate the catch-up',async({page})=>{
  await page.goto('/daily/focus')
  await click(page,'开始专注')
  const id=(await saved(page)).timer.id
  await page.clock.fastForward(25*60000-10)
  // The other tab has just reached the deadline on its own clock.
  await page.evaluate(id=>{
    localStorage.setItem('with-u.alerts.demo.pending',JSON.stringify({id,missed:true,deadline:true}))
  },id)
  await page.clock.fastForward(500)
  await expect(page.locator('.timer-completion')).toHaveCount(1)
  expect(await page.evaluate(()=>window.notes)).toBe(2)
  await click(page,'知道了')
  await page.reload()
  await expect(page.locator('.timer-completion')).toHaveCount(0)
})

test('device push opt-in stays separate from timer preferences and revokes this subscription',async({page})=>{
  await page.goto('/daily/focus')
  const result=await page.evaluate(async()=>{
    const {enablePush,disablePush,verifyPush}=await import('/src/services/timerPush.js')
    const calls=[]
    let active=null
    const backend={rpc:async(name,args)=>{
      calls.push([name,args?.enabled])
      return name==='timer_push_key'?{data:'a'.repeat(87)}:{}
    }}
    const manager={
      getSubscription:async()=>active,
      subscribe:async options=>{
        if(!options.userVisibleOnly || options.applicationServerKey.length!==65) throw Error('bad key')
        active={options,toJSON:()=>({endpoint:'https://web.push.apple.com/example'}),unsubscribe:async()=>{active=null}}
        return active
      }
    }
    const registration={pushManager:manager,active:{}}
    Object.defineProperty(window,'Notification',{value:{permission:'granted'}})
    Object.defineProperty(navigator,'serviceWorker',{value:{
      register:async()=>registration,getRegistration:async()=>registration
    }})
    await enablePush('test-user',backend)
    const before=await verifyPush('test-user')
    await disablePush(backend)
    return {calls,before,after:await verifyPush('test-user')}
  })
  expect(result).toEqual({calls:[['timer_push_key',undefined],['timer_push_device',true],['timer_push_device',false]],before:true,after:false})
})

test('plan shortcut, linked stopwatch, floating controls, drag and reload',async({page})=>{
  await page.goto('/daily/study')
  await expect(page.getByText('开启番茄钟')).toHaveCount(0)
  await expect(page.getByRole('button',{name:'时间偏好'})).toBeVisible()
  for(const width of [320,390,480,1280]){
    await page.setViewportSize({width,height:844})
    const [entry,prefs]=await page.locator('.plan-focus,.plan-tools button').evaluateAll(buttons=>buttons.map(el=>el.getBoundingClientRect().toJSON()))
    expect(entry.y+entry.height).toBeLessThan(prefs.y)
    expect(entry.right).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({width:320,height:740})
  await page.screenshot({path:'outputs/timer/plan-320.png',animations:'disabled'})
  await click(page,'番茄钟')
  await click(page,'正向计时')
  await expect(page.getByRole('timer')).toHaveText('00:00')
  await page.getByLabel('关联今日任务').click()
  await page.getByRole('dialog').getByRole('button',{name:/背单词 50 个/}).click()
  await click(page,'开始正计时')
  const pill=page.locator('.timer-pill')
  await page.clock.fastForward(65350)
  await expect(page.getByRole('timer')).toHaveText('01:05')
  await click(page,'记录')
  await expect(pill).toContainText('01:05')
  await page.screenshot({path:'outputs/timer/active-320.png',animations:'disabled'})
  const box=await pill.boundingBox(), fab=await page.locator('.dr-fab').boundingBox()
  expect(box.x+box.width).toBeLessThan(fab.x)
  expect(box.y+box.height).toBeLessThan((await page.getByRole('navigation').boundingBox()).y)
  await click(page,'首页')
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await expect(pill).toBeInViewport()
  await click(page,'打开番茄钟')
  await click(page,'暂停一下')
  await click(page,'首页')
  await page.reload()
  await page.clock.fastForward(70000)
  await expect(pill).toContainText('01:05')
  await click(page,'打开番茄钟')
  await click(page,'继续专注')
  await page.clock.fastForward(61100)
  await click(page,'我们')
  await expect(pill).toContainText('02:06')
  await page.getByLabel('打开番茄钟').press('ArrowLeft')
  expect((await pill.boundingBox()).x).toBeLessThan(24)
  const drag=await page.locator('.timer-open').boundingBox()
  await page.mouse.move(drag.x+10,drag.y+10)
  await page.mouse.down()
  await page.mouse.move(205,180,{steps:4})
  await page.mouse.up()
  const moved=await pill.boundingBox()
  expect(moved.x).toBeGreaterThan(50)
  expect(moved.y).toBeLessThan(250)
  await click(page,'打开番茄钟')
  await expect(page.getByRole('timer')).toHaveText('02:06')
  await click(page,'首页')
  await click(page,'收起番茄钟浮窗')
  await expect(pill).toHaveClass(/folded/)
  await click(page,'打开番茄钟')
  await expect(pill).toHaveCount(0)
  expect((await saved(page)).timer.running).toBe(true)
  await page.getByText(/结束并保存/).click()
  await page.reload()
  const data=await saved(page)
  expect(data.days['2026-12-15'].study.focusedMin).toBe(152)
  expect(data.days['2026-12-15'].study.work['task-words']).toBe(2)
})

test('a foreground goal rings until dismissed, leaves the stopwatch running and saves once',async({page})=>{
  await page.goto('/daily/focus')
  await click(page,'正向计时')
  await expect(page.getByText(/自由专注|设置目标|下轮目标/)).toHaveCount(0)
  await click(page,'设置番茄钟时长')
  await page.getByRole('spinbutton',{name:/正向计时目标/}).fill('1')
  await page.getByLabel('循环响铃，直到确认').check()
  await click(page,'保存番茄钟设置')
  await click(page,'开始正计时')
  await page.clock.fastForward(60300)
  await expect(page.locator('.timer-completion')).toContainText('正在继续计时')
  await expect(page.locator('.timer-pill.reached')).toBeVisible()
  await page.screenshot({path:'outputs/timer/goal-390.png',animations:'disabled'})
  const count=()=>page.evaluate(()=>window.notes)
  expect(await count()).toBe(2)
  await page.clock.fastForward(3200)
  expect(await count()).toBe(4)
  await click(page,'知道了')
  await page.clock.fastForward(8000)
  expect(await count()).toBe(4)
  await page.reload()
  await expect(page.locator('.timer-completion')).toHaveCount(0)
  await page.getByRole('button',{name:/结束并保存/}).click()
  expect((await saved(page)).days['2026-12-15'].study.focusedMin).toBe(151)
})
for (const state of ['running','suspended']) {
  test('background timer uses one sound source with audio '+state+' and returns quietly',async({page})=>{
    await page.addInitScript(()=>{
      window.notifications=[]
      window.Notification=class {
        static permission='granted'
        constructor(title,options){window.notifications.push(options.silent)}
      }
    })
    await page.goto('/daily/focus')
    await click(page,'设置番茄钟时长')
    await page.getByLabel('循环响铃，直到确认').check()
    await page.getByText('专注和休息结束时发送系统通知').click()
    await click(page,'保存番茄钟设置')
    await click(page,'开始专注')
    await page.evaluate(state=>{
      window.speaker.state=state
      Object.defineProperty(document,'hidden',{value:true,configurable:true})
      document.dispatchEvent(new Event('visibilitychange'))
    },state)
    await page.clock.fastForward(25*60000+200)
    await page.clock.fastForward(5000)
    const audible=state==='running'
    expect(await page.evaluate(()=>[window.notes,window.notifications])).toEqual([audible?2:0,[audible]])
    await expect(page.locator('.timer-completion')).toHaveCount(0)
    await page.evaluate(()=>{
      window.speaker.state='running'
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new Event('focus'))
    })
    await expect(page.locator('.timer-completion')).toHaveCount(1)
    await page.clock.fastForward(5000)
    expect(await page.evaluate(()=>[window.notes,window.notifications])).toEqual([audible?2:0,[audible]])
  })
}

test('late foreground catch-up stays silent across visibility, focus and pageshow',async({page})=>{
  await page.goto('/daily/focus')
  await click(page,'开始专注')
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  // Simulate a frozen page. Advance wall time without running timer callbacks.
  await page.clock.setSystemTime(new Date('2026-12-15T10:26:10+08:00'))
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('pageshow'))
    window.dispatchEvent(new Event('focus'))
  })
  await expect(page.locator('.timer-completion')).toHaveCount(1)
  expect(await page.evaluate(()=>window.notes)).toBe(0)
  await click(page,'知道了')
  await expect(page.locator('.timer-pill')).toHaveCount(0)
  expect((await saved(page)).days['2026-12-15'].study.focusedMin).toBe(175)
})
