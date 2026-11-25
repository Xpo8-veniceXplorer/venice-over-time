import { expect, test } from '@playwright/test'

const stalon = 'san-polo-pescaria-stalon-1997'
const wholesale = 'san-polo-pescaria-wholesale-loggia-1997'
const row17 = 'osm-18041640-238afc8835ea305f'
const row27 = 'osm-19269730-fbe133afd54fff1f'
const stock = 'osm-19269730-14165384c0729b4b'
const atlas = (path, era, zoom) =>
  `${path}?era=${era}&view=3d&place=ponte-di-rialto&cam=12.33404,45.43968,${zoom},25,0`

// Pitched meshes at zoom 18 and vector roof tiers at 14.9.
const views = [
  {
    path: '/',
    picks: {
      18: [[556, 375], [655, 253], [598, 422], [765, 521], [620, 294]],
      14.9: [[630, 370], [642, 358], [635, 376], [654, 385], [636, 360]],
    },
    names: ['Stalon, retail fish market', 'Pescheria, wholesale fish market'],
    limits: 'Ground-wall lines, any small link by the rio',
  },
  {
    path: '/it/',
    picks: {
      18: [[556, 366], [655, 245], [598, 414], [765, 513], [620, 286]],
      14.9: [[630, 361], [642, 350], [635, 368], [654, 377], [636, 351]],
    },
    names: ['Stalon, mercato del pesce al minuto', 'Pescheria, mercato del pesce all’ingrosso'],
    limits: 'Restano da verificare il tracciato dei muri a terra',
  },
]

for (const { path, picks, names, limits } of views) {
  for (const zoom of [18, 14.9]) {
    test(`1997 market roofs, adjacent ranges and open notch at zoom ${zoom} (${path})`, async ({ page }) => {
      await page.goto(atlas(path, '1997', zoom))
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      const dialog = page.getByRole('dialog')
      for (const [index, id] of [stalon, wholesale, row17, row27].entries()) {
        await page.mouse.click(...picks[zoom][index])
        await expect(dialog.locator('.record-id')).toHaveText(`1997 / ${id}`)
        const aerials = dialog.locator('a[href*="wms.pcn.minambiente.it"][href*="BBOX=12.3334"]')
        if (index < 2) {
          await expect(dialog.getByRole('heading', { name: names[index] })).toBeVisible()
          await expect(dialog).toContainText(limits)
          await expect(aerials).toHaveCount(2)
          await expect(dialog).toContainText(index === 0 ? '038°' : '126°/306°')
        } else {
          await expect(aerials).toHaveCount(0)
        }
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      }
      await page.mouse.click(...picks[zoom][4])
      await expect(dialog).toBeHidden()
    })
  }

  test(`the 1997 sample chooser opens both market records (${path})`, async ({ page }) => {
    await page.goto(atlas(path, '1997', 18))
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    const dialog = page.getByRole('dialog')
    for (const [index, id] of [stalon, wholesale].entries()) {
      await page.locator('#story [data-review]').click()
      await dialog.locator('#sample-chooser summary').click()
      const form = dialog.locator('#sample-form')
      const samples = form.locator('select')
      await expect(samples.locator(`optgroup[label="san-polo"] option[value="${id}"]`)).toHaveText(names[index])
      await expect(samples.locator(`optgroup[label="san-polo"] option[value="${stock}"]`)).toHaveCount(0)
      await samples.selectOption(id)
      await form.getByRole('button').click()
      await expect(dialog).toBeHidden()
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      await page.locator('[data-open-building]').click()
      await expect(dialog.locator('.record-id')).toHaveText(`1997 / ${id}`)
      await expect(dialog.getByRole('heading', { name: names[index] })).toBeVisible()
      await page.keyboard.press('Escape')
    }
  })
}

test('the 1913 market records and Today survey remain separately selectable', async ({ page }) => {
  const dialog = page.getByRole('dialog')
  for (const [era, checks] of [
    ['1913', [[556, 356, 'san-polo-pescaria-stalon-1913'], [655, 259, 'san-polo-pescaria-wholesale-loggia-1913']]],
    ['today', [[556, 356, stock], [655, 259, 'ctrn-2849990-d7bcd1e2206507d1']]],
  ]) {
    await page.goto(atlas('/', era, 18))
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    for (const [x, y, id] of checks) {
      await page.mouse.click(x, y)
      await expect(dialog.locator('.record-id')).toHaveText(`${era} / ${id}`)
      await page.keyboard.press('Escape')
    }
  }
})

test('both market roofs open their records in the footprint inspector', async ({ page }) => {
  await page.goto(atlas('/', '1997', 14.9) + '&inspect=footprint')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  const dialog = page.getByRole('dialog')
  for (const [x, y, id] of [[630, 370, stalon], [642, 358, wholesale]]) {
    await page.mouse.click(x, y)
    await expect(dialog.locator('.record-id')).toHaveText(`1997 / ${id}`)
    await page.keyboard.press('Escape')
  }
})
