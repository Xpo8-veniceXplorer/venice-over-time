import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { plannedReviewRecords } from '../scripts/review-cameras.mjs'
import { stateURL } from '../src/state.js'

const photo = plannedReviewRecords().find(row => row.eraId === '421' && row.area === 'northern-lagoon')
  .photos.find(photo => photo.approach === 'overview')
const receipt = new URL('../public/reviews/district-audits/northern-lagoon-421.json', import.meta.url)
const ids = JSON.parse(readFileSync(receipt, 'utf8')).siteFeatureIds
const viewports = [[320, 568], [390, 844], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]]
const params = page => new URL(page.url()).searchParams

function overviewURL(baseURL, locale) {
  return stateURL({ ...photo, era: photo.eraId, view: '3d' }, new URL(locale === 'it' ? '/it/' : '/', baseURL))
}

async function ready(page) {
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#map-status')).toBeHidden()
}

async function inspectMap(client) {
  // Find the real MapLibre instance in its shipped chunk without adding a window hook.
  const objectGroup = 'northern-lagoon'
  try {
    const prototype = await client.send('Runtime.evaluate', {
      expression: `import(performance.getEntriesByType('resource').map(entry => entry.name)
        .find(name => /\\/assets\\/maplibre-gl-[\\w-]+\\.js$/.test(name))).then(exports =>
        Object.values(exports).find(value => value?.Map?.prototype?.queryRenderedFeatures).Map.prototype)`,
      awaitPromise: true, objectGroup,
    })
    const { objects } = await client.send('Runtime.queryObjects', {
      prototypeObjectId: prototype.result.objectId, objectGroup,
    })
    const result = await client.send('Runtime.callFunctionOn', {
      objectId: objects.objectId,
      functionDeclaration: String(function () {
        const map = this.find(candidate => candidate.getCanvas()?.isConnected)
        const canvas = map.getCanvas()
        const { clientWidth: width, clientHeight: height } = canvas
        const bounds = canvas.getBoundingClientRect()
        const renderedIds = layer => [...new Set(map.queryRenderedFeatures(undefined, { layers: [layer] })
          .map(feature => feature.properties.id))].sort()
        const sites = map.getStyle().sources['early-sites'].data.features
        // Traced Altinum records are multipolygons. Use each record's first outer ring for its position.
        const outerRing = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates[0][0] : coordinates[0]
        const vertices = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates.flat(2) : coordinates.flat()
        const margin = Math.min(...sites.flatMap(({ geometry }) => vertices(geometry).map(vertex => {
          const { x, y } = map.project(vertex)
          return Math.min(x, y, width - x, height - y)
        })))
        const positions = Object.fromEntries(sites.map(({ geometry, properties }) => {
          const [start, , end] = outerRing(geometry)
          return [properties.id, map.project([(start[0] + end[0]) / 2, (start[1] + end[1]) / 2])]
        }))
        const covered = Object.entries(positions).filter(([, { x, y }]) =>
          document.elementFromPoint(bounds.x + x, bounds.y + y) !== canvas).map(([id]) => id)
        return { ids: renderedIds('early-site'), outlines: renderedIds('early-site-outline'), margin, covered,
          center: map.getCenter().toArray(), zoom: map.getZoom(), sparesera: positions['lio-piccolo-timber-building'] }
      }),
      returnByValue: true,
    })
    expect(result.exceptionDetails).toBeUndefined()
    return result.result.value
  } finally {
    await client.send('Runtime.releaseObjectGroup', { objectGroup })
  }
}

for (const locale of ['en', 'it']) {
  test(`the northern 421 gallery link fits all sites in ${locale} at seven viewport sizes`, async ({ page, baseURL, context }, testInfo) => {
    test.setTimeout(Math.max(testInfo.timeout, 90_000))
    const client = await context.newCDPSession(page)
    const url = overviewURL(baseURL, locale)
    expect(ids).toHaveLength(12)
    let previousZoom, previousHeight
    for (const [width, height] of viewports) {
      await test.step(`${width} × ${height}`, async () => {
        await page.setViewportSize({ width, height })
        await page.goto(url.href)
        await ready(page)
        const view = await inspectMap(client)
        expect(view.ids).toEqual(ids)
        expect(view.outlines).toEqual(ids)
        expect(view.margin).toBeGreaterThan(15)
        expect(view.covered).toEqual([])
        await expect(page.locator('#geography .pins')).toBeHidden()
        if (previousZoom !== undefined) {
          // A wider viewport of the same height keeps the same height-limited fit.
          if (height === previousHeight) expect(view.zoom).toBeGreaterThanOrEqual(previousZoom)
          else expect(view.zoom).toBeGreaterThan(previousZoom)
        }
        previousZoom = view.zoom
        previousHeight = height
        expect(params(page).get('frame')).toBe('northern-lagoon')
        expect(params(page).has('cam')).toBe(false)
      })
    }

    await page.setViewportSize({ width: 320, height: 568 })
    await expect.poll(async () => (await inspectMap(client)).zoom).toBeLessThan(11)
    expect((await inspectMap(client)).ids).toEqual(ids)
    expect(params(page).has('cam')).toBe(false)
  })
}

test('a northern overview supports site picking, free navigation and exact shared cameras', async ({ page, context, baseURL }) => {
  const url = overviewURL(baseURL, 'en')
  const client = await context.newCDPSession(page)
  await page.goto(url.href)
  await ready(page)
  const fitted = await inspectMap(client)
  const map = await page.locator('#geography').boundingBox()
  await expect(page.locator('#geography .pins')).toBeHidden()
  await page.mouse.click(Math.round(map.x + fitted.sparesera.x), Math.round(map.y + fitted.sparesera.y))
  await expect(page.locator('#early-feature')).toHaveValue('lio-piccolo-timber-building')
  await page.locator('#info .dismiss').click()

  const start = { x: map.x + map.width / 2, y: map.y + map.height / 2 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + 90, start.y + 30, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => params(page).get('cam')).toBeTruthy()
  await ready(page)
  expect((await inspectMap(client)).center).not.toEqual(fitted.center)
  await expect(page.locator('#geography .pins')).toBeVisible()
  await page.locator('[data-camera="out"]').click()
  await ready(page)
  expect((await inspectMap(client)).zoom).toBeLessThan(fitted.zoom)
  const shared = params(page).get('cam')

  await page.locator('#lang').click()
  await ready(page)
  expect(new URL(page.url()).pathname).toBe('/it/')
  expect(params(page).get('cam')).toBe(shared)
  expect(params(page).get('frame')).toBe('northern-lagoon')
  await page.setViewportSize({ width: 3440, height: 1440 })
  expect(params(page).get('cam')).toBe(shared)
  await page.reload()
  await ready(page)
  expect(params(page).get('cam')).toBe(shared)

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.locator('#date').selectOption('c540')
  await ready(page)
  expect(params(page).has('frame')).toBe(false)
  await page.goBack()
  await ready(page)
  expect(params(page).get('cam')).toBe(shared)
  expect(params(page).get('frame')).toBe('northern-lagoon')

  const existing = new URL(url)
  existing.searchParams.delete('frame')
  existing.searchParams.set('cam', '12.38000,45.51000,11.70,0.0,0.0')
  await page.goto(existing.href)
  await ready(page)
  expect(params(page).get('cam')).toBe(existing.searchParams.get('cam'))
  expect(params(page).has('frame')).toBe(false)
})
