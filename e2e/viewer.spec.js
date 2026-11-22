import { expect, test } from '@playwright/test'
import surveys from '../data/surveys.json' with { type: 'json' }

test('compare registered maps, change dates, reopen a shared camera, and use Back', async ({
  page,
  context,
}) => {
  await page.goto('/?view=split')
  const canvases = page.locator('#geography canvas')
  await expect(canvases).toHaveCount(2)
  expect((await canvases.first().boundingBox()).height).toBeGreaterThan(350)
  await page.getByRole('button', { name: 'Turn right', exact: true }).click()
  await page.getByRole('button', { name: 'Tilt up', exact: true }).click()
  const divider = page.getByRole('slider', { name: 'Comparison divider' })
  await divider.focus()
  await page.keyboard.press('ArrowRight')
  await expect(divider).toHaveAttribute('aria-valuenow', '57')
  const cam = new URL(page.url()).searchParams.get('cam')
  await page.getByRole('button', { name: 'Next edition', exact: true }).click()
  await expect(page.locator('#date')).toHaveValue(surveys[1].id)
  expect(new URL(page.url()).searchParams.get('cam')).toEqual(cam)
  await page.getByRole('button', { name: 'Historic', exact: true }).click()
  await expect(canvases).toHaveCount(1)
  await page.goBack()
  await expect(canvases).toHaveCount(2)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.locator('#share').click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  const reopened = await context.newPage()
  await reopened.goto(copied)
  await expect(reopened.locator('#date')).toHaveValue(surveys[1].id)
  await expect(reopened.locator('#angles')).toHaveText('55° / 315°')
  await expect(reopened.locator('#divider')).toHaveAttribute(
    'aria-valuenow',
    '57',
  )
  await expect(reopened.locator('#map-status')).toBeHidden()
})

test('mobile search, place sheet, print locator, and Italian deep links', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.locator('#places-toggle').click()
  await page.locator('#query').fill('Arsenale')
  await page.locator('#place-list button').first().click()
  await page.locator('#peek').click()
  await expect(page.locator('#story .story-copy')).toBeVisible()
  await expect(page.locator('#story header h2')).toHaveText('Arsenale')
  await page.locator('#peek').click()
  await page.locator('[data-era="1500"]').click()
  await page.getByRole('button', { name: 'Original print', exact: true }).click()
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText(
    'Arsenale',
  )
  await page.getByRole('button', { name: 'Whole print' }).click()
  const locator = page.locator('.woodcut-locator')
  if (!(await locator.evaluate((el) => el.open)))
    await locator.locator('summary').click()
  await expect(locator.locator('canvas')).toBeVisible()
  const camera = new URL(page.url()).searchParams.get('cam')
  await page.locator('#next').click()
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera)
  await page.locator('#lang').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'it')
  await expect(page.locator('h1').first()).toHaveText('Venezia nel tempo')
  await expect(page.locator('#peek b')).toHaveText('Arsenale')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
})

test('historical request failure keeps the modern map and recovers on retry', async ({
  page,
}) => {
  const survey = surveys[0]
  const prefix = (survey.image || survey.tiles[0]).split('{')[0]
  const match = (url) => url.pathname.startsWith(prefix)
  await page.route(match, (route) =>
    route.fulfill({ status: 503, body: 'unavailable' }),
  )
  await page.goto('/?view=split')
  await expect(page.locator('#map-status')).toContainText(
    'historical map could not load',
  )
  await expect(page.locator('#geography canvas').first()).toBeVisible()
  await page.unroute(match)
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.locator('#map-status')).toBeHidden()
  await expect(page.locator('.survey-map')).toBeVisible()
})

test('WebGL failure leaves dated observations and citations readable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : original.call(this, type, ...args)
    }
  })
  await page.goto('/')
  await expect(page.locator('#map-status')).toContainText('3D scene could not load')
  await page.locator('#map-status a').click()
  await expect(page.locator('#reader')).toBeVisible()
  await expect(page.locator('#read-ponte-di-rialto')).toContainText('1500')
  await page.locator('#reader header a').click()
  await page.locator('#map-status [data-source]').click()
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
})

test('the Italian index and source links work with JavaScript disabled', async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('http://127.0.0.1:4187/it/')
  await expect(page.locator('#reader')).toBeVisible()
  await expect(page.locator('#reader article')).toHaveCount(50)
  await expect(page.locator('#read-ponte-di-rialto a').first()).toHaveAttribute(
    'href',
    /^https:\/\//,
  )
  await context.close()
})

test('a failed second WebGL context can retry while the modern map stays interactive', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (
        type.includes('webgl') &&
        this.closest('.survey-map') &&
        !document.body.dataset.allowSplit
      )
        return null
      return original.call(this, type, ...args)
    }
  })
  await page.goto('/?view=split')
  await expect(page.locator('#map-status')).toContainText(
    'The historical map could not load',
  )
  const primary = page
    .locator('#geography > .map-surface')
    .first()
    .locator('canvas')
  await primary.evaluate((canvas) => (canvas.dataset.original = 'true'))
  await page.getByRole('button', { name: 'Turn right', exact: true }).click()
  await expect(page.locator('#angles')).toHaveText('45° / 315°')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.locator('#map-status')).toContainText(
    'The historical map could not load',
  )
  await page.evaluate(() => (document.body.dataset.allowSplit = 'true'))
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(primary).toHaveAttribute('data-original', 'true')
  await expect(page.locator('#map-status')).toBeHidden()
  await expect(page.locator('#geography canvas')).toHaveCount(2)
})

test('Historic shows only the historical sheet until a failed request triggers the modern fallback', async ({
  page,
}) => {
  const modern = []
  page.on('request', (request) => {
    if (/\/modern\/\d+\//.test(request.url())) modern.push(request.url())
  })
  await page.goto('/?view=historic&cam=12.33593,45.43804,12,0,0')
  await page.waitForLoadState('networkidle')
  expect(modern).toHaveLength(0)
  await expect(page.locator('#geography canvas')).toHaveCount(1)
  await page.route('**/maps/v1/c1729/**/*.webp', (route) =>
    route.fulfill({ status: 404 }),
  )
  await page.reload()
  await expect(page.locator('#map-status')).toContainText(
    'The historical map could not load',
  )
  await expect.poll(() => modern.length).toBeGreaterThan(0)
})

test('keyboard place selection keeps focus in the desktop list and opens the mobile story', async ({
  page,
}) => {
  await page.goto('/')
  const result = page.locator('#place-list [data-place="arsenale"]')
  await result.press('Enter')
  await expect(result).toBeFocused()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#places-toggle').click()
  await result.press('Enter')
  await expect(page.locator('#peek')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#story .story-copy')).toBeVisible()
})

test('automatic primary WebGL restoration clears the failure and keeps the camera usable', async ({
  page,
}) => {
  await page.goto('/?view=split')
  const canvas = page
    .locator('#geography > .map-surface')
    .first()
    .locator('canvas')
  const extension = await canvas.evaluateHandle((el) =>
    el.getContext('webgl2').getExtension('WEBGL_lose_context'),
  )
  await extension.evaluate((ext) => ext.loseContext())
  await expect(page.locator('#map-status')).toContainText('Map unavailable')
  await extension.evaluate((ext) => ext.restoreContext())
  await expect(page.locator('#map-status')).toBeHidden()
  await page.getByRole('button', { name: 'Turn left', exact: true }).click()
  await expect(page.locator('#angles')).toHaveText('45° / 285°')
})
