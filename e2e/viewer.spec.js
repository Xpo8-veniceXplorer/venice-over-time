import { expect, test } from '@playwright/test'
import surveys from '../research/data/surveys.json' with { type: 'json' }

const originalPlaceIds = [
  'ponte-di-rialto',
  'arsenale',
  'piazza-san-marco',
  'palazzo-ducale',
  'basilica-di-san-marco',
  'campanile-di-san-marco',
  'san-giorgio-maggiore',
  'il-redentore',
  'le-zitelle',
  'santa-maria-della-salute',
  'ponte-dell-accademia',
  'ca-rezzonico',
  'san-sebastiano',
  'santa-maria-dei-carmini',
  'campo-san-polo',
  'basilica-dei-frari',
  'scuola-grande-di-san-rocco',
  'san-rocco',
  'ca-pesaro',
  'fondaco-dei-turchi',
  'san-stae',
  'palazzo-mocenigo',
  'ponte-della-costituzione',
  'santa-lucia',
  'ghetto-novo',
  'ponte-delle-guglie',
  'ca-d-oro',
  'madonna-dell-orto',
  'gli-scalzi',
  'san-giobbe',
  'sant-alvise',
  'teatro-malibran',
  'santi-apostoli',
  'san-pietro-di-castello',
  'santi-giovanni-e-paolo',
  'san-francesco-della-vigna',
  'scuola-grande-di-san-marco',
  'giardini-della-biennale',
  'teatro-la-fenice',
  'teatro-goldoni',
  'biblioteca-marciana',
  'palazzo-fortuny',
  'giardini-reali',
  'via-garibaldi',
  'rio-tera-san-leonardo',
  'palazzo-venier-dei-leoni',
  'palazzo-grassi',
  'punta-della-dogana',
  'san-giovanni-decollato',
  'sacca-fisola',
]

const earlyPlaces = [
  ['early-altinum', 'Altinum', '421'],
  ['early-torcello', 'Torcello', '421'],
  ['early-olivolo', 'Olivolo', 'c700'],
  ['early-ammiana', 'San Lorenzo di Ammiana', '421'],
  ['early-lio-piccolo', 'Lio Piccolo', '421'],
  ['early-san-francesco-del-deserto', 'Riva di marea a San Francesco del Deserto', '421'],
  ['early-burano', 'Burano', 'c840'],
  ['early-mazzorbo', 'Mazzorbo', 'c1000'],
  ['early-murano', 'Murano', 'c540'],
  ['early-san-nicolo-al-lido', 'San Nicolò al Lido', 'c1100'],
  ['early-malamocco', 'Malamocco attuale', 'c840'],
  ['early-san-secondo', 'San Secondo', 'c1100'],
  ['early-san-clemente', 'San Clemente', 'c1160'],
  ['early-san-giacomo-in-paludo', 'San Giacomo in Paludo', 'c1160'],
  ['early-san-servolo', 'San Servolo', '421'],
  ['early-poveglia', 'Poveglia', 'c1000'],
  ['early-fusina', 'Fusina', 'c840'],
  ['early-cittanova', 'Sito di Cittanova', '421'],
  ['early-equilo', 'Equilo', '421'],
  ['early-sant-ilario', 'Sant’Ilario', 'c840'],
  ['early-brondolo', 'Brondolo', 'c840'],
]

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
  await page.goto('/?era=1500&view=3d')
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

test('the tall woodcut locator stays visible and clickable below the full Places list', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('/?era=1500&view=print')
  const places = page.locator('#places')
  const list = places.locator('#place-list')
  const locator = page.locator('.woodcut-locator')
  await page.locator('#places-expand').click()
  await expect(places).toBeVisible()
  await expect(list.locator('button').first()).toBeVisible()
  await expect(locator).toHaveAttribute('open', '')
  expect(await list.evaluate((el) => el.scrollHeight)).toBeGreaterThan(await list.evaluate((el) => el.clientHeight))
  const placeBox = await places.boundingBox()
  const locatorBox = await locator.boundingBox()
  expect(locatorBox.y - (placeBox.y + placeBox.height)).toBeGreaterThanOrEqual(15)
  await locator.locator('summary').click()
  await expect(locator).not.toHaveAttribute('open', '')
})

test('Whole print fits the open window again after a resize', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/?era=1500&view=print')
  const sheet = page.locator('.woodcut-sheet')
  const frame = page.locator('.woodcut-window')
  const fits = async () => {
    const [outer, inner] = [await frame.boundingBox(), await sheet.boundingBox()]
    return inner.x >= outer.x - 2 && inner.x + inner.width <= outer.x + outer.width + 2 &&
      inner.y >= outer.y - 2 && inner.y + inner.height <= outer.y + outer.height + 2
  }
  await page.getByRole('button', { name: 'Whole print' }).click()
  await expect.poll(fits).toBe(true)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect.poll(fits).toBe(true)
})

test('a zoom after Whole print survives a resize', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/?era=1500&view=print')
  const sheet = page.locator('.woodcut-sheet')
  const frame = page.locator('.woodcut-window')
  await page.getByRole('button', { name: 'Whole print' }).click()
  await expect.poll(async () => (await sheet.boundingBox()).width).toBeLessThanOrEqual((await frame.boundingBox()).width + 2)
  // A click on the print away from the pins zooms in.
  const box = await frame.boundingBox()
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.92)
  await expect.poll(async () => (await sheet.boundingBox()).width).toBeGreaterThan((await frame.boundingBox()).width * 1.5)
  await page.waitForTimeout(1000)
  await page.setViewportSize({ width: 900, height: 800 })
  await page.waitForTimeout(500)
  expect((await sheet.boundingBox()).width).toBeGreaterThan((await frame.boundingBox()).width * 1.5)
})

test('a resize during a zoom after Whole print keeps the zoom', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto('/?era=1500&view=print')
  const sheet = page.locator('.woodcut-sheet')
  const frame = page.locator('.woodcut-window')
  await page.getByRole('button', { name: 'Whole print' }).click()
  await expect.poll(async () => (await sheet.boundingBox()).width).toBeLessThanOrEqual((await frame.boundingBox()).width + 2)
  await page.waitForTimeout(800)
  const box = await frame.boundingBox()
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.92)
  await page.setViewportSize({ width: 900, height: 800 })
  await expect.poll(async () => (await sheet.boundingBox()).width).toBeGreaterThan((await frame.boundingBox()).width * 1.5)
})

test('woodcut pins under the open Places sheet leave the tab order on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?era=1500&view=print')
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toBeVisible()
  await page.locator('#places-toggle').click()
  await expect(page.locator('#places')).toBeVisible()
  const pins = async () => page.evaluate(() => {
    const within = (/** @type {DOMRect | undefined} */ box, /** @type {number} */ x, /** @type {number} */ y) =>
      Boolean(box) && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    const card = document.getElementById('places')?.getBoundingClientRect()
    const open = document.querySelector('.woodcut-window')?.getBoundingClientRect()
    return [...document.querySelectorAll('.woodcut-pin')].filter(pin => getComputedStyle(pin).visibility === 'visible').map(pin => {
      const { x, y, width, height } = pin.getBoundingClientRect()
      const [cx, cy] = [x + width / 2, y + height / 2]
      return { under: within(card, cx, cy), open: within(open, cx, cy), tabIndex: pin.tabIndex }
    })
  })
  await expect.poll(async () => (await pins()).some(pin => pin.under)).toBe(true)
  await expect.poll(async () => (await pins()).filter(pin => pin.under).every(pin => pin.tabIndex === -1)).toBe(true)
  // A search with no matches shrinks the card and uncovers pins.
  await page.locator('#query').fill('zzzz')
  await expect.poll(async () => (await pins()).filter(pin => pin.open && !pin.under).every(pin => pin.tabIndex === 0)).toBe(true)
})

test('woodcut pins behind the cards leave the tab order', async ({ page }) => {
  await page.setViewportSize({ width: 761, height: 900 })
  await page.goto('/?era=1500&view=print&place=san-pietro-di-castello')
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toBeVisible()
  // The open list makes the Places card tall enough to cover pins.
  await page.locator('#places-expand').click()
  // Pins under a card leave the tab order; pins in the open window stay in it.
  const covered = async () => page.evaluate(() => {
    const within = (/** @type {DOMRect | undefined} */ box, /** @type {number} */ x, /** @type {number} */ y) =>
      Boolean(box) && x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    const cards = ['places', 'detail'].map(id => document.getElementById(id)?.getBoundingClientRect())
    const open = document.querySelector('.woodcut-window')?.getBoundingClientRect()
    return [...document.querySelectorAll('.woodcut-pin')].filter(pin => getComputedStyle(pin).visibility === 'visible').map(pin => {
      const { x, y, width, height } = pin.getBoundingClientRect()
      const [cx, cy] = [x + width / 2, y + height / 2]
      return { under: cards.some(card => within(card, cx, cy)), open: within(open, cx, cy), tabIndex: pin.tabIndex }
    })
  })
  await expect.poll(async () => (await covered()).some(pin => pin.under)).toBe(true)
  for (const pin of await covered()) {
    if (pin.under) expect(pin.tabIndex).toBe(-1)
    if (pin.open) expect(pin.tabIndex).toBe(0)
  }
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
  await page.goto('/?era=1500&view=3d')
  await expect(page.locator('#map-status')).toContainText('3D scene could not load')
  await page.locator('#map-status a').click()
  await expect(page.locator('#reader')).toBeVisible()
  await expect(page.locator('#read-ponte-di-rialto')).toContainText('1500')
  await page.locator('#reader header a').click()
  await page.locator('#map-status [data-source]').click()
  await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
})

for (const { path, heading, firstEdition, lastEdition, source } of [
  { path: '/', heading: 'Timeline', firstEdition: '421 · legendary · The lagoon before Venice', lastEdition: 'Today · Modern map', source: 'Source' },
  { path: '/it/', heading: 'Cronologia', firstEdition: '421 · data leggendaria · La laguna prima di Venezia', lastEdition: 'Oggi · Mappa moderna', source: 'Fonte' },
]) {
  test(`${heading} links all twenty editions without JavaScript`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
    try {
      const page = await context.newPage()
      await page.goto(path)
      await expect(page.locator('#app')).toBeHidden()
      const timeline = page.locator('#reader').getByRole('navigation', { name: heading })
      await expect(timeline.getByRole('heading', { level: 2 })).toBeVisible()
      const ids = [
        '421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500',
        'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today',
      ]
      const entries = timeline.getByRole('listitem')
      await expect(entries).toHaveCount(ids.length)
      for (const [index, id] of ids.entries()) {
        const entry = entries.nth(index)
        const edition = entry.getByRole('link').first()
        await expect(edition).toBeVisible()
        await expect(edition).toHaveJSProperty('href', new URL(`${path}?era=${id}`, baseURL).href)
        await expect(entry.getByRole('link', { name: new RegExp(`^${source} · `) })).toHaveAttribute('href', /^https:\/\//)
      }
      await expect(timeline.getByRole('link', { name: lastEdition })).toBeVisible()
      await timeline.getByRole('link', { name: firstEdition }).click()
      await expect(page).toHaveURL(`${path}?era=421`)
      await expect(timeline).toBeVisible()
    } finally {
      await context.close()
    }
  })
}

test('the Italian index preserves historic places, dates, and sources without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto('/it/')
    const reader = page.locator('#reader')
    const place = (id) => reader.locator(`#read-${id}`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'it')
    expect(await page.locator('link[rel="alternate"][hreflang="en"]').evaluate(link => new URL(link.href).pathname)).toBe('/')
    expect(await page.locator('link[rel="alternate"][hreflang="it"]').evaluate(link => new URL(link.href).pathname)).toBe('/it/')
    await expect(page.locator('#app')).toBeHidden()
    await expect(reader.getByRole('heading', { level: 2, name: 'Indice dei luoghi' })).toBeVisible()

    const expectedIds = [...originalPlaceIds, 'ponte-degli-scalzi', ...earlyPlaces.map(([id]) => id)]
    const articles = reader.getByRole('article')
    await expect(articles).toHaveCount(expectedIds.length)
    expect(await articles.evaluateAll((nodes) =>
      nodes.map((node) => node.id.replace(/^read-/, '')).sort(),
    )).toEqual(expectedIds.sort())

    for (const id of originalPlaceIds) {
      const article = place(id)
      await expect(article.getByRole('heading', { level: 2 })).toHaveText(/\S/)
      await expect(article.locator('section a').first()).toHaveAttribute('href', /^https:\/\//)
    }

    for (const [id, name, era] of earlyPlaces) {
      const article = place(id)
      await expect(article.getByRole('heading', { level: 2 })).toHaveText(name)
      await expect(article.getByRole('link', { name: /^Mappa · / })).toHaveAttribute(
        'href',
        `../it/?view=flat&era=${era}&place=${id}`,
      )
      await expect(article.locator('section a').first()).toHaveAttribute('href', /^https:\/\//)
    }

    const rialto = place('ponte-di-rialto')
    const torcello = place('early-torcello')
    await expect(rialto.locator('section h3')).toHaveText([
      /^1500 · /, /^1588 · /, /^1590 · /, /^1591 · /, /^1729 · /, /^2016 · /,
    ])
    await expect(rialto.locator('section a').first()).toHaveAttribute(
      'href',
      'https://www.clevelandart.org/art/1949.565',
    )
    await expect(torcello.locator('section h3')).toHaveText([
      '421 · Frequentazione tardoromana a Torcello',
      '540 circa · L’abitato prima del battistero',
      '700 circa · Dal magazzino alle abitazioni lignee',
      '840 circa · Le abitazioni precedenti e il sito episcopale',
      '1000 circa · La cattedrale del vescovo Valerio',
      '1050 circa · La cattedrale orseoliana sopraelevata',
      '1100 circa · La cattedrale e gli edifici vicini',
      '1120 circa · La datazione di Santa Fosca',
      '1160 circa · Santa Fosca e le acque di pesca',
      '1200 circa · Il complesso della cattedrale dopo il 1008',
      '1346 circa · La cattedrale e l’altare di Santa Fosca',
    ])
    await expect(torcello.locator('section a').first()).toHaveAttribute(
      'href',
      'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf',
    )

    const scalzi = place('ponte-degli-scalzi')
    await expect(scalzi.getByRole('heading', { level: 2 })).toHaveText('Ponte degli Scalzi')
    await expect(scalzi.locator('section h3')).toHaveText([
      '1858 · Il primo ponte della stazione',
      '1934 · Apre l’arcata in pietra di Miozzi',
    ])
    await expect(scalzi.locator('section').first().getByRole('link')).toHaveAttribute(
      'href',
      'https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/103-ponti-degli-scalzi',
    )

    const earlyMap = torcello.getByRole('link', { name: 'Mappa · 421 · data leggendaria' })
    await earlyMap.click()
    await expect(page).toHaveURL('/it/?view=flat&era=421&place=early-torcello')
    await expect(torcello).toBeVisible()
  } finally {
    await context.close()
  }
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
  await page.goto('/?era=1500&view=3d')
  const result = page.locator('#place-list [data-place="arsenale"]')
  // The desktop list folds to its search box until the Places toggle opens it.
  await page.locator('#places-expand').press('Enter')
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
