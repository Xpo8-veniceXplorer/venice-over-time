import { expect, test } from '@playwright/test'

const wall = 'osm-22985720-c726e98f86a3f8f3'
// The 1997 and Today height pipelines raise the house north of the wall into these views. With the CTRN
// eaves attached (PR #256) and no CTRN survey walls cutting its outline in Today, the house rises above
// the memorial at the middle pick in both editions.
const neighbour = 'osm-19269730-e7f7cb324a58f165'
const camera = 'view=3d&place=ghetto-novo&cam=12.32656,45.44547,18.00,60,315'
const picks = {
  today: [[620, 278, wall], [683, 332, neighbour], [591, 321, neighbour]],
  1997: [[632, 272, wall], [683, 332, neighbour], [591, 321, neighbour]],
}

for (const [path, frontY, photographDate, todayLimits, comparisonLimits] of [
  ['/', 315, '22 May 2014', 'Dimensions, surround material and exact colours remain unresolved.',
    'The openings, finishes and colours of the elevation on 17 September 1997 remain unresolved.'],
  ['/it/', 315, '22 maggio 2014', 'Restano da verificare dimensioni, materiale delle cornici e colori esatti.',
    'Restano da verificare aperture, finiture e colori del prospetto al 17 settembre 1997.'],
]) {
  test(`Ghetto Nuovo apartment wall picks show the evidence for each edition (${path})`, async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const frontage = dialog.locator('[data-ghetto-nuovo-frontage]')
    for (const era of ['today', '1997']) {
      await page.goto(`${path}?era=${era}&${camera}`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')

      for (const [x, y, id] of picks[era]) {
        await page.mouse.click(x, y)
        await expect(dialog.locator('.record-id')).toHaveText(`${era} / ${id}`)
        await expect(frontage).toHaveCount(0)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }

      await page.mouse.click(640, frontY)
      await expect(dialog.locator('.record-id')).toHaveText(`${era} / ${wall}`)
      await frontage.locator('summary').click()
      await expect(frontage.getByRole('link', { name: `Marc Ryckaert · ${photographDate}, R06` }))
        .toHaveAttribute('href', /Campo_del_Ghetto_Nuovo_R06\.jpg$/)
      await expect(frontage).toContainText(era === 'today' ? todayLimits : comparisonLimits)
      if (era === '1997') {
        await expect(frontage).toContainText('127160w')
        await expect(frontage.locator('a[target="_blank"][href*="pcn.minambiente.it"]')).toBeVisible()
      }
    }
  })
}

test('the adjacent 1913 frontage keeps its own evidence', async ({ page }) => {
  await page.goto(`/?era=1913&${camera}`)
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await page.mouse.click(640, 315)
  const dialog = page.getByRole('dialog')
  // From 1846 the 1808 parcel stands where the modern apartment wall is drawn later.
  await expect(dialog.locator('.record-id')).toHaveText('1913 / epfl1808-12874')
  await expect(dialog.locator('[data-ghetto-nuovo-frontage]')).toHaveCount(0)
})
