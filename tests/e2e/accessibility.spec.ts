import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { expect, openExample, test } from './fixtures'

const APP_PATHS = ['/', '/projects', '/projects/test-project-0', '/tasks', '/tasks/test-task-0-1', '/sessions']
const OTHER_PATHS = [
  '/login',
  '/settings',
  '/settings?tab=appearance',
  '/settings?tab=automations',
  '/settings?tab=data',
  '/translations',
  '/terms',
  '/privacy',
]

async function getViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  return violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(
      ({ id, nodes }) =>
        `${new URL(page.url()).pathname} ${id}: ${nodes.map((node) => node.html.slice(0, 120)).join('\n')}`,
    )
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`in ${colorScheme} mode`, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: 'reduce' } })

    test('the welcome page has no serious violations', async ({ page }) => {
      await page.goto('/')
      await expect(page.getByRole('button', { name: 'Look at an example' })).toBeVisible()
      expect(await getViolations(page)).toEqual([])
    })

    for (const path of [...APP_PATHS, ...OTHER_PATHS]) {
      test(`${path} has no serious violations`, async ({ page }) => {
        await openExample(page)
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expect(page.getByRole('region', { name: 'Timer' })).toBeVisible()
        expect(await getViolations(page)).toEqual([])
      })
    }

    test('the dialogs have no serious violations', async ({ page }) => {
      await openExample(page)
      for (const key of ['Shift+N', 'n', 'a', 't', '?']) {
        await page.keyboard.press(key)
        await expect(page.getByRole('dialog')).toBeVisible()
        expect(await getViolations(page), key).toEqual([])
        await page.keyboard.press('Escape')
        await expect(page.getByRole('dialog')).toBeHidden()
      }
    })
  })
}
