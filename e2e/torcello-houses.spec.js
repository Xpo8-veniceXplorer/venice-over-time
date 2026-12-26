import { expect, test } from '@playwright/test'

const houses = 'torcello-north-timber-houses'
const camera = '12.41924,45.49854,17.70,45.0,0.0'
const params = page => new URL(page.url()).searchParams

for (const [path, label, harbourLabel, earlier] of [
  ['/', 'Timber houses, c. 540', 'Torcello harbour, c. 540', 'Timber houses'],
  ['/it/', 'Case lignee, 540 circa', 'Porto di Torcello, 540 circa', 'Case lignee'],
]) {
  test(`the c. 540 Torcello reading switches on the earlier timber houses at ${path}`, async ({ page }) => {
    await page.goto(`${path}?era=c540&place=early-torcello&view=3d&cam=${camera}`)
    const story = page.locator('#story')
    const reading = story.getByRole('combobox', { name: label })
    const harbour = story.getByRole('combobox', { name: harbourLabel })
    await story.locator('details.readings > summary').click()
    await expect(reading).toHaveValue('')
    await expect(harbour).toHaveValue('')
    await expect(story.locator(`[data-review-feature="${houses}"]`)).toHaveCount(0)
    expect(params(page).has('houses')).toBe(false)

    await harbour.selectOption('early-quay')
    await reading.selectOption('timber-houses')
    await expect(harbour).toHaveValue('early-quay')
    await expect.poll(() => params(page).get('harbour')).toBe('early-quay')
    await expect(reading).toHaveValue('timber-houses')
    await expect.poll(() => params(page).get('houses')).toBe('timber-houses')
    await story.locator(`[data-review-feature="${houses}"]`).click()
    await expect(page.locator('#early-feature-record')).toContainText(earlier)
    await page.keyboard.press('Escape')

    await page.goto(page.url())
    await expect(harbour).toHaveValue('early-quay')
    await expect(reading).toHaveValue('timber-houses')
    await page.locator('#date').selectOption('c700')
    await expect(reading).toHaveCount(0)
    expect(params(page).has('harbour')).toBe(false)
    expect(params(page).has('houses')).toBe(false)
  })
}

test('choosing the Torcello houses keeps the c. 1200 Ca’ Loredan choice', async ({ page }) => {
  await page.goto('/?era=c1200&place=ponte-di-rialto&view=3d&arcades=possible-loredan')
  await expect.poll(() => params(page).get('arcades')).toBe('possible-loredan')
  await page.locator('#date').selectOption('c540')
  await page.locator('#places-expand').click()
  await page.locator('#place-list [data-place="early-torcello"]').click()
  await page.locator('#story').getByRole('combobox', { name: 'Timber houses, c. 540' }).selectOption('timber-houses')
  await expect.poll(() => params(page).get('houses')).toBe('timber-houses')
  await page.locator('#date').selectOption('c1200')
  await expect.poll(() => params(page).get('arcades')).toBe('possible-loredan')
  expect(params(page).has('houses')).toBe(false)
})
