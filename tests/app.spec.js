import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const screenshots = 'outputs/with-u'
mkdirSync(screenshots, { recursive: true })
const openDiary = (page) => page.locator('.feature-diary').click()
const hasNoOverflow = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00+08:00'))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
})

test('mobile home, calendar, date drilldown, filters and month controls', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await expect(page.getByRole('heading', { name: '和你，把日子过成诗。' })).toBeVisible()
  await hasNoOverflow(page)
  await page.screenshot({ path: `${screenshots}/home-mobile.png`, fullPage: true, animations: 'disabled' })
  await openDiary(page)
  await expect(page.getByRole('button', { name: '2026.12' })).toBeVisible()
  await expect(page.locator('.calendar-day')).toHaveCount(31)
  await page.screenshot({ path: `${screenshots}/diary-calendar.png`, fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: /^5日，/ }).click()
  await expect(page.locator('.diary-card')).toHaveCount(2)
  await expect(page.getByText('只看 12月5日 的小记')).toBeVisible()
  await page.getByRole('button', { name: '全部日记', exact: true }).click()
  await page.getByRole('button', { name: /我的日记.*写给你的日常碎片/ }).click()
  await expect(page.locator('.diary-card')).toHaveCount(1)
  await page.getByRole('button', { name: '清除日期筛选' }).click()
  await expect(page.locator('.diary-card')).toHaveCount(5)
  await page.getByRole('button', { name: '我的日记', exact: true }).click()
  await page.getByRole('button', { name: /全部日记.*我们的每一种心情/ }).click()
  await expect(page.locator('.diary-card')).toHaveCount(10)
  await page.screenshot({ path: `${screenshots}/diary-list.png`, fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: '上个月' }).click()
  await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible()
  await expect(page.getByText('这一页，等我们慢慢写')).toBeVisible()
  await page.getByRole('button', { name: '2026.11' }).click()
  await page.getByRole('button', { name: '12月', exact: true }).click()
  await page.getByRole('button', { name: '就看这个月' }).click()
  await expect(page.locator('.diary-card')).toHaveCount(10)
  expect(errors).toEqual([])
})

for (const [gender, mine, theirs] of [['female', 'cream', 'ginger'], ['male', 'ginger', 'cream']]) {
  test(`happy home icon and diary cats follow the ${gender} profile`, async ({ page }) => {
    await page.evaluate(g => localStorage.setItem('with-u.demo.gender', g), gender)
    await page.reload()
    const sheet = variant => new RegExp('/' + variant + '\\.webp$')
    const home = page.locator('.feature-diary').getByRole('img', { name: '开心' })
    await expect(home.locator('image')).toHaveAttribute('href', sheet('happy'))
    await expect(home).toHaveAttribute('viewBox', gender === 'female' ? '0 0 1 1' : '1 0 1 1')
    await openDiary(page)
    const pair = page.getByRole('button', { name: /^5日，/ }).locator('.day-mood image')
    await expect(pair.first()).toHaveAttribute('href', sheet(mine))
    await expect(pair.last()).toHaveAttribute('href', sheet(theirs))
    await page.locator('.toolbar-write').click()
    const icons = page.locator('.mood-option .mood-face')
    await expect(icons).toHaveCount(8)
    const tiles = await icons.evaluateAll(items => items.map(icon => icon.getAttribute('viewBox')))
    expect(new Set(tiles).size).toBe(8)
    await expect(icons.locator(`image[href$="/${mine}.webp"]`)).toHaveCount(8)
    await page.getByRole('button', { name: '选择无聊' }).click()
    await expect(page.locator('.selected-mood image')).toHaveAttribute('href', sheet(mine))
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /^5日，/ }).click()
    await expect(page.locator('[data-diary-id="seed-9"] .entry-mood image')).toHaveAttribute('href', sheet(mine))
    await expect(page.locator('[data-diary-id="seed-10"] .entry-mood image')).toHaveAttribute('href', sheet(theirs))
  })
}

test('select mood, save, persist, comment, edit and delete with calendar synchronization', async ({ page }) => {
  await openDiary(page)
  await page.getByRole('button', { name: '写日记', exact: true }).first().click()
  await expect(page.getByRole('dialog')).toContainText('Hi，你今天的心情怎么样？')
  await page.screenshot({ path: `${screenshots}/mood-picker.png`, animations: 'disabled' })
  await page.getByRole('button', { name: '选择开心' }).click()
  await page.getByRole('button', { name: '收藏这份心情' }).click()
  await expect(page.getByRole('alert')).toContainText('写下一点今天的小事')
  await page.getByRole('textbox', { name: '日记内容' }).fill('今天也想和你一起慢慢散步。')
  await page.getByRole('button', { name: '收藏这份心情' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^15日，今天/ }).getByRole('img', { name: '开心' })).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL(/\/diary$/)
  await expect(page.locator('.calendar-day')).toHaveCount(31)
  await page.getByRole('button', { name: /^15日，今天/ }).click()
  await expect(page.locator('.diary-card')).toHaveCount(1)
  await expect(page.locator('.diary-card')).toContainText('今天也想和你一起慢慢散步。')
  await page.getByRole('button', { name: '评论15日我的日记' }).click()
  await page.getByRole('textbox', { name: '评论内容' }).fill('把这一天也好好记住。')
  await page.getByRole('button', { name: '保存评论' }).click()
  await expect(page.locator('.comment')).toContainText('把这一天也好好记住。')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '管理15日的日记' }).click()
  await page.getByRole('button', { name: '编辑日记' }).click()
  await page.getByRole('textbox', { name: '日记内容' }).fill('编辑后：散步回来喝了一杯热可可。')
  await page.getByRole('button', { name: '收藏这份心情' }).click()
  await expect(page.locator('.diary-card')).toHaveCount(1)
  await expect(page.locator('.entry-text')).toContainText('热可可')
  await expect(page.locator('.entry-actions')).toContainText('1')
  await page.getByRole('button', { name: '管理15日的日记' }).click()
  await page.getByRole('button', { name: '删除日记', exact: true }).click()
  await page.getByRole('button', { name: '确认删除' }).click()
  await expect(page.locator('.diary-card')).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('with-u.diary.v1')))
  expect(saved).toHaveLength(10)
})

test('writing from a selected diary day keeps its date and leaves today and the partner untouched', async ({ page }) => {
  const original = [
    { id: 'partner-yesterday', author: 'partner', date: '2026-12-14', mood: 'happy', text: '昨天的晚霞' },
    { id: 'me-today', author: 'me', date: '2026-12-15', mood: 'excited', text: '今天的早餐' },
  ]
  await page.evaluate(entries => localStorage.setItem('with-u.diary.v1', JSON.stringify(entries)), original)
  await page.goto('/diary')
  await page.getByRole('button', { name: /^14日，/ }).click()
  await expect(page.locator('.day-filter')).toContainText('12月14日')
  const dialog = page.getByRole('dialog')
  await page.locator('.toolbar-write').click()
  await expect(dialog).toContainText('12月14日')
  await expect(dialog).toContainText('你那天的心情怎么样')
  await page.keyboard.press('Escape')
  await page.locator('.author-filter').click()
  await page.getByRole('button', { name: /我的日记.*写给你的日常碎片/ }).click()
  await page.getByRole('button', { name: '写一篇日记' }).click()
  await expect(dialog).toContainText('12月14日')
  await page.getByRole('button', { name: '选择开心' }).click()
  await expect(dialog).toContainText('那天有一点开心')
  await expect(page.getByLabel('日记内容')).toHaveValue('')
  await page.getByLabel('日记内容').fill('昨天去散步')
  await page.getByRole('button', { name: '收藏这份心情' }).click()
  await expect(page.locator('.entry-text')).toHaveText('昨天去散步')
  await page.locator('.toolbar-write').click()
  await expect(dialog).toContainText('12月14日')
  await expect(page.getByLabel('日记内容')).toHaveValue('昨天去散步')
  await page.getByLabel('日记内容').fill('昨天一起去散步')
  await page.getByRole('button', { name: '收藏这份心情' }).click()
  await page.getByRole('button', { name: '清除日期筛选' }).click()
  await page.locator('.toolbar-write').click()
  await expect(dialog).toContainText('12月15日')
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('with-u.diary.v1')))
  expect(saved).toHaveLength(3)
  expect(saved).toEqual(expect.arrayContaining([...original, expect.objectContaining({
    author: 'me', date: '2026-12-14', text: '昨天一起去散步', mood: 'happy',
  })]))
})

test('writing from a tapped list card uses its day and only opens my own text', async ({ page }) => {
  await page.goto('/diary/list')
  const dialog = page.getByRole('dialog')
  const write = page.locator('.toolbar-write')
  // The sample highlight on initial load is not a date chosen by the user.
  await write.click()
  await expect(dialog).toContainText('12月15日')
  await page.keyboard.press('Escape')
  await page.locator('[data-diary-id="seed-7"] .entry-text').click()
  await write.click()
  await expect(dialog).toContainText('12月4日')
  await expect(page.getByLabel('日记内容')).toHaveValue(/攀岩初体验/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '心情日历', exact: true }).click()
  await write.click()
  await expect(dialog).toContainText('12月15日')
})

test('historical mood, future day guard, modal focus and navigation destinations', async ({ page }) => {
  await openDiary(page)
  await page.getByRole('button', { name: /^8日，/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Hi，你那天的心情怎么样？')
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]'))).toBe(true)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^20日，/ }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('status')).toContainText('未来的小美好')
  await page.getByRole('button', { name: '发现', exact: true }).click()
  await expect(page.getByRole('heading', { name: /发现一点小美好/ })).toBeVisible()
  await page.getByRole('button', { name: '我们', exact: true }).click()
  await expect(page.getByRole('heading', { name: /很高兴，日常里有你/ })).toBeVisible()
  await page.getByRole('button', { name: '首页', exact: true }).click()
  await page.getByRole('button', { name: '打开相册', exact: true }).click()
  await expect(page.getByRole('heading', { name: /我们的时光相册/ })).toBeVisible()
  await page.getByLabel('上传照片').setInputFiles({ name: 'memory.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64') })
  await expect(page.locator('.photo-card')).toHaveCount(1)
  await page.reload()
  await expect(page).toHaveURL(/\/album$/)
  await expect(page.locator('.photo-card')).toHaveCount(1)
  await page.getByRole('button', { name: '首页', exact: true }).click()
  await page.getByRole('button', { name: '打开心愿清单' }).click()
  await page.getByRole('textbox', { name: '新的心愿' }).fill('一起去小巷里喝咖啡')
  await page.getByRole('button', { name: '添加心愿' }).click()
  await expect(page.locator('.wish-list')).toContainText('一起去小巷里喝咖啡')
})

test('desktop and narrow mobile stay centered without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1050 })
  await hasNoOverflow(page)
  const shell = await page.locator('.app-shell').boundingBox()
  expect(shell.width).toBe(480)
  expect(shell.x).toBe(480)
  await page.screenshot({ path: `${screenshots}/home-desktop.png`, fullPage: true, animations: 'disabled' })
  await page.setViewportSize({ width: 320, height: 720 })
  await hasNoOverflow(page)
  await openDiary(page)
  await hasNoOverflow(page)
  await page.getByRole('button', { name: '写日记', exact: true }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await hasNoOverflow(page)
})

test('calendar dividers stay between dates across four, five and six week months', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.locator('.little-things').screenshot({ path: `${screenshots}/home-feature-cards.png`, animations: 'disabled' })
  await openDiary(page)

  async function checkRows(count) {
    await expect(page.locator('.calendar-week')).toHaveCount(count)
    for (const width of [320, 390, 480]) {
      await page.setViewportSize({ width, height: 900 })
      await hasNoOverflow(page)
      const layout = await page.locator('.calendar-week').evaluateAll((rows) => rows.map((row) => {
        const bounds = row.getBoundingClientRect()
        return {
          top: bounds.top, bottom: bounds.bottom,
          border: Number.parseFloat(getComputedStyle(row).borderTopWidth),
          dates: [...row.querySelectorAll('.day-number')].map((day) => {
            const dateBounds = day.getBoundingClientRect()
            return { top: dateBounds.top, bottom: dateBounds.bottom }
          }),
        }
      }))
      for (let index = 0; index < layout.length; index++) {
        const row = layout[index]
        expect(row.border).toBe(1)
        if (index) expect(Math.abs(row.top - layout[index - 1].bottom)).toBeLessThan(1)
        for (const date of row.dates) {
          expect(date.top - row.top).toBeGreaterThanOrEqual(5)
          expect(row.bottom - date.bottom).toBeGreaterThanOrEqual(5)
        }
      }
    }
  }

  await checkRows(5) // December 2026
  await page.getByRole('button', { name: '上个月' }).click()
  await expect(page.getByRole('button', { name: '2026.11' })).toBeVisible()
  await checkRows(6) // November begins on Sunday
  await page.setViewportSize({ width: 390, height: 900 })
  await page.locator('.calendar-content').screenshot({ path: `${screenshots}/calendar-november-aligned.png`, animations: 'disabled' })
  await page.getByRole('button', { name: '2026.11' }).click()
  await page.getByRole('button', { name: '下一年' }).click()
  await page.getByRole('button', { name: '2月', exact: true }).click()
  await page.getByRole('button', { name: '就看这个月' }).click()
  await expect(page.getByRole('button', { name: '2027.02' })).toBeVisible()
  await checkRows(4)
})
