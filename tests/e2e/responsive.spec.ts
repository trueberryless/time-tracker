import { expect, openExample, test } from './fixtures'

const PATHS = [
  '/',
  '/projects',
  '/projects/test-project-1',
  '/tasks',
  '/tasks/test-task-1-1',
  '/sessions',
  '/settings',
  '/settings?tab=appearance',
  '/settings?tab=automations',
  '/settings?tab=data',
  '/login',
  '/translations',
]

for (const width of [320, 375, 768]) {
  test(`every page fits ${width}px without horizontal scrolling`, async ({ page }) => {
    await page.setViewportSize({ height: 720, width })
    await openExample(page)
    for (const path of PATHS) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, path).toBeLessThanOrEqual(0)
    }
  })
}

test('phones get bottom tabs with the timer above them', async ({ page }) => {
  await openExample(page)
  const tabs = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(tabs).toHaveCount(1)
  await expect(page.getByRole('contentinfo')).toBeHidden()
  const timer = page.getByRole('region', { name: 'Timer' })
  const timerBox = (await timer.boundingBox())!
  const tabsBox = (await tabs.boundingBox())!
  expect(Math.round(timerBox.y + timerBox.height)).toBe(Math.round(tabsBox.y))

  await timer.getByRole('button', { name: /Continue with/ }).tap()
  await expect(timer.getByRole('timer')).toBeVisible()
  await tabs.getByRole('link', { name: 'Tasks' }).tap()
  await expect(page.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible()
  await expect(timer.getByRole('timer')).toBeVisible()
})

test('the last item is not hidden behind the timer', async ({ page }) => {
  await openExample(page)
  await page.goto('/settings?tab=data')
  const button = page.getByRole('button', { name: 'Delete local data' })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const box = (await button.boundingBox())!
  const timer = (await page.getByRole('region', { name: 'Timer' }).boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(timer.y)
})
