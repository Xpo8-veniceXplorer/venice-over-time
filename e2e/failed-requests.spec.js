import { expect, test } from '@playwright/test'

const rialto = '/?era=1500&view=3d&cam=12.33593,45.43804,17,45,0'
const scene = page => page.locator('#geography')
const message = page => page.locator('#map-status')

for (const file of ['city/tiles/e1500/16/35013/23461.pbf', 'roofscape/0_0.json.gz', 'city/revisions.geojson']) {
  test(`one dropped request (${file}) completes the 3D scene without a message`, async ({ page }) => {
    await page.addInitScript(() => {
      new MutationObserver(() => {
        const status = document.getElementById('map-status')
        if (status && !status.hidden && status.textContent) document.documentElement.dataset.reported = status.textContent
      }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] })
    })
    await page.route('**/' + file, route => route.abort('failed'), { times: 1 })
    const again = page.waitForResponse(response => response.url().endsWith('/' + file) && response.ok())
    await page.goto(rialto)
    await again
    await expect(scene(page)).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 })
    await expect(message(page)).toBeHidden()
    expect(await page.locator('html').getAttribute('data-reported')).toBeNull()
  })
}

test('a tile that keeps failing is asked for a few times and the message stays', async ({ page }) => {
  let asked = 0
  await page.route('**/city/tiles/e1500/16/35013/23461.pbf', route => {
    asked++
    return route.abort('failed')
  })
  await page.goto(rialto)
  await expect(message(page)).toContainText('3D scene could not load', { timeout: 20_000 })
  await page.evaluate(() => {
    new MutationObserver(() => { document.documentElement.dataset.withdrawn = 'true' })
      .observe(document.getElementById('map-status'), { attributes: true, attributeFilter: ['hidden'] })
  })
  await page.waitForTimeout(6000)
  // The view holds two copies of the tile, each asked for once and retried three times.
  expect(asked).toBeLessThanOrEqual(8)
  await expect(message(page)).toBeVisible()
  await expect(scene(page)).toHaveAttribute('aria-busy', 'false')
  expect(await page.locator('html').getAttribute('data-withdrawn')).toBeNull()
})

test('a scene that lost its connection completes once the browser is back online', async ({ page, context }) => {
  await page.goto(rialto)
  await expect(scene(page)).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 })
  await context.setOffline(true)
  await page.mouse.move(1000, 600)
  await page.mouse.down()
  await page.mouse.move(200, 200, { steps: 8 })
  await page.mouse.up()
  // The requests are given up after about 5 seconds.
  await expect(message(page)).toContainText('3D scene could not load', { timeout: 20_000 })
  await expect(scene(page)).toHaveAttribute('aria-busy', 'false')
  await context.setOffline(false)
  await expect(message(page)).toBeHidden()
  await expect(scene(page)).toHaveAttribute('aria-busy', 'false', { timeout: 20_000 })
})
