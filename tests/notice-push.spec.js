import { test, expect } from '@playwright/test'

// The worker posts this message when an open app window is focused. No cloud
// account is needed to check the routing contract added in App.jsx.
const send = (page, data) => page.evaluate(value =>
  navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:value})), data)

test('open-notice routes to the question, home and rejects invalid ids',async({page})=>{
  await page.goto('/')
  const home=page.url()
  await send(page,{type:'open-notice',kind:'question',questionId:'42'})
  await expect(page).toHaveURL(/\/qa\/42$/)
  await send(page,{type:'open-notice',kind:'miss',questionId:null})
  await expect(page).toHaveURL(home)
  await send(page,{type:'open-notice',kind:'question',questionId:'../../admin'})
  await expect(page).toHaveURL(home)
  await send(page,{type:'open-notice',kind:'question'})
  await expect(page).toHaveURL(home)
  await send(page,{type:'open-notice',kind:'question',questionId:'7'})
  await expect(page).toHaveURL(/\/qa\/7$/)
  await send(page,{type:'open-timer'})
  await expect(page).toHaveURL(/\/daily\/focus$/)
})
