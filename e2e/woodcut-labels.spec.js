import { expect, test } from '@playwright/test'

test('woodcut names thin with zoom, hide with the toggle and are found from the keyboard', async ({ page }) => {
  await page.goto('/?era=1500&view=print')
  const names = page.getByRole('button', { name: 'Names', exact: true })
  await expect(names).toHaveAttribute('aria-pressed', 'true')
  const shown = page.locator('.woodcut-label:not([hidden])')
  await expect(shown.first()).toBeVisible()
  const close = await shown.count()

  await page.getByRole('button', { name: 'Whole print' }).click()
  await expect(page.locator('.woodcut-closer')).toBeVisible()
  await expect.poll(() => shown.count()).toBeLessThan(close)

  const search = page.getByRole('searchbox', { name: 'Find a name on the print' })
  await search.fill('frari')
  const results = page.locator('.woodcut-results button')
  await expect(results.first()).toHaveText('Church of Santa Maria Gloriosa dei Frari')
  await search.press('ArrowDown')
  await expect(results.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('Church of Santa Maria Gloriosa dei Frari')
  await expect(page.locator('.woodcut-label.is-chosen')).toHaveText('Church of Santa Maria Gloriosa dei Frari')
  await expect(page.locator('.woodcut-closer')).toBeHidden()

  await names.click()
  await expect(names).toHaveAttribute('aria-pressed', 'false')
  await expect(shown).toHaveCount(1)
  await search.fill('')
  await expect(shown).toHaveCount(0)
})
