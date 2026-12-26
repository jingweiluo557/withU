import {test,expect} from '@playwright/test'

for(const width of [320,390,1366])test('navigation and notebook fit at '+width,async({page:p})=>{
  test.setTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setViewportSize({width,height:width===320?640:848})
  await p.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
  await p.emulateMedia({reducedMotion:'reduce'})
  async function check(id){
    await p.evaluate(()=>document.fonts.ready)
    const overflow=await p.evaluate(()=>Math.max(...[document.documentElement,...document.querySelectorAll('[role=dialog],.wu-paper,.wu-spread,.wu-times,.wu-card')].map(el=>el.scrollWidth-el.clientWidth)))
    expect.soft(overflow,id).toBeLessThan(4)
    if(width!==1366)await p.screenshot({animations:'disabled',path:'outputs/look-'+width+'-'+id+'.png'})
  }
  for(const path of ['/','/daily','/daily/study','/daily/focus','/daily/fitness','/daily/meals','/daily/period','/daily/weight','/daily/garden','/album','/qa','/us','/discover']){
    await p.goto(path)
    await p.locator('main').waitFor()
    await check(path.slice(1).replace('/','-')||'home')
  }
  const picks=p.locator('.wu-picks button')
  await expect(picks).toHaveCount(8)
  for(let n=0;n<8;n++){
    await picks.nth(n).click()
    await p.getByRole('dialog').waitFor()
    if(n===4){
      await p.getByLabel('新的心愿').fill('LongTitle'.repeat(10))
      await p.getByRole('button',{name:'添加心愿'}).click()
    }
    await check('page'+n)
    if(n===6){
      await p.getByRole('button',{name:'写给未来的我们'}).click()
      await check('future')
      await p.keyboard.press('Escape')
      await expect(p.getByRole('dialog')).toHaveCount(1)
    }
    await p.keyboard.press('Escape')
  }
  await p.locator('.wu-wide').click()
  await check('card')
  expect(errors).toEqual([])
})
