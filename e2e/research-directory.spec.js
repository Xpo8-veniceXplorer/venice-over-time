import { expect, test } from '@playwright/test'

for (const [path, detail, withheld] of [
  ['/research/', 'arched water door', 'Only the catalogue description is available'],
  ['/it/research/', 'porta d’acqua ad arco', 'È disponibile soltanto la descrizione del repertorio'],
]) {
  test(`a reader finds the cross-canal photograph and the limits of its evidence at ${path}`, async ({ page }) => {
    await page.goto(path + '?q=IF56348&district=cannaregio&era=1913')
    await page.locator('a.result').filter({ hasText: 'IF56348' }).click()
    const record = page.locator('article.panel details').filter({ hasText: 'cannaregio-mendicanti-house-1913' })
    await record.locator('summary').click()
    await expect(record).toContainText(detail)

    await page.goto(path + '?tab=questions&q=city-east-santa-maria-nova-demolition')
    const gap = page.locator('.gap')
    await expect(gap).toHaveCount(1)
    await expect(gap).toContainText('Combatti')
    await gap.locator('a[href*="santa-maria-nova-1846"]').click()
    await expect(page.locator('[data-note]')).toContainText('3031')

    await page.goto(path + '?q=121225973&district=castello&era=1500')
    await expect(page.locator('a.result')).toHaveCount(0)
    await page.goto(path + '?q=121225973&district=cannaregio&era=1846')
    await page.locator('a.result').filter({ hasText: 'Nuova planimetria' }).click()
    const panel = page.locator('article.panel')
    await expect(panel.locator('dl')).toContainText(path === '/research/' ? 'public domain' : 'pubblico dominio')
    await expect(panel.locator('details').filter({ hasText: 'epfl1808-7983' }).locator('summary')).toContainText('1846')
    await expect(panel.locator('a[href*="period-city%2Fevents.json"]')).toHaveCount(1)

    await page.goto(path + '?ae=cannaregio%2F1846')
    const sidebar = page.locator('aside.rail')
    await expect(sidebar.getByRole('link', { name: /Cannaregio sheet XIII/ })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Dorsoduro sheet VI/ })).toHaveCount(0)

    await page.goto(path + '?ae=castello%2F1500')
    await expect(sidebar.locator('.holder').first()).toBeVisible()
    await expect(sidebar.getByRole('link', { name: /Giudecca e isole, 1841 correction/ })).toHaveCount(0)
    await expect(sidebar.locator('a[href*="district=castello"]')).toHaveAttribute('href', /era=1500/)

    const restricted = 'research/notes/city/san-vidal-register-check.md'
    await page.goto(path + '?note=' + encodeURIComponent(restricted))
    await expect(page.locator('.reader__body')).toContainText(withheld)
    await expect(page.locator('a[href*="github.com"][href$="san-vidal-register-check.md"]')).toHaveCount(0)
    await expect(page.locator('[data-note]')).toHaveCount(0)
  })
}
