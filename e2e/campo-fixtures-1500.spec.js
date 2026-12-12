import { test, expect } from '@playwright/test'

test('a wellhead and the San Luca flagstaff open their own evidence records in 1500', async ({ page }) => {
  const card = page.locator('[data-campo-fixture-record]')
  // Each camera centres on a fixture, so its foot stands at the middle of the map.
  const centre = async () => {
    const box = await page.locator('#geography').boundingBox()
    return [box.x + box.width / 2, box.y + box.height / 2]
  }
  await page.goto('/?view=3d&era=1500&cam=12.32495,45.443039,18,55,20')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  const [x, y] = await centre()
  await page.mouse.click(x, y)
  await expect(card).toContainText('Wellhead, Campo San Geremia')
  await expect(card).toContainText('1500 / campo-san-geremia')
  await expect(card.locator('div').filter({ hasText: 'Date' }).locator('summary')).toHaveText('B · Depicted')
  await expect(card.getByRole('link', { name: /Jacopo de’ Barbari/ })).toBeVisible()
  await page.keyboard.press('Escape')

  await page.goto('/?view=3d&era=1500&cam=12.33524,45.435831,18,55,20')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await page.mouse.click(x, y - 3)
  await expect(card).toContainText('Flagstaff, Campo San Luca')
  await expect(card.locator('div').filter({ hasText: 'Roof' }).locator('summary')).toHaveText('N · Not applicable')
  await expect(card.getByRole('link', { name: /Tiepolo conspiracy/ })).toBeVisible()

  // c. 1729 to c. 1886 keep the wellheads; 1913 and later draw neither.
  await page.goto('/?view=3d&era=1913&cam=12.32495,45.443039,18,55,20')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await page.mouse.click(x, y)
  await expect(card).toHaveCount(0)
})
