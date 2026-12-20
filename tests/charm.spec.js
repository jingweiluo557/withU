import {test,expect} from '@playwright/test'

// Only replace the demo nicknames. Both sides must see the same member wearing it.
for(const owner of ['me','partner']){
  test('Y charm follows the nickname on the '+owner+' side',async({page})=>{
    await page.setViewportSize({width:320,height:720})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.clock.install({time:new Date('2026-12-20T09:00:00+08:00')})
    await page.route('**/src/lib/diary.js*',async route=>{
      const res=await route.fetch()
      const body=(await res.text()).replace(owner==='me'?/To+ast🍞/:/Ea+t🍞/,'Y')
      await route.fulfill({response:res,body})
    })
    await page.goto('/')
    const charm=page.locator('.sleep-person[data-owner="'+owner+'"] .y-charm')
    await expect(charm).toBeVisible()
    await expect(page.locator('.sleep-pair .y-charm')).toHaveCount(1)
    await expect(charm).toHaveCSS('pointer-events','none')
    await expect(charm.locator('.yc-drop')).toHaveCSS('animation-name','none')
    await expect(charm.locator('.yc-star')).toHaveCSS('animation-name','none')
    if(owner==='me'){
      await page.getByRole('button',{name:'早安',exact:true}).click()
      await expect(charm).toHaveAttribute('data-mood','day')
      await page.clock.setFixedTime(new Date('2026-12-20T22:00:00+08:00'))
      await page.reload()
      await page.getByRole('button',{name:'晚安',exact:true}).click()
      await expect(charm).toHaveAttribute('data-mood','moon')
    }
  })
}
