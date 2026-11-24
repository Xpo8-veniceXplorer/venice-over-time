import { expect, test } from '@playwright/test'

const church = 'san-marco-giorgio-church-1997'
const camera = '12.34331,45.42937,17.40,0.0,0.0'

for (const [path, viewport] of [
  ['/', { width: 1280, height: 800 }],
  ['/it/', { width: 390, height: 844 }],
]) {
  test(`1997 tracing selection, focus and history in ${path}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const open = page.locator('[data-open-trace]')
    const dialog = page.getByRole('dialog')
    const map = page.locator('#geography')
    const canvas = map.locator('canvas').first()
    const search = () => new URL(page.url()).searchParams
    const base = path + '?view=3d&inspect=tracings&place=san-giorgio-maggiore&cam=' + camera
    await page.goto(base + '&era=1997')
    await expect(map).toHaveAttribute('aria-busy', 'false')

    // This interior point is shared by the church plan and the island outline.
    const { width, height } = await canvas.boundingBox()
    await canvas.click({ position: { x: width / 2 - 26, y: height / 2 - 15 } })
    await expect(dialog).toContainText(church)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(canvas).toBeFocused()

    await page.reload()
    await expect(open).toContainText(church)
    await open.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toContainText(church)
    await page.keyboard.press('Escape')
    await expect(open).toBeFocused()

    await page.locator('#date').selectOption('1913')
    await expect(open).toHaveCount(0)
    expect(search().get('trace')).toBeNull()
    await page.goBack()
    await expect(open).toContainText(church)
    await open.press('Enter')
    await expect(dialog).toContainText(church)
    await page.goForward()
    await expect(dialog).toBeHidden()
    await expect(open).toHaveCount(0)
    expect(search().get('trace')).toBeNull()

    await page.goto(base + '&era=1913&trace=' + church)
    await expect.poll(() => search().get('trace')).toBeNull()
    await expect(open).toHaveCount(0)
    await expect(dialog).toBeHidden()
    expect(search().get('inspect')).toBe('tracings')
    expect(search().get('cam')).toBe(camera)
  })
}
