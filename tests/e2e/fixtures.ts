import { test as base, expect } from '@playwright/test'

const LOCAL = new Set(['127.0.0.1', 'localhost'])

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(
      (url) => !LOCAL.has(url.hostname),
      (route) => route.abort(),
    )
    await use(page)
  },
})

export { expect }
