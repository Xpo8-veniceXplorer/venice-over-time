import { expect, test } from '@playwright/test'
import { once } from 'node:events'
import { appendFile, cp, mkdtemp, readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { writeManifest } from '../scripts/release/collection.mjs'
import { pageFolders } from '../scripts/release/pages.mjs'
import { createStageServer } from '../scripts/release/serve.mjs'
import { stageCollection } from '../scripts/release/stage.mjs'
import { origin as atlas } from '../src/seo.js'

test('a running atlas keeps its own imports and assets across publish and restore', async ({ browser, context, page }) => {
  test.setTimeout(90_000)
  const scratch = await mkdtemp('.release-browser-')
  const stage = join(scratch, 'stage')
  const server = createStageServer(stage)
  try {
    const a = await stageCollection('dist', stage)
    const buildB = join(scratch, 'build-b')
    await cp(join(stage, 'releases', a), buildB, { recursive: true })
    // Keep the lazy chunk's filename the same and give it different bytes.
    const printChunk = (await readdir(join(buildB, 'assets'))).find(name => /^print-.*\.js$/.test(name))
    const marker = '/* staging integration release B */'
    await appendFile(join(buildB, 'assets', printChunk), '\n' + marker)
    const b = await writeManifest(buildB)
    const prefixA = '/releases/' + a
    const prefixB = '/releases/' + b
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    const aPaths = []
    const bPaths = []
    const visitorB = await context.newPage()
    for (const [tab, paths] of [[page, aPaths], [visitorB, bPaths]]) {
      tab.on('request', request => {
        const url = new URL(request.url())
        if (url.protocol === 'http:' && url.origin === origin) paths.push(url.pathname)
      })
    }
    const entry = '?era=c1729&view=historic&cam=12.3359,45.438,17.7,55,22#app'
    const initialSurvey = page.waitForResponse(r => r.url().includes('/maps/v1/c1729/') && r.ok())
    await page.goto(origin + '/' + entry)
    expect(new URL(page.url()).pathname).toBe('/')
    expect(new URL(page.url()).hash).toBe('#app')
    expect(aPaths).toContain('/')
    await initialSurvey
    expect(aPaths).not.toContain(prefixA + '/assets/' + printChunk)

    await stageCollection(buildB, stage)
    await visitorB.goto(origin + '/it/' + entry)
    await expect(visitorB.locator('#date')).toHaveValue('c1729')
    expect(new URL(visitorB.url()).pathname).toBe('/it/')
    expect(new URL((await context.request.get(origin + '/collection-manifest.json')).url()).pathname)
      .toBe(prefixB + '/collection-manifest.json')

    const printA = page.waitForResponse(r => r.url().endsWith('/' + printChunk) && r.ok())
    const printTile = page.waitForResponse(r => /\/prints\/1500-v1\/\d+\/\d+_\d+\.webp$/.test(r.url()) && r.ok())
    await page.locator('#date').selectOption('1500')
    expect(await (await printA).text()).not.toContain(marker)
    await printTile
    await expect(page.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')

    const roof = page.waitForResponse(r => r.url().endsWith('.json.gz') && r.ok())
    const cityTile = page.waitForResponse(r => r.url().includes('/city/tiles/') && r.ok())
    await page.locator('[data-mode="3d"]').click()
    expect((await roof).headers()['content-encoding']).toBe('gzip')
    expect((await cityTile).headers()['content-type']).toBe('application/x-protobuf')
    await expect(page.locator('#geography')).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#map-status')).toBeHidden()
    await page.getByRole('button', { name: 'Inspect the reconstruction' }).click()
    const draws = page.waitForResponse(r => r.url().endsWith('/reviews/building-draws.json') && r.ok())
    await page.locator('#sample-chooser summary').click()
    await draws
    await expect(page.locator('#sample-form select')).toBeVisible()
    await page.locator('#info .dismiss').click()

    // A new visitor can still resolve A's pinned Italian and shared views.
    const indexContext = await browser.newContext({ javaScriptEnabled: false })
    try {
      const index = await indexContext.newPage()
      await index.goto(origin + prefixA + '/it/')
      await expect(index.locator('#reader')).toBeVisible()
      await expect(index.locator('#read-ponte-di-rialto section a').first()).toHaveAttribute(
        'href', 'https://www.clevelandart.org/art/1949.565',
      )
      // Search engines read the public addresses on plain and pinned pages alike.
      for (const tab of [page, index]) {
        await expect(tab.locator('link[hreflang="en"]')).toHaveAttribute('href', atlas + '/')
        await expect(tab.locator('link[hreflang="it"]')).toHaveAttribute('href', atlas + '/it/')
      }
      expect(await index.locator('#lang').evaluate(link => link.pathname)).toBe(prefixA + '/')
      expect(await index.locator('#read-ponte-di-rialto a[href*="view=3d"]').first().evaluate(link => link.pathname))
        .toBe(prefixA + '/it/')
    } finally {
      await indexContext.close()
    }
    const italian = new URL(await page.locator('#lang').evaluate(link => link.href))
    expect(italian.pathname).toBe('/it/')
    expect(italian.search).toBe(new URL(page.url()).search)
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
    await page.locator('#share').click()
    const shared = await page.evaluate(() => navigator.clipboard.readText())
    expect(shared).toBe(page.url())
    const sharedView = await context.newPage()
    await sharedView.goto(shared)
    await expect(sharedView.locator('[data-mode="3d"]')).toHaveAttribute('aria-pressed', 'true')
    expect(new URL(sharedView.url()).pathname).toBe('/')
    await expect(sharedView.locator('html')).toHaveAttribute('data-release', prefixB)
    // A link copied before plain addresses keeps its release.
    await sharedView.goto(origin + prefixA + '/' + new URL(shared).search)
    await expect(sharedView.locator('[data-mode="3d"]')).toHaveAttribute('aria-pressed', 'true')
    expect(new URL(sharedView.url()).pathname).toBe(prefixA + '/')
    expect(await sharedView.locator('#lang').evaluate(link => new URL(link.href).pathname)).toBe(prefixA + '/it/')
    // The research and About pages load the release's files and link the plain pages.
    for (const [path, ready] of [['/research/', '.site-header'], ['/it/about/', '.site-header']]) {
      const failed = []
      const missing = response => { if (response.status() >= 400) failed.push(response.url()) }
      sharedView.on('response', missing)
      await sharedView.goto(origin + path)
      await expect(sharedView.locator(ready)).toBeVisible()
      await expect.poll(() => sharedView.locator('.brand__logo').evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
      expect(await sharedView.locator('.section-tab').evaluateAll(links => links.map(link => new URL(link.href).pathname)))
        .toEqual(path === '/research/' ? ['/', '/research/', '/about/'] : ['/it/', '/it/research/', '/it/about/'])
      expect(new URL(sharedView.url()).pathname).toBe(path)
      expect(failed).toEqual([])
      sharedView.off('response', missing)
    }
    await sharedView.close()

    const slashless = await context.newPage()
    await slashless.goto(origin + '/it?era=1500')
    expect(await slashless.evaluate(() => new URL('research/?note=a', location.href).pathname)).toBe('/it/research/')
    await slashless.close()

    await stageCollection(a, stage)
    const restored = await context.newPage()
    await restored.goto(origin + '/it/index.html' + entry)
    expect(new URL(restored.url()).pathname).toBe('/it/')
    await expect(restored.locator('html')).toHaveAttribute('data-release', prefixA)

    // Both original tabs are still alive. Each can request an uncached asset.
    const printB = visitorB.waitForResponse(r => r.url().endsWith('/' + printChunk) && r.ok())
    await visitorB.locator('#date').selectOption('1500')
    expect(await (await printB).text()).toContain(marker)
    await expect(visitorB.locator('.woodcut-pin[aria-pressed="true"]')).toHaveText('Ponte di Rialto')
    await page.getByRole('button', { name: 'Inspect the reconstruction' }).click()
    const traces = page.waitForResponse(r => r.url().endsWith('/district-tracings/index.json') && r.ok())
    await page.locator('#trace-chooser summary').click()
    await traces

    // The favicon keeps one address across releases, and so do the data folders, which are the same in both.
    const folders = Object.entries(pageFolders(await (await context.request.get(origin + '/')).text()))
      .map(([folder, id]) => `/releases/${id}/${folder}/`)
    expect(folders).toHaveLength(3)
    const inFolder = path => folders.some(folder => path.startsWith(folder))
    expect(aPaths.some(inFolder)).toBe(true)
    expect(aPaths.filter(path => !['/', '/favicon.png'].includes(path) && !path.startsWith(prefixA + '/') && !inFolder(path))).toEqual([])
    expect(bPaths.filter(path => !['/it/', '/favicon.png'].includes(path) && !path.startsWith(prefixB + '/') && !inFolder(path))).toEqual([])
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(scratch, { recursive: true, force: true })
  }
})
