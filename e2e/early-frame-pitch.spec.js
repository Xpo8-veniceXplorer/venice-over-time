import { expect, test } from '@playwright/test'

test('zooming out over the early lagoon lowers the tilt before the view reaches the frame edge', async ({ page }) => {
  await page.goto('/?era=c840&view=3d&cam=12.38000,45.44500,14.50,60,20')
  const angles = page.locator('#angles')
  await expect(angles).toHaveText('60° / 20°')
  // The initial readout can appear while the map controls are still mounting.
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  // Each press zooms out by half a level, to 12.5.
  for (let press = 0; press < 4; press++) await page.locator('[data-camera="out"]').click()
  await expect.poll(() => new URL(page.url()).searchParams.get('cam')?.split(',')[2]).toBe('12.50')
  await expect(angles).not.toHaveText(/^60°/)
  const pitch = Number((await angles.textContent()).split('°')[0])
  expect(pitch).toBeGreaterThan(0)
})

test('Back from an early edition restores the later edition’s whole camera', async ({ page }) => {
  // A narrow map, so the turned c. 840 view must zoom in past 1500's view to fit the frame.
  await page.setViewportSize({ width: 1050, height: 880 })
  const saved = '12.38000,45.44500,11.50,55.0,45.0'
  const camera = () => new URL(page.url()).searchParams.get('cam')
  await page.goto('/?era=1500&view=3d&cam=' + saved)
  await expect(page.locator('#angles')).toHaveText('55° / 45°')
  await page.locator('#date').selectOption('c840')
  await expect.poll(camera).not.toBe(saved)
  await page.goBack()
  await expect.poll(() => new URL(page.url()).searchParams.get('era')).toBe('1500')
  await expect(page.locator('#angles')).toHaveText('55° / 45°')
  await expect.poll(camera).toBe(saved)
})
