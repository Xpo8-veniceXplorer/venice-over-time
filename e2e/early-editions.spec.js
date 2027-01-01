import { createHash } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { editions } from '../src/catalog.js'
import { timelinePositions } from '../src/timeline.js'

const earlyIds = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']
const editionIds = [...earlyIds, '1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const churchReadings = ['cattaneo', 'forlati', 'dorigo', 'herzner']
// The slider places each edition by its year on a 0–1000 track.
const stops = timelinePositions(editions('en').map(era => era.year)).map(stop => String(Math.round(stop * 1000)))
const torcello = 'early-torcello'
const printSource = 'https://www.clevelandart.org/art/1949.565'
const torcelloSource = 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf'
const locales = {
  en: {
    path: '/', today: 'Today', flat: 'Flat', city: '3D city',
    legend: /421.*legendary/i, legendNote: /25 March 421.*Martino da Canal.*Jacopo Dondi.*choosing three consuls.*1152/i,
    dondi: 'Treccani · Jacopo Dondi’s account',
    rialto: 'Rialto tidal area',
    water: 'Provisional mean sea level scenarios', reading: 'Reconstruction of the first San Marco',
    compare: 'Compare with Today', back: 'Back to the historical edition',
    reader: 'Read the landmark index', mapFailed: /historical scene could not load/i,
    print: 'Original print', source: 'View original source',
  },
  it: {
    path: '/it/', today: 'Oggi', flat: 'In piano', city: 'Città 3D',
    legend: /421.*leggendari[oa]/i, legendNote: /25 marzo 421.*Martino da Canal.*Jacopo Dondi.*scelsero tre consoli.*1152/i,
    dondi: 'Treccani · Il racconto di Jacopo Dondi',
    rialto: 'Zona di marea di Rialto',
    water: 'Scenari provvisori del livello medio del mare', reading: 'Ricostruzione della prima basilica di San Marco',
    compare: 'Confronta con oggi', back: 'Torna all’edizione storica',
    reader: 'Leggi l’indice dei luoghi', mapFailed: /scena storica non è disponibile/i,
    print: 'Xilografia originale', source: 'Apri la fonte originale',
  },
}

const params = (page) => new URL(page.url()).searchParams
const canvas = (page) => page.locator('#geography canvas')

async function expectScene(page) {
  await expect(canvas(page)).toBeVisible()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#map-status')).toBeHidden()
}

async function mapImage(page) {
  // Hide the controls and story so changed labels cannot pass a rendering assertion.
  return canvas(page).screenshot({
    animations: 'disabled',
    style: '#app { visibility: hidden } #geography canvas { visibility: visible }',
  })
}

const hash = (image) => createHash('sha256').update(image).digest('hex')

async function expectCamera(page, camera) {
  await expect.poll(() => params(page).get('cam')).toBe(camera)
}

async function expectModernTorcello(page, camera) {
  await expect(page.locator('#date')).toHaveValue('today')
  await expect(page.locator('#map-status')).toBeHidden()
  await expectCamera(page, camera)
  await expect(page.locator('#geography .pin.selected')).toHaveAccessibleName('Torcello')
  await expect(page.locator('#geography .pin.selected')).toBeVisible()
  await expect.poll(async () => {
    const screenshot = await mapImage(page)
    return page.evaluate(async (encoded) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${encoded}`)).blob())
      const context = document.createElement('canvas').getContext('2d')
      // Inspect the centre around Torcello, away from any other coverage at the edges.
      context.drawImage(image, image.width / 4, image.height / 4, image.width / 2, image.height / 2, 0, 0, 120, 60)
      image.close()
      const { data } = context.getImageData(0, 0, 120, 60)
      const colors = new Set()
      for (let i = 0; i < data.length; i += 4) colors.add(`${data[i]},${data[i + 1]},${data[i + 2]}`)
      return colors.size
    }, screenshot.toString('base64'))
  }, { message: 'Today renders map features around Torcello' }).toBeGreaterThan(2)
}

async function share(page) {
  await page.locator('#share').click()
  const copied = () => page.evaluate(() => navigator.clipboard.readText())
  await expect.poll(copied).toBe(page.url())
  return copied()
}

async function expectTorcelloRecord(page) {
  const reader = page.locator('#reader')
  await expect(reader).toBeVisible()
  const record = reader.locator(`#read-${torcello}`)
  await expect(record.getByRole('heading', { name: 'Torcello', exact: true })).toBeVisible()
  await expect(record.locator('section h3').first()).toContainText('421')
  await expect(record.locator('section a').first()).toHaveAttribute('href', torcelloSource)
}

for (const [locale, t] of Object.entries(locales)) {
  test.describe(locale, () => {
    test('all four c. 840 directions clear the tablet controls and the phone’s source credit', async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 768 })
      // Brondolo is beside the camera controls at 180° and third in the left column at 210°.
      const bearing = locale === 'en' ? 180 : 210
      await page.goto(`${t.path}?era=c840&view=3d&place=early-malamocco&cam=12.38000,45.42000,12.35,0,${bearing}`)
      await expectScene(page)
      const directions = page.locator('#geography .edge-label')
      await expect(directions).toHaveCount(4)
      for (const label of await directions.all()) await label.click({ trial: true })
      await page.setViewportSize({ width: 320, height: 568 })
      const aboveCredit = async () => {
        const credit = await page.locator('#survey-credit').boundingBox()
        const bottom = await directions.evaluateAll(labels => Math.max(...labels.map(label => label.getBoundingClientRect().bottom)))
        expect(bottom).toBeLessThan(credit.y)
      }
      await aboveCredit()
      await page.locator('#camera-toggle').click()
      await aboveCredit()
      for (const label of await directions.all()) await label.click({ trial: true })
      // From Altinum, a turn can put all four directions on the same side.
      const turn = locale === 'en' ? 55 : 235
      await page.goto(`${t.path}?era=c840&view=3d&place=early-altinum&cam=12.39890,45.54640,12.90,0,${turn}`)
      await expectScene(page)
      await expect(page.locator('#geography .map-edge-labels > div').filter({ hasText: 'Brondolo' }).locator('.edge-label')).toHaveCount(4)
      await aboveCredit()
      for (const label of await directions.all()) await label.click({ trial: true })
      const brondolo = directions.filter({ hasText: 'Brondolo' })
      await brondolo.click()
      await expect(brondolo).toHaveAttribute('aria-pressed', 'true')
      expect(params(page).get('place')).toBe('early-brondolo')
      await page.locator('#peek').click()
      await page.locator('#story details.read-more > summary').first().click()
      await expect(page.locator('#story').getByText(/Chioggia/)).toBeVisible()
    })

    test('picks the Zattere marker from the saved Dorsoduro boundary with Places visible', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      const camera = '12.32894,45.43169,16.40,52.0,305.0'
      await page.goto(`${t.path}?view=3d&era=c1346&place=piazza-san-marco&cam=${camera}`)
      await expectScene(page)
      await expectCamera(page, camera)
      await expect(page.locator('#places')).toBeVisible()
      await page.mouse.click(137, 428)
      await expect(page.locator('dialog[open] [data-early-feature]')).toHaveValue('medieval-zattere-timber-yard')
      await expectCamera(page, camera)
    })

    test('offers comparison at every historical date and keeps late city assets out of all early scenes', async ({ page }, testInfo) => {
      test.setTimeout(Math.max(testInfo.timeout, 120_000))
      const lateAssets = []
      const errors = []
      page.on('request', (request) => {
        const path = new URL(request.url()).pathname
        if (/\/(?:city\/tiles|roofscape)\//.test(path)) lateAssets.push(path)
      })
      page.on('pageerror', (error) => errors.push(error.message))
      // Roofs load from zoom 15, so the walk starts from a shared camera above the Rialto.
      await page.goto(`${t.path}?era=421&view=3d&cam=12.33593,45.43804,16.25,35,22`)
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      const date = page.locator('#date')
      await expect(date).toHaveValue('421')
      await expect(page.getByRole('button', { name: t.city, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('#geography .pin.selected')).toHaveAccessibleName(t.rialto)
      await expectCamera(page, '12.33593,45.43804,16.25,35.0,22.0')
      expect(await date.locator('option').evaluateAll((options) =>
        options.map((option) => option.value))).toEqual(editionIds)
      await expect(date.locator('option[value="421"]')).toHaveText(t.legend)
      await expect(date.locator('option[value="today"]')).toContainText(t.today)
      await expect(page.locator('#prev')).toBeDisabled()
      await expect(page.locator('#scrub')).toHaveAttribute('max', '1000')
      await expectScene(page)

      for (const [index, id] of editionIds.entries()) {
        await test.step(id, async () => {
          await date.selectOption(id)
          await expect(date).toHaveValue(id)
          await expect(page.locator('#split-today')).toBeVisible({ visible: id !== 'today' })
          await expect(page.locator(`[data-era="${id}"]`)).toHaveAttribute('aria-pressed', 'true')
          await expect(page.locator('#scrub')).toHaveValue(stops[index])
          expect(params(page).get('era')).toBe(id)
          expect(params(page).get('view')).toBe('3d')
          await expectScene(page)
          if (earlyIds.includes(id)) {
            await expect(page.locator('#place-list [data-place="ponte-della-costituzione"]')).toHaveCount(0)
            expect(lateAssets).toEqual([])
          }
        })
      }
      await expect(page.locator('#next')).toBeDisabled()
      // The list folds to its search box on desktop until the Places toggle opens it.
      await page.locator('#places-expand').click()
      await expect(page.locator('#place-list [data-place="ponte-della-costituzione"]')).toBeVisible()
      expect(lateAssets.some((path) => path.includes('/city/tiles/'))).toBe(true)
      expect(lateAssets.some((path) => path.includes('/roofscape/'))).toBe(true)

      await page.goto(t.path)
      await expect(date).toHaveValue('1500')
      await expect(page.getByRole('button', { name: t.city, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('#geography .pin.selected')).toHaveAccessibleName('Ponte di Rialto')
      await expectCamera(page, '12.33630,45.43831,17.75,60.0,45.0')
      await expectScene(page)
      expect(errors).toEqual([])
    })

    test('reads the 421 legend and renders flat, 3D and three water levels', async ({ page }, testInfo) => {
      await page.goto(`${t.path}?era=421&view=3d&cam=12.37600,45.46900,12.25,35,22`)
      await expectScene(page)
      await expect(page.locator('#story')).toContainText(t.legendNote)
      await page.locator('#story [data-info]').click()
      const sources = page.getByRole('dialog')
      await expect(sources.getByRole('link', { name: 'Martino da Canal · Les Estoires de Venise · Polidori, p. 274', exact: true }))
        .toHaveAttribute('href', 'https://archive.org/details/archiviostorico04patrgoog/page/274/mode/1up')
      await expect(sources.getByRole('link', { name: t.dondi, exact: true }))
        .toHaveAttribute('href', 'https://www.treccani.it/enciclopedia/iacopo-dondi-dall-orologio_(Dizionario-Biografico)/')
      await page.keyboard.press('Escape')
      const mode = page.locator('.segments')
      const flat = mode.getByRole('button', { name: t.flat, exact: true })
      const city = mode.getByRole('button', { name: t.city, exact: true })
      await expect(city).toHaveAttribute('aria-pressed', 'true')
      const cityImage = await mapImage(page)
      await flat.click()
      await expect(flat).toHaveAttribute('aria-pressed', 'true')
      await expectScene(page)
      expect(params(page).get('view')).toBe('flat')
      await expect(page.locator('#angles')).toHaveText('0° / 0°')
      const camera = params(page).get('cam')
      const water = page.getByRole('combobox', { name: t.water, exact: true })
      await page.locator('#story details.readings > summary').click()
      await expect(water).toHaveValue('working')

      const images = new Map()
      for (const level of ['low', 'working', 'high']) {
        await water.selectOption(level)
        await expect(water).toHaveValue(level)
        expect(params(page).get('water')).toBe(level)
        await expectScene(page)
        await expectCamera(page, camera)
        images.set(level, await mapImage(page))
      }
      expect(new Set([...images.values()].map(hash)).size).toBe(3)
      expect(hash(cityImage)).not.toBe(hash(images.get('working')))
      for (const level of ['low', 'high']) {
        await testInfo.attach(`421-flat-${level}`, { body: images.get(level), contentType: 'image/png' })
      }
      await city.click()
      await expect(city).toHaveAttribute('aria-pressed', 'true')
      await expectScene(page)
      expect(params(page).get('view')).toBe('3d')
      await expect(water).toHaveValue('high')
    })

    test('renders each of the four c. 840 church readings from one camera', async ({ page }, testInfo) => {
      await page.goto(`${t.path}?era=c840&view=3d&place=basilica-di-san-marco&cam=12.33984,45.43456,17.70,45,22`)
      await expectScene(page)
      const reading = page.getByRole('combobox', { name: t.reading, exact: true })
      await page.locator('#story details.readings > summary').click()
      await expect(reading).toHaveValue('dorigo')
      expect((await reading.locator('option').evaluateAll((options) =>
        options.map((option) => option.value))).sort()).toEqual([...churchReadings].sort())
      const camera = params(page).get('cam')
      const rendered = []
      for (const scholar of churchReadings) {
        await test.step(scholar, async () => {
          await reading.selectOption(scholar)
          await expect(reading).toHaveValue(scholar)
          expect(params(page).get('reading')).toBe(scholar)
          await expectScene(page)
          await expectCamera(page, camera)
          const image = await mapImage(page)
          rendered.push(hash(image))
          await testInfo.attach(`840-${scholar}`, { body: image, contentType: 'image/png' })
        })
      }
      expect(new Set(rendered).size).toBe(churchReadings.length)
    })

    test('shares and reopens a lagoon camera before and after comparing with Today', async ({ page, context }, testInfo) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      // Torcello itself now opens the 3D split. Centre just beyond the model to exercise the map fallback.
      const initialCamera = '12.41870,45.50621,13.25,35.0,15.0'
      await page.goto(`${t.path}?era=c840&view=3d&place=${torcello}&water=high&reading=dorigo&cam=${initialCamera}`)
      await expectScene(page)
      await expectCamera(page, initialCamera)
      await expect(page.locator('#story h2')).toHaveText('Torcello')
      await page.locator('[data-camera="right"]').click()
      const camera = '12.41870,45.50621,13.25,35.0,30.0'
      await expectCamera(page, camera)
      await expectScene(page)

      const reopened = await context.newPage()
      await reopened.goto(await share(page))
      await expectScene(reopened)
      await expectCamera(reopened, camera)
      await expect(reopened.locator('#date')).toHaveValue('c840')
      await expect(reopened.locator('#story h2')).toHaveText('Torcello')
      expect(Object.fromEntries(params(reopened))).toMatchObject({
        place: torcello, view: '3d', water: 'high', reading: 'dorigo',
      })

      await reopened.getByRole('button', { name: t.compare, exact: true }).click()
      await expectModernTorcello(reopened, camera)
      expect(Object.fromEntries(params(reopened))).toMatchObject({
        place: torcello, view: 'today', from: 'c840', water: 'high', reading: 'dorigo',
      })

      await page.goto(await share(reopened))
      await expectModernTorcello(page, camera)
      await testInfo.attach('today-torcello', { body: await mapImage(page), contentType: 'image/png' })
      await page.getByRole('button', { name: t.back, exact: true }).click()
      await expectScene(page)
      await expect(page.locator('#date')).toHaveValue('c840')
      await expect(page.locator('#story h2')).toHaveText('Torcello')
      await expectCamera(page, camera)
      expect(Object.fromEntries(params(page))).toMatchObject({ place: torcello, view: '3d', water: 'high', reading: 'dorigo' })
    })

    test('opens the late bridge deep links and returns from the 1500 print', async ({ page }) => {
      await page.goto(`${t.path}?era=1846&view=3d&place=ponte-dell-accademia`)
      await expectScene(page)
      await expect(page.locator('#story h2')).toHaveText('Ponte dell’Accademia')
      // The full history adds the 1852 council vote, closer to 1846 than the opening of the bridge in 1854.
      await expect(page.locator('#story .citation').first()).toHaveAttribute('href', 'https://archive.org/details/GUV1852-05/page/n47/mode/1up')
      await expect(page.locator('#story [data-year="1854"] .citation').first()).toHaveAttribute('href', 'https://air.iuav.it/handle/11578/275735')

      await page.goto(`${t.path}?era=today&view=3d&place=ponte-della-costituzione`)
      await expectScene(page)
      await expect(page.locator('#story h2')).toHaveText('Ponte della Costituzione')
      await expect(page.locator('#story .across .current')).toHaveAttribute('data-year', '2025')
      await expect(page.locator('#story [data-year="2008"] .citation').first()).toHaveAttribute('href', /venice-tourism\.com.*constitution-bridge/)

      await page.goto(`${t.path}?era=1500&view=3d&place=ponte-di-rialto`)
      await expectScene(page)
      const camera = params(page).get('cam')
      await expect(page.locator('#story .citation').first()).toHaveAttribute('href', printSource)
      await page.getByRole('button', { name: t.source, exact: true }).click()
      await expect(page.getByRole('button', { name: t.print, exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
      await expect(page.locator('#print canvas').first()).toBeVisible()
      await page.getByRole('button', { name: t.city, exact: true }).click()
      await expectScene(page)
      await expectCamera(page, camera)
    })

    test('keeps the early record and its citation readable without WebGL or JavaScript', async ({ page, browser, baseURL }) => {
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.includes('webgl') ? null : original.call(this, type, ...args)
        }
      })
      await page.goto(`${t.path}?era=421&view=3d&place=${torcello}`)
      const status = page.locator('#map-status')
      await expect(status).toContainText(t.mapFailed)
      await status.getByRole('link', { name: t.reader, exact: true }).click()
      await expectTorcelloRecord(page)

      const staticContext = await browser.newContext({ baseURL, javaScriptEnabled: false })
      try {
        const staticPage = await staticContext.newPage()
        await staticPage.goto(`${t.path}#reader`)
        await expectTorcelloRecord(staticPage)
      } finally {
        await staticContext.close()
      }
    })
  })
}
