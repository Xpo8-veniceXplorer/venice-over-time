import { expect, test } from '@playwright/test'

const mosto = 'osm-19269730-c711f427fe6cb9bd'
const dolfin = 'osm-19269730-821931ceb79590b1'
// From 1846 the 1808 parcel stands in place of the Ca’ Zago stock wall osm-19269730-cb6b657f785ee5e4.
const zago = 'epfl1808-7874'
const canalView = '12.33583,45.43970,18,60,57'
const rearView = '12.33592,45.43976,18,60,236'

for (const [path, shift, mostoTitle, dolfinTitle, heightLimit, roofLimit] of [
  ['/', 0, 'Ca’ da Mosto in the 1912 autochrome', 'Palazzo Dolfin in the 1912 autochrome',
    'scaled to the height of the atlas’s joined wall', 'ground-level openings and roof profile remain unresolved'],
  ['/it/', 0, 'Ca’ da Mosto nell’autocromia del 1912', 'Palazzo Dolfin nell’autocromia del 1912',
    'scalato all’altezza del volume murario accorpato', 'aperture a livello dell’acqua e il profilo del tetto restano da verificare'],
]) {
  test(`1913 Ca’ da Mosto evidence belongs to the visible canal strip (${path})`, async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const evidence = dialog.locator('[data-rialto-right-bank-evidence]')
    async function open(era, camera) {
      await page.goto(`${path}?era=${era}&view=3d&cam=${camera}`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    }
    async function pick(x, y, era, owner) {
      await page.mouse.click(x, y + shift)
      await expect(dialog.locator('.record-id')).toHaveText(`${era} / ${owner}`)
    }
    async function close() {
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }

    await open('1913', canalView)
    // The strip is scaled to the 12.4 m wall, so it spans more of the face (bake-i4-corrections.json).
    for (const y of [330, 353]) {
      await pick(638, y, '1913', mosto)
      await expect(evidence.locator('summary')).toHaveText(mostoTitle)
      await evidence.locator('summary').click()
      await expect(evidence.getByText(heightLimit, { exact: false })).toBeVisible()
      await expect(evidence.getByText(roofLimit, { exact: false })).toBeVisible()
      await expect(evidence.locator('a[href$="/617a7a43cf8b8968b337e65a"]')).toBeVisible()
      await close()
    }
    for (const [x, y, owner] of [[638, 310, mosto], [638, 369, mosto], [550, 359, zago]]) {
      await pick(x, y, '1913', owner)
      await expect(evidence).toHaveCount(0)
      await close()
    }
    await pick(730, 350, '1913', dolfin)
    await expect(evidence.locator('summary')).toHaveText(dolfinTitle)
    await close()

    await open('1913', rearView)
    // From 1846 the 1808 parcels behind the house, at the floors the register names, hide the lower rear picks. The
    // house rises above them at its 12.4 m parcel estimate.
    await pick(635, 345, '1913', mosto)
    await expect(evidence).toHaveCount(0)
    await close()

    await open('1997', canalView)
    await pick(638, 353, '1997', mosto)
    await expect(evidence).toHaveCount(0)
  })
}
