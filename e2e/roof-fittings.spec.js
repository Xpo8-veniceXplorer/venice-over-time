import { test, expect } from '@playwright/test'

test('a painted chimney and an ordinary stack open their own evidence records', async ({ page }) => {
  await page.goto('/?view=3d&era=1500&place=ponte-di-rialto&cam=12.33478,45.43763,17.25,60,49')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  const card = page.locator('[data-roof-fitting-record]')
  // The chimney's wall takes the 1500 roof unit's height (bake-i3-corrections.json), so the stack stands higher.
  await page.mouse.click(452, 522)
  await expect(card).toContainText('San Silvestro, large left chimney')
  await expect(card.locator('div').filter({ hasText: 'Appearance' }).locator('dd')).toHaveText('B')
  await expect(card.getByRole('link', { name: /Carpaccio/ })).toHaveAttribute('href',
    'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-rialto/')
  await page.keyboard.press('Escape')

  // The 1500 block roof units take the ordinary fittings. This stack stands on the unit of 1808 parcel 15041.
  await page.mouse.click(151, 471)
  await expect(card).toContainText('Inverted-cone chimney')
  await expect(card).toContainText('1500 / roof-epfl1808-15041-')
  await expect(card.locator('div').filter({ hasText: 'Appearance' }).locator('dd')).toHaveText('C')
  await expect(card.getByRole('link', { name: /de’ Barbari/ })).toBeVisible()
})
