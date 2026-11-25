import { expect, test } from '@playwright/test'

for (const [path, title] of [
  ['/', 'Inspect the reconstruction'],
  ['/it/', 'Esamina la ricostruzione'],
]) {
  test(`the Accademia inspector is reachable from the story panel (${path})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(path)
    await page.locator('#date').selectOption('c1886')
    await page.locator('#query').fill('Accademia')
    await page.locator('#place-list [data-place="ponte-dell-accademia"]').click()
    await page.evaluate(() => document.fonts.ready)

    const inspect = page.getByRole('button', { name: title, exact: true })
    const dialog = page.getByRole('dialog')
    const detail = page.locator('#detail')
    await detail.hover()
    await page.mouse.wheel(0, 12)
    await expect.poll(() => detail.evaluate(el => el.scrollTop)).toBeGreaterThan(0)

    for (const width of [1280, 1240, 1366]) {
      await page.setViewportSize({ width, height: 800 })
      const { x, y } = await inspect.evaluate(el => {
        const { left, top, width, height } = el.getBoundingClientRect()
        return { x: left + width / 2, y: top + height / 2 }
      })
      // A locator click would scroll the clipped button into view before testing its hit target.
      expect(await inspect.evaluate((el, point) => document.elementFromPoint(point.x, point.y) === el, { x, y })).toBe(true)
      await page.mouse.click(x, y)
      await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }

    await page.locator('#date').selectOption('1913')
    await expect(page.locator('#chips [data-era="1913"]')).toHaveAttribute('aria-pressed', 'true')
    const map = page.locator('#geography')
    await expect(map).toHaveAttribute('aria-busy', 'false')
    const camera = () => new URL(page.url()).searchParams.get('cam')
    const originalCamera = camera()
    await page.locator('[data-camera="right"]').click()
    await expect.poll(camera).not.toBe(originalCamera)

    await detail.hover()
    await page.mouse.wheel(0, 330)
    await expect.poll(() => detail.evaluate(el => el.scrollTop)).toBeGreaterThan(240)
    await page.locator('#map-credit a:visible').last().focus()
    await page.keyboard.press('Tab')
    await expect(inspect).toBeFocused()
    const source = page.locator('#story .citation').first()
    await page.keyboard.press('Tab')
    await expect(source).toBeFocused()
    expect(await source.evaluate(el => {
      const { left, top, width, height } = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(left + width / 2, top + height / 2))
    })).toBe(true)
    await page.keyboard.press('Shift+Tab')
    await expect(inspect).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(inspect).toBeFocused()

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#peek')).toHaveAttribute('aria-expanded', 'false')
    await expect(inspect).toBeHidden()
    await page.locator('#peek').click()
    await expect(page.locator('#sheet-slot .model-actions').getByRole('button', { name: title, exact: true })).toBeVisible()
    await inspect.click()
    await expect(dialog.getByRole('heading', { name: title, exact: true })).toBeVisible()
  })
}
