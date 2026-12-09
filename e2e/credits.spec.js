import { expect, test } from '@playwright/test'

for (const [path, name] of [['/', 'Third-party notices'], ['/it/', 'Licenze di terze parti']]) {
  test(`the reader links the licence notices of the bundled libraries and font (${path})`, async ({ page, request }) => {
    await page.goto(path + '#reader')
    const href = await page.locator('#reader').getByRole('link', { name }).getAttribute('href')
    const response = await request.get(new URL(href, page.url()).href)
    expect(response.ok()).toBe(true)
    const notices = await response.text()
    for (const entry of [/^maplibre-gl \d/m, /^three \d/m, /^openseadragon \d/m, /^@fontsource-variable\/roboto \d/m])
      expect(notices).toMatch(entry)
    expect(notices).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })
}
