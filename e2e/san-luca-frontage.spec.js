import { expect, test } from '@playwright/test'

const wallId = 'osm-19269990-0a66cfcfbd881ba0'
const neighborId = 'osm-18041640-4a30bd9d6adef691'
const camera = '12.33558,45.43629,18,20,195'

test('the San Luca lane wall, roof and neighbor retain their own dated cards', async ({ page }) => {
  const dialog = page.locator('#info[open]')
  const map = page.locator('#geography')
  const appearance = dialog.locator('[data-appearance-evidence]')
  const date = page.locator('#date')
  async function clickMap(dx, dy) {
    await expect(map).toHaveAttribute('aria-busy', 'false')
    const { width, height } = await map.locator('canvas').boundingBox()
    await map.locator('canvas').click({ position: { x: width / 2 + dx, y: height / 2 + dy } })
  }
  async function closeCard() {
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }

  await page.goto(`/?era=1500&view=3d&cam=${camera}`)
  await clickMap(3, 0)
  await expect(dialog.locator('.record-id')).toHaveText(`1500 / ${wallId}`)
  await expect(appearance).toContainText('narrow pointed windows')
  await expect(appearance).toContainText('C · Inferred')
  await expect(appearance.locator('a[href$="/art/1949.565"]')).toHaveCount(1)
  await expect(appearance.locator('a[href$="/way/180933259"]')).toHaveCount(1)
  await closeCard()

  // Dated chimneys (PR #215) now stand at the old roof pick; pick the bare roof beside them, on the two-storey wall.
  await clickMap(8, -25)
  await expect(dialog.locator('.record-id')).toHaveText(`1500 / ${wallId}`)
  await expect(appearance.locator('dt')).toHaveText(['Roof material'])
  await closeCard()

  await clickMap(-32, -62)
  await expect(dialog.locator('.record-id')).toHaveText(`1500 / ${neighborId}`)
  await expect(dialog).not.toContainText('Calle dei Fabbri')
  await closeCard()

  await date.selectOption('1846')
  await clickMap(0, -7)
  // From 1846 the 1808 parcel replaces the stock wall at the lane.
  await expect(dialog.locator('.record-id')).toHaveText('1846 / epfl1808-4129')
  await expect(dialog).not.toContainText('Calle dei Fabbri')
  await closeCard()

  await page.goto(`/it/?era=c1729&view=3d&cam=${camera}`)
  await clickMap(0, -7)
  await expect(dialog.locator('.record-id')).toHaveText(`c1729 / ${wallId}`)
  await expect(appearance).toContainText('due file di finestre rettangolari')
  await expect(appearance).toContainText('C · Inferito')
  await expect(appearance.locator('a[href$="/item/2006629148/"]')).toHaveCount(1)
  await expect(appearance.locator('a[href*="/collection/400519/"]').first()).toBeAttached()
  await closeCard()

  await clickMap(8, -38)
  await expect(dialog.locator('.record-id')).toHaveText(`c1729 / ${wallId}`)
  await expect(appearance.locator('dt')).toHaveText(['Materiale della copertura'])
})

for (const path of ['/', '/it/']) {
  for (const era of ['1500', 'c1729']) {
    test(`the untreated southwest wall keeps the ordinary card (${path}, ${era})`, async ({ page }) => {
      await page.goto(`${path}?era=${era}&view=3d&cam=12.33558,45.43629,18,20,35`)
      const map = page.locator('#geography')
      await expect(map).toHaveAttribute('aria-busy', 'false')
      const canvas = map.locator('canvas')
      const { width, height } = await canvas.boundingBox()
      // In c. 1729 a taller block roof unit stands in front of the face's lower part, so pick it higher up.
      await canvas.click({ position: { x: width / 2 - 16, y: height / 2 + 15 } })
      const dialog = page.locator('#info[open]')
      await expect(dialog.locator('.record-id')).toHaveText(`${era} / ${wallId}`)
      const appearance = dialog.locator('[data-appearance-evidence]')
      await expect(appearance).not.toContainText('Calle dei Fabbri')
      await expect(appearance.locator('a[href$="/way/180933259"]')).toHaveCount(0)
    })
  }
}
