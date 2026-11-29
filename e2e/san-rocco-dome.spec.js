import { expect, test } from '@playwright/test'

const dome = 'osm-1388430950-e98c7e7b8d7dc461'

// The click lands on the upper cap, above the 21.5 m wall, where no wall extrusion lies under the ray.
for (const era of ['1997', 'today']) {
  test(`San Rocco's tapered dome cap opens its own evidence in ${era}`, async ({ page }) => {
    await page.goto(`/?view=3d&era=${era}&cam=12.32512,45.43705,18,55,0`)
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#map-status')).toBeHidden()
    await page.mouse.click(644, 264)
    const card = page.getByRole('dialog')
    await expect(card.locator('.record-id')).toHaveText(`${era} / ${dome}`)
    await expect(card).toContainText('a tapered metal cap rises to 26 m')
  })
}
