import { expect, test } from '@playwright/test'

const church = 'torcello-cathedral-first'
const camera = '12.41924,45.49854,17.70,45.0,0.0'
const params = page => new URL(page.url()).searchParams

for (const [path, era, label, floorDate, dedication] of [
  ['/', 'c700', 'Torcello inscription reading', 'Late seventh or early eighth century', '639 (dedication under this reading)'],
  ['/it/', 'c840', 'Lettura dell’epigrafe di Torcello', 'Fine del VII o inizio dell’VIII secolo', '639 (dedicazione secondo questa lettura)'],
]) {
  test(`keyboard switches and a shared URL restores the Torcello reading at ${path}`, async ({ page, context }) => {
    await page.goto(`${path}?era=${era}&place=early-torcello&view=3d&cam=${camera}`)
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const story = page.locator('#story')
    const reading = story.getByRole('combobox', { name: label })
    const note = story.locator('#early-inscription-note')
    await story.locator('details.readings > summary').click()
    await expect(reading).toHaveValue('lazzarini-pertusi')
    await expect(note).toContainText(`${dedication} · A`)
    await expect(note).toContainText('De Rubeis')
    await expect(note).toContainText('1895')

    await reading.focus()
    await page.keyboard.press('Tab')
    await expect(story.locator('.model-note a').first()).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(reading).toBeFocused()
    await page.keyboard.press('c')
    await expect(reading).toHaveValue('cessi')
    await expect(note).toContainText('Cittanova')
    await expect(reading).toBeFocused()
    await page.keyboard.press('g')
    await expect(reading).toHaveValue('gelichi')
    await expect(note).toContainText(`${floorDate} · C`)

    await page.locator('#share').click()
    const shared = await page.evaluate(() => navigator.clipboard.readText())
    expect(Object.fromEntries(new URL(shared).searchParams)).toMatchObject({ era, cam: camera, inscription: 'gelichi' })
    await page.goto(shared)
    await expect(story.locator('details.readings')).toHaveJSProperty('open', true)
    await expect(reading).toHaveValue('gelichi')
    await reading.focus()
    await page.keyboard.press('l')
    await expect(reading).toHaveValue('lazzarini-pertusi')
    await story.locator(`[data-review-feature="${church}"]`).click()
    const card = page.locator('#early-feature-record')
    await expect(card).toContainText(`${dedication} · A`)
    await expect(card.locator('dt').filter({ hasText: path === '/it/' ? /^Data$/ : /^Date$/ }).locator('..').locator('dd')).toHaveText('C')
    await page.keyboard.press('Escape')

    await page.locator('#date').selectOption('c540')
    await expect(reading).toHaveCount(0)
    expect(params(page).has('inscription')).toBe(false)
  })
}
