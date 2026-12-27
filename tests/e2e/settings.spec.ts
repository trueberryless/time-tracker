import { expect, openExample, test } from './fixtures'

test('switches to German and marks it as an AI draft', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('button', { name: /Change language/ }).click()
  await page.getByRole('menuitemcheckbox', { name: 'Deutsch' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Einstellungen' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Übersetzungen & KI' })).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
})

test('keeps the accent color and the name', async ({ page }) => {
  await openExample(page)
  await page.goto('/settings?tab=appearance')
  const accent = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent-light'))
  const before = await accent()
  await page.getByRole('button', { name: 'Rose' }).click()
  await expect.poll(accent).not.toBe(before)
  const chosen = await accent()
  await page.goto('/settings')
  await page.getByRole('textbox', { name: 'Display name' }).fill('Kim')
  await page.getByRole('textbox', { name: 'Display name' }).blur()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Display name' })).toHaveValue('Kim')
  await expect.poll(accent).toBe(chosen)
})

test('turns an automation off', async ({ page }) => {
  await page.goto('/settings?tab=automations')
  const automation = page.getByRole('switch', { name: 'Stop the timer on archive' })
  await expect(automation).toBeChecked()
  await automation.click()
  await page.reload()
  await expect(automation).not.toBeChecked()
})

test('lists the keyboard shortcuts', async ({ page }) => {
  await page.goto('/settings')
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('g')
  await page.keyboard.press('p')
  await expect(page).toHaveURL(/\/projects$/)
})

test('explains that signing in needs a connection', async ({ context, page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in to Time Tracker' })).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByText('Signing in needs an internet connection.')).toBeVisible()
})
