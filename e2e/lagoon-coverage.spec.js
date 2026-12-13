import { expect, test } from '@playwright/test'
import { contextLand, contextWater } from '../src/lagoon-coverage.js'

// Torcello itself now has a 3D model. Use the lagoon northwest of it for the muted context.
const torcelloCamera = '12.39200,45.50821,15.50,35.0,15.0'
const rialtoCamera = '12.33593,45.43804,16.25,35.0,22.0'
const mutedColors = [contextLand, contextWater].sort()
const params = page => new URL(page.url()).searchParams
const rgb = color => color.slice(1).match(/../g).map(value => Number.parseInt(value, 16))

async function onlyMutedContext(page) {
  const colors = await centerColors(page)
  const [water, land] = mutedColors.map(rgb)
  // 3D canvas antialiasing blends the two colors at shoreline pixels.
  return mutedColors.every(color => colors.includes(color)) && colors.every(color =>
    rgb(color).every((value, i) => value >= water[i] && value <= land[i]))
}

async function centerColors(page) {
  const image = await page.locator('#geography .map-surface').first().locator('canvas').screenshot({
    style: '#app { visibility: hidden } #geography canvas { visibility: visible }',
  })
  return page.evaluate(async (encoded) => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob())
    const canvas = document.createElement('canvas')
    canvas.width = 120
    canvas.height = 60
    const context = canvas.getContext('2d')
    context.imageSmoothingEnabled = false
    context.drawImage(bitmap, bitmap.width / 4, bitmap.height / 4, bitmap.width / 2, bitmap.height / 2,
      0, 0, canvas.width, canvas.height)
    bitmap.close()
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    const colors = new Set()
    for (let i = 0; i < data.length; i += 4) {
      colors.add('#' + [...data.subarray(i, i + 3)].map(value => value.toString(16).padStart(2, '0')).join(''))
    }
    return [...colors].sort()
  }, image.toString('base64'))
}

test('Today draws the Ponte del Diavolo area on Torcello inside the island model', async ({ page }) => {
  await page.goto('/?era=today&view=3d&cam=12.41611,45.49677,18.00,54.0,20.0')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 })
  await expect(page.locator('#map-status')).toBeHidden()
  expect(await onlyMutedContext(page)).toBe(false)
})

test('keeps the Torcello camera across model dates, restores the URL and labels present-day context', async ({ page, context }) => {
  test.setTimeout(90_000)
  const status = page.locator('#map-status')
  const date = page.locator('#date')
  const modernRequests = []
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/modern/')) modernRequests.push(request.url())
  })
  await page.goto('/?era=421&view=3d&place=early-torcello&cam=' + torcelloCamera)
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(status).toBeHidden()
  await expect(page.locator('#story h2')).toHaveText('Torcello')
  expect(await centerColors(page)).not.toEqual(mutedColors)
  expect(modernRequests).toEqual([])

  for (const id of ['1500', '1846', 'today']) {
    await date.selectOption(id)
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await expect(status).toContainText('The muted map shows the modern lagoon')
    await expect(status.getByRole('button')).toHaveCount(0)
    expect(params(page).get('cam')).toBe(torcelloCamera)
    expect(params(page).get('view')).toBe('3d')
    await expect.poll(() => onlyMutedContext(page)).toBe(true)
  }

  const restored = await context.newPage()
  await restored.goto(page.url())
  await expect(restored.locator('#date')).toHaveValue('today')
  await expect(restored.locator('#map-status')).toContainText('modern lagoon')
  await expect.poll(() => onlyMutedContext(restored)).toBe(true)
  expect(params(restored).get('cam')).toBe(torcelloCamera)
  await restored.close()

  for (const id of ['1846', '1500', '421']) {
    await page.goBack()
    await expect(date).toHaveValue(id)
    expect(params(page).get('cam')).toBe(torcelloCamera)
  }
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(status).toBeHidden()
  await expect(page.locator('#story h2')).toHaveText('Torcello')

  const readings = page.locator('#story details.readings')
  if (!(await readings.evaluate(el => /** @type {HTMLDetailsElement} */ (el).open))) await readings.locator('summary').click()
  await page.locator('[data-early-reference]').click()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  const terrainCredit = page.locator('#survey-credit')
  await expect(terrainCredit).toContainText('De’ Barbari · Sabbadino · Lagoon studies')
  await terrainCredit.click()
  const sources = page.getByRole('dialog')
  await expect(sources.getByRole('link', { name: /Sabbadino/ }).first()).toBeVisible()

  await page.goto('/it/?era=1846&view=3d&cam=' + rialtoCamera)
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(status).toBeHidden()
  expect((await centerColors(page)).some(color => mutedColors.includes(color))).toBe(false)

  await page.goto('/it/?era=1846&view=3d&cam=' + torcelloCamera)
  await expect(status).toContainText('laguna attuale')
})

test('survey routes and the original print keep their view and peripheral camera', async ({ page }) => {
  const status = page.locator('#map-status')
  const mode = page.locator('.segments')
  await page.goto('/?era=1846&view=split&split=32&cam=' + torcelloCamera)
  await expect(page.locator('#geography canvas')).toHaveCount(2)
  await expect(status).toContainText('outside the surviving map image')
  await expect(page.locator('#divider')).toHaveAttribute('aria-valuenow', '32')
  await mode.getByRole('button', { name: 'Historic', exact: true }).click()
  expect(params(page).get('cam')).toBe(torcelloCamera)
  await expect(status).toContainText('outside the surviving map image')
  await expect.poll(() => centerColors(page)).toEqual(mutedColors)
  await mode.getByRole('button', { name: 'Today', exact: true }).click()
  await expect(status).toBeHidden()
  expect(params(page).get('cam')).toBe(torcelloCamera)

  await page.locator('#date').selectOption('1500')
  await expect(page.locator('#print')).toBeVisible()
  await expect(page.locator('#geography')).toBeHidden()
  await expect(status).toBeHidden()
  expect(params(page).get('cam')).toBe(torcelloCamera)
  await page.reload()
  await expect(page.locator('#print')).toBeVisible()
  await mode.getByRole('button', { name: '3D city' }).click()
  await expect(status).toContainText('modern lagoon')
  expect(params(page).get('cam')).toBe(torcelloCamera)
})
