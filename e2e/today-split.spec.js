import { expect, test } from '@playwright/test'

const params = (page) => new URL(page.url()).searchParams
const settled = (page) => expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false', { timeout: 60000 })

for (const era of ['421', 'c1346', '1500', '1846', '1997']) {
  test(`${era} draws its 3D city left of the divider and Today's right of it`, async ({ page }) => {
    await page.goto(`/?era=${era}&view=3d&split=40`)
    await settled(page)
    await expect(page.locator('#geography canvas')).toHaveCount(2)
    const overlay = page.locator('.survey-map')
    await expect(overlay).toBeVisible()
    await expect(overlay).toHaveCSS('clip-path', 'inset(0px 0px 0px 40%)')
    await expect(page.locator('#divider')).toBeVisible()
    await expect(page.locator('#today-tag')).toBeVisible()
    await expect(page.locator('#historic-tag')).toBeVisible()
    expect(params(page).get('split')).toBe('40')
  })
}

test('a slow Today scene announces loading until the city draws', async ({ page }) => {
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route('**/city/tiles/**', async route => {
    await held
    await route.continue()
  })
  await page.goto('/?era=today&view=3d', { waitUntil: 'domcontentloaded' })
  const loading = page.locator('#scene-loading')
  try {
    await expect(loading).toBeVisible()
    await expect(loading).toHaveText('Loading the 3D map…')
  } finally {
    release()
  }
  await settled(page)
  await expect(loading).toBeHidden()
  // A deliberate drag outlasts the banner's delay but never requests a new scene.
  await page.mouse.move(600, 350)
  await page.mouse.down()
  await page.mouse.move(650, 350, { steps: 5 })
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'true')
  await page.waitForTimeout(450)
  await expect(loading).toBeHidden()
  await page.mouse.up()
  await settled(page)
})

test('Today has no split with itself', async ({ page }) => {
  await page.goto('/?era=today&view=3d&split=40')
  await settled(page)
  await expect(page.locator('#geography canvas')).toHaveCount(1)
  await expect(page.locator('#divider')).toBeHidden()
  expect(params(page).has('split')).toBe(false)
})

test('the Today city stays while the edition changes', async ({ page }) => {
  await page.goto('/?era=1500&view=3d&split=40')
  await settled(page)
  const today = await page.locator('.survey-map canvas').elementHandle()
  const camera = params(page).get('cam')
  await page.locator('#date').selectOption('c1346')
  await expect(page.locator('#date')).toHaveValue('c1346')
  await settled(page)
  expect(await today.evaluate(canvas => canvas.isConnected)).toBe(true)
  await expect(page.locator('.survey-map')).toBeVisible()
  await expect(page.locator('#divider')).toHaveAttribute('aria-valuetext', 'c. 1346 40%, Today 60%')
  expect(params(page).get('cam')).toBe(camera)
  expect(params(page).get('split')).toBe('40')
})

test('a lost Today map closes the split and keeps the edition', async ({ page }) => {
  await page.goto('/?era=1846&view=3d&split=40')
  await settled(page)
  await page.locator('.survey-map canvas').evaluate(canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await expect(page.locator('#divider')).toBeHidden()
  await expect(page.locator('.survey-map')).toBeHidden()
  await expect(page.locator('#notice')).toContainText('could not draw both cities')
  expect(params(page).has('split')).toBe(false)
  expect(params(page).get('era')).toBe('1846')
  await settled(page)
  await expect(page.locator('#map-status')).toBeHidden()
})

test('beyond the island model the split says what the Today side shows', async ({ page }) => {
  await page.goto('/?era=421&view=3d&place=early-torcello&cam=12.41870,45.50621,13.25,35.0,15.0&split=50')
  await settled(page)
  await expect(page.locator('#map-status')).toContainText('the Today side shows the modern lagoon')
})

test('the 3D city has a split toggle in every edition but Today', async ({ page }) => {
  const toggle = page.locator('#split-today')
  await page.goto('/?era=1500&view=3d')
  await settled(page)
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveText('Compare with Today')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#divider')).toBeVisible()
  await expect(page.locator('#peek')).toHaveAttribute('aria-expanded', 'false')
  expect(params(page).get('split')).toBe('50')
  await expect(page.locator('#survey-credit')).toContainText('Today: OpenStreetMap · OpenMapTiles · OpenFreeMap')
  await settled(page)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#divider')).toBeHidden()
  await expect(page.locator('#peek')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#geography canvas')).toHaveCount(1)
  expect(params(page).has('split')).toBe(false)
  await expect(page.locator('#survey-credit')).not.toContainText('OpenStreetMap')

  await page.locator('.segments [data-mode="print"]').click()
  await expect(toggle).toBeHidden()
  await page.goto('/?era=c700&view=flat')
  await expect(toggle).toBeHidden()
  await page.goto('/?era=today&view=3d')
  await expect(toggle).toBeHidden()
})

test('Compare with Today opens the split, and the divider moves by keyboard', async ({ page }) => {
  await page.goto('/?era=c1200&view=3d')
  await settled(page)
  await page.locator('#story [data-compare-today]').click()
  expect(params(page).get('era')).toBe('c1200')
  expect(params(page).get('split')).toBe('50')
  const divider = page.locator('#divider')
  await expect(divider).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  expect(params(page).get('split')).toBe('45')
  await expect(page.locator('.survey-map')).toHaveCSS('clip-path', 'inset(0px 0px 0px 45%)')
  await page.keyboard.press('Home')
  expect(params(page).get('split')).toBe('5')
  await page.keyboard.press('End')
  await expect(divider).toHaveAttribute('aria-valuetext', 'c. 1200 95%, Today 5%')
  await divider.locator('span').hover()
})

test('leaving the 3D city or moving to Today closes the split', async ({ page }) => {
  await page.goto('/?era=c700&view=3d&split=40')
  await settled(page)
  await page.locator('.segments [data-mode="flat"]').click()
  expect(params(page).has('split')).toBe(false)
  await page.locator('.segments [data-mode="3d"]').click()
  await expect(page.locator('#divider')).toBeHidden()

  await page.goto('/?era=1846&view=3d&split=40')
  await settled(page)
  await page.locator('#date').selectOption('today')
  await expect(page.locator('#date')).toHaveValue('today')
  await page.locator('#date').selectOption('1846')
  await expect(page.locator('#divider')).toBeHidden()
  expect(params(page).has('split')).toBe(false)
})

test('the Italian comparison handle stays draggable on a phone without moving the camera', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/it/?era=1500&view=3d')
  await settled(page)
  const toggle = page.locator('#split-today')
  await expect(toggle).toHaveText('Confronta con oggi')
  const camera = params(page).get('cam')
  await toggle.click()
  await settled(page)
  const handle = page.locator('#divider span')
  const box = await handle.boundingBox()
  expect(box.width).toBeGreaterThanOrEqual(44)
  await handle.hover()
  await page.mouse.down()
  await page.mouse.move(117, box.y + box.height / 2, { steps: 4 })
  await page.mouse.up()
  await expect.poll(() => params(page).get('split')).toBe('30')
  expect(params(page).get('cam')).toBe(camera)
  await expect(page.locator('.survey-map')).toHaveCSS('clip-path', 'inset(0px 0px 0px 30%)')
  await page.reload()
  await settled(page)
  await expect(page.locator('#divider')).toHaveAttribute('aria-valuenow', '30')
  expect(params(page).get('cam')).toBe(camera)
})

test('beyond Today’s 3D city, Compare with Today still moves to Today’s map', async ({ page }) => {
  await page.goto('/?era=c840&view=3d&place=early-torcello&cam=12.41870,45.50621,13.25,35.0,15.0')
  await settled(page)
  await page.locator('#story [data-compare-today]').click()
  expect(Object.fromEntries(params(page))).toMatchObject({ era: 'today', view: 'today', from: 'c840', fromView: '3d' })
  expect(params(page).has('split')).toBe(false)
})

test('a click on the Today side opens no record of the edition’s hidden buildings', async ({ page }) => {
  const record = page.getByRole('dialog')
  const canvas = page.locator('#geography canvas').first()
  for (const [split, opens] of [[95, true], [5, false]]) {
    await page.goto(`/?era=1846&view=3d&split=${split}`)
    await settled(page)
    const { width, height } = await canvas.boundingBox()
    await canvas.click({ position: { x: width * 0.25, y: height * 0.7 } })
    if (opens) {
      await expect(record).toBeVisible()
      await page.keyboard.press('Escape')
    } else {
      await page.waitForTimeout(1000)
      await expect(record).toBeHidden()
    }
  }
})

test('closing the split while Today is still loading leaves the edition map ready', async ({ page }) => {
  await page.goto('/?era=1500&view=3d')
  await settled(page)
  // Hold Today's tiles so the split closes before Today's city has drawn.
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route('**/city/tiles/**', async route => {
    await held
    await route.continue().catch(() => {})
  })
  await page.locator('#split-today').click()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'true')
  await page.locator('#split-today').click()
  await expect(page.locator('#divider')).toBeHidden()
  await settled(page)
  release()
})

test('the 1500 courtyard marker stays off Today’s side of the divider', async ({ page }) => {
  const courtyard = page.locator('#geography').getByRole('button', { name: /Corte Contarini/ })
  await page.goto('/?era=1500&view=3d&cam=12.33457,45.43482,18.00,0.0,0.0&split=95')
  await settled(page)
  await expect(courtyard).toBeVisible()
  const divider = page.locator('#divider')
  await divider.focus()
  await page.keyboard.press('Home')
  await expect(courtyard).toBeHidden()
  await page.keyboard.press('End')
  await expect(courtyard).toBeVisible()
})

test('a failed Today renderer closes the split and keeps the early city', async ({ page }) => {
  await page.goto('/?era=c700&view=3d')
  await settled(page)
  await page.route('**/assets/reconstruction-*.js', route => route.abort('failed'))
  await page.locator('#split-today').click()
  await expect(page.locator('#notice')).toContainText('could not draw both cities')
  await expect(page.locator('#divider')).toBeHidden()
  expect(params(page).has('split')).toBe(false)
  await settled(page)
  await expect(page.locator('#geography canvas')).toHaveCount(1)
  await expect(page.locator('#map-status')).toBeHidden()
  // Once the chunk loads again, the toggle retries it.
  await page.unroute('**/assets/reconstruction-*.js')
  await page.locator('#split-today').click()
  await settled(page)
  await expect(page.locator('#geography canvas')).toHaveCount(2)
  await expect(page.locator('#divider')).toBeVisible()
})

test('the survey and 3D comparisons remember their own divider positions', async ({ page }) => {
  await page.goto('/?era=1846&view=split&split=32')
  await page.locator('[data-mode="3d"]').click()
  await page.locator('#split-today').click()
  await page.keyboard.press('ArrowRight')
  expect(params(page).get('split')).toBe('55')
  await page.locator('[data-mode="split"]').click()
  expect(params(page).get('split')).toBe('32')
  await page.locator('[data-mode="3d"]').click()
  await page.locator('#split-today').click()
  expect(params(page).get('split')).toBe('55')
})
