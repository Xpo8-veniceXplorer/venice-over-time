import { test, expect } from '@playwright/test'

test('a person at work opens their record, and the switch hides the people and keeps it in the link', async ({ page }) => {
  const card = page.locator('#info[open] [data-person-record]')
  const toggle = page.locator('#people-toggle')
  // The camera centres on a water carrier at the San Geremia wellhead in 1500 (public/city/people/1500.json).
  // Keep the carrier at the recorded coordinate for the fixed centre click.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=3d&era=1500&cam=12.3249065,45.4430498,18,55,20')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const box = await page.locator('#geography').boundingBox()
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await expect(async () => {
    await page.mouse.click(x, y)
    await expect(card).toBeVisible({ timeout: 1000 })
  }).toPass()
  await expect(card).toContainText('Water carrier')
  await expect(card).toContainText('1500 / 1500-wells-9lpuhc')
  await expect(card).toContainText('Group sizes are illustrative')
  await expect(card.locator('div').filter({ hasText: 'Roof' }).locator('summary')).toHaveText('N · Not applicable')
  await expect(card.getByRole('link', { name: /Manente/ })).toBeVisible()
  await page.keyboard.press('Escape')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page).toHaveURL(/people=hidden/)
  await page.mouse.click(x, y)
  await expect(card).toHaveCount(0)

  // A shared link keeps them off, and the switch brings them back.
  await page.reload()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(page).not.toHaveURL(/people=/)
})

test('distant people leave black dots on the Piazza until the layer is hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=3d&era=today&cam=12.33831,45.43418,16,40,0&people=hidden')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 })
  const blackPixels = async () => {
    const image = await page.locator('#geography canvas').screenshot({
      style: '#app { visibility: hidden } #geography canvas { visibility: visible }',
    })
    return page.evaluate(async encoded => {
      const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob())
      const context = document.createElement('canvas').getContext('2d')
      context.drawImage(bitmap, bitmap.width / 2 - 150, bitmap.height / 2 - 75, 300, 150, 0, 0, 300, 150)
      bitmap.close()
      const { data } = context.getImageData(0, 0, 300, 150)
      let black = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < 30) black++
      return black
    }, image.toString('base64'))
  }
  const empty = await blackPixels()
  await page.locator('#people-toggle').click()
  await expect.poll(blackPixels).toBeGreaterThan(empty + 100)
  await page.locator('#people-toggle').click()
  await expect.poll(blackPixels).toBeLessThan(empty + 20)
})
