import { test, expect } from '@playwright/test'

test('a painted chimney and an ordinary stack open their own evidence records', async ({ page }) => {
  await page.goto('/?view=3d&era=1500&place=ponte-di-rialto&cam=12.33478,45.43763,17.25,60,49')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  const card = page.locator('[data-roof-fitting-record]')
  await page.mouse.click(456, 546)
  await expect(card).toContainText('San Silvestro, large left chimney')
  await expect(card.locator('div').filter({ hasText: 'Appearance' }).locator('dd')).toHaveText('B')
  await expect(card.getByRole('link', { name: /Carpaccio/ })).toHaveAttribute('href',
    'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-rialto/')
  await page.keyboard.press('Escape')

  await page.mouse.click(110, 492)
  await expect(card).toContainText('Inverted-cone chimney')
  await expect(card.locator('div').filter({ hasText: 'Appearance' }).locator('dd')).toHaveText('C')
  await expect(card.getByRole('link', { name: /de’ Barbari/ })).toBeVisible()
})
