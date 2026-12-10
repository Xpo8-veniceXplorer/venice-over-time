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
  await page.locator('#date').selectOption('c1346')
  await expect(page.locator('#date')).toHaveValue('c1346')
  await settled(page)
  expect(await today.evaluate(canvas => canvas.isConnected)).toBe(true)
  await expect(page.locator('.survey-map')).toBeVisible()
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

test('outside the historic centre the split says what the Today side shows', async ({ page }) => {
  await page.goto('/?era=421&view=3d&place=early-torcello&split=50')
  await settled(page)
  await expect(page.locator('#map-status')).toContainText('Today’s 3D city covers the historic centre')
})
