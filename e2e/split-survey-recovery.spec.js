import { expect, test } from '@playwright/test'

test('split survey loads the selected edition after the old context restores', async ({ page }) => {
  const tile = /\/maps\/v1\/(1846|1913)\/\d+\//
  // Disable the HTTP cache so restoring a stale style also exposes its tile requests.
  await page.route(tile, route => route.continue())
  const initialTile = page.waitForResponse(response => tile.test(response.url()) && response.ok())
  await page.goto('/?era=1846&view=split')
  expect((await initialTile).url()).toContain('/1846/')
  await page.waitForLoadState('networkidle')

  const overlay = page.locator('.survey-map')
  const date = page.locator('#date')
  const context = await overlay.locator('canvas').evaluateHandle(canvas => ({
    canvas,
    extension: canvas.getContext('webgl2').getExtension('WEBGL_lose_context'),
  }))
  await context.evaluate(({ extension }) => extension.loseContext())
  await expect(overlay).toBeHidden()
  await expect(page.locator('#map-status')).toContainText('The historical map could not load')

  const requestedEditions = new Set()
  page.on('request', request => {
    const match = tile.exec(request.url())
    if (match) requestedEditions.add(match[1])
  })
  await date.selectOption('1913')
  await expect(date).toHaveValue('1913')
  await context.evaluate(({ canvas, extension }) => new Promise(resolve => {
    canvas.addEventListener('webglcontextrestored', () => resolve(), { once: true })
    extension.restoreContext()
  }))

  await expect.poll(() => [...requestedEditions]).toEqual(['1913'])
  await expect(overlay).toBeVisible()
  await expect(page.locator('#map-status')).toBeHidden()
})
