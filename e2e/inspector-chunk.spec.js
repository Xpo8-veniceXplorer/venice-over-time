import { expect, test } from '@playwright/test'

const chunk = /\/assets\/review-reader-[\w-]+\.js$/
const view = '/?era=1846&view=3d&place=santa-maria-dei-carmini'

test('a failed inspector chunk leaves the 3D map usable and the review button retries', async ({ page }) => {
  let fail = true
  await page.route(chunk, route => fail ? route.abort('failed') : route.continue())
  await page.goto(view)
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#map-status')).toBeHidden()

  await page.locator('[data-review]').click()
  await expect(page.locator('#notice')).toHaveText('The reconstruction records could not load.')
  await expect(page.getByRole('dialog')).toBeHidden()

  fail = false
  await page.locator('[data-review]').click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Inspect the reconstruction' })).toBeVisible()
})

test('a review click made while the inspector loads is dropped after the edition changes', async ({ page }) => {
  let release
  const held = new Promise(resolve => { release = resolve })
  await page.route(chunk, async route => {
    await held
    await route.continue()
  })
  await page.goto(view)
  await page.locator('[data-review]').click()
  await page.locator('#date').selectOption('421')
  await expect(page).toHaveURL(/era=421/)

  const loaded = page.waitForResponse(chunk)
  release()
  // Importing the same chunk resolves after the app's own import has settled.
  await page.evaluate(url => import(url).then(() => undefined), (await loaded).url())
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 300)))
  await expect(page.getByRole('dialog')).toBeHidden()
})
