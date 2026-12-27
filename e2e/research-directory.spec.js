import { expect, test } from '@playwright/test'
import { origin } from '../src/seo.js'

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
  await page.locator('#lang').click()
  await expect(page).toHaveURL(/#cited$/)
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

test('clearing a typed date, changing collection and loading more preserve the reading context', async ({ page }) => {
  await page.goto('/research/?q=1500&district=castello')
  await page.locator('[data-filter="date"]').selectOption('')
  await expect(page.locator('input[name="q"]')).toHaveValue('')
  await expect(page.locator('[data-filter="district"]')).toHaveValue('castello')
  const results = page.locator('.records .result')
  const firstNew = await results.count()
  await page.locator('.more').press('Enter')
  await expect(results.nth(firstNew)).toBeFocused()

  await page.goto('/research/?q=1500+1846')
  await page.locator('[data-filter="date"]').selectOption('')
  await expect(page.locator('input[name="q"]')).toHaveValue('1846')
  await expect(page.locator('.bar[aria-current]')).toHaveCount(0)

  await page.goto('/research/?q=rialto+1500&era=c1729')
  const places = page.locator('.tab[href*="places"]')
  const count = Number(await places.locator('.tab__count').innerText())
  await places.click()
  await expect(page.locator('.cards a')).toHaveCount(count)
})

test('each entry names its own address for search engines, and a missing entry stays out of search', async ({ page }) => {
  const canonical = page.locator('link[rel="canonical"]')
  await page.goto('/research/')
  await expect(canonical).toHaveAttribute('href', origin + '/research/')
  await page.locator('a[href="?place=ponte-di-rialto"]').first().click()
  await expect(canonical).toHaveAttribute('href', origin + '/places/ponte-di-rialto/')
  await expect(page).toHaveTitle(/^Ponte di Rialto \(Rialto Bridge\)/)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Ponte di Rialto, .+ dated events/)
  await expect(page.locator('link[hreflang="it"]')).toHaveAttribute('href', origin + '/it/places/ponte-di-rialto/')
  await page.goto('/research/?note=research%2Fnotes%2Fcity%2Fboats-1500.md')
  await expect(canonical).toHaveAttribute('href', origin + '/notes/city-boats-1500/')
  await page.goto('/research/?place=nowhere')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')
  await expect(canonical).toHaveCount(0)
})

test('a place reads without JavaScript at its own address and leads to its dates and the map', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto('/#reader')
    await page.locator('#read-ponte-di-rialto h2 a').click()
    await expect(page).toHaveURL(/\/places\/ponte-di-rialto\/$/)
    await expect(page.locator('.event', { hasText: 'Broken in the Tiepolo conspiracy' })).toBeVisible()
    await page.getByRole('link', { name: 'c. 1729', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Venice c. 1729')
    await page.locator('#lang').click()
    await expect(page).toHaveURL(/\/it\/dates\/c1729\/$/)
    await expect(page.getByRole('link', { name: 'Apri sulla mappa' })).toHaveJSProperty('href', new URL('/it/?era=c1729', baseURL).href)
  } finally {
    await context.close()
  }
})

test('a research note reads without JavaScript at its own address', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  try {
    const page = await context.newPage()
    await page.goto('/notes/')
    await page.locator('a[href$="notes/city-boats-1500/"]').click()
    await expect(page.locator('article.prose')).toContainText('1500')
    await page.locator('#lang').click()
    await expect(page).toHaveURL(/\/it\/notes\/city-boats-1500\/$/)
    await expect(page.locator('.notice--language')).toBeVisible()
  } finally {
    await context.close()
  }
})
