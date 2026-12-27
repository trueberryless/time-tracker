import { expect, test } from './fixtures'

test('the pages fit a narrow phone without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ height: 640, width: 320 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Try test data' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  for (const path of ['/projects', '/settings']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, path).toBeLessThanOrEqual(0)
  }
})
