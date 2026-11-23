import { expect, test } from '@playwright/test'

const params = (page) => new URL(page.url()).searchParams

for (const [view, pitch] of [['3d', '0.0'], ['flat', '35.0']]) {
  test(`returns to ${view} at ${pitch}° from a reopened Today comparison`, async ({ page }) => {
    const camera = `12.41870,45.49621,13.25,${pitch},15.0`
    await page.goto(`/?era=c840&view=${view}&place=early-torcello&cam=${camera}`)
    await page.locator('#story [data-compare-today]').click()
    expect(Object.fromEntries(params(page))).toMatchObject({
      era: 'today', view: 'today', place: 'early-torcello', from: 'c840', fromView: view, cam: camera,
    })

    await page.reload()
    const cityMode = page.locator('.segments [data-mode="3d"]')
    await expect(cityMode).toBeHidden()
    await page.locator('#story [data-era="c840"]').click()
    await expect(page.locator(`.segments [data-mode="${view}"]`)).toHaveAttribute('aria-pressed', 'true')
    expect(Object.fromEntries(params(page))).toMatchObject({
      era: 'c840', view, place: 'early-torcello', cam: camera,
    })
    expect(params(page).has('from')).toBe(false)
    expect(params(page).has('fromView')).toBe(false)
  })
}
