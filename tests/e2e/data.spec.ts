import { readFile } from 'node:fs/promises'

import { createProject, expect, openExample, test } from './fixtures'

test('exports, deletes and imports everything', async ({ page }) => {
  await openExample(page)
  await page.goto('/settings?tab=data')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export as JSON' }).click()
  const file = await (await download).path()
  const backup = await readFile(file)

  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('All projects were deleted', { exact: true })).toBeVisible()

  await page
    .locator('input[type=file]')
    .setInputFiles({ buffer: backup, mimeType: 'application/json', name: 'backup.json' })
  await expect(page.getByText('3 projects, 8 tasks', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Add to my data' }).click()
  await expect(page.getByText('Import finished', { exact: true })).toBeVisible()
  await page.goto('/projects')
  await expect(page.getByText('3 results')).toBeVisible()
})

test('refuses files from other apps', async ({ page }) => {
  await page.goto('/settings?tab=data')
  await page
    .locator('input[type=file]')
    .setInputFiles({ buffer: Buffer.from('{}'), mimeType: 'application/json', name: 'other.json' })
  await expect(page.getByText('This is not a Time Tracker export.')).toBeVisible()
})

test('exports the date range as CSV', async ({ page }) => {
  await openExample(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export as CSV' }).click()
  expect((await download).suggestedFilename()).toMatch(/^timeTrackerData_.*\.csv$/)
})

test('shows changes from another tab', async ({ context, page }) => {
  await page.goto('/projects')
  const other = await context.newPage()
  await other.goto('/projects')
  await expect(other.getByText('No projects yet')).toBeVisible()
  await createProject(page, 'Garden')
  await expect(other.getByRole('link', { name: 'Garden' })).toBeVisible()
})
