import { expect, test } from '@playwright/test'

test('the map credit names the 1808 register and the CTRN survey only where the view draws them', async ({ page }) => {
  const register = page.locator('#credit-epfl-1808')
  const survey = page.locator('#credit-ctrn')
  for (const [query, shown] of [
    ['?era=1500&view=3d', true],
    ['?era=1846&view=3d', true],
    ['?era=c1346&view=flat', true],
    ['?era=1846&view=historic', false],
    ['?era=1846&view=3d&inspect=cadastre', false],
    ['?era=421&view=3d', false],
  ]) {
    await test.step(query, async () => {
      await page.goto('/' + query)
      for (const credit of [register, survey]) await (shown ? expect(credit).toBeVisible() : expect(credit).toBeHidden())
    })
  }
  await page.goto('/it/?era=1913&view=3d')
  await expect(register.getByRole('link', { name: 'Catasto napoleonico · EPFL' })).toHaveAttribute('href', 'https://doi.org/10.5281/zenodo.16761169')
  await expect(register.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/')
})

for (const [path, name] of [['/', 'Third-party notices'], ['/it/', 'Licenze di terze parti']]) {
  test(`the reader links the licence notices of the bundled libraries and font (${path})`, async ({ page, request }) => {
    await page.goto(path + '#reader')
    const href = await page.locator('#reader').getByRole('link', { name }).getAttribute('href')
    const response = await request.get(new URL(href, page.url()).href)
    expect(response.ok()).toBe(true)
    const notices = await response.text()
    for (const entry of [/^maplibre-gl \d/m, /^three \d/m, /^openseadragon \d/m, /^@fontsource-variable\/plus-jakarta-sans \d/m])
      expect(notices).toMatch(entry)
    expect(notices).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })
}
