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

for (const era of ['1997', '1913']) {
  test('saved tracing recovers after an index failure in ' + era, async ({ page }) => {
    let requests = 0
    await page.route('**/district-tracings/index.json', route =>
      ++requests === 1 ? route.fulfill({ status: 503 }) : route.continue())
    const failed = page.waitForResponse(response =>
      response.url().endsWith('/district-tracings/index.json') && response.status() === 503)
    await page.goto('/?era=' + era + '&view=3d&inspect=tracings&place=san-giorgio-maggiore&cam=' + camera + '&trace=' + church)
    await failed
    const open = page.locator('[data-open-trace]')
    await expect(open).toHaveCount(0)
    await page.locator('[data-review]').click()
    await page.locator('#trace-chooser summary').click()
    await expect(page.locator('#trace-form select')).toBeVisible()
    await page.keyboard.press('Escape')
    expect(requests).toBe(2)
    const trace = () => new URL(page.url()).searchParams.get('trace')
    if (era === '1997') {
      expect(trace()).toBe(church)
      await open.click()
      await expect(page.getByRole('dialog')).toContainText(church)
    } else {
      expect(trace()).toBeNull()
      await expect(open).toHaveCount(0)
    }
  })
}
