// Capture district views, landmark approaches and selected source-trace details on a release build.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argv, env, stdout } from 'node:process'
import { URL } from 'node:url'
import { chromium } from '@playwright/test'
import { places, editions } from '../src/catalog.js'
import { coverageRows, detailedSiteIds, featureEvidence } from '../src/city-evidence.js'
import { districtCamera, nearestPlace, reviewCamera } from '../src/review-cameras.js'
import { escape as h } from '../src/template.js'
import { stateURL } from '../src/state.js'

const santaChiaraCamera = {center:[12.31740,45.43995], zoom:16.5, pitch:0, bearing:0}
const santaChiaraSources = {
  c1729: {title:'Ughi plan', url:'https://tile.loc.gov/image-services/iiif/service:gmd:gmd6:g6714:g6714v:ct001653/2423,5924,996,1077/640,/0/default.jpg'},
  '1846': {title:'BPL plan revised through 1846', url:'https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:ht250964g/747,1608,304,304/full/0/default.jpg'},
  c1863: {title:'Ettling plan', url:'https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:0g359h94w/1171,1700,285,295/full/0/default.jpg'},
}

function photoMarkup(photo, name) {
  const image = `<a href="${h(photo.url)}"><img loading="lazy" src="${h(photo.file)}" alt="${h(name)}, ${h(photo.approach)} at ${photo.camera.bearing} degrees"></a>`
  if (!photo.source) return image
  return `<figure>${image}<figcaption>${h(photo.caption)} <a href="${h(photo.source.url)}">See the narrow crossing in the ${h(photo.source.title)}</a>.</figcaption></figure>`
}

const [, , address, directory] = argv
if (!address || !directory) throw new Error('Usage: node scripts/review-cameras.mjs <atlas-url> <output-directory>')
const entry = await globalThis.fetch(address, {method:'HEAD'})
if (!entry.ok) throw new Error('Atlas entry point unavailable')
const base = new URL(entry.url)
const manifest = new URL(base.pathname.endsWith('/it/') ? '../collection-manifest.json' : './collection-manifest.json',base)
const response = await globalThis.fetch(manifest)
if (!response.ok) throw new Error('Collection manifest required')
const { version } = await response.json()
const root = join(directory, version)
await mkdir(root, {recursive:true})
const browser = await chromium.launch({channel:env.PLAYWRIGHT_CHROMIUM_CHANNEL || 'chrome', args:['--enable-unsafe-swiftshader']})
const records = []
try {
  const page = await browser.newPage({viewport:{width:1280,height:800}})
  async function capture(file, place, era, camera, approach, district = false, trace = '') {
    const link = stateURL({era,place,view:'3d',camera,inspection:trace ? 'tracings' : '',trace},base.href)
    await page.goto(link.href, {waitUntil:'domcontentloaded'})
    await page.locator('#geography[aria-busy="false"]').waitFor({timeout:30000})
    if (await page.locator('#map-status').isVisible()) throw new Error(await page.locator('#map-status').innerText())
    if (trace) await page.locator('#review-key [data-open-trace]').filter({hasText:trace}).waitFor()
    const area = await page.locator('#geography').boundingBox()
    const tall = ['campanile-di-san-marco','santa-maria-della-salute','il-redentore'].includes(place)
    await page.screenshot({
      path:join(root,file), type:'jpeg', quality:85,
      clip:district ? area : {x:area.x + area.width / 2 - 225, y:area.y + area.height / 2 - (tall ? 205 : 150),width:450,height:300},
      style:'.pins, .map-tags, #tools, #places, #detail, .survey-credit, .map-credit { visibility:hidden }',
    })
    return {approach, file, camera, url:link.href}
  }
  for (const id of detailedSiteIds) {
    const place = places.find(p => p.id === id)
    for (const era of editions('en')) {
      const photos = []
      const evidence = featureEvidence(era.id,id)
      for (const approach of ['first','second','third']) {
        const file = [id,era.id,approach].join('-') + '.jpg'
        photos.push(await capture(file, id, era.id, reviewCamera(place,approach), approach))
      }
      records.push({place:id,name:place.name,era:era.label,state:evidence.state,form:evidence.form.en,photos})
    }
  }
  for (const row of coverageRows) {
    const photos = []
    for (const approach of ['overview','boundary']) {
      const camera = districtCamera(row.areaId,approach)
      const file = [row.areaId,row.eraId,approach].join('-') + '.jpg'
      photos.push(await capture(file, nearestPlace(places, camera.center).id, row.eraId, camera, approach, true))
    }
    const source = row.areaId === 'santa-croce' && santaChiaraSources[row.eraId]
    if (source) {
      const trace = 'santa-croce-santa-chiara-island-' + row.eraId
      const photo = await capture(trace + '.jpg', 'ponte-della-costituzione', row.eraId,
        santaChiaraCamera, 'Santa Chiara source trace detail', true, trace)
      photos.push({...photo, source,
        caption:'The outlined tan polygon near the center traces Santa Chiara island for this edition. The surrounding basemap is contemporary.'})
    }
    records.push({area:row.areaId,name:row.area,era:editions('en').find(e => e.id === row.eraId).label,
      state:row.status,form:row.gaps[0].en,photos})
  }
} finally { await browser.close() }
const current = await globalThis.fetch(manifest).then(r => r.json())
if (current.version !== version) throw new Error('Release changed during review capture')
await writeFile(join(root,'records.json'),JSON.stringify({version,records},null,2))
await writeFile(join(root,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Venice district and landmark review</title>
<style>body{font:1rem system-ui;margin:2rem}img{width:32%;height:auto}figure{display:inline-block;width:32%;margin:0;vertical-align:top}figure img{width:100%}figcaption{font-size:.9rem}article{break-inside:avoid}small{overflow-wrap:anywhere}</style><h1>Venice district and landmark review</h1><small>${h(version)}</small>
${records.map(r=>`<article><h2>${h(r.name)} · ${h(r.era)}</h2><p>${h(r.form)}</p>${r.photos.map(p=>photoMarkup(p,r.name)).join('')}</article>`).join('\n')}</html>`)
stdout.write(`${records.length} records, ${records.reduce((n, row) => n + row.photos.length, 0)} images in ${root}\n`)
