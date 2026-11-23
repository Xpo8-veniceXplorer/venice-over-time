// Capture district views, landmark approaches and selected source-trace details on a release build.
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argv, env, stdout } from 'node:process'
import { pathToFileURL, URL } from 'node:url'
import { chromium } from '@playwright/test'
import { editions, legacyEditions, places, placesForEra } from '../src/catalog.js'
import { coverageRows, detailedSiteIds, featureEvidence } from '../src/city-evidence.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { districtCamera, nearestPlace, reviewCamera } from '../src/review-cameras.js'
import { escape as h } from '../src/template.js'
import { churchReadings, stateURL } from '../src/state.js'

const santaChiaraCamera = {center:[12.31740,45.43995], zoom:16.5, pitch:0, bearing:0}
const santaChiaraSources = {
  c1729: {title:'Ughi plan', url:'https://tile.loc.gov/image-services/iiif/service:gmd:gmd6:g6714:g6714v:ct001653/2423,5924,996,1077/640,/0/default.jpg'},
  '1846': {title:'BPL plan revised through 1846', url:'https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:ht250964g/747,1608,304,304/full/0/default.jpg'},
  c1863: {title:'Ettling plan', url:'https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:0g359h94w/1171,1700,285,295/full/0/default.jpg'},
}

const lagoonCameras = {
  rivoalto: {
    overview: {center:[12.3433,45.4348], zoom:14.5, pitch:29, bearing:0},
    boundary: {center:[12.33594,45.43805], zoom:16.4, pitch:35, bearing:42},
  },
  'northern-lagoon': {
    overview: {center:[12.380,45.510], zoom:11.7, pitch:0, bearing:0},
    boundary: {center:[12.455,45.515], zoom:13.2, pitch:22, bearing:0},
  },
  'lido-mainland-edge': {
    overview: {center:[12.380,45.410], zoom:11.7, pitch:0, bearing:0},
    boundary: {center:[12.293,45.418], zoom:13.1, pitch:22, bearing:0},
  },
}
const lagoonAnchors = {
  rivoalto: {overview:'ponte-di-rialto', boundary:'ponte-di-rialto'},
  'northern-lagoon': {overview:'early-torcello', boundary:'early-ammiana'},
  'lido-mainland-edge': {overview:'early-malamocco', boundary:'early-fusina'},
}
const comparisonCameras = {
  altinum: {center:[12.3948,45.5490], zoom:15.6, pitch:38, bearing:0},
  torcello: {center:[12.41915,45.49843], zoom:17.7, pitch:45, bearing:0},
  ducal: {center:[12.3402,45.43367], zoom:16.8, pitch:45, bearing:345},
}
const marsh = 'Dashed outlines mark areas where the low and high water models give different land or water classifications.'
const legendaryMarsh = 'The 421 founding date comes from later chronicles. The tidal channels and uncertain marsh are a schematic reconstruction from physical evidence.'

function photoMarkup(photo, name) {
  const image = `<a href="${h(photo.url)}"><img loading="lazy" src="${h(photo.file)}" alt="${h(name)}, ${h(photo.approach)} at ${photo.camera.bearing} degrees"></a>`
  if (!photo.caption) return image
  const settings = photo.settings ? `<b>${h(photo.settings)}</b><br>` : ''
  const source = photo.source ? ` <a href="${h(photo.source.url)}">See the narrow crossing in the ${h(photo.source.title)}</a>.` : ''
  return `<figure>${image}<figcaption>${settings}${h(photo.caption)}${source}</figcaption></figure>`
}

export function plannedReviewRecords() {
  const legacy = legacyEditions('en')
  const eras = new Map(editions('en').map(era => [era.id, era]))
  const records = []
  for (const id of detailedSiteIds) {
    const place = places.find(p => p.id === id)
    for (const era of legacy) {
      const photos = []
      const evidence = featureEvidence(era.id,id)
      for (const approach of ['first','second','third']) {
        const file = [id,era.id,approach].join('-') + '.jpg'
        photos.push({file, place:id, eraId:era.id, camera:reviewCamera(place,approach), approach})
      }
      records.push({place:id,name:place.name,era:era.label,state:evidence.state,form:evidence.form.en,photos})
    }
  }
  for (const row of coverageRows) {
    const photos = []
    for (const approach of ['overview','boundary']) {
      const camera = districtCamera(row.areaId,approach)
      const file = [row.areaId,row.eraId,approach].join('-') + '.jpg'
      photos.push({file, place:nearestPlace(places, camera.center).id, eraId:row.eraId, camera, approach, district:true})
    }
    const source = row.areaId === 'santa-croce' && santaChiaraSources[row.eraId]
    if (source) {
      const trace = 'santa-croce-santa-chiara-island-' + row.eraId
      photos.push({file:trace + '.jpg', place:'ponte-della-costituzione', eraId:row.eraId, camera:santaChiaraCamera,
        approach:'Santa Chiara source trace detail', district:true, trace, source,
        caption:'The outlined tan polygon near the center traces Santa Chiara island for this edition. The surrounding basemap is contemporary.'})
    }
    records.push({area:row.areaId,name:row.area,era:eras.get(row.eraId).label,
      state:row.status,form:row.gaps[0].en,photos})
  }
  return records.concat(earlyCoverageRows.map(row => earlyRecord(row, eras.get(row.eraId))))
}

function earlyRecord(row, era) {
  const { areaId, eraId } = row
  const anchors = placesForEra(era)
  const photos = []
  function add(approach, camera, caption, { place, water = 'working', reading = 'forlati', district = true } = {}) {
    const anchor = anchors.find(anchor => anchor.id === place) ?? nearestPlace(anchors, camera.center)
    photos.push({file:[areaId,eraId,approach].join('-') + '.jpg',
      place:anchor.id, eraId, camera, approach:approach.replaceAll('-', ' '), district, water, reading, caption})
  }
  for (const approach of ['overview','boundary']) {
    const camera = lagoonCameras[areaId]?.[approach] ?? districtCamera(areaId, approach)
    add(approach, camera, eraId === '421' ? `${legendaryMarsh} ${marsh}` : marsh, {place:lagoonAnchors[areaId]?.[approach]})
  }
  if (areaId === 'rivoalto' && eraId === '421') {
    for (const water of ['low','high']) {
      add(water + '-water', lagoonCameras.rivoalto.overview,
        `${legendaryMarsh} This water scenario shows one possible marsh extent.`, { place:'ponte-di-rialto', water })
    }
  }
  if (areaId === 'northern-lagoon') {
    if (era.year <= 540) {
      add('altinum', comparisonCameras.altinum,
        'Aerial and geophysical evidence locate Altinum’s Roman plan. The visible heights and state of the buildings are inferred.', { place:'early-altinum' })
    }
    add('torcello', comparisonCameras.torcello, {
      421: 'The sparse activity shown here precedes the warehouse and bank in the next edition.',
      c540: 'The warehouse and port bank appear from the same view as 421.',
      c700: 'The church dedication and local archaeology support a settlement around the earlier port.',
    }[eraId] ?? 'The fixed view follows the earlier port site and the changing island settlement.', { place:'early-torcello', district:false })
  }
  if ((areaId === 'rivoalto' && era.year >= 700) || areaId === 'san-marco') {
    const caption = {
      c700: 'This view shows the basin and reclamation before the ducal palace and first San Marco.',
      c840: 'The basin view shows the provisional ducal complex beside one proposed plan for the first San Marco.',
      c1200: 'The same basin view shows the basilica and the ducal precinct after Ziani’s works.',
      c1346: 'The same basin view shows the Gothic works alongside earlier elements of the ducal precinct.',
    }[eraId]
    for (const reading of eraId === 'c840' ? churchReadings : ['forlati']) {
      const approach = eraId === 'c840' ? 'ducal-' + reading : 'ducal'
      add(approach, comparisonCameras.ducal, caption, { place:'basilica-di-san-marco', reading })
    }
  }
  return {area:areaId,name:row.name.en,era:era.label,eraId,
    state:row.review.archaeology.status,form:row.gaps.map(gap => gap.en).join(' '),photos}
}

async function capture(page, base, root, era, {file, place, eraId, camera, approach, district, trace, source, caption, water, reading}) {
  const link = stateURL({era:eraId,place,view:'3d',camera,inspection:trace ? 'tracings' : '',trace,water,reading},base.href)
  const modernRequests = []
  function watchRequests(request) {
    const path = new URL(request.url()).pathname
    if (/\/(modern\/|city\/(tiles\/|revisions\.geojson$)|roofscape\/)/.test(path)) modernRequests.push(path)
  }
  if (water) page.on('request', watchRequests)
  try {
    await page.goto(link.href, {waitUntil:'domcontentloaded'})
    const geography = page.locator('#geography[aria-busy="false"]')
    await geography.waitFor({timeout:30000})
    if (await page.locator('#map-status').isVisible()) throw new Error(await page.locator('#map-status').innerText())
    if (trace) await page.locator('#review-key [data-open-trace]').filter({hasText:trace}).waitFor()
    const area = await geography.boundingBox()
    const tall = ['campanile-di-san-marco','santa-maria-della-salute','il-redentore'].includes(place)
    const clip = district ? area : water
      ? {x:area.x + area.width / 2 - 320, y:area.y + area.height / 2 - 210, width:640, height:420}
      : {x:area.x + area.width / 2 - 225, y:area.y + area.height / 2 - (tall ? 205 : 150),width:450,height:300}
    let style = '.pins, .map-tags, #tools, #places, #detail, .survey-credit, .map-credit { visibility:hidden }'
    let early
    if (water) {
      const waterSelect = page.locator('#early-water')
      if (await page.locator('#date').inputValue() !== eraId || await waterSelect.inputValue() !== water ||
          (eraId === 'c840' && await page.locator('#early-reading').inputValue() !== reading)) {
        throw new Error('Early edition controls disagree with the saved view: ' + link.href)
      }
      const waterLabel = await waterSelect.locator('option:checked').textContent()
      const readingLabel = eraId === 'c840' ? await page.locator('#early-reading option:checked').textContent() : ''
      const settings = [waterLabel, readingLabel && `San Marco after ${readingLabel}`, 'Modern basemap absent'].filter(Boolean).join(' · ')
      const bottom = area.y + area.height - clip.y - clip.height + 12
      const left = clip.x - area.x + 12
      style += ` #geography::after { content:${JSON.stringify(era + ' · ' + settings)}; position:absolute; bottom:${bottom}px; left:${left}px;
        z-index:10; padding:6px 10px; border-radius:3px; background:#fff9eb; color:#283037; font:600 14px system-ui; }`
      early = {water, waterLabel, ...(readingLabel && {reading}), modernBasemap:false, settings}
    }
    const image = await page.screenshot({type:'jpeg', quality:85, clip, style})
    if (modernRequests.length) throw new Error(`Modern scene assets requested in ${eraId}: ${[...new Set(modernRequests)].join(', ')}`)
    await writeFile(join(root,file), image)
    return {approach, file, camera, url:link.href, ...(source && {source}), ...(caption && {caption}), ...early}
  } finally {
    if (water) page.off('request', watchRequests)
  }
}

export async function generateReviewGallery(address, directory, plan = plannedReviewRecords()) {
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
    for (const {photos, ...record} of plan) {
      const captures = []
      for (const photo of photos) captures.push(await capture(page, base, root, record.era, photo))
      records.push({...record,photos:captures})
    }
  } finally { await browser.close() }
  const current = await globalThis.fetch(manifest).then(r => r.json())
  if (current.version !== version) throw new Error('Release changed during review capture')
  await writeFile(join(root,'records.json'),JSON.stringify({version,records},null,2))
  await writeFile(join(root,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Venice district and landmark review</title>
<style>body{font:1rem system-ui;margin:2rem}img{width:32%;height:auto}figure{display:inline-block;width:32%;margin:0;vertical-align:top}figure img{width:100%}figcaption{font-size:.9rem}article{break-inside:avoid}small{overflow-wrap:anywhere}</style><h1>Venice district and landmark review</h1><small>${h(version)}</small>
${records.map(r=>`<article><h2>${h(r.name)} · ${h(r.era)}</h2><p>${h(r.form)}</p>${r.photos.map(p=>photoMarkup(p,r.name)).join('')}</article>`).join('\n')}</html>`)
  stdout.write(`${records.length} records, ${records.reduce((n, row) => n + row.photos.length, 0)} images in ${root}\n`)
}

const entryPath = argv[1] && await realpath(argv[1]).catch(() => argv[1])
if (entryPath && import.meta.url === pathToFileURL(entryPath).href) {
  const [, , address, directory] = argv
  if (!address || !directory) throw new Error('Usage: node scripts/review-cameras.mjs <atlas-url> <output-directory>')
  await generateReviewGallery(address, directory)
}
