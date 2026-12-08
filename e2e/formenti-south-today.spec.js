import { expect, test } from '@playwright/test'

const formenti = 'osm-20804300-22dc23d32e279751'
const ramoQuinto = 'osm-20804300-53dc9ee65759e2ef'

for (const locale of ['en', 'it']) {
  test(`Formenti South's dated photographs open on its Today wall (${locale})`, async ({ page }) => {
    const path = locale === 'it' ? '/it/' : '/'
    const card = page.getByRole('dialog')
    const photos = card.locator('[data-formenti-south-today-evidence]')
    for (const [era, owner, camera, inspection, visible] of [
      ['today', formenti, '12.31303,45.43222,18,45,270', 'appearance', true],
      ['today', formenti, '12.31303,45.43218,18,0,0', 'appearance', false],
      ['today', formenti, '12.31303,45.43218,18,0,0', 'roof', false],
      ['today', formenti, '12.31303,45.43222,18,45,270', '', true],
      ['today', formenti, '12.31303,45.43218,18,0,0', '', false],
      ['today', formenti, '12.31290184,45.43223621,18,45,270', '', false],
      ['1997', formenti, '12.31303,45.43222,18,45,270', 'appearance', false],
      ['today', ramoQuinto, '12.31332,45.43220,18,45,270', 'appearance', false],
    ]) {
      await page.goto(`${path}?view=3d&era=${era}&cam=${camera}${inspection ? '&inspect=' + inspection : ''}`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      await expect(page.locator('#map-status')).toBeHidden()
      await page.locator('#geography canvas').click()
      await expect(card.locator('.record-id')).toHaveText(`${era} / ${owner}`)
      await expect(photos).toHaveCount(visible ? 1 : 0)
      if (visible) {
        await photos.locator('summary').click()
        await expect(photos).toContainText(locale === 'it' ? '18 dicembre 2017' : '18 December 2017')
        await expect(photos.locator('a[target="_blank"][href*="DSC_5898"]')).toBeVisible()
      }
    }
  })
}
