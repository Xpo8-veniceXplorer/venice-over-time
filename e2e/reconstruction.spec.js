import { expect, test } from '@playwright/test'
import surveys from '../research/data/surveys.json' with { type: 'json' }

test('a missing city tile reports the failure and allows recovery', async ({ page }) => {
  const tiles = '**/city/tiles/**/*.pbf'
  await page.route(tiles, route => route.fulfill({ status: 503, body: 'unavailable' }))
  await page.goto('/?era=1500&view=3d')
  await expect(page.locator('#map-status')).toContainText('3D scene could not load')
  await page.unroute(tiles)
  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#map-status')).toBeHidden()
})

test('orbit Rialto, inspect its woodcut, and explore all eight 3D editions from one camera', async ({ page }) => {
  test.setTimeout(120_000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto('/?era=1500&view=3d')
  const city = page.locator('#geography')
  await expect(page.locator('#date')).toHaveValue('1500')
  await expect(page.getByRole('button', { name: '3D city', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(city).toHaveAttribute('aria-busy', 'false')
  await page.getByRole('button', { name: 'Turn right', exact: true }).click()
  const camera = new URL(page.url()).searchParams.get('cam')
  await page.getByRole('button', { name: 'View original source' }).click()
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
  await page.getByRole('button', { name: '3D city', exact: true }).click()
  await page.getByRole('button', { name: 'Compare with Today', exact: true }).click()
  await expect(page.locator('#date')).toHaveValue('today')
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera)
  for (const id of ['1500', ...surveys.map((era) => era.id), 'today']) {
    await page.locator('#date').selectOption(id)
    await expect(city).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#map-status')).toBeHidden()
    await expect(city.locator('canvas')).toHaveCount(1)
    const params = new URL(page.url()).searchParams
    expect(params.get('view')).toBe('3d')
    expect(params.get('cam')).toBe(camera)
  }
  await page.locator('#lang').click()
  await expect(page.getByRole('button', { name: 'Città 3D', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#story')).toContainText('Questa ricostruzione')
  await expect(city).toHaveAttribute('aria-busy', 'false')
  expect(errors).toEqual([])
})

for (const asset of ['index.json', '*.json.gz']) {
  test(`a missing roof asset (${asset}) offers a working retry`, async ({ page }) => {
    const pattern = '**/roofscape/' + asset
    await page.route(pattern, route => route.fulfill({ status: 503 }))
    await page.goto('/?era=1500&view=3d')
    await expect(page.locator('#map-status')).toContainText('3D scene could not load')
    await page.unroute(pattern)
    const recovered = page.waitForResponse(r => r.url().includes('/roofscape/') && r.url().endsWith('.gz') && r.ok())
    await page.getByRole('button', { name: 'Retry', exact: true }).click()
    await recovered
    await expect(page.locator('#map-status')).toBeHidden()
  })
}

test('a survey source is accessible when WebGL is unavailable at startup', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : original.call(this, type, ...args)
    }
  })
  await page.goto('/?era=c1729&view=3d')
  await expect(page.locator('#map-status').getByRole('link', { name: 'View original source' }))
    .toHaveAttribute('href', surveys.find(era => era.id === 'c1729').url)
})

test('the Italian 1846 paving card opens only inside the traced Piazza', async ({ page }) => {
  const map = page.locator('#geography')
  const canvas = map.locator('.maplibregl-canvas')
  const card = page.locator('#info[open]')
  async function clickAt(lngLat) {
    await page.goto('/it/?era=1846&view=3d&place=piazza-san-marco&cam=' + lngLat + ',17.65,54,-18')
    await expect(map).toHaveAttribute('aria-busy', 'false')
    const { width, height } = await canvas.boundingBox()
    await canvas.click({ position: { x: width / 2, y: height / 2 } })
  }
  await clickAt('12.33817,45.43418')
  await expect(card).toContainText('1846 / san-marco-piazza-paving')
  await expect(card).toContainText('trachite')
  await expect(card).toContainText('tracciato del 1846')
  await clickAt('12.33883,45.43453')
  await expect(card.filter({ hasText: '1846 / san-marco-piazza-paving' })).toHaveCount(0)
})

test('a lost city context permits date changes, retry and the original woodcut', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/?era=1500&view=3d')
  const city = page.locator('#geography')
  const status = page.locator('#map-status')
  async function loseContext() {
    await expect(city).toHaveAttribute('aria-busy', 'false')
    const extension = await city.locator('canvas').evaluateHandle(el =>
      el.getContext('webgl2').getExtension('WEBGL_lose_context'))
    await extension.evaluate(ext => ext.loseContext())
    await expect(status).toContainText('3D scene could not load')
    return extension
  }
  const extension = await loseContext()
  await page.locator('#date').selectOption('c1729')
  await expect(status.getByRole('link', { name: 'View original source' })).toBeVisible()
  await extension.evaluate(ext => ext.restoreContext())
  await expect(status).toBeHidden()
  await expect(city).toHaveAttribute('aria-busy', 'false')
  await loseContext()
  await status.getByRole('button', { name: 'Retry' }).click()
  await expect(status).toBeHidden()
  await page.locator('#date').selectOption('1500')
  await loseContext()
  await status.getByRole('button', { name: 'View original source' }).click()
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
  expect(errors).toEqual([])
})

test('context loss during an edition change restores the new city', async ({ page }) => {
  await page.goto('/?era=1500&view=3d')
  const city = page.locator('#geography')
  await expect(city).toHaveAttribute('aria-busy', 'false')
  const context = await page.evaluateHandle(() => {
    const canvas = document.querySelector('#geography canvas')
    const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    // MapLibre loads the next style on an animation frame. Hold that frame
    // until the browser delivers the real context-loss event.
    const frame = window.requestAnimationFrame
    window.requestAnimationFrame = () => 0
    const date = document.querySelector('#date')
    date.value = 'c1729'
    date.dispatchEvent(new Event('change'))
    extension.loseContext()
    return { extension, frame }
  })
  await expect(page.locator('#map-status')).toContainText('3D scene could not load')
  const tile = page.waitForResponse(r => r.url().includes('/city/tiles/') && r.ok(), { timeout: 5000 })
  await context.evaluate(({ extension, frame }) => {
    window.requestAnimationFrame = frame
    extension.restoreContext()
  })
  await tile
  await expect(city).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#map-status')).toBeHidden()
  await expect(page.locator('#date')).toHaveValue('c1729')
})

test('inspect grades, a cadastral source and a saved route across editions and languages', async ({ page }) => {
  await page.goto('/?view=3d&era=1846&place=ponte-dell-accademia')
  const inspect = page.getByRole('button', { name: 'Inspect the reconstruction' })
  await inspect.click()
  await expect(page.getByRole('dialog')).toContainText('Open channel')
  await page.locator('[name="inspection"]').selectOption('date')
  await page.getByRole('button', { name: 'Show on map' }).click()
  await expect(page.locator('#review-key')).toContainText('D · Placeholder')
  const camera = new URL(page.url()).searchParams.get('cam')
  await page.locator('#date').selectOption('1997')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  expect(new URL(page.url()).searchParams.get('cam')).toBe(camera)
  await inspect.click()
  await page.locator('[name="stop"]').selectOption('sacca-fisola')
  await page.getByRole('button', { name: 'Go to view' }).click()
  expect(new URL(page.url()).searchParams.get('place')).toBe('sacca-fisola')
  await inspect.click()
  await page.locator('[name="inspection"]').selectOption('cadastre')
  await page.getByRole('button', { name: 'Show on map' }).click()
  await expect(page.locator('#review-key')).toContainText('CC BY 4.0')
  await page.locator('#lang').click()
  await expect(page.locator('#review-key')).toContainText('Catasto napoleonico del 1808')
  await expect(page.locator('#map-status')).toBeHidden()
})

test('a sampled building reopens at its recorded camera with a readable feature ID', async ({page}) => {
  await page.goto('/?era=1846&view=3d')
  await page.locator('[data-review]').click()
  await page.locator('#sample-chooser summary').click()
  const sample = page.locator('#sample-form option:not([disabled])').first()
  await expect(sample).toBeAttached()
  const id = await sample.getAttribute('value')
  await page.locator('#sample-form button').click()
  expect(new URL(page.url()).searchParams.get('building')).toBe(id)
  await page.reload()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy','false')
  await page.locator('[data-open-building]').click()
  await expect(page.getByRole('dialog')).toContainText(id)
})

test('Dorsoduro 1846 draw 9 keeps its shared camera and explains the omitted volume', async ({ page }) => {
  const id = 'osm-1388413090-8089bb8fb4fe4e99'
  const city = page.locator('#geography')
  const record = page.getByRole('dialog')
  await page.goto('/?era=1846&view=3d')
  await page.locator('[data-review]').click()
  await page.locator('#sample-chooser summary').click()
  await page.locator('#sample-form select').selectOption(id)
  await expect(page.locator('#sample-form option:checked')).toContainText('Modern volume omitted in 1846')
  await page.locator('#sample-form button').click()
  await expect(page.locator('#review-key')).toContainText('Modern volume omitted in 1846')

  const shared = new URL(page.url())
  expect(shared.searchParams.get('building')).toBe(id)
  expect(shared.searchParams.get('cam')).toBe('12.31462,45.43173,18.00,42.0,15.0')
  await page.reload()
  await expect(city).toHaveAttribute('aria-busy', 'false')
  await page.locator('[data-open-building]').click()
  await expect(record).toContainText(id)
  await expect(record).toContainText('The 1846 model omits the entire modern building volume.')
  await expect(record).toContainText('ASVE_MA_003278')

  shared.pathname = '/it/'
  await page.goto(shared.href)
  await expect(city).toHaveAttribute('aria-busy', 'false')
  await page.locator('[data-open-building]').click()
  await expect(record).toContainText('Il modello del 1846 omette l’intero volume moderno.')
  await expect(record).toContainText('ASVE_MA_003278')
})

test('a phone-sized map frames a dated tracing and opens its Italian source record', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/it/?era=c1729&view=3d')
  await page.locator('#peek').click()
  await page.locator('[data-review]').click()
  await page.locator('#trace-chooser summary').click()
  await page.locator('#trace-form select').selectOption('san-marco-rialto-fontego-side')
  await page.locator('#trace-form button').click()
  const city = page.locator('#geography')
  await expect(city).toHaveAttribute('aria-busy','false')
  await expect(page.locator('#review-key')).toContainText('corsi d’acqua attuali')
  const canvas = city.locator('canvas').first()
  const {width,height} = await canvas.boundingBox()
  await canvas.click({position:{x:width / 2,y:height / 2}})
  const record = page.getByRole('dialog')
  await expect(record).toContainText('san-marco-rialto-fontego-side')
  await expect(record).toContainText('Rio del Fontego')
  await expect(record.getByRole('link', { name:/Ughi/ })).toHaveAttribute('href', 'https://www.loc.gov/item/2006629148/')
  expect(new URL(page.url()).searchParams.get('trace')).toBe('san-marco-rialto-fontego-side')
  await page.reload()
  await page.locator('[data-open-trace]').click()
  await expect(record).toContainText('Rio del Fontego')
  await page.keyboard.press('Escape')
  const camera = new URL(page.url()).searchParams.get('cam')
  await page.locator('#peek').click()
  await page.locator('[data-compare-today]').click()
  await expect(city).toHaveAttribute('aria-busy','false')
  const params = new URL(page.url()).searchParams
  expect(params.get('era')).toBe('today')
  expect(params.get('inspect')).toBeNull()
  expect(params.get('trace')).toBeNull()
  await expect(page.locator('#credit-ctrn').getByRole('link', {name:'CTRN · ARPA Veneto'})).toBeVisible()
  expect(params.get('cam')).toBe(camera)
})

test('1997 survey layers retain their visible source and licence in both languages', async ({ page }) => {
  for (const path of ['/', '/it/']) {
    for (const inspect of ['', '&inspect=footprint']) {
      await page.goto(path + '?era=1997&view=3d' + inspect)
      const credit = page.locator('#credit-ctrn')
      await expect(credit.getByRole('link', { name: 'CTRN · ARPA Veneto' })).toBeVisible()
      await expect(credit.getByRole('link', { name: 'CC BY 3.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/3.0/')
    }
  }
})

test('opens the published 1997 west port mole tracing on either side of the model boundary', async ({ page }) => {
  const map = page.locator('#geography')
  const canvas = map.locator('canvas').first()
  for (const lng of ['12.30601', '12.30590']) {
    await test.step(lng, async () => {
      await page.goto('/?era=1997&view=3d&inspect=tracings&cam=' + lng + ',45.43610,17.4,0,0')
      await expect(map).toHaveAttribute('aria-busy', 'false')
      const { width, height } = await canvas.boundingBox()
      await canvas.click({ position: { x: width / 2, y: height / 2 } })
      await expect(page.getByRole('dialog')).toContainText('1997 / santa-croce-maritime-west-mole-1997')
    })
  }
})

test('Accademia has two district approaches and Rialto has a shared landmark route', async ({page}) => {
  await page.goto('/?era=1846&view=3d')
  const inspect = page.locator('[data-review]')
  const city = page.locator('#geography')
  async function boundary(area) {
    await inspect.click()
    await page.locator('#district-coverage summary').first().click()
    await page.locator('[data-district="' + area + '"][data-approach="boundary"]').click()
    await expect(city).toHaveAttribute('aria-busy','false')
    return new URL(page.url()).searchParams
  }
  async function rialtoRoute() {
    await inspect.click()
    await page.locator('#route-form select').selectOption('ponte-di-rialto')
    await page.locator('#route-form button').click()
    await expect(city).toHaveAttribute('aria-busy','false')
    return new URL(page.url()).searchParams.get('cam')
  }

  const sanPolo = await boundary('san-polo')
  expect(sanPolo.get('place')).toBe('ponte-di-rialto')
  const sharedRialto = await rialtoRoute()
  const sanMarco = await boundary('san-marco')
  expect(sanMarco.get('place')).toBe('ponte-dell-accademia')
  expect(await rialtoRoute()).toBe(sharedRialto)
  const dorsoduro = await boundary('dorsoduro')
  expect(dorsoduro.get('place')).toBe('ponte-dell-accademia')
  expect(sanMarco.get('cam')).not.toBe(dorsoduro.get('cam'))

  await page.locator('#date').selectOption('today')
  expect((await boundary('san-marco')).get('cam')).toBe(sanMarco.get('cam'))
  expect((await boundary('dorsoduro')).get('cam')).toBe(dorsoduro.get('cam'))
  await expect(page.locator('#map-status')).toBeHidden()
})

test('pitched city picks the visible wall ahead of a hidden roof and the owner of an exposed roof', async ({ page }) => {
  const canvas = page.locator('#geography canvas.maplibregl-canvas')
  for (const [camera, position, id] of [
    ['12.355775,45.431426,17.30,60.0,15.0', { x: 300, y: 135 }, 'osm-4101059602-c39ff7ebe8f23baa'],
    ['12.358752,45.428036,17,0,0', undefined, 'osm-19222710-d3eeaee73b1fa277'],
  ]) {
    await page.goto('/?era=1913&view=3d&place=arsenale&cam=' + camera)
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await canvas.click({ position })
    await expect(page.locator('dialog[open] .record-id')).toContainText(id)
  }
})

test('foreground 1997 San Giorgio crown owns clicks through the vector and mesh handoff', async ({ page }) => {
  const spire = 'osm-3978244592-6130e9187370a4aa'
  const belfry = 'osm-7772233822-b93d68e722cba9d2'
  const background = 'osm-1187146480-35930d12207a5eec'
  const info = page.locator('#info')
  const cases = [
    { zoom: 14.6, crown: [[622, 348], [622, 347], [622, 346]], controls: [[615, 346], [622, 353, belfry]] },
    { zoom: 15, crown: [[616, 341], [616, 340], [616, 338]], controls: [[608, 338], [616, 348, belfry]] },
    { zoom: 17.5, crown: [[483, 179], [480, 156]], controls: [
      [491, 156], [480, 147, background], [489, 237, belfry],
      [670, 257, 'osm-3978244582-ff984173b2dd1d17'], [730, 352, 'osm-8136074620-274cb794dee9ebe2'],
    ] },
    { zoom: 17.5, inspection: '&inspect=height', crown: [[480, 156]], controls: [[491, 156], [480, 145, background]] },
    { zoom: 17.5, italian: true, crown: [[480, 156]], controls: [[489, 237, belfry]] },
  ]
  for (const { zoom, inspection = '', italian, crown, controls } of cases) {
    // Select a different place so the San Giorgio label does not cover the taper.
    const path = italian ? '/it/' : '/'
    await page.goto(path + `?era=1997&view=3d&place=ponte-di-rialto&cam=12.34332,45.42939,${zoom},55,170${inspection}`)
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    for (const [x, y, id] of [...crown.map(([x, y]) => [x, y, spire]), ...controls]) {
      await test.step(`z${zoom}${inspection} ${path} at (${x}, ${y})`, async () => {
        await page.mouse.click(x, y)
        if (id) {
          await expect(info.locator('.record-id')).toHaveText('1997 / ' + id)
          if (id === spire || id === belfry) {
            await expect(info).toContainText(italian ? '69–70,5 m' : '69–70.5 m')
            await expect(info).toContainText(italian ? 'rialzo di 13,3 m' : '13.3 m rise')
          }
          await info.locator('.dismiss').click()
        } else {
          await expect(info).toBeHidden()
        }
      })
    }
  }
})

test('the 1846–1913 San Giorgio crown owns clicks through the vector and mesh handoff', async ({ page }) => {
  // The 1970 model stands from 1846, the first edition after the tower was completed in 1791 (research/notes/city/period-city.md).
  const spire = 'osm-3978244592-6130e9187370a4aa'
  const belfry = 'osm-7772233822-b93d68e722cba9d2'
  const info = page.locator('#info')
  const cases = [
    { zoom: 14.6, crown: [[622, 348], [622, 346]], controls: [[622, 353, belfry]] },
    { zoom: 15, crown: [[616, 341], [616, 338]], controls: [[616, 348, belfry]] },
    { zoom: 17.5, crown: [[483, 179], [480, 156]], controls: [[489, 237, belfry]] },
  ]
  for (const era of ['1846', 'c1863', 'c1886', '1913']) {
    for (const { zoom, crown, controls } of cases) {
      await page.goto(`/?era=${era}&view=3d&place=ponte-di-rialto&cam=12.34332,45.42939,${zoom},55,170`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      for (const [x, y, id] of [...crown.map(([x, y]) => [x, y, spire]), ...controls]) {
        await test.step(`${era} z${zoom} at (${x}, ${y})`, async () => {
          await page.mouse.click(x, y)
          await expect(info.locator('.record-id')).toHaveText(era + ' / ' + id)
          // The 1846–1913 card names the 1791 tower and the 1970 survey readings.
          await expect(info).toContainText('24 December 1791')
          await expect(info).toContainText('69–70.5 m')
          await info.locator('.dismiss').click()
        })
      }
    }
  }
})

for (const locale of ['en', 'it']) {
  test(`Fregnan evidence follows the visible courtyard face in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    const italian = locale === 'it'
    const root = italian ? '/it/' : '/'
    const map = page.locator('#geography')
    const card = page.locator('dialog[open]')
    const lot1 = 'osm-20804210-d6f167d0264d1558'
    const courtyard = '12.31679,45.42677,17.90,55,210'
    const canal = '12.31694,45.42644,17.90,50,105'
    const hue = italian ? 'La tinta storica del pastellone resta da verificare' : 'The historical pastellone hue remains unverified'

    async function open(camera, era = 'today', inspection = '') {
      await page.goto(`${root}?era=${era}&view=3d&cam=${camera}${inspection}`)
      await expect(map).toHaveAttribute('aria-busy', 'false')
      await expect(page.locator('#map-status')).toBeHidden()
    }

    async function select(x, y, id, hasEvidence = false) {
      await page.mouse.click(x, y)
      await expect(card.locator('.record-id')).toContainText(id)
      if (hasEvidence) {
        await expect(card).toContainText(italian ? 'Calcestruzzo armato prefabbricato · B · Raffigurato' : 'Prefabricated reinforced concrete · B · Depicted')
        await expect(card).toContainText(hue)
        await expect(card).toContainText('NP069743')
        await expect(card).toContainText('NP071805')
      } else {
        await expect(card).not.toContainText(/NP069743|NP071805/)
        await expect(card).not.toContainText(hue)
      }
      await page.keyboard.press('Escape')
      await expect(card).toHaveCount(0)
    }

    await open(courtyard)
    await select(625, 343, lot1, true)
    await select(600, 442, lot1) // Outer face of the same polygon.
    await select(698, 389, lot1) // Roof.
    await select(662, 542, 'osm-1388412270-6bd10960692c2b5b')
    await open('12.31679,45.42677,15.50,55,210')
    await select(638, 366, lot1, true)
    await open(canal)
    await select(560, 350, lot1) // Detached polygon with the same id.
    // The raised canal range is part of the same stock outline now that Today draws no CTRN survey walls.
    await select(525, 313, lot1)
    await open(courtyard, '1997')
    await select(632, 369, 'giudecca-ex-fregnan-lot-1-ctrn-2826081-1997')
    await open('12.31679,45.42677,17.90,45,210', '1997', '&inspect=tracings')
    await select(656, 355, 'giudecca-ex-fregnan-lot-1-ctrn-2826081-1997', true)
  })
}
