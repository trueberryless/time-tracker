import { expect, test } from './fixtures'

test('a guest tracks time and keeps it after a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Username').fill('tester')
  await page.getByRole('button', { name: 'Create an account' }).click()

  await page.goto('/projects/new')
  await page.getByLabel('Name', { exact: true }).fill('Garden')
  await page.getByRole('button', { name: 'Save Project' }).click()
  await page.getByRole('link', { name: 'Create New Task' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Water plants')
  await page.getByRole('button', { name: 'Save Task' }).click()

  await page.getByRole('button', { name: 'Start Tracking: Water plants' }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Stop Tracking: Water plants' }).click()
  await expect(page.getByRole('timer')).toHaveCount(0)
})

test('the test mode fills the dashboard and can be left again', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Try test data' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Visits' })).toBeVisible()

  await page.getByRole('button', { name: 'Exit test mode' }).click()
  await page.getByRole('button', { name: 'Go back to Sign Up' }).click()
  await expect(page.getByRole('heading', { name: 'Sign Up' })).toBeVisible()
})
