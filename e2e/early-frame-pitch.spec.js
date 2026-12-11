import { expect, test } from '@playwright/test'

test('zooming out over the early lagoon lowers the tilt before the view reaches the frame edge', async ({ page }) => {
  await page.goto('/?era=c840&view=3d&cam=12.38000,45.44500,14.50,60,20')
  const angles = page.locator('#angles')
  await expect(angles).toHaveText('60° / 20°')
  // Each press zooms out by half a level, to 12.5.
  for (let press = 0; press < 4; press++) await page.locator('[data-camera="out"]').click()
  await expect(angles).not.toHaveText(/^60°/)
  const pitch = Number((await angles.textContent()).split('°')[0])
  expect(pitch).toBeGreaterThan(0)
})
