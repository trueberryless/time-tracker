import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

function imageSize(page: Page, src: string) {
  return page.evaluate(async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return `${image.naturalWidth}x${image.naturalHeight}`
  }, src)
}

test('every app icon has the size the manifest promises', async ({ page }) => {
  await page.goto('/')
  const manifest = await (await page.request.get('/manifest.webmanifest')).json()
  const icons: { sizes: string; src: string }[] = manifest.icons

  expect(icons.length).toBeGreaterThan(0)
  for (const { sizes, src } of icons) {
    const size = await imageSize(page, src)
    if (sizes !== 'any') expect(size, src).toBe(sizes)
  }
})

test('the social preview has the size and text the page promises', async ({ page }) => {
  await page.goto('/')
  const content = (property: string) => page.locator(`meta[property="${property}"]`).getAttribute('content')

  const { pathname } = new URL((await content('og:image')) ?? '')
  expect(await imageSize(page, pathname)).toBe(`${await content('og:image:width')}x${await content('og:image:height')}`)
  expect(await content('og:image:alt')).toBe('Time Tracker: Know where your time goes.')
})
