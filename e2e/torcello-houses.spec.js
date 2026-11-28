import { expect, test } from '@playwright/test'

const houses = 'torcello-north-timber-houses'
const camera = '12.41924,45.49854,17.70,45.0,0.0'
const params = page => new URL(page.url()).searchParams

for (const [path, label, earlier] of [
  ['/', 'c. 540 reading', 'Timber houses'],
  ['/it/', 'Lettura del 540 circa', 'Case lignee'],
]) {
  test(`the c. 540 Torcello reading switches on the earlier timber houses at ${path}`, async ({ page }) => {
    await page.goto(`${path}?era=c540&place=early-torcello&view=3d&cam=${camera}`)
    const story = page.locator('#story')
    const reading = story.getByRole('combobox', { name: label })
    await expect(reading).toHaveValue('')
    await expect(story.locator(`[data-review-feature="${houses}"]`)).toHaveCount(0)
    expect(params(page).has('houses')).toBe(false)

    await reading.selectOption('timber-houses')
    await expect(reading).toHaveValue('timber-houses')
    await expect.poll(() => params(page).get('houses')).toBe('timber-houses')
    await story.locator(`[data-review-feature="${houses}"]`).click()
    await expect(page.locator('#early-feature-record')).toContainText(earlier)
    await page.keyboard.press('Escape')

    await page.goto(page.url())
    await expect(reading).toHaveValue('timber-houses')
    await page.locator('#date').selectOption('c700')
    await expect(reading).toHaveCount(0)
    expect(params(page).has('houses')).toBe(false)
  })
}
