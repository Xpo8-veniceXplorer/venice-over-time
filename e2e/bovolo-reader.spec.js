import { expect, test } from '@playwright/test'

const camera = '12.33457,45.43482,18.00,0.0,0.0'
const source = 'https://www.corila.it/wp-content/uploads/2022/02/VolumeAttiRisultati2002_vol_II_r.pdf#page=85'
const wallId = 'osm-19269730-81d2e2beac69b1ba'

for (const { locale, viewport, title, district, labels, locate } of [
  {
    locale: 'en', viewport: { width: 1280, height: 800 },
    title: 'Regalzier behind the Bovolo stair', district: 'District coverage',
    labels: ['Finish and decoration', 'Qualitative colour'], locate: 'Locate courtyard',
  },
  {
    locale: 'it', viewport: { width: 390, height: 844 },
    title: 'Il regalzier dietro la scala del Bovolo', district: 'Copertura per zona',
    labels: ['Finitura e decorazione', 'Colore qualitativo'], locate: 'Localizza la corte',
  },
]) {
  test(`${locale} discovers the 1500 finding, locates the court and picks the exact wall`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    const map = page.locator('#geography')
    const dialog = page.getByRole('dialog')
    const card = dialog.locator('[data-bovolo-evidence]')
    const locator = map.getByRole('button', { name: /Corte Contarini/ })
    const entry = dialog.getByRole('button', { name: /Palazzo Contarini del Bovolo/ })
    const close = () => dialog.locator('.dismiss').click()
    async function expectCard() {
      await expect(card.getByRole('heading')).toHaveText(title)
      for (const label of labels) {
        const finding = card.locator('dl > div').filter({ hasText: label })
        await expect(finding.locator('dd strong')).toHaveText('B')
      }
      await expect(card).toContainText('0 m²')
      await expect(card.getByRole('link', { name: /p\. 73/ })).toHaveAttribute('href', source)
    }
    async function openDistrict() {
      if (viewport.width < 760) await page.locator('#peek').click()
      await page.locator('[data-review]').click()
      const coverage = dialog.locator('#district-coverage > summary')
      await expect(coverage).toContainText(district)
      await coverage.click()
    }
    async function pick(offsetX, offsetY) {
      await expect(map).toHaveAttribute('aria-busy', 'false')
      const canvas = map.locator('canvas').first()
      const { width, height } = await canvas.boundingBox()
      await canvas.click({ position: { x: width / 2 + offsetX, y: height / 2 + offsetY } })
    }

    await page.goto((locale === 'it' ? '/it/' : '/') + '?era=1500&view=3d')
    await test.step('discover the localised entry under San Marco and read the evidence', async () => {
      await openDistrict()
      await expect(entry.locator('..').getByRole('heading')).toHaveText('San Marco')
      await entry.press('Enter')
      await expect(card.getByRole('heading')).toBeFocused()
      await expectCard()
      await close()
      await expect(dialog).toBeHidden()
      await page.locator('[data-review]').click()
      await dialog.locator('#district-coverage > summary').click()
      await entry.click()
      await expectCard()
    })
    await test.step('use the overhead camera and reopen the card from the courtyard marker', async () => {
      await card.getByRole('button', { name: locate }).press('Enter')
      await expect(locator).toBeFocused()
      await expect(dialog).toBeHidden()
      expect(new URL(page.url()).searchParams.get('cam')).toBe(camera)
      await expect(map).toHaveAttribute('aria-busy', 'false')
      await expect(page.locator('#map-status')).toBeHidden()
      await locator.click()
      await expectCard()
      await close()
      await page.reload()
      expect(new URL(page.url()).searchParams.get('cam')).toBe(camera)
      await locator.click()
      await expectCard()
      await close()
    })
    await test.step('pick the palace and a neighbouring wall with real canvas clicks', async () => {
      // At zoom 18 and pitch 0 these offsets land on the measured palace wall
      // and a separate wall to its south, clear of the courtyard button. A 1500 block
      // roof unit from 1808 parcel 2559 replaces the stock neighbour there.
      await pick(-8, -3)
      await expect(dialog.locator('.record-id')).toHaveText('1500 / ' + wallId)
      await expectCard()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await pick(-7, 50)
      await expect(dialog.locator('.record-id')).toHaveText('1500 / roof-epfl1808-2559-block-20a4d6e027d2ed47')
      await expect(card).toHaveCount(0)
      await close()
    })
    await test.step('switch to c. 1729 at the same camera and pick the wall that stands there', async () => {
      await page.locator('#date').selectOption('c1729')
      await expect(locator).toBeHidden()
      // The 1500 finding keeps the stock wall in 1500 only. In c. 1729 the block roof unit stands there.
      await pick(-8, -3)
      await expect(dialog.locator('.record-id')).toHaveText('c1729 / roof-epfl1808-2581-block-20a4d6e027d2ed47')
      await expect(card).toHaveCount(0)
      await close()
      await openDistrict()
      await expect(entry).toHaveCount(0)
    })
    expect(errors).toEqual([])
  })
}

test('the courtyard marker respects the active 1500 map layer and view', async ({ page }) => {
  const map = page.locator('#geography')
  const locator = map.getByRole('button', { name: /Corte Contarini/ })
  for (const layer of ['cadastre', 'tracings']) {
    await page.goto('/?era=1500&view=3d&inspect=' + layer + '&cam=' + camera)
    await expect(map).toHaveAttribute('aria-busy', 'false')
    await expect(locator).toBeHidden()
  }
  await page.goto('/?era=1500&view=print&cam=' + camera)
  await expect(page.locator('#print')).toBeVisible()
  await expect(locator).toBeHidden()
  await page.goto('/?era=today&view=3d&cam=' + camera)
  await expect(map).toHaveAttribute('aria-busy', 'false')
  await expect(locator).toBeHidden()
})

test('Back dismisses the dated card when returning to a different edition', async ({ page }) => {
  await page.goto('/?era=c1729&view=3d')
  await page.locator('#date').selectOption('1500')
  await page.locator('[data-review]').click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('#district-coverage > summary').click()
  await dialog.locator('[data-bovolo-entry]').press('Enter')
  await expect(dialog.locator('[data-bovolo-evidence]')).toBeVisible()
  await page.goBack()
  await expect(page.locator('#date')).toHaveValue('c1729')
  await expect(dialog).toBeHidden()
})

for (const back of [false, true]) test(
  back ? 'Back cancels pending courtyard focus' : 'locating before the map loads focuses the courtyard on arrival',
  async ({ page }) => {
    const chunk = /\/assets\/geography-[^/]+\.js$/
    let resume
    const loading = new Promise(resolve => { resume = resolve })
    await page.route(chunk, async route => {
      await loading
      await route.continue()
    })
    await page.goto('/?era=1500&view=3d&cam=12.33462,45.43482,17.70,0.0,0.0', { waitUntil: 'domcontentloaded' })
    await page.locator('[data-review]').click()
    const dialog = page.getByRole('dialog')
    await dialog.locator('#district-coverage > summary').click()
    await dialog.locator('[data-bovolo-entry]').press('Enter')
    await dialog.locator('[data-bovolo-locate]').press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('#bovolo-courtyard')).toHaveCount(0)
    if (back) {
      await page.goBack()
      await expect(page).toHaveURL(/cam=12.33462/)
    }
    resume()
    const marker = page.locator('#bovolo-courtyard')
    await expect(marker).toBeVisible()
    if (back) {
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      await expect(marker).not.toBeFocused()
    } else await expect(marker).toBeFocused()
  },
)
