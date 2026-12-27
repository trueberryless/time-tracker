import AxeBuilder from '@axe-core/playwright'

import { expect, test } from './fixtures'

const PATHS = ['/', '/projects', '/tasks', '/sessions', '/settings']

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the pages have no serious violations in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.addInitScript(() => (Math.random = () => 0))
    await page.goto('/')
    await page.getByRole('button', { name: 'Try test data' }).click()
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

    for (const path of PATHS) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')
      expect(serious.map(({ id, nodes }) => `${path} ${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual(
        [],
      )
    }
  })
}
