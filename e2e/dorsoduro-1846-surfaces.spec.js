import { expect, test } from '@playwright/test'

// From 1846 the 1808 parcel volumes stand beside the kept stock walls. The cited parcel itself now
// encloses each registered edge, so a click there opens the parcel's own record. Each pick gives
// [x, y, bearing, owner, kind]: the enclosing parcel, a visible face or roof of the kept wall, and a neighbour.
// The stock walls at 14822 and 12813 were kept only for those retired edges, so their parcels replace them
// (research/data/domestic-facade-retirements.json) and the former roof picks open the parcel's roof.
const parcels = [
  {
    parcel: '11920', id: 'osm-18047380-908f3e9ca01f1eef', center: '12.32694,45.43524',
    picks: [[663, 367, 195, 'epfl1808-2137', 'enclosing'], [628, 354, 195, 'osm-18047380-908f3e9ca01f1eef', 'roof'],
      [792, 302, 195, 'epfl1808-2173', 'neighbor']],
  },
  {
    parcel: '14822', id: 'osm-19269730-f79c2941a3fbb3e6', center: '12.32934,45.42917',
    picks: [[654, 352, 195, 'epfl1808-5369', 'enclosing'], [640, 363, 195, 'epfl1808-5369', 'roof'],
      [513, 327, 195, 'epfl1808-5380', 'neighbor']],
  },
  {
    parcel: '12813', id: 'osm-20901570-ccdcce7d0c35b5a6', center: '12.32307,45.43566',
    // The neighbouring parcel 3152, at the floors the register names, covers the lower part of the face.
    picks: [[608, 338, 15, 'epfl1808-3131', 'enclosing'], [639, 341, 195, 'epfl1808-3131', 'roof'],
      [641, 264, 195, 'epfl1808-3151', 'neighbor']],
  },
]

const wallMaterial = { en: 'Wall material', it: 'Materiale dei muri' }
const roofMaterial = { en: 'Roof material', it: 'Materiale della copertura' }
const parcelForm = { en: 'Building from the 1808 cadastre', it: 'Edificio dal catasto del 1808' }

for (const locale of ['en', 'it']) {
  for (const record of parcels) {
    test(`1846 parcel ${record.parcel} evidence follows the documented wall face (${locale})`, async ({ page }) => {
      const path = locale === 'it' ? '/it/' : '/'
      const dialog = page.getByRole('dialog')
      let currentBearing
      for (const [x, y, bearing, owner, kind] of record.picks) {
        if (bearing !== currentBearing) {
          await page.goto(`${path}?era=1846&view=3d&place=ponte-dell-accademia&cam=${record.center},18,42,${bearing}`)
          await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
          currentBearing = bearing
        }
        await page.mouse.click(x, y)
        await expect(dialog.locator('.record-id')).toHaveText(`1846 / ${owner}`)
        await expect(dialog.getByText(new RegExp(`Sommarioni.*${record.parcel}`))).toHaveCount(0)
        if (kind === 'enclosing') await expect(dialog.getByRole('heading', { name: parcelForm[locale] })).toBeVisible()
        if (kind === 'wall' || kind === 'roof') {
          const materials = dialog.locator('[data-appearance-evidence]')
          await expect(materials.getByText(roofMaterial[locale], { exact: true })).toHaveCount(1)
          await expect(materials.getByText(wallMaterial[locale], { exact: true })).toHaveCount(kind === 'roof' ? 0 : 1)
        }
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
    })
  }
}

for (const [locale, path, ridgeY, overviewY] of [['en', '/', 358, 367], ['it', '/it/', 358, 367]]) {
  test(`1846 roof keeps its owner at a pitched ridge and at overview zoom (${locale})`, async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const materials = dialog.locator('[data-appearance-evidence]')
    // Parcel 14822 replaces the stock wall that its retired edge alone kept.
    for (const [zoom, x, y, roof] of [
      [18, 646, ridgeY, true],
      [14.9, 640, overviewY, true],
      [14.9, 637, overviewY + 4, false],
    ]) {
      await page.goto(`${path}?era=1846&view=3d&place=ponte-dell-accademia&cam=12.32934,45.42917,${zoom},42,195`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      await page.mouse.click(x, y)
      await expect(dialog.locator('.record-id'), `zoom ${zoom}, ${x}, ${y}`).toHaveText('1846 / epfl1808-5369')
      await expect(materials.getByText(roofMaterial[locale], { exact: true })).toHaveCount(1)
      await expect(materials.getByText(wallMaterial[locale], { exact: true })).toHaveCount(roof ? 0 : 1)
      await expect(dialog.getByText(/Sommarioni.*14822/)).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
}
