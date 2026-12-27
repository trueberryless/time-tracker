import { createProject, createTask, expect, test } from './fixtures'

test.use({ serviceWorkers: 'allow' })

test('opens and tracks time without a connection', async ({ context, page }) => {
  await page.goto('/')
  await page.waitForFunction(async () => {
    await navigator.serviceWorker.ready
    return Boolean(navigator.serviceWorker.controller)
  })
  await createProject(page, 'Garden')
  await createTask(page, 'Water plants')

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('main').getByRole('button', { name: 'Start timer: Water plants' }).click()
  const timer = page.getByRole('region', { name: 'Timer' })
  await expect(timer.getByRole('timer')).toBeVisible()

  await page.goto('/sessions')
  await expect(page.getByRole('table', { name: 'Sessions' }).getByText('Water plants')).toBeVisible()
  await timer.getByRole('button', { name: 'Stop timer: Water plants' }).click()
  await expect(timer.getByRole('timer')).toHaveCount(0)
})
