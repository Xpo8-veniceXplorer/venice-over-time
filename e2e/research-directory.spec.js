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

test('map dates filter the catalogue and lead back to the same note or source', async ({ page }) => {
  await page.goto('/research/')
  const year = page.locator('.bar[data-era="1500"]')
  const sources = await year.locator('b').innerText()
  await year.focus()
  await page.keyboard.press('Enter')
  await expect(year).toHaveAttribute('aria-current', 'true')
  await expect(page.locator('.list-meta')).toContainText(sources + ' results')
  await page.locator('[data-filter="district"]').selectOption('castello')
  await page.locator('.tab[href*="notes"]').click()
  await page.locator('[data-filter="type"]').selectOption('note')
  await expect(page.locator('.list-meta')).toContainText(await year.locator('b').innerText())
  const note = page.locator('.records a.result').first()
  const title = await note.locator('.result__title').innerText()
  await note.click()
  await expect(page.locator('h1')).toHaveText(title)
  await page.getByRole('link', { name: 'Back to results' }).click()
  await expect(page.locator('.result:focus .result__title')).toHaveText(title)
  await expect(page.locator('[data-filter="district"]')).toHaveValue('castello')
  await page.locator('[data-filter="date"]').selectOption('')
  await expect(page.locator('.bar[aria-current]')).toHaveCount(0)
  await page.getByRole('link', { name: /Clear filters/ }).click()
  await page.locator('[data-filter="type"]').selectOption('dataset')
  await expect(page.locator('.records .result__kind').first()).toContainText('Data file')
})

test('a phone can follow a source into a long note and jump to its citations', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/it/research/')
  const labels = page.locator('.bar__date')
  await expect(labels.first()).toBeVisible()
  expect(await labels.evaluateAll(nodes => nodes.every(el => el.offsetWidth <= el.parentElement.clientWidth))).toBe(true)
  await page.locator('input[name="q"]').fill('de barbari 1500')
  await expect(page.locator('.bar[aria-current]')).toHaveAttribute('data-era', '1500')
  await page.locator('a.result').filter({ hasText: 'View of Venice' }).first().click()
  await page.locator('a[href="#cited"]').click()
  await page.locator('#cited a[href*="boats-1500"]').first().click()
  await expect(page.locator('[data-note]')).toContainText('1500')
  await page.locator('.rail--toc summary').click()
  await expect(page.locator('.toc a').first()).toBeVisible()
  await page.locator('a[href="#cited"]').click()
  await expect(page.locator('#cited a').first()).toBeInViewport()
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320)
})

test('the place source list includes every dot as well as the undated sources', async ({ page }) => {
  await page.goto('/research/?place=ponte-di-rialto#sources')
  const list = page.locator('#sources .source-list a')
  await expect(list.first()).toBeVisible()
  const links = await list.evaluateAll(items => items.map(item => item.getAttribute('href')))
  const dots = await page.locator('.graph a:has(circle)').evaluateAll(items => items.map(item => item.getAttribute('href')))
  expect(dots.length).toBeGreaterThan(0)
  expect(links).toEqual(expect.arrayContaining(dots))
  await expect(page.locator('.section-nav a[href="#sources"] .tab__count')).toHaveText(String(links.length))
})
