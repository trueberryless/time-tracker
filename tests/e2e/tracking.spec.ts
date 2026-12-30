import { createProject, createTask, expect, openExample, test } from './fixtures'

test('tracks time as a guest and keeps the timer running after a reload', async ({ page }) => {
  await page.goto('/')
  await createProject(page, 'Garden')
  await createTask(page, 'Water plants')
  const timer = page.getByRole('region', { name: 'Timer' })
  await page.getByRole('main').getByRole('button', { name: 'Start timer: Water plants' }).click()
  await expect(timer.getByRole('timer')).toBeVisible()

  await page.reload()
  await expect(timer.getByRole('timer')).toBeVisible()
  await timer.getByRole('button', { name: 'Stop timer: Water plants' }).click()
  await expect(timer.getByRole('timer')).toHaveCount(0)

  await page.goto('/settings')
  await timer.getByRole('button', { name: 'Continue with Water plants' }).click()
  await expect(timer.getByRole('timer')).toBeVisible()
})

test('switches to another task from anywhere', async ({ page }) => {
  await openExample(page)
  await page.goto('/settings')
  await page.keyboard.press('t')
  const switcher = page.getByRole('dialog', { name: 'Switch task' })
  await switcher.getByRole('combobox').or(switcher.getByRole('textbox')).fill('gallery')
  await switcher.getByRole('option', { name: /Design the gallery/ }).click()

  const timer = page.getByRole('region', { name: 'Timer' })
  await expect(timer.getByRole('button', { name: 'Stop timer: Design the gallery' })).toBeVisible()
  await page.keyboard.press('s')
  await expect(timer.getByRole('timer')).toHaveCount(0)
})

test('adds, edits and deletes a session', async ({ page }) => {
  await page.goto('/')
  await createProject(page, 'Garden')
  await createTask(page, 'Water plants')
  await page.goto('/sessions')
  await page.getByRole('button', { name: 'Add session' }).click()
  const dialog = page.getByRole('dialog', { name: /session/ })
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog.getByText('Select a task for this session.')).toBeVisible()
  await dialog.getByRole('button', { name: /^Task/ }).click()
  await page.getByRole('option', { name: /Water plants/ }).click()
  await dialog.getByLabel('Start').fill('08:00')
  await dialog.getByLabel('End', { exact: true }).fill('09:30')
  await dialog.getByRole('button', { name: 'Save' }).click()

  const table = page.getByRole('table', { name: 'Sessions' })
  await expect(table.getByText('1h 30m')).toBeVisible()
  await table.getByRole('button', { name: /Edit session/ }).click()
  await dialog.getByLabel('End', { exact: true }).fill('09:00')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(table.getByText('1h', { exact: true })).toBeVisible()

  await table.getByRole('button', { name: /Edit session/ }).click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').last().getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Session deleted', { exact: true })).toBeVisible()
  await expect(table.getByRole('row')).toHaveCount(1)
})

test('changes the order of tasks with the keyboard', async ({ page }) => {
  await openExample(page)
  await page.goto('/projects/test-project-0')
  const items = page.getByRole('main').getByRole('listitem')
  await expect(items.first()).toContainText('Build raised beds')
  await page.getByRole('button', { name: 'Drag to reorder Build raised beds' }).press('ArrowDown')
  await expect(items.first()).toContainText('Water the plants')
  await page.reload()
  await expect(items.first()).toContainText('Water the plants')
})

test('archives a project and brings it back', async ({ page }) => {
  await openExample(page)
  await page.goto('/projects/test-project-0')
  await page.getByRole('button', { name: 'More actions: Garden' }).click()
  await page.getByRole('menuitem', { name: 'Archive' }).click()
  await page.getByRole('dialog').last().getByRole('button', { name: 'Archive' }).click()
  await expect(page.getByRole('main').getByRole('button', { name: /Start timer/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Unarchive' }).click()
  await expect(
    page
      .getByRole('main')
      .getByRole('button', { name: /Start timer/ })
      .first(),
  ).toBeVisible()
})

test('filters tasks by project from the project page', async ({ page }) => {
  await openExample(page)
  await page.goto('/projects/test-project-2')
  await page.getByRole('link', { name: 'View all' }).click()
  await expect(page.getByText('2 results')).toBeVisible()
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.getByText('8 results')).toBeVisible()
})

test('moves a session in the calendar with the keyboard', async ({ page }) => {
  await openExample(page)
  await page.goto('/sessions')
  await page.getByRole('tab', { name: 'Month' }).click()
  const session = page
    .getByRole('main')
    .getByRole('button', { name: /flow: / })
    .first()
  const before = await session.getAttribute('aria-label')
  await session.press('Alt+ArrowDown')
  await expect(page.getByText(before!, { exact: true })).toHaveCount(0)
  await expect(page.getByRole('main').getByText(/ is now /)).toBeAttached()
})

test('never cuts off text in short calendar sessions', async ({ page }) => {
  await page.goto('/')
  await createProject(page, 'Garden')
  await createTask(page, 'Water plants')
  await page.goto('/sessions')
  await page.getByRole('tab', { name: 'Week' }).click()
  const session = page.getByRole('region', { name: /^Hours/ }).getByRole('button', { name: /flow: / })
  const dialog = page.getByRole('dialog', { name: /session/ })

  await page.getByRole('button', { name: 'Add session' }).click()
  await dialog.getByRole('button', { name: /^Task/ }).click()
  await page.getByRole('option', { name: /Water plants/ }).click()
  await dialog.getByLabel('Start').fill('08:00')
  await dialog.getByLabel('End', { exact: true }).fill('08:15')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()

  for (const [end, lines] of [
    ['8:15', 1],
    ['8:30', 1],
    ['8:45', 2],
    ['9:00', 2],
    ['9:15', 3],
  ] as const) {
    await expect(session).toHaveAccessibleName(new RegExp(end))
    await expect(session.getByRole('paragraph')).toHaveCount(lines)
    const sessionBox = (await session.boundingBox())!
    const lineBox = (await session.getByRole('paragraph').last().boundingBox())!
    expect(lineBox.y + lineBox.height).toBeLessThanOrEqual(sessionBox.y + sessionBox.height)
    await session.press('Alt+Shift+ArrowDown')
  }
})

test('leaves the example without touching own data', async ({ page }) => {
  await openExample(page)
  await page.getByRole('button', { name: 'Leave example' }).click()
  await expect(page.getByText('No projects yet')).toBeVisible()
})
