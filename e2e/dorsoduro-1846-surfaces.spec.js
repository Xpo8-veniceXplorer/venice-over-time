import { expect, test } from '@playwright/test'

// Pixels on the registered edge, another wall, the roof and a neighbor, in that order.
const parcels = [
  {
    parcel: '11920', id: 'osm-18047380-908f3e9ca01f1eef', neighbor: 'osm-18047380-72c0888d78bf4663',
    center: '12.32694,45.43524',
    en: [[663, 367], [645, 398], [628, 354], [792, 302]],
    it: [[663, 367], [645, 398], [628, 354], [792, 302]],
  },
  {
    parcel: '14822', id: 'osm-19269730-f79c2941a3fbb3e6', neighbor: 'osm-19269850-b76c070c491ba177',
    center: '12.32934,45.42917',
    en: [[654, 352], [641, 370, 285], [640, 363], [513, 327]],
    it: [[654, 352], [641, 370, 285], [640, 363], [513, 327]],
  },
  {
    parcel: '12813', id: 'osm-20901570-ccdcce7d0c35b5a6', neighbor: 'osm-18047380-067f83737cfc5fc7',
    center: '12.32307,45.43566',
    en: [[608, 351, 15], [644, 370], [639, 341], [641, 264]],
    it: [[608, 351, 15], [644, 370], [639, 341], [641, 264]],
  },
]

const wallMaterial = { en: 'Wall material', it: 'Materiale dei muri' }
const roofMaterial = { en: 'Roof material', it: 'Materiale della copertura' }

for (const locale of ['en', 'it']) {
  for (const record of parcels) {
    test(`1846 parcel ${record.parcel} evidence follows the documented wall face (${locale})`, async ({ page }) => {
      const path = locale === 'it' ? '/it/' : '/'
      const dialog = page.getByRole('dialog')
      let currentBearing
      for (const [index, [x, y, bearing = 195]] of record[locale].entries()) {
        if (bearing !== currentBearing) {
          await page.goto(`${path}?era=1846&view=3d&place=ponte-dell-accademia&cam=${record.center},18,42,${bearing}`)
          await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
          currentBearing = bearing
        }
        await page.mouse.click(x, y)
        await expect(dialog.locator('.record-id')).toHaveText(`1846 / ${index === 3 ? record.neighbor : record.id}`)
        await expect(dialog.getByText(new RegExp(`Sommarioni.*${record.parcel}`))).toHaveCount(index === 0 ? 1 : 0)
        if (index !== 3) {
          const materials = dialog.locator('[data-appearance-evidence]')
          await expect(materials.getByText(roofMaterial[locale], { exact: true })).toHaveCount(1)
          await expect(materials.getByText(wallMaterial[locale], { exact: true })).toHaveCount(index === 2 ? 0 : 1)
        }
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
    })
  }
}

for (const [locale, path, ridgeY, overviewY] of [['en', '/', 358, 369], ['it', '/it/', 358, 369]]) {
  test(`1846 roof keeps its owner at a pitched ridge and at overview zoom (${locale})`, async ({ page }) => {
    const dialog = page.getByRole('dialog')
    const materials = dialog.locator('[data-appearance-evidence]')
    for (const [zoom, x, y, roof] of [
      [18, 646, ridgeY, true],
      [14.9, 640, overviewY, true],
      [14.9, 639, overviewY, false],
    ]) {
      await page.goto(`${path}?era=1846&view=3d&place=ponte-dell-accademia&cam=12.32934,45.42917,${zoom},42,195`)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      await page.mouse.click(x, y)
      await expect(dialog.locator('.record-id')).toHaveText('1846 / osm-19269730-f79c2941a3fbb3e6')
      await expect(materials.getByText(roofMaterial[locale], { exact: true })).toHaveCount(1)
      await expect(materials.getByText(wallMaterial[locale], { exact: true })).toHaveCount(roof ? 0 : 1)
      await expect(dialog.getByText(/Sommarioni.*14822/)).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
}
