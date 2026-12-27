import { expect, type Page, test as base } from '@playwright/test'

const LOCAL = new Set(['127.0.0.1', 'localhost'])

export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page)
    const reload = page.reload.bind(page)
    page.goto = async (url, options) => {
      const response = await goto(url, options)
      await waitForHydration(page)
      return response
    }
    page.reload = async (options) => {
      const response = await reload(options)
      await waitForHydration(page)
      return response
    }
    await page.route(
      (url) => !LOCAL.has(url.hostname),
      (route) => route.abort(),
    )
    await use(page)
  },
})

function waitForHydration(page: Page) {
  return page.waitForFunction(() => {
    const app = (window as unknown as { useNuxtApp?: () => { isHydrating: boolean } }).useNuxtApp?.()
    return app ? !app.isHydrating : true
  })
}

export async function openExample(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Look at an example' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Timer' })).toBeVisible()
}

export async function createProject(page: Page, name: string) {
  await page
    .getByRole('button', { name: /Create your first project|New project/ })
    .first()
    .click()
  const dialog = page.getByRole('dialog', { name: 'New project' })
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
}

export async function createTask(page: Page, name: string) {
  await page.getByRole('main').getByRole('button', { name: 'New task' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'New task' })
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
}

export { expect }
