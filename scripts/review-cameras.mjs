// Capture the three shared approaches to each principal landmark on a release build.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argv, env, stdout } from 'node:process'
import { URL } from 'node:url'
import { chromium } from '@playwright/test'
import { places, editions } from '../src/catalog.js'
import { detailedSiteIds, featureEvidence } from '../src/city-evidence.js'
import { reviewCamera } from '../src/review-cameras.js'
import { escape as h } from '../src/template.js'
import { stateURL } from '../src/state.js'

const [, , address, directory] = argv
if (!address || !directory) throw new Error('Usage: node scripts/review-cameras.mjs <atlas-url> <output-directory>')
const base = new URL(address)
const response = await globalThis.fetch(new URL('/collection-manifest.json',base))
if (!response.ok) throw new Error('Collection manifest required')
const { version } = await response.json()
const root = join(directory, version)
await mkdir(root, {recursive:true})
const browser = await chromium.launch({channel:env.PLAYWRIGHT_CHROMIUM_CHANNEL || 'chrome', args:['--enable-unsafe-swiftshader']})
const records = []
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}})
  for (const id of detailedSiteIds) {
    const place = places.find(p => p.id === id)
    for (const era of editions('en')) {
      const photos = []
      const evidence = featureEvidence(era.id,id)
      for (const approach of ['first','second','third']) {
        const camera = reviewCamera(place,approach)
        const link = stateURL({era:era.id,place:id,view:'3d',camera},base.href)
        await page.goto(link.href, {waitUntil:'domcontentloaded'})
        await page.locator('#geography[aria-busy="false"]').waitFor({timeout:30000})
        if (await page.locator('#map-status').isVisible()) throw new Error(await page.locator('#map-status').innerText())
        const area = await page.locator('#geography').boundingBox()
        const upperMargin = ['campanile-di-san-marco','santa-maria-della-salute','il-redentore'].includes(id) ? 205 : 150
        const file = [id,era.id,approach].join('-') + '.jpg'
        await page.screenshot({
          path:join(root,file), type:'jpeg', quality:85,
          clip:{x:area.x + area.width / 2 - 225, y:area.y + area.height / 2 - upperMargin,width:450,height:300},
          style:'.pins, .map-tags, #tools { visibility:hidden }',
        })
        photos.push({approach, file, camera, url:link.href})
      }
      records.push({place:id,name:place.name,era:era.label,state:evidence.state,form:evidence.form.en,photos})
    }
  }
} finally { await browser.close() }
const current = await globalThis.fetch(new URL('/collection-manifest.json',base)).then(r => r.json())
if (current.version !== version) throw new Error('Release changed during review capture')
await writeFile(join(root,'records.json'),JSON.stringify({version,records},null,2))
await writeFile(join(root,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Landmark approaches</title>
<style>body{font:1rem system-ui;margin:2rem}img{width:32%;height:auto}article{break-inside:avoid}small{overflow-wrap:anywhere}</style><h1>Landmark approaches</h1><small>${h(version)}</small>
${records.map(r=>`<article><h2>${h(r.name)} · ${h(r.era)}</h2><p>${h(r.form)}</p>${r.photos.map(p=>`<a href="${h(p.url)}"><img loading="lazy" src="${h(p.file)}" alt="${h(r.name)} at ${p.camera.bearing} degrees"></a>`).join('')}</article>`).join('\n')}</html>`)
stdout.write(`${records.length} site–edition records, ${records.length * 3} images in ${root}\n`)
