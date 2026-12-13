import { expect, test } from '@playwright/test'

const params = (page) => new URL(page.url()).searchParams

for (const [view, pitch] of [['3d', '0.0'], ['flat', '35.0']]) {
  test(`returns to ${view} at ${pitch}° from a reopened Today comparison`, async ({ page }) => {
    // Just north of the island model, the card opens the separate Today map.
    const camera = `12.41870,45.50621,13.25,${pitch},15.0`
    await page.goto(`/?era=c840&view=${view}&place=early-torcello&cam=${camera}`)
    await page.locator('#story [data-compare-today]').click()
    expect(Object.fromEntries(params(page))).toMatchObject({
      era: 'today', view: 'today', place: 'early-torcello', from: 'c840', fromView: view, cam: camera,
    })

    await page.reload()
    const cityMode = page.locator('.segments [data-mode="3d"]')
    await expect(cityMode).toBeHidden()
    await page.locator('#story [data-era="c840"]').click()
    await expect(page.locator(`.segments [data-mode="${view}"]`)).toHaveAttribute('aria-pressed', 'true')
    expect(Object.fromEntries(params(page))).toMatchObject({
      era: 'c840', view, place: 'early-torcello', cam: camera,
    })
    expect(params(page).has('from')).toBe(false)
    expect(params(page).has('fromView')).toBe(false)
  })
}

test('a failed reader chunk leaves the current date readable and retry restores the reader', async ({ page }) => {
  const chunk = '**/assets/early-reader-*.js'
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  let failChunk
  const pending = new Promise((resolve) => { failChunk = resolve })
  await page.route(chunk, async (route) => {
    await pending
    await route.abort('failed')
  })

  // Centre the flat scene on the Ammiana landscape feature, away from the selected pin.
  await page.goto('/?era=421&view=flat&place=early-torcello&cam=12.46135,45.50331,15.25,0,0', {
    waitUntil: 'domcontentloaded',
  })
  const credit = page.locator('#survey-credit')
  await credit.click()
  const date = page.locator('#date')
  await date.selectOption('c540')
  await date.selectOption('c840')
  const canvas = page.locator('#geography canvas')
  await expect(canvas).toBeVisible()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  failChunk()

  const story = page.locator('#story')
  const fallback = story.getByRole('link', { name: 'Read the landmark index' })
  const dialog = page.getByRole('dialog')
  await expect(fallback).toHaveCount(1)
  await expect(fallback).toHaveAttribute('href', '#reader')
  await expect(dialog).toBeHidden()

  await credit.click()
  await expect(dialog.locator('[data-reader-fallback]')).toHaveCount(1)
  await dialog.locator('[data-reader-fallback]').click()
  await expect(page.locator('#reader')).toBeVisible()
  await page.locator('#reader header a').click()

  await canvas.click()
  await expect(dialog.locator('[data-reader-fallback]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.unroute(chunk)
  await story.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(date).toHaveValue('c840')
  await expect(story.locator('[data-review]')).toBeVisible()
  await expect(fallback).toHaveCount(0)
  await story.locator('[data-review]').click()
  await expect(dialog.locator('[data-early-feature]')).toBeVisible()
  expect(errors).toEqual([])
})

for (const path of ['/', '/it/']) {
  test(`Back closes the optional Ca’ Loredan evidence at ${path}`, async ({ page }) => {
    await page.goto(`${path}?era=c1200&view=3d&place=ponte-di-rialto`)
    await page.locator('#story details.readings > summary').click()
    await page.locator('[data-arcade-reading]').selectOption('possible-loredan')
    const palace = page.locator('[data-review-feature="medieval-ca-loredan"]')
    await palace.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('[data-early-feature]')).toHaveValue('medieval-ca-loredan')
    await page.goBack()
    await expect(dialog).toBeHidden()
    await expect(palace).toHaveCount(0)
    await page.goForward()
    await palace.click()
    await expect(dialog.locator('[data-early-feature]')).toHaveValue('medieval-ca-loredan')
  })
}
