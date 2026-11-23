// Run against the built atlas. Each scenario starts in a fresh browser context.
import { stdout, argv, env } from 'node:process'
import { chromium } from '@playwright/test'
import { URL, URLSearchParams } from 'node:url'
const base = new URL(argv[2] || 'http://127.0.0.1:4188')
const browser = await chromium.launch({ channel:env.PLAYWRIGHT_CHROMIUM_CHANNEL || 'chrome', args:['--enable-unsafe-swiftshader'] })
const network = {offline:false,latency:40,downloadThroughput:10_000_000 / 8,uploadThroughput:2_000_000 / 8}
const results = []
try {
  for (const [scenario, place, zoom] of [['dense','ponte-di-rialto',17.5],['boundary','ponte-dell-accademia',16.2]]) {
    const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    const page = await context.newPage()
    const session = await context.newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions', network)
    await session.send('Emulation.setCPUThrottlingRate', {rate:4})
    let bytes = 0
    session.on('Network.loadingFinished', ({encodedDataLength}) => { bytes += encodedDataLength })
    const point = scenario === 'dense' ? [12.33593,45.43804] : [12.32891,45.43166]
    const url = new URL(base.href)
    url.search = new URLSearchParams({view:'3d',place,era:'1997',cam:[...point,zoom,55,-80].join(',')}).toString()
    await page.goto(url.href, {waitUntil:'domcontentloaded'})
    const ready = async () => {
      await page.locator('#geography[aria-busy="false"]').waitFor({timeout:90000})
      if (await page.locator('#map-status').isVisible()) throw new Error(await page.locator('#map-status').innerText())
    }
    await ready()
    const coldFromNavigationMs = Math.round(await page.evaluate(() => globalThis.performance.now()))
    const coldBytes = bytes
    await page.locator('#date').selectOption('today')
    await ready()
    const bytesAfterSwitch = bytes
    await page.locator('#peek').click()
    await page.locator('[data-review]').click()
    await page.getByText('Rooftop orbit benchmark',{exact:true}).click()
    await page.locator('[data-orbit=' + scenario + ']').click()
    await page.locator('#orbit-result').waitFor({state:'attached', timeout:90000})
    const result = JSON.parse(await page.locator('#orbit-result').textContent())
    results.push({...result,coldFromNavigationMs,coldBytes,switchBytes:bytesAfterSwitch-coldBytes,totalBytes:bytes})
    await context.close()
  }
  stdout.write(JSON.stringify({profile:'Desktop Chrome mobile emulation, DPR 2, CPU 4x slowdown',network,results},null,2) + '\n')
} finally { await browser.close() }
