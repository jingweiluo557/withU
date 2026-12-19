import { test, expect } from '@playwright/test'

async function setup(page, decision) {
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
  await page.addInitScript(result=>{
    window.alerts = []
    window.prompts = 0
    class TestNotification {
      static permission = 'default'
      static async requestPermission() { window.prompts++; return this.permission=result }
      constructor(title, options) { window.alerts.push({title, ...options}) }
    }
    Object.defineProperty(window, 'Notification', { value:TestNotification, configurable:true })
  },decision)
  await page.goto('/daily/focus')
  await page.getByLabel('设置番茄钟时长').click()
  await page.getByLabel('专注（分钟）',{exact:true}).fill('1')
  await page.getByLabel('休息（分钟）',{exact:true}).fill('1')
  expect(await page.evaluate(()=>window.prompts)).toBe(0)
  await page.getByText('专注和休息结束时发送系统通知').click()
  expect(await page.evaluate(()=>window.prompts)).toBe(1)
  if (decision==='denied') await expect(page.getByText(/浏览器已关闭通知/)).toBeVisible()
  await page.getByText('保存番茄钟设置').click()
  await page.getByText('开始专注',{exact:true}).click()
}

for(const decision of ['granted','denied']) {
  test('timer alerts once on a different tab and handles '+decision+' permission',async({page})=>{
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await setup(page,decision)
    await page.getByRole('navigation').getByText('首页').click()
    await page.clock.fastForward(60050)
    await expect(page.locator('.toast')).toContainText('专注 1 分钟完成')
    await page.clock.fastForward(5000)
    const alerts = await page.evaluate(()=>window.alerts)
    expect(alerts).toHaveLength(decision==='granted'?1:0)
    if (alerts.length) expect(alerts[0].title).toContain('专注完成')
    await page.goto('/daily/focus')
    await expect(page.getByRole('timer')).toHaveText('00:00')
    await page.getByRole('button',{name:/^休息\s*\d+分/}).click()
    await page.getByText('开始休息',{exact:true}).click()
    await page.clock.fastForward(60100)
    await expect(page.locator('.toast')).toContainText('休息结束')
    expect(errors).toEqual([])
  })
}

test('paused, canceled and early ended timers never send deadline alerts',async({page})=>{
  await setup(page,'granted')
  await page.clock.fastForward(15000)
  await page.getByText('暂停一下',{exact:true}).click()
  await page.clock.fastForward(70000)
  await page.getByText(/提前结束并记录/).click()
  await page.getByText('再来一轮').click()
  await page.clock.fastForward(3000)
  await page.getByText('重置',{exact:true}).click()
  await page.getByText('直接重置这一轮').click()
  await page.clock.fastForward(80000)
  expect(await page.evaluate(()=>window.alerts)).toEqual([])
})

test('the in-app reminder survives a suspended tab and unavailable system notifications', async ({page})=>{
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.clock.install({time:new Date('2026-12-15T10:00:00+08:00')})
  await page.addInitScript(()=>Object.defineProperty(window,'Notification',{value:undefined}))
  await page.goto('/daily/focus')
  await page.getByLabel('设置番茄钟时长').click()
  await expect(page.getByText(/当前浏览器暂不支持系统通知/)).toBeVisible()
  await page.getByLabel('专注（分钟）',{exact:true}).fill('1')
  await page.getByText('保存番茄钟设置').click()
  await page.getByText('开始专注',{exact:true}).click()
  await page.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,value:true}))
  await page.clock.fastForward(90000)
  await expect(page.getByRole('timer')).toHaveText('00:00')
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.locator('.toast')).toContainText('专注 1 分钟完成')
  expect(errors).toEqual([])
})
