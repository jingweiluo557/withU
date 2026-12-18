import { test, expect } from '@playwright/test'

test('a large real PNG is resized before local storage, and rejection keeps the previous photo',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00+08:00'))
  await page.goto('/daily/meals')
  await page.getByRole('button',{name:'我的晚餐，记一餐'}).click()
  const input = page.getByLabel('上传三餐图片')
  const size = await input.evaluate(async el => {
    const canvas=document.createElement('canvas')
    canvas.width=2400
    canvas.height=1300
    const ctx=canvas.getContext('2d')
    const pixels=ctx.createImageData(canvas.width,canvas.height)
    for(let i=0;i<pixels.data.length;i+=65536) crypto.getRandomValues(pixels.data.subarray(i,i+65536))
    ctx.putImageData(pixels,0,0)
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    const transfer=new DataTransfer()
    transfer.items.add(new File([png],'dinner.png',{type:png.type}))
    el.files=transfer.files
    el.dispatchEvent(new Event('change',{bubbles:true}))
    return png.size
  })
  expect(size).toBeGreaterThan(8*1024**2)
  expect(size).toBeLessThan(15*1024**2)
  await page.getByText('保存这一餐').click()
  const image=page.getByAltText('我的晚餐打卡图片')
  await expect(image).toBeVisible({timeout:15000})
  await page.reload()
  const result=await image.evaluate(async el=>{
    await el.decode()
    return [el.naturalWidth, el.naturalHeight, el.src.length]
  })
  // High-entropy transparency can trigger several downscaling passes.
  expect(result[0]).toBeGreaterThanOrEqual(540)
  expect(result[0]).toBeLessThanOrEqual(1200)
  expect(Math.abs(result[1] - result[0] * 1300 / 2400)).toBeLessThanOrEqual(.5)
  expect(result[2]).toBeLessThan(390000)
  await image.click()
  await input.setInputFiles({name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('bad')})
  await page.getByText('保存这一餐').click()
  await expect(page.getByRole('alert')).toContainText('无法读取')
  await page.keyboard.press('Escape')
  await expect(image).toBeVisible()
})
