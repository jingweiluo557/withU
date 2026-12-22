import {test,expect} from '@playwright/test'
import {tierOf} from '../src/lib/gardenRarity.js'
import {gardenBook} from '../src/lib/garden.js'
import {KIND_NAMES,ATLAS_BATCH_SHAPES} from '../src/lib/flowerAtlas.js'

const half=1800000,day=86400000
const TRIAL_AT=Date.parse('2026-12-29T00:00:00+08:00')
const start=TRIAL_AT+6*3600000
const shot=(locator,name)=>locator.screenshot({path:'outputs/with-u/garden-'+name+'.png',animations:'disabled'})
const button=(page,name)=>page.getByRole('button',{name,exact:true})
const errors=new WeakMap()
test.beforeEach(async({page})=>{
  errors.set(page,[])
  page.on('pageerror',e=>errors.get(page).push(e.message))
  await page.setViewportSize({width:390,height:844})
  await page.clock.install({time:new Date(start)})
  await page.goto('/')
})
test.afterEach(async({page})=>expect(errors.get(page)).toEqual([]))

// Last day can end just before its last bloom. The clock then advances in place.
async function seed(page,total,last,solo=0,pending=0){
  const days={}
  let at=start
  for(let n=total-last;n>=0;){
    const count=n?Math.min(20,n):last
    const roses=n?0:solo
    const meals={breakfast:null,lunch:null,dinner:null}
    const m=(count+roses)*30,date=new Date(at+8*3600000).toISOString().slice(0,10)
    days[date]={meals:{me:meals,partner:meals},study:{targetMin:180,partnerTargetMin:180,
      focusedMin:m,partnerFocusedMin:m,pomodoroCount:1,tasks:[],
      sessions:[{id:'a',ranges:[[at-roses*half,at+count*half]]}],
      partnerSessions:[{id:'b',ranges:[[at,at+(count+roses)*half]]}]}}
    if(!n)break
    n-=count
    at+=day
  }
  await page.evaluate(days=>{
    localStorage.setItem('with-u.daily.v1',JSON.stringify({version:1,days,weight:[],
      period:{lastStart:null,cycleDays:28,durationDays:7,records:[]},timer:null,creditedSessions:[],
      pomodoroSettings:{focusMin:25,shortBreakMin:5,longBreakMin:15,autoComplete:false,soundEnabled:false}}))
  },days)
  const end=at+(last+solo)*half
  await page.clock.setFixedTime(new Date(end-pending))
  await page.reload()
  await expect(page.locator('.garden-entry')).toBeVisible()
  return end
}

async function advance(page,at){
  await page.clock.setFixedTime(new Date(at+2000))
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
}

test('47 minutes plus carry: both flowers can be read without changing the garden',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const m=60000,t=Date.parse('2026-12-22T10:30:00+08:00')
  await seed(page,2,2)
  await page.evaluate(({m,t,day})=>{
    const key='with-u.daily.v1',data=JSON.parse(localStorage.getItem(key))
    const make=(a,b,c,d)=>({...Object.values(data.days)[0],study:{
      targetMin:180,partnerTargetMin:180,pomodoroCount:1,focusedMin:(b-a)/m,partnerFocusedMin:(d-c)/m,tasks:[],
      sessions:[{id:'a',ranges:[[a,b]]}],partnerSessions:[{id:'b',ranges:[[c,d]]}]}})
    const y=t-day
    data.days={'2026-12-21':make(y,y+49*m,y,y+49*m),'2026-12-22':make(t,t+167*m,t+120*m,t+197*m)}
    localStorage.setItem(key,JSON.stringify(data))
  },{t,m,day})
  await page.clock.setFixedTime(new Date(t+240*m))
  await page.reload()
  const title=page.locator('.bloom-title')
  await expect(title).toContainText('一起种出了铃兰')
  await expect(page.locator('.home-bloom')).toContainText('今天 7 朵 · 一起 47分钟')
  await expect(page.locator('[data-vine-bloom="5"] [data-selected]')).toHaveCount(1)
  const sizes=()=>page.locator('.vine-head .moving-head').evaluateAll(heads=>heads.map(head=>{
    const {width,height}=head.getBoundingClientRect()
    return [width,height]
  }))
  const initialSizes=await sizes()
  await shot(page.locator('.sleep-pair'),'bell')
  await page.getByRole('button',{name:/开的向日葵/}).click()
  await expect(title).toContainText('一起种出了向日葵')
  await expect(page.locator('.home-bloom i')).toHaveText('你在的方向，有光')
  await expect(page.locator('[data-vine-bloom="4"] [data-selected]')).toHaveCount(1)
  expect(await sizes()).toEqual(initialSizes)
  await expect(page.locator('.bloom-hit[aria-pressed=true]')).toHaveCSS('outline-style','none')
  await shot(page.locator('.sleep-pair'),'sunflower')
  await advance(page,t+241*m)
  await expect(title).toContainText('向日葵')
  await page.setViewportSize({width:320,height:640})
  await page.getByRole('button',{name:/开的铃兰/}).press('Enter')
  await expect(page.locator('.home-bloom i')).toHaveText('幸福又来敲门了')
  await expect(page.locator('.home-vines .twig')).toHaveCount(7)
})

test('each of eight joint blooms is tappable on a narrow phone, including mirrored vines',async({page})=>{
  await page.setViewportSize({width:320,height:640})
  await page.emulateMedia({reducedMotion:'reduce'})
  await seed(page,10,10)
  const buttons=page.locator('.bloom-hit')
  await expect(buttons).toHaveCount(8)
  for(const mirror of [false,true]){
    await page.locator('.home-vines').evaluate((el,m)=>el.classList.toggle('mirrored',m),mirror)
    for(let i=0;i<8;i++){
      const b=buttons.nth(i),label=await b.getAttribute('aria-label')
      await b.click({timeout:2000})
      await expect(b).toHaveAttribute('aria-pressed','true',{timeout:1000})
      await expect(page.locator('.bloom-title')).toContainText(label.split('开的')[1])
    }
  }
})

test('at capacity latest flowers stay visible, both keepsakes, static album and eight replay motions',async({page})=>{
  test.setTimeout(90000)
  await seed(page,100,10,7)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await expect(page.locator('.home-vines .twig')).toHaveCount(20)
  await expect(page.locator('.home-bloom')).toContainText('今天 24 朵')
  await expect(page.locator('.home-vines [data-vine-bloom="63"]')).toHaveCount(1)
  await expect(page.locator('.home-vines')).toHaveAttribute('data-joined','true')
  expect(await page.locator('.home-vines').evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
  await shot(page,'mobile')
  await page.setViewportSize({width:1280,height:900})
  await shot(page,'desktop')
  await page.locator('.garden-entry').click()
  await expect(page.locator('.capcount')).toContainText('114 朵')
  await expect(page.locator('.meadow [data-kind]')).toHaveCount(72)
  await shot(page.locator('.garden-book'),'field')
  await button(page,'打开花园信箱').click()
  await page.locator('.mail-link').last().click()
  await expect(page.locator('.atlas-progress b')).toHaveText('72')
  await page.setViewportSize({width:390,height:844})
  await shot(page,'atlas')
  await page.locator('.atlas-progress').click()
  await expect(page.locator('.collection-sheet')).toContainText('70 / 70')
  await expect(page.locator('.collection-sheet')).toContainText('2 / 2')
  // The partner's first solo rose was earned AFTER the last missing shared species.
  await expect(page.locator('.collection-sheet .album-keepsake')).toHaveCount(2)
  await shot(page,'keepsake')
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:320,height:760})
  await button(page,'珍藏').click()
  await expect(page.locator('.atlas-card')).toHaveCount(4)
  await button(page,'异形').click()
  await expect(page.locator('.atlas-card')).toHaveCount(2)
  await shot(page,'filter')
  await button(page,'不限').click()
  await page.emulateMedia({reducedMotion:'no-preference'})
  for(const shape of ATLAS_BATCH_SHAPES){
    await button(page,shape).click()
    await page.locator('.atlas-card').first().click()
    const flower=page.locator('.flower-study')
    await expect(flower).toBeVisible()
    await button(page,'再看一次花开').click()
    expect(await flower.evaluate(el=>el.getAnimations({subtree:true}).length)).toBeGreaterThan(1)
    await page.locator('.atlas-to-list').click()
    await expect(page.locator('.atlas-progress b')).toHaveText('72')
    expect(await page.locator('.atlas-grid').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.animationName).length)).toBe(0)
  }
  await button(page,'全部').click()
  await expect(page.locator('.atlas-tally')).toHaveCount(72)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  // Print the whole real grid, without the phone's internal scrolling limit.
  await page.setViewportSize({width:960,height:1000})
  await page.addStyleTag({content:'.atlas-page .atlas-scroll{max-height:none} .bottom-nav{display:none}'})
  await shot(page.locator('.atlas-page'),'all')
})

test('one batch highlights the highest new tier only, and does not repeat on navigation or reload',async({page})=>{
  const end=await seed(page,6,6,0,6*half)
  await advance(page,end)
  const debut=page.locator('.home-bloom .debut')
  await expect(debut).toContainText('初见 · 6 种')
  await expect(page.locator('.rare-glow')).toHaveCount(1)
  await debut.click()
  await expect(page.locator('.debut-row')).toHaveCount(6)
  await page.keyboard.press('Escape')
  await page.locator('.garden-entry').click()
  await button(page,'‹ 首页').click()
  await expect(debut).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.home-vines .twig')).toHaveCount(6)
  await expect(debut).toHaveCount(0)
})

test('a repeat replaces the initial discovery while home remains open',async({page})=>{
  const log=[0,1].map(i=>[i,start,start+100*half])
  const records=gardenBook(log,start+100*half,undefined,{spaceId:'local',startAt:TRIAL_AT}).current.records
  const seen=new Set()
  const repeat=records.findIndex(({k})=>{
    if(seen.has(k))return true
    seen.add(k)
    return false
  })
  expect(repeat).toBeGreaterThan(0)
  const end=await seed(page,repeat+1,2,0,2*half)
  // Two consecutive finished sessions arrive on separate updates.
  await page.evaluate(()=>{
    const key='with-u.daily.v1',data=JSON.parse(localStorage.getItem(key))
    const study=Object.values(data.days).at(-1).study
    for(const [session] of [study.sessions,study.partnerSessions]){
      const [[a,b]]=session.ranges
      session.ranges=[[a,(a+b)/2],[(a+b)/2,b]]
    }
    localStorage.setItem(key,JSON.stringify(data))
  })
  await page.reload()
  await expect(page.locator('.garden-entry')).toBeVisible()
  await advance(page,end-half)
  await expect(page.locator('.debut')).toContainText(KIND_NAMES[records[repeat-1].k])
  await advance(page,end)
  await expect(page.locator('.home-bloom')).toContainText(KIND_NAMES[records[repeat].k])
  await expect(page.locator('.debut')).toHaveCount(0)
})

test('all four treasures light up on first sight only, twins count as a single flower',async({page})=>{
  test.setTimeout(95000)
  const log=[0,1].map(i=>[i,start,start+350*half])
  const all=gardenBook(log,start+350*half,undefined,{spaceId:'local',startAt:TRIAL_AT}).current.records
  for(const k of [7,21,63,68]){
    const hits=all.flatMap((b,i)=>b.k===k?[i+1]:[])
    expect(tierOf[k]).toBe(4)
    for(const nth of hits.slice(0,2)){
      const at=await seed(page,nth,1,0,30000)
      await expect(page.locator('.twig')).toHaveCount(0)
      await advance(page,at)
      await expect(page.locator('.twig')).toHaveCount(1)
      await expect(page.locator('.twig')).toHaveAttribute('data-vine-bloom',String(k))
      await expect(page.locator('.home-bloom')).toContainText(KIND_NAMES[k])
      const expected=nth===hits[0]?1:0
      await expect(page.locator('.trellis-glow')).toHaveCount(expected)
      await expect(page.locator('.debut')).toHaveCount(expected)
      if(k===7 && expected){
        await page.waitForFunction(()=>Number(document.querySelector('.trellis-glow')?.style.opacity)>.3)
        await page.locator('.twig').evaluate(el=>Promise.all(el.getAnimations({subtree:true})
          .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
        await shot(page.locator('.sleep-pair'),'twin')
      }
    }
  }
})

test('a growing meadow animates only additions and the half-hour boundary is stable',async({page})=>{
  const end=await seed(page,8,2,0,60000)
  await page.locator('.garden-entry').click()
  await expect(page.locator('.meadow .pluck')).toHaveCount(6)
  await advance(page,end)
  await expect(page.locator('.meadow .pluck')).toHaveCount(8)
  await expect(page.locator('.meadow .unfurl')).toHaveCount(2)
  await advance(page,end+5000)
  await expect(page.locator('.meadow .pluck')).toHaveCount(8)
  await button(page,'打开花园信箱').click()
  await page.locator('.mail-link').last().click()
  await page.locator('.atlas-progress').click()
  await expect(page.locator('.collection-sheet')).toContainText('下一朵就会遇见新花')
  await shot(page,'progress')
})

test.describe('garden hills',()=>{
  test.use({hasTouch:true})
  test('near and distant blooms open the right entry, subtle motion stays on the live scene',async({page})=>{
    test.setTimeout(90000)
    await seed(page,360,20)
    await page.locator('.garden-entry').click()
    const meadow=page.locator('.meadow')
    await expect(meadow.locator('[data-stalk]')).toHaveCount(360)
    await expect(meadow.locator('.hill-bird')).toHaveCount(2)
    await expect(meadow.locator('.hill-bird').first()).toHaveCSS('animation-name','hill-glide')
    await expect(meadow.locator('.hill-bird path').first()).toHaveCSS('animation-name','hill-wing')
    await expect(meadow.locator('.hill-heart')).toHaveCSS('animation-name','hill-heart')
    await shot(page.locator('.garden-book'),'hills-day')
    for(const distant of [false,true]){
      const target=await meadow.evaluate((art,distant)=>{
        const bounds=art.getBoundingClientRect()
        const flowers=[...art.querySelectorAll('[data-stalk]')].map(node=>({
          x:+node.dataset.x,y:+node.dataset.y,k:+node.dataset.stalk,
          index:node.querySelector('[data-pos]').dataset.pos,dot:!!node.querySelector('.hill-dot'),
        }))
        const f=flowers.find(a=>a.dot===distant && a.x>15 && a.x<130 &&
          (distant?a.y>78:a.y>160) && flowers.every(b=>b===a||Math.hypot(a.x-b.x,a.y-b.y)>(b.dot?3:8)))
        return {x:bounds.left+f.x*bounds.width/400,y:bounds.top+f.y*bounds.height/260,k:f.k,index:f.index}
      },distant)
      if(!distant){
        await page.mouse.move(target.x-24,target.y)
        await page.mouse.down()
        await page.mouse.move(target.x,target.y)
        await page.mouse.up()
        await expect(page.locator('.flower-jump')).toHaveCount(0)
        expect(await meadow.locator('.pluck').evaluateAll(stems=>stems.some(s=>s.getAnimations().length>0))).toBe(true)
      }
      await page.touchscreen.tap(target.x,target.y)
      await expect(page.locator('.caption b')).toContainText(KIND_NAMES[target.k])
      await expect(page.locator('.flower-jump')).toHaveValue(target.index)
      await button(page,'收起 ×').click()
    }
    await button(page,'预览夜晚 5 秒').click()
    await expect(meadow.locator('.hill-bird').first()).toHaveCSS('animation-play-state','paused')
    await shot(page.locator('.garden-book'),'hills-night')
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect(meadow.locator('.hill-heart')).toHaveCSS('animation-name','none')
    await expect(meadow.locator('.hill-bird path').first()).toHaveCSS('animation-name','none')
    await expect(meadow.locator('.hill-breeze').first()).toHaveCSS('animation-name','none')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await button(page,'打开花园信箱').click()
    const archived=page.locator('.envelope .art').first()
    await expect(archived.locator('.hill-heart')).toHaveCSS('animation-name','none')
    await expect(archived.locator('.hill-bird').first()).toHaveCSS('animation-name','none')
  })
})
