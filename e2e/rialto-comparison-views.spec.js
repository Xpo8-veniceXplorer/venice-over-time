import { expect, test } from '@playwright/test'
import { rialtoComparisonView } from '../src/rialto-comparison-views.js'

const place = 'ponte-di-rialto'
const labels = {
  en: { '1500': 'Rialto · Carpaccio’s view', today: 'Rialto · View from the north' },
  it: { '1500': 'Rialto · Veduta di Carpaccio', today: 'Rialto · Veduta da nord' },
}

for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
  test(`Rialto’s saved comparison views open and reload in ${locale}`, async ({ page }) => {
    for (const era of ['1500', 'today']) {
      const { camera, sources } = rialtoComparisonView(era, place)
      const otherEra = era === '1500' ? 'today' : '1500'
      const button = page.getByRole('button', { name: labels[locale][era], exact: true })
      const params = () => new URL(page.url()).searchParams
      const saved = [ ...camera.center.map(n => n.toFixed(5)), camera.zoom.toFixed(2),
        camera.pitch.toFixed(1), camera.bearing.toFixed(1) ].join(',')
      await page.goto(`${path}?era=${era}&place=${place}&view=3d`)
      await expect(button).toBeVisible()
      await expect(page.getByRole('button', { name: labels[locale][otherEra], exact: true })).toHaveCount(0)
      // The view's sources sit in Evidence and readings, which stays open once opened.
      const readings = page.locator('#story details.readings')
      if (!(await readings.evaluate(el => /** @type {HTMLDetailsElement} */ (el).open))) await readings.locator('summary').click()
      for (const source of sources) {
        await expect(page.locator('#story').getByRole('link', { name: source.title[locale], exact: false }))
          .toHaveAttribute('href', source.url)
      }
      expect(params().get('cam')).not.toBe(saved)
      await button.click()
      await expect.poll(() => params().get('cam')).toBe(saved)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      const link = page.url()
      await page.reload()
      await expect(page).toHaveURL(link)
      await expect(button).toBeVisible()
      await expect(page.locator('#app')).toHaveClass(/\bappearance-comparison\b/)
      await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
      expect(params().get('cam')).toBe(saved)
    }
  })
}
