import { expect, test } from '@playwright/test'

const earlyDetails = /\/assets\/early-reconstruction-[^/]+\.js$/
const earlyScene = '/?era=421&view=3d&cam=12.33350,45.43930,15.5,0,0'
const map = page => page.locator('#geography')
const date = page => page.locator('#date')

async function clickMapCenter(page) {
  const canvas = map(page).locator('canvas').first()
  const { width, height } = await canvas.boundingBox()
  await canvas.click({ position: { x: width / 2, y: height / 2 } })
}

async function delayEarlyDetails(page) {
  const started = Promise.withResolvers()
  const release = Promise.withResolvers()
  await page.route(earlyDetails, async route => {
    started.resolve()
    if (await release.promise) await route.abort()
    else await route.continue()
  }, { times: 1 })
  return { started: started.promise, release: release.resolve }
}

test('the Altinum roof and the landscape beside it open their own evidence', async ({ page }) => {
  await page.goto('/?era=c540&view=3d&place=early-altinum&cam=12.39982,45.54632,18.00,58,125')
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  const dialog = page.getByRole('dialog')

  for (const [x, y, name] of [
    [610, 305, 'Altinum · Episcopal church'],
    [620, 310, 'Altinum · Episcopal church'],
    [610, 295, 'Altinum rise'],
    [555, 325, 'Altinum rise'],
  ]) {
    await page.mouse.click(x, y)
    await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
})

test('only the displayed edition can open map evidence and select pins', async ({ page }) => {
  const load = await delayEarlyDetails(page)
  const dialog = page.getByRole('dialog')
  await page.goto(earlyScene)
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await clickMapCenter(page)
  await expect(dialog).toContainText('421')
  await page.keyboard.press('Escape')

  const pin = map(page).getByRole('button', { name: 'Rialto tidal flats', exact: true })
  const bounds = await pin.boundingBox()
  expect(bounds).not.toBeNull()
  await date(page).selectOption('c840')
  const requested = page.url()
  try {
    await load.started
    await expect(map(page)).toHaveAttribute('aria-busy', 'true')
    await clickMapCenter(page)
    await expect(dialog).toBeHidden()
    await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await expect(dialog).toBeHidden()
    expect(page.url()).toBe(requested)
  } finally {
    load.release()
  }

  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await clickMapCenter(page)
  await expect(dialog.getByText('c. 840 · Working estimate', { exact: true })).toBeVisible()
  await expect(dialog.locator('.attribute-grades')).toBeVisible()
  await page.keyboard.press('Escape')
  await map(page).getByRole('button', { name: 'Rivoalto banks', exact: true }).click()
  expect(new URL(page.url()).searchParams.get('cam')).toMatch(/^12\.33593,45\.43804,/)
})

for (const fail of [false, true]) {
  test(`a superseded scene import can ${fail ? 'fail' : 'finish'} without replacing the latest scene`, async ({ page }) => {
    const load = await delayEarlyDetails(page)
    await page.goto(earlyScene)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    await date(page).selectOption('c840')
    await load.started
    const outcome = page.waitForEvent(fail ? 'requestfailed' : 'requestfinished',
      request => earlyDetails.test(request.url()))
    try {
      await date(page).selectOption('421')
      await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    } finally {
      load.release(fail)
    }
    await outcome
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#map-status')).toBeHidden()
    await expect(map(page).getByRole('button', { name: 'Rialto tidal flats', exact: true })).toBeVisible()
    await clickMapCenter(page)
    await expect(page.getByRole('dialog')).toContainText('421')
  })
}
