import { expect, test } from '@playwright/test'

// All the early dates, including 421, now share one renderer. Crossing into
// 1500 is what triggers a second import while the 421 map is still on screen.
const laterDetails = /\/assets\/reconstruction-[^/]+\.js$/
const earlyScene = '/?era=421&view=3d&cam=12.33350,45.43930,15.5,0,0'
const map = page => page.locator('#geography')
const date = page => page.locator('#date')

async function clickMapCenter(page) {
  const canvas = map(page).locator('canvas').first()
  const { width, height } = await canvas.boundingBox()
  await canvas.click({ position: { x: width / 2, y: height / 2 } })
}

async function delayLaterDetails(page) {
  const started = Promise.withResolvers()
  const release = Promise.withResolvers()
  await page.route(laterDetails, async route => {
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

for (const [path, wallY, roofY, ridgeY] of [['/', 354, 318, 284], ['/it/', 354, 318, 284]]) {
  test(`1500 Santa Margherita keeps the window comparison on the wall (${path})`, async ({ page }) => {
    await page.goto(`${path}?era=1500&view=3d&cam=12.32327,45.43516,18,45,90`)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    const dialog = page.getByRole('dialog')
    for (const [x, y, wall] of [[640, wallY, true], [642, roofY, false], [649, ridgeY, false]]) {
      await page.mouse.click(x, y)
      await expect(dialog.locator('.record-id')).toHaveText('1500 / osm-20901570-76246bef9cc7a54f')
      const source = dialog.locator('a[href*="in-campo-san-lio"]')
      if (wall) await expect(source.first()).toBeAttached()
      else await expect(source).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
}

test('c. 1863 overview roofs open the frontmost building and its roof evidence', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  const roofNote = 'The slope, ridge and covering of this individual roof remain unverified.'
  // From 1846 the 1808 parcels are the frontmost roofs at these pixels.
  for (const [bearing, x, y, owner] of [
    [160, 645, 369, 'epfl1808-8604'],
    [270, 647, 366, 'epfl1808-8599'],
  ]) {
    await page.goto(`/?era=c1863&view=3d&cam=12.34165,45.43714,14.6,55,${bearing}`)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    // These one-pixel roof overlaps were surveyed on a 1280 × 576 map canvas.
    await page.addStyleTag({ content: '#geography { width: 1280px; height: 576px; }' })
    const canvas = map(page).locator('canvas').first()
    await expect(canvas).toHaveAttribute('height', '576')
    await page.mouse.click(x, y)
    await expect(dialog.locator('.record-id')).toHaveText(`c1863 / ${owner}`)
    await expect(dialog.getByText(roofNote)).toHaveCount(1)
    await expect(dialog.locator('a[href$="/GEO0002960"]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }

  // An exposed wall on the second building, now its 1808 parcel, still opens that building's wall card.
  await page.mouse.click(652, 374)
  await expect(dialog.locator('.record-id')).toHaveText('c1863 / epfl1808-8596')
  await expect(dialog.getByText(roofNote)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  // The corner house stands at its 15.5 m parcel estimate, so its roof now covers the old pick (bake-i4-corrections.json).
  await page.mouse.click(644, 366)
  await expect(dialog.locator('.record-id')).toHaveText('c1863 / osm-19269730-cd36371d1833614f')
  await expect(dialog.locator('a[href$="/GEO0002960"]')).toHaveCount(1)
})

test('a c. 1863 roof raised by a dated construction opens its building and cites the event', async ({ page }) => {
  // Seen from above, the centre ray meets the Macello di San Giobbe roof next to its eave.
  await page.goto('/?era=c1863&view=3d&cam=12.31751315,45.44434403,18,0,0')
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await clickMapCenter(page)
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.record-id')).toHaveText('c1863 / osm-18047380-4d563db149ddc73c')
  await expect(dialog.locator('a[href="https://www.conoscerevenezia.it/?p=44585"]').first()).toBeAttached()
})

for (const [path, roofY, wallY, title] of [
  ['/', 300, 358, 'Palazzo Dolfin in the 1912 autochrome'],
  ['/it/', 300, 358, 'Palazzo Dolfin nell’autocromia del 1912'],
]) {
  test(`1913 Dolfin roof and photographed strip open distinct evidence (${path})`, async ({ page }) => {
    await page.goto(`${path}?era=1913&view=3d&cam=12.33602,45.43957,18.00,60.0,58.0`)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    const dialog = page.getByRole('dialog')
    const record = dialog.locator('.record-id')
    const frontage = dialog.locator('[data-rialto-right-bank-evidence]')

    await page.mouse.click(650, roofY)
    await expect(record).toHaveText('1913 / osm-19269730-821931ceb79590b1')
    await expect(frontage).toHaveCount(0)
    await expect(dialog.locator('[data-appearance-evidence]')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    await page.mouse.click(621, wallY)
    await expect(record).toHaveText('1913 / osm-19269730-821931ceb79590b1')
    await expect(frontage.locator('summary')).toHaveText(title)
    await expect(frontage.locator('a[href$="/617a7a43cf8b8968b337e65a"]')).toHaveCount(1)
  })
}

test('1913 Dolfin vector roofs keep their owner at overview zoom', async ({ page }) => {
  await page.goto('/?era=1913&view=3d&cam=12.33602,45.43957,14.90,60.0,58.0')
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await page.mouse.click(640, 362)
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.record-id')).toHaveText('1913 / osm-19269730-821931ceb79590b1')
  await expect(dialog.locator('[data-rialto-right-bank-evidence], [data-appearance-evidence]')).toHaveCount(0)
})

test('switching between early dates updates the landscape evidence and the Rialto pin together', async ({ page }) => {
  await page.goto(earlyScene)
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await expect(map(page).getByRole('button', { name: 'Rialto tidal area', exact: true })).toBeVisible()
  await date(page).selectOption('c840')
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await clickMapCenter(page)
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: 'Rivoalto marsh islands', exact: true })).toBeVisible()
  await expect(dialog.getByText('c. 840 · Working estimate · -0.81 m ZMPS', { exact: true })).toBeVisible()
  await expect(dialog.locator('.attribute-grades')).toBeVisible()
  await page.keyboard.press('Escape')
  await map(page).getByRole('button', { name: 'Rivoalto banks', exact: true }).click()
  expect(new URL(page.url()).searchParams.get('cam')).toMatch(/^12\.33593,45\.43804,/)
})

test('only the displayed edition can open map evidence and select pins', async ({ page }) => {
  const load = await delayLaterDetails(page)
  const dialog = page.getByRole('dialog')
  await page.goto(earlyScene)
  await expect(map(page)).toHaveAttribute('aria-busy', 'false')
  await clickMapCenter(page)
  await expect(dialog).toContainText('421')
  await page.keyboard.press('Escape')

  const pin = map(page).getByRole('button', { name: 'Rialto tidal area', exact: true })
  const bounds = await pin.boundingBox()
  expect(bounds).not.toBeNull()
  await date(page).selectOption('1500')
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
  await expect(dialog.locator('.record-id')).toContainText('1500 / ')
  await page.keyboard.press('Escape')
  await map(page).getByRole('button', { name: 'Ponte di Rialto', exact: true }).click()
  expect(new URL(page.url()).searchParams.get('cam')).toMatch(/^12\.33593,45\.43804,/)
})

for (const fail of [false, true]) {
  test(`a superseded scene import can ${fail ? 'fail' : 'finish'} without replacing the latest scene`, async ({ page }) => {
    const load = await delayLaterDetails(page)
    await page.goto(earlyScene)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    await date(page).selectOption('1500')
    await load.started
    const outcome = page.waitForEvent(fail ? 'requestfailed' : 'requestfinished',
      request => laterDetails.test(request.url()))
    try {
      await date(page).selectOption('421')
      await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    } finally {
      load.release(fail)
    }
    const request = await outcome
    // A finished response can precede evaluation of the module and the stale scene callback.
    if (!fail) await page.evaluate(async url => { await import(url) }, request.url())
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#map-status')).toBeHidden()
    await expect(map(page).getByRole('button', { name: 'Rialto tidal area', exact: true })).toBeVisible()
    await clickMapCenter(page)
    await expect(page.getByRole('dialog')).toContainText('421')
  })
}

for (const era of ['1846', 'c1863', 'c1886', '1913', '1997']) {
  for (const [path, roofY, ridgeX, ridgeY] of [['/', 291, 640, 290], ['/it/', 291, 640, 290]]) {
    test(`${era} parcel 2091 keeps its lane evidence on the wall (${path})`, async ({ page }) => {
      await page.goto(`${path}?era=${era}&view=3d&cam=12.33739,45.43659,18,60,44`)
      await expect(map(page)).toHaveAttribute('aria-busy', 'false')
      const dialog = page.getByRole('dialog')
      // In 1997 the height pipeline raises the house in front of the lane face, so only the roof picks remain in view.
      // From 1846 to 1913 parcel 6942, which replaces a wall kept only for retired listed edges, hides the lower face.
      const picks = [[628, 326, true], [640, roofY, false], [ridgeX, ridgeY, false]].filter(([, , wall]) => era !== '1997' || !wall)
      for (const [x, y, wall] of picks) {
        await page.mouse.click(x, y)
        await expect(dialog.locator('.record-id')).toHaveText(`${era} / osm-4492680980-d07a8da04fae4d6d`)
        const note = dialog.getByText(/Ramo Calle de Mezo/)
        if (wall) await expect(note.first()).toBeAttached()
        else await expect(note).toHaveCount(0)
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
    })
  }
}

for (const [path, wallY, slopeY, ridgeY] of [['/', 342, 294, 301], ['/it/', 342, 294, 301]]) {
  test(`c. 1729 San Polo keeps the sill comparison on the wall (${path})`, async ({ page }) => {
    await page.goto(`${path}?era=c1729&view=3d&place=campo-san-polo&cam=12.32845,45.43920,18,55,0`)
    await expect(map(page)).toHaveAttribute('aria-busy', 'false')
    const dialog = page.getByRole('dialog')
    // The taller c. 1729 block roof unit from 1808 parcel 823 hides the eastern part of the face and roof. The kept wall
    // takes the height of the roof unit beneath it, so its east face rises behind the slope picks.
    for (const [x, y, wall] of [[564, wallY + 8, true], [596, slopeY, false], [588, ridgeY, false], [604, slopeY + 4, false]]) {
      await page.mouse.click(x, y)
      await expect(dialog.locator('.record-id')).toHaveText('c1729 / osm-66393180-ac9f027d075e5f18')
      const note = dialog.getByText(/horizontal sills and fine surrounds|davanzali chiari e le cornici sottili/)
      if (wall) await expect(note.first()).toBeAttached()
      else await expect(note).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
}
