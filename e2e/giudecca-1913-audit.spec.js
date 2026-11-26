import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import draws from '../public/reviews/building-draws.json' with { type: 'json' }
import audit from '../public/reviews/district-audits/giudecca-1913.json' with { type: 'json' }

const packet = draws.packets.find(p => p.area === 'giudecca' && p.eraId === '1913')
const [id] = packet.ordinary[8]
const report = '/reviews/district-audits/giudecca-1913.json'
const reportFile = new URL('../public' + report, import.meta.url)

async function openChooser(page) {
  await page.locator('[data-review]').click()
  const chooser = page.locator('#sample-chooser')
  await chooser.locator('summary').click()
  await expect(chooser.locator('#sample-form select')).toBeVisible()
  return chooser
}

for (const locale of ['en', 'it']) {
  test(`Giudecca 1913 draw 9 chooser, shared views and exact wall picks in ${locale}`, async ({ page, context }) => {
    const it = locale === 'it'
    const path = it ? '/it/' : '/'
    const label = it ? 'Scarica la verifica del campione della Giudecca' : 'Download the Giudecca fixed-sample audit'
    const limit = it ? 'L’attribuzione storica resta aperta.' : 'Its historical attribution remains open.'
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto(path + '?era=1913&view=3d')
    const chooser = await openChooser(page)
    const giudecca = chooser.locator('optgroup[label=giudecca] option')
    expect(await giudecca.evaluateAll(options => options.map(option => option.value))).toEqual(packet.ordinary.map(([wall]) => wall))
    await expect(giudecca.nth(8)).toHaveAttribute('data-lng', '12.332069')
    await expect(giudecca.nth(8)).toHaveAttribute('data-lat', '45.424969')
    await expect(giudecca.nth(8)).toContainText(it ? 'Punto corretto sul muro' : 'Corrected wall target')

    const downloadLink = chooser.getByRole('link', { name: label })
    await expect(downloadLink).toHaveAttribute('href', report)
    const downloaded = page.waitForEvent('download')
    await downloadLink.click()
    expect(await readFile(await (await downloaded).path())).toEqual(await readFile(reportFile))

    await chooser.locator('select').selectOption(id)
    await chooser.locator('#sample-form button').click()
    const city = page.locator('#geography')
    const reopened = await context.newPage()
    const reopenedCity = reopened.locator('#geography')
    const dialog = reopened.getByRole('dialog')
    for (const zoom of [18, 17]) {
      await page.bringToFront()
      if (zoom === 17) {
        const out = page.locator('[data-camera=out]')
        await out.click()
        await out.click()
      }
      await expect(city).toHaveAttribute('aria-busy', 'false')
      await page.locator('#share').click()
      const link = await page.evaluate(() => navigator.clipboard.readText())
      expect(link).toBe(page.url())
      const shared = new URL(link)
      expect(shared.pathname).toBe(path)
      expect(shared.searchParams.get('building')).toBe(id)
      expect(shared.searchParams.get('inspect')).toBe('height')
      expect(shared.searchParams.get('cam')).toBe(`12.33201,45.42476,${zoom}.00,42.0,90.0`)
      await reopened.goto(link)
      await expect(reopenedCity).toHaveAttribute('aria-busy', 'false')
      await reopened.locator('[data-open-building]').click()
      await expect(dialog.locator('.record-id')).toHaveText('1913 / ' + id)
      await expect(dialog).toContainText(limit)

      shared.searchParams.delete('inspect')
      shared.searchParams.delete('building')
      await reopened.goto(shared.href)
      await expect(reopenedCity).toHaveAttribute('aria-busy', 'false')
      await reopenedCity.locator('.maplibregl-canvas').click()
      await expect(dialog.locator('.record-id')).toHaveText('1913 / ' + id)
      await expect(dialog.getByRole('link', { name: label })).toHaveAttribute('href', report)

      shared.searchParams.set('cam', `12.33236,45.42485,${zoom}.00,42.0,15.0`)
      await reopened.goto(shared.href)
      await expect(reopenedCity).toHaveAttribute('aria-busy', 'false')
      await reopenedCity.locator('.maplibregl-canvas').click()
      await expect(dialog.locator('.record-id')).toHaveText('1913 / il-redentore')
      await expect(dialog.getByRole('link', { name: label })).toHaveCount(0)
    }
    await reopened.close()
  })

  for (const [scope, sites] of [
    ['eastern shore', audit.easternShore.sites],
    ['western industry', audit.westernIndustry.sites],
  ]) {
    test(`Giudecca 1913 ${scope} observations open from the frozen chooser and shared views in ${locale}`, async ({ page }) => {
      test.setTimeout(90_000)
      const path = locale === 'it' ? '/it/' : '/'
      const map = page.locator('#geography')
      const dialog = page.getByRole('dialog')
      await page.goto(path + '?view=3d&era=1913')
      for (const [sample, site] of Object.entries(sites)) {
        const chooser = await openChooser(page)
        const option = chooser.locator('optgroup[label=giudecca] option').nth(site.draw - 1)
        await expect(option).toHaveAttribute('value', sample)
        await expect(option).toContainText(site.title[locale])
        const label = {
          'provisionally-withheld': locale === 'it' ? 'Escluso in via provvisoria' : 'Provisionally withheld',
          omitted: locale === 'it' ? 'Volume indicativo omesso' : 'Stock volume omitted',
          held: locale === 'it' ? 'Geometria indicativa da verificare' : 'Stock geometry under review',
        }[site.model]
        await expect(option).toContainText(label)
        await chooser.locator('select').selectOption(sample)
        await chooser.locator('#sample-form button').click()
        const url = new URL(page.url())
        expect(url.searchParams.get('building')).toBe(sample)
        expect(url.searchParams.get('cam')).toBe(
          packet.ordinary[site.draw - 1].slice(1).map(n => n.toFixed(5)).join(',') + ',18.00,42.0,15.0')
        await expect(map).toHaveAttribute('aria-busy', 'false')
        await page.locator('[data-open-building]').click()
        await expect(dialog.locator('.record-id')).toHaveText('1913 / ' + sample)
        await expect(dialog).toContainText(site.note[locale])
        for (const source of site.sourceIds) {
          await expect(dialog.getByRole('link', { name: audit.sources[source].title[locale] }))
            .toHaveAttribute('href', audit.sources[source].url)
        }
        await expect(dialog.locator(`a[href="${report}"][download]`)).toHaveCount(1)
        await page.keyboard.press('Escape')

        if ([18, 22, 23, 25, 26, 29].includes(site.draw)) {
          await page.goto(url.href)
          await page.locator('[data-open-building]').click()
          await expect(dialog.locator('.record-id')).toHaveText('1913 / ' + sample)
          await page.keyboard.press('Escape')
        }
        if (site.draw === 18 || site.draw === 23) {
          await expect(map).toHaveAttribute('aria-busy', 'false')
          await map.locator('.maplibregl-canvas').click()
          if (await dialog.isVisible()) {
            await expect(dialog.locator('.record-id')).not.toHaveText('1913 / ' + sample)
            await page.keyboard.press('Escape')
          }
        }
      }
    })
  }

  test(`the Giudecca target leaves other draws and editions on their recorded cameras in ${locale}`, async ({ page }) => {
    for (const era of ['1913', 'c1886', '1997']) {
      const control = draws.packets.find(p => p.area === 'giudecca' && p.eraId === era)
      const [wall, lon, lat] = control.ordinary[era === '1913' ? 7 : 8]
      await page.goto((locale === 'it' ? '/it/' : '/') + '?view=3d&era=' + era)
      const chooser = await openChooser(page)
      await expect(chooser.locator(`a[href="${report}"]`)).toHaveCount(era === '1913' ? 1 : 0)
      if (era !== '1913') await expect(chooser.locator(`option[value="${id}"]`)).toHaveCount(0)
      await chooser.locator('select').selectOption(wall)
      await expect(chooser.locator('option:checked')).toHaveText(wall)
      await chooser.locator('#sample-form button').click()
      const shared = new URL(page.url())
      expect(shared.searchParams.get('building')).toBe(wall)
      expect(shared.searchParams.get('cam')).toBe(`${lon.toFixed(5)},${lat.toFixed(5)},18.00,42.0,15.0`)
    }
  })
}
