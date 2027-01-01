import { test, expect } from '@playwright/test'

test('place search finds the work described on each dated card in either language', async ({ page }) => {
  await page.goto('/it/?era=c840&view=3d&place=early-murano')
  const field = page.locator('#query')
  const results = page.locator('#place-list button')
  await field.fill('San Zaccaria')
  await expect(results).toHaveCount(1)
  await expect(results).toContainText('Vedi l’orto di San Zaccaria')
  await results.click()
  await expect(page.locator('#story [data-approach="early-work"]')).toHaveText('Vedi l’orto di San Zaccaria')

  await page.goto('/?era=c1346&view=3d&place=ponte-di-rialto')
  await field.fill('People')
  await expect(results).toHaveCount(3)
  await field.fill('tagliapietra')
  await expect(results).toHaveCount(1)
  await expect(results).toContainText('See the stonecutters')
  await page.locator('#date').selectOption('c1200')
  await field.fill('tagliapietra')
  await expect(results).toHaveCount(0)
})

test('the San Zaccaria work view restores the planted ground on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/it/?era=c840&view=3d&place=early-murano&people=hidden&water=high&settlement=hidden')
  const map = page.locator('#geography')
  await expect(map).toHaveAttribute('aria-busy', 'false')
  await page.locator('#places-toggle').click()
  await page.locator('#query').fill('Persone')
  await page.locator('#place-list button').filter({ hasText: 'San Zaccaria' }).click()
  await page.locator('#peek').click()
  await page.getByRole('button', { name: 'Vedi l’orto di San Zaccaria', exact: true }).click()
  await expect(page.locator('#peek')).toHaveAttribute('aria-expanded', 'false')
  await expect(map).toHaveAttribute('aria-busy', 'false')

  // A stale terrain tile can still return the garden record while drawing bare soil.
  // Sample the bed just below the two neighbours, clear of the fence and the controls.
  const { x, y, width, height } = await map.boundingBox()
  const clip = { x: x + width / 2 - 48, y: y + height / 2 + 22, width: 96, height: 48 }
  const image = await page.screenshot({ clip })
  const planted = await page.evaluate(async encoded => {
    const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob())
    const context = document.createElement('canvas').getContext('2d')
    context.drawImage(bitmap, 0, 0, 96, 48)
    bitmap.close()
    const { data } = context.getImageData(0, 0, 96, 48)
    let green = 0
    for (let i = 0; i < data.length; i += 4) if (data[i + 1] > data[i] && data[i + 1] > data[i + 2]) green++
    return green / (data.length / 4)
  }, image.toString('base64'))
  expect(planted).toBeGreaterThan(0.5)
})

for (const [path, era, place, label, camera, settlement, text] of [
  ['/', 'c700', 'early-torcello', 'See the gardeners', '12.41773,45.49711,21.00,55.0,32.0', null, 'gathers cuttings'],
  ['/', 'c1000', 'early-torcello', 'See the bale carrier', '12.41728,45.49767,21.00,49.0,291.0', null, 'sets down a bale'],
  ['/it/', 'c1160', 'ponte-di-rialto', 'Vedi la breve fila', '12.33505,45.43888,20.75,55.0,42.0', 'hidden', 'fila'],
  ['/', 'c1346', 'ponte-di-rialto', 'See the basket of fish', '12.33573,45.43884,21.00,55.0,227.0', null, 'basket of fish'],
  ['/it/', 'c1346', 'basilica-dei-frari', 'Vedi i tagliapietra', '12.32577,45.43661,21.00,30.0,130.0', null, 'il cantiere poteva essere fermo'],
  ['/', 'c1346', 'palazzo-ducale', 'See the stone delivery', '12.34030,45.43353,21.00,55.0,344.0', null, 'small stone'],
]) {
  test(`${era} work button shows people at ${place} and restores settlement only where needed`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${path}?era=${era}&place=${place}&view=3d&people=hidden&settlement=hidden&water=high`)
    const story = page.locator('#story')
    const button = story.getByRole('button', { name: label, exact: true })
    const toggle = page.locator('#people-toggle')
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    if (era === 'c1346') await expect(story.locator('#early-settlement')).toHaveCount(0)
    else await expect(story.locator('#early-settlement')).toHaveValue('hidden')
    await expect(story.locator('#early-water')).toHaveValue('high')

    await button.press('Enter')
    await expect(button).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    const params = new URL(page.url()).searchParams
    expect(params.get('cam')).toBe(camera)
    expect(params.get('water')).toBe('working')
    expect(params.get('settlement')).toBe(settlement)
    expect(params.has('people')).toBe(false)

    await button.press('Tab')
    const record = story.getByRole('button', { name: path === '/' ? 'Work scene record' : 'Scheda della scena' })
    await expect(record).toBeFocused()
    await record.press('Enter')
    const person = page.locator('#info[open] [data-person-record]:visible')
    await expect(person).toContainText(text)
    await expect(person).toContainText(era + ' / ' + era)
    const picker = page.getByRole('combobox', { name: path === '/' ? 'Person in this scene' : 'Persona nella scena' })
    if (era === 'c1000') {
      await expect(picker).toHaveCount(0)
    } else {
      await expect(picker).toBeFocused()
      const choices = picker.locator('option')
      await expect(choices).toHaveCount(era === 'c1160' ? 4 : 2)
      await picker.press('End')
      await expect(person.locator('.record-id')).toHaveText(era + ' / ' + await choices.last().getAttribute('value'))
      if (era === 'c700') await expect(person.getByRole('link', { name: /Belmonte/ })).toBeVisible()
      await picker.press('Home')
      await expect(person.locator('.record-id')).toHaveText(era + ' / ' + await choices.first().getAttribute('value'))
    }
    await page.keyboard.press('Escape')
    await expect(record).toBeFocused()
  })
}

test('leaving a close work view respects the other edition’s scale and Back restores the scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const camera = '12.41773,45.49711,21.00,55.0,32.0'
  const saved = () => new URL(page.url()).searchParams.get('cam')
  const ready = () => expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await page.goto('/?era=c700&place=early-torcello&view=3d&cam=' + camera)
  await ready()
  expect(saved()).toBe(camera)
  await page.locator('#date').selectOption('c540')
  await ready()
  expect(saved()).toBe(camera.replace('21.00', '18.00'))
  await page.goBack()
  await expect(page.locator('#date')).toHaveValue('c700')
  await ready()
  expect(saved()).toBe(camera)
})

test('421 and c. 540 have no people switch in 3D', async ({ page }) => {
  await page.goto('/?era=421&view=3d')
  await expect(page.locator('#date')).toHaveValue('421')
  await expect(page.locator('#people-toggle')).toBeHidden()
  await page.locator('#date').selectOption('c540')
  await expect(page.locator('#people-toggle')).toBeHidden()
})

test('a person at work opens their record, and the switch hides the people and keeps it in the link', async ({ page }) => {
  const card = page.locator('#info[open] [data-person-record]')
  const toggle = page.locator('#people-toggle')
  // The camera centres on a water carrier at the San Geremia wellhead in 1500 (public/city/people/1500.json).
  // Keep the carrier at the recorded coordinate for the fixed centre click.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=3d&era=1500&cam=12.3249065,45.4430498,18,55,20')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const box = await page.locator('#geography').boundingBox()
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await expect(async () => {
    await page.mouse.click(x, y)
    await expect(card).toBeVisible({ timeout: 1000 })
  }).toPass()
  await expect(card).toContainText('Water carrier')
  await expect(card).toContainText('1500 / 1500-wells-9lpuhc')
  await expect(card).toContainText('Group sizes are illustrative')
  await expect(card.locator('div').filter({ hasText: 'Roof' }).locator('summary')).toHaveText('N · Not applicable')
  await expect(card.getByRole('link', { name: /Manente/ })).toBeVisible()
  await page.keyboard.press('Escape')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page).toHaveURL(/people=hidden/)
  await page.mouse.click(x, y)
  await expect(card).toHaveCount(0)

  // A shared link keeps them off, and the switch brings them back.
  await page.reload()
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(page).not.toHaveURL(/people=/)
})

test('distant people leave black dots on the Piazza until the layer is hidden', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=3d&era=today&cam=12.33831,45.43418,16,40,0&people=hidden')
  await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false', { timeout: 30000 })
  const blackPixels = async () => {
    const image = await page.locator('#geography canvas').screenshot({
      style: '#app { visibility: hidden } #geography canvas { visibility: visible }',
    })
    return page.evaluate(async encoded => {
      const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob())
      const context = document.createElement('canvas').getContext('2d')
      context.drawImage(bitmap, bitmap.width / 2 - 150, bitmap.height / 2 - 75, 300, 150, 0, 0, 300, 150)
      bitmap.close()
      const { data } = context.getImageData(0, 0, 300, 150)
      let black = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] + data[i + 1] + data[i + 2] < 30) black++
      return black
    }, image.toString('base64'))
  }
  const empty = await blackPixels()
  await page.locator('#people-toggle').click()
  await expect.poll(blackPixels).toBeGreaterThan(empty + 100)
  await page.locator('#people-toggle').click()
  await expect.poll(blackPixels).toBeLessThan(empty + 20)
})
