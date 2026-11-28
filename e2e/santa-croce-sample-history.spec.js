import { test, expect } from '@playwright/test'
import audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }

test('Back dismisses a loading Santa Croce card when the previous building is restored', async ({ page }) => {
  await page.goto('/?era=1913&view=3d')
  for (const draw of [4, 6]) {
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await page.locator('[data-review]').first().click()
    await page.locator('#sample-chooser summary').click()
    await page.locator('#sample-form select').selectOption(audit.ordinary[draw - 1].id)
    await page.locator('#sample-form button').click()
    await expect(page).toHaveURL(new RegExp('building=' + audit.ordinary[draw - 1].id))
  }

  const path = '**/reviews/district-audits/santa-croce-1913.json'
  let release
  const delayed = new Promise(resolve => { release = resolve })
  await page.route(path, async route => {
    await delayed
    await route.fulfill({ json: audit })
  })
  const pending = page.waitForRequest(path)
  await page.locator('[data-open-building]').click()
  await pending
  await expect(page.locator('#info')).toBeVisible()
  try {
    await page.goBack()
    await expect(page).toHaveURL(new RegExp('building=' + audit.ordinary[3].id))
    await expect(page.locator('#info')).toBeHidden()
  } finally {
    release()
  }
  await page.unrouteAll({ behavior: 'wait' })
  await expect(page.locator('#info')).toBeHidden()
})
