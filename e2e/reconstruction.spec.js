import { expect, test } from '@playwright/test'
import surveys from '../data/surveys.json' with { type: 'json' }

test('a missing city tile reports the failure and allows recovery', async ({ page }) => {
  const tiles = '**/city/tiles/**/*.pbf'
  await page.route(tiles, route => route.fulfill({ status: 503, body: 'unavailable' }))
  await page.goto('/')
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
  await page.goto('/')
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
