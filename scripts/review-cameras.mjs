// Capture district views, landmark approaches and selected source-trace details on a release build.
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { argv, env, stdout } from 'node:process'
import { pathToFileURL, URL } from 'node:url'
import { chromium } from '@playwright/test'
import { editions, legacyEditions, places, placesForEra } from '../src/catalog.js'
import { coverageRows, detailedSiteIds, featureEvidence } from '../src/city-evidence.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyWorkView } from '../src/early-work-views.js'
import { arcadeReading, arcadeView } from '../src/grand-canal-arcades.js'
import { districtCamera, islandOrbit, nearestPlace, reviewCamera } from '../src/review-cameras.js'
import { escape as h } from '../src/template.js'
import { churchReadings, defaultChurchReading, lidoMainlandArea, lidoMainlandAreaEditions, northernLagoonFrame, northernLagoonOverview, stateURL } from '../src/state.js'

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
    boundary: {center:[12.46167,45.50336], zoom:13.2, pitch:22, bearing:0},
  },
  'lido-mainland-edge': {
    // Keep both inlets in view without tilting the far corners beyond the lagoon frame.
    overview: {center:[12.380,45.394], zoom:11.66, pitch:0, bearing:0},
    boundary: {center:[12.293,45.418], zoom:13.3, pitch:22, bearing:0},
  },
}
const lagoonAnchors = {
  rivoalto: {overview:'ponte-di-rialto', boundary:'ponte-di-rialto'},
  'northern-lagoon': {overview:'early-torcello', boundary:'early-ammiana'},
  'lido-mainland-edge': {overview:'early-malamocco', boundary:'early-fusina'},
}
const workAnchors = {
  rivoalto: ['early-olivolo', 'palazzo-ducale', 'ponte-di-rialto'],
  'san-polo': ['ponte-di-rialto', 'basilica-dei-frari'],
  'san-marco': ['palazzo-ducale'],
  'northern-lagoon': ['early-torcello', 'early-murano'],
  'lido-mainland-edge': ['early-san-nicolo-al-lido'],
}
const piazzaNorthCamera = {center:[12.33803,45.43428], zoom:17.4, pitch:52, bearing:328}
const piazzaNorthCaptions = {
  '1500': 'Bellini and de’ Barbari show the medieval north arcade, upper loggia and crenellated parapet. The span uses the present Piazza edge as a guide. Heights and bay counts are schematic.',
  c1600: 'The Renaissance Procuratie Vecchie, rebuilt in 1514–1538, had succeeded the medieval north arcade. The scene carries their c. 1729 frontage and modern building outlines back to 1600.',
  c1729: 'The Renaissance Procuratie Vecchie succeeded the medieval north arcade. Ughi’s plan establishes the later frontage; the scene uses modern building outlines for its massing.',
}
const comparisonCameras = {
  altinum: {center:[12.3943,45.5488], zoom:14.7, pitch:0, bearing:0},
  torcello: {center:[12.41924,45.49854], zoom:17.7, pitch:45, bearing:0},
  torcelloPort: {center:[12.41954,45.49860], zoom:18, pitch:25, bearing:0},
  ammiana: {center:[12.46167,45.50336], zoom:17.4, pitch:25, bearing:0},
  ducal: {center:[12.3402,45.43367], zoom:16.8, pitch:45, bearing:345},
}
const altinumMarkers = 'Traced outlines follow the registered 2007 aerial survey plan. The forum follows the registered archaeological map.'
const marsh = 'Dashed outlines mark areas where the low and high water models give different land or water classifications.'
const legendaryMarsh = 'The 421 founding date comes from later chronicles. The tidal channels and uncertain marsh are a schematic reconstruction from physical evidence.'

function photoMarkup(photo, name) {
  const image = `<a href="${h(photo.url)}"><img loading="lazy" src="${h(photo.file)}" alt="${h(name)}, ${h(photo.approach)} at ${photo.camera?.bearing ?? 0} degrees"></a>`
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
        let camera = reviewCamera(place,approach)
        // Clear the foreground roofs at the modern stone bridge approach.
        if (id === 'ponte-di-rialto' && approach === 'third' && ['1997', 'today'].includes(era.id)) {
          camera = { ...camera, pitch:20, bearing:252 }
        }
        photos.push({file, place:id, eraId:era.id, camera, approach})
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
    // An island area adds a close orbit of its landmark (src/review-cameras.js).
    if (row.label) {
      for (const [index, camera] of islandOrbit(row.areaId).entries()) {
        photos.push({file:[row.areaId,row.eraId,'orbit',index + 1].join('-') + '.jpg', place:nearestPlace(places, camera.center).id,
          eraId:row.eraId, camera, approach:'landmark orbit ' + (index + 1), district:true})
      }
    }
    const source = row.areaId === 'santa-croce' && santaChiaraSources[row.eraId]
    if (source) {
      const trace = 'santa-croce-santa-chiara-island-' + row.eraId
      photos.push({file:trace + '.jpg', place:'ponte-della-costituzione', eraId:row.eraId, camera:santaChiaraCamera,
        approach:'Santa Chiara source trace detail', district:true, trace, source,
        caption:'The outlined tan polygon near the center traces Santa Chiara island for this edition. The surrounding basemap is contemporary.'})
    }
    const piazzaNorth = row.areaId === 'san-marco' && piazzaNorthCaptions[row.eraId]
    if (piazzaNorth) {
      photos.push({file:'san-marco-' + row.eraId + '-piazza-north.jpg', place:'piazza-san-marco',
        eraId:row.eraId, camera:piazzaNorthCamera, approach:'Piazza north frontage', district:true, caption:piazzaNorth})
    }
    records.push({area:row.areaId,name:row.area,era:eras.get(row.eraId).label,
      state:row.status,form:row.gaps[0].en,photos})
  }
  return records.concat(earlyReviewRows.map(row => earlyRecord(row, eras.get(row.eraId))))
}

function earlyRecord(row, era) {
  const { areaId, eraId } = row
  const anchors = placesForEra(era)
  const area = areaId === lidoMainlandArea && lidoMainlandAreaEditions.includes(eraId) ? areaId : ''
  const photos = []
  function add(approach, camera, caption, { place, water = 'working', reading = defaultChurchReading, district = true, arcades = undefined, frame = '' } = {}) {
    const selectedArea = district && area
    const anchor = selectedArea ? undefined : anchors.find(anchor => anchor.id === place) ?? nearestPlace(anchors, camera.center)
    photos.push({file:[areaId,eraId,approach].join('-') + '.jpg',
      place:anchor?.id || '', ...(selectedArea && {area}), eraId, camera, approach:approach.replaceAll('-', ' '), district, water, reading, caption,
      ...(arcades !== undefined && {arcades}), ...(frame && {frame})})
  }
  for (const approach of ['overview','boundary']) {
    let camera = lagoonCameras[areaId]?.[approach] ?? districtCamera(areaId, approach)
    let frame
    if (area && approach === 'boundary') camera = { ...camera, zoom:13.75 }
    let caption = area && eraId === 'c540' ? `${row.gaps[0].en} ${marsh}`
      : area && eraId === '421' ? row.gaps[0].en : eraId === '421' ? `${legendaryMarsh} ${marsh}` : marsh
    if (eraId === '421' && areaId === 'northern-lagoon' && approach === 'overview') {
      camera = northernLagoonOverview
      frame = northernLagoonFrame
      caption = `Twelve ground markers locate evidence from Altinum to San Francesco del Deserto and Sparesera. ${marsh}`
    }
    add(approach, camera, caption, {place:lagoonAnchors[areaId]?.[approach], frame})
  }
  for (const place of workAnchors[areaId] ?? []) {
    const work = earlyWorkView(eraId, place)
    if (work) add('work-' + place, work.camera,
      `${work.label.en}. The people, movements and loads are illustrative.`, { place, district:false })
  }
  if (areaId === 'rivoalto' && eraId === '421') {
    for (const water of ['low','high']) {
      add(water + '-water', lagoonCameras.rivoalto.overview,
        `${legendaryMarsh} This water scenario shows one possible marsh extent.`, { place:'ponte-di-rialto', water })
    }
  }
  if (areaId === 'northern-lagoon') {
    if (era.year <= 540) {
      const church = eraId === '421'
        ? 'An outline locates the possible episcopal church near Via Sant’Eliodoro.'
        : 'The episcopal hall uses excavated dimensions at an approximate location. A shaded area marks the Ghiacciaia survey locality, east of Campo Rialto.'
      add('altinum', comparisonCameras.altinum, `${altinumMarkers} ${church}`, { place:'early-altinum' })
      if (eraId === '421') add('hall-foundations', {center:[12.39982,45.54632], zoom:18, pitch:25, bearing:0},
        'The outline marks the possible episcopal church. Its position and the width of the band are approximate. The interior is left open.',
        { place:'early-altinum', district:false })
    }
    if (eraId === 'c700' || eraId === 'c840') {
      add('altinum', comparisonCameras.altinum, eraId === 'c700'
        ? 'One marker locates the former episcopal hall. Excavators propose dismantling in the first half of the seventh century.'
        : 'The geographic pin locates Altinum. The extent of occupation around 840 remains unresolved.',
      { place:'early-altinum' })
      add('ammiana', comparisonCameras.ammiana, eraId === 'c700'
        ? 'The marker locates the islet with early medieval burials. Individual dates and grave positions remain unresolved.'
        : 'The geographic pin locates the islet in the interval before its next known occupation levels.',
      { place:'early-ammiana', district:false })
      add('torcello-port', comparisonCameras.torcelloPort, eraId === 'c700'
        ? 'The stone quay and warehouse occupy Area 5000. The earlier date for the timber house replaces the warehouse with the house outline.'
        : 'The camera revisits Area 5000. The phase matrix places the stripping and abandonment of the timber house before this edition.',
      { place:'early-torcello', district:false })
    }
    add('torcello', comparisonCameras.torcello, {
      421: 'A ground marker locates sparse finds around the later cathedral, before the excavated port quarter.',
      c540: 'A marker west of the later basilica locates inhabited ground. The stone quay appears only under the earlier dating. The warehouse belongs to a later phase.',
      c700: 'The quay and the warehouse mark the harbour in the default reading. The schematic church floor and baptistery represent phases whose dates straddle c. 700.',
      c840: 'The early church floor and baptistery site mark the episcopal phase. The later church floor attributed to 864–867 follows this view.',
      c1000: 'The fixed view shows Torcello before the cathedral rebuilding begun in 1008.',
      c1050: 'The fixed view shows the Orseolo cathedral begun in 1008, raised by about 1050 in the default reading, without the campanile or Santa Fosca.',
      c1100: 'The fixed view shows the Orseolo cathedral begun in 1008 with its campanile and Santa Fosca, roofed in reused Roman tiles.',
      c1120: 'The fixed view shows the Orseolo cathedral with its campanile and Santa Fosca, roofed in reused Roman tiles.',
      c1160: 'The fixed view shows the Orseolo cathedral with its campanile and Santa Fosca, as at c. 1120, in the default reading.',
    }[eraId] ?? 'The fixed view shows the cathedral complex after rebuilding began in 1008. The medieval outlines are approximate.', { place:'early-torcello', district:false })
  }
  if ((areaId === 'rivoalto' && era.year >= 700) || areaId === 'san-marco') {
    const caption = {
      c700: 'This view shows the basin and reclamation before the ducal palace and first San Marco.',
      c840: 'The basin view shows the provisional ducal complex beside one proposed plan for the first San Marco.',
      c1000: 'The basin view shows the ducal centre as repaired after the fire of 976, with Pietro Tribuno’s civitas strip running west to Santa Maria Zobenigo.',
      c1050: 'The basin view shows the ducal centre still as repaired after 976, before the Contarini church of 1063, with the civitas strip behind it.',
      c1100: 'The basin view shows the Contarini church of 1094 with its low brick domes and possible west porch beside the old castle, and the civitas behind them.',
      c1120: 'The basin view shows the Contarini church with its bare brick west narthex beside the old castle, in use again after the fire of 1106.',
      c1160: 'The basin view shows the Contarini church and its narthex beside the old castle, with the campanile at its full height of 1148–1156, still without a bell chamber.',
      c1200: 'The same basin view shows the basilica and the ducal precinct after Ziani’s works.',
      c1346: 'The same basin view shows the Gothic works alongside earlier elements of the ducal precinct.',
    }[eraId]
    for (const reading of eraId === 'c840' ? churchReadings : [defaultChurchReading]) {
      const approach = eraId === 'c840' ? 'ducal-' + reading : 'ducal'
      add(approach, comparisonCameras.ducal, caption, { place:'basilica-di-san-marco', reading })
    }
  }
  if (areaId === 'san-marco' && eraId === 'c1200') {
    const options = {place:'ponte-di-rialto', district:false}
    add('grand-canal-arcades-default', arcadeView.camera,
      'The default reading shows Ca’ Farsetti’s reconstructed arcade and a representative timber house. The house site, palace height and roof profile are schematic.',
      {...options, arcades:''})
    add('grand-canal-arcades-possible-loredan', arcadeView.camera,
      'The optional reading adds Ca’ Loredan with five portico and thirteen loggia openings. Dorigo dates the arcade to the late twelfth or early thirteenth century, so it may postdate this view.',
      {...options, arcades:arcadeReading})
  }
  return {area:areaId,name:row.name.en,era:era.label,eraId,
    state:row.review.independent.status,form:row.gaps.map(gap => gap.en).join(' '),photos}
}

async function capture(page, base, root, era, {file, place, area:earlyArea, eraId, camera, frame, approach, district, trace, source, caption, water, reading, arcades}) {
  const link = stateURL({era:eraId,place,area:earlyArea,view:'3d',camera,frame,inspection:trace ? 'tracings' : '',trace,water,reading,arcades},base.href)
  const modernRequests = []
  function watchRequests(request) {
    const path = new URL(request.url()).pathname
    if (/\/(modern\/|city\/(tiles\/|revisions\.geojson$)|roofscape\/)/.test(path)) modernRequests.push(path)
  }
  if (water) page.on('request', watchRequests)
  const work = approach.startsWith('work ')
  try {
    // The static pose makes two captures comparable. People load separately from the terrain.
    if (work) await page.emulateMedia({reducedMotion:'reduce'})
    const [people, response] = await Promise.all([
      work && page.waitForResponse(r => new URL(r.url()).pathname.endsWith(`/city/people/${eraId}.json`)),
      page.goto(link.href, {waitUntil:'domcontentloaded'}),
    ])
    if (!response?.ok()) throw new Error(`Saved view unavailable: ${link.href}`)
    const geography = page.locator('#geography[aria-busy="false"]')
    await geography.waitFor()
    await geography.locator('canvas.maplibregl-canvas').waitFor()
    if (await page.locator('#map-status').isVisible()) throw new Error(await page.locator('#map-status').innerText())
    const shown = new URL(page.url()).searchParams
    if (await page.locator('#date').inputValue() !== eraId ||
        await page.locator('[data-mode="3d"]').getAttribute('aria-pressed') !== 'true' ||
        ['place', 'area', 'cam', 'frame', 'trace', 'arcades'].some(key => shown.get(key) !== link.searchParams.get(key))) {
      throw new Error(`Saved view changed on reopening: ${link.href}\nOpened ${page.url()}`)
    }
    if (work) {
      if (!people.ok() || await people.finished() || await page.locator('#people-toggle').getAttribute('aria-pressed') !== 'true')
        throw new Error('Missing workers in ' + link.href)
      await page.evaluate(() => new Promise(resolve => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))))
    }
    if (trace) await page.locator('#review-key [data-open-trace]').filter({hasText:trace}).waitFor()
    const area = await geography.boundingBox()
    const tall = ['campanile-di-san-marco','santa-maria-della-salute','il-redentore'].includes(place)
    const clip = district ? area : water
      ? {x:area.x + area.width / 2 - 320, y:area.y + area.height / 2 - 210, width:640, height:420}
      : {x:area.x + area.width / 2 - 225, y:area.y + area.height / 2 - (tall ? 205 : 150),width:450,height:300}
    let style = '.pins, .map-tags, #tools, #places, #detail, .survey-credit { visibility:hidden }'
    if (eraId === 'c840' && ['altinum', 'ammiana'].includes(approach)) {
      await geography.locator('.pin.selected').waitFor({ state:'visible' })
      style += ' .pins .pin.selected { visibility:visible }'
    }
    let early
    if (water) {
      const waterSelect = page.locator('#early-water')
      if (await waterSelect.inputValue() !== water ||
          (eraId === 'c840' && await page.locator('#early-reading').inputValue() !== reading)) {
        throw new Error('Early edition controls disagree with the saved view: ' + link.href)
      }
      const waterLabel = await waterSelect.locator('option:checked').textContent()
      const readingLabel = eraId === 'c840' ? await page.locator('#early-reading option:checked').textContent() : ''
      const arcadeSelect = page.locator('#arcade-reading')
      if (arcades !== undefined && await arcadeSelect.inputValue() !== arcades) {
        throw new Error('Arcade reading disagrees with the saved view: ' + link.href)
      }
      const arcadeLabel = arcades === undefined ? '' : await arcadeSelect.locator('option:checked').textContent()
      const settings = [waterLabel, readingLabel && `San Marco after ${readingLabel}`, arcadeLabel, 'Modern basemap absent'].filter(Boolean).join(' · ')
      const vertical = approach === 'torcello'
        ? `top:${clip.y - area.y + 12}px`
        : `bottom:${area.y + area.height - clip.y - clip.height + 12}px`
      const left = clip.x - area.x + 12
      const fit = arcadeLabel ? `max-width:${clip.width - 24}px; box-sizing:border-box;` : ''
      style += ` #geography::after { content:${JSON.stringify(era + ' · ' + settings)}; position:absolute; ${vertical}; left:${left}px; ${fit}
        z-index:10; padding:6px 10px; border-radius:3px; background:#fff9eb; color:#283037; font:600 14px system-ui; }`
      early = {water, waterLabel, ...(readingLabel && {reading}), ...(arcadeLabel && {arcades}), modernBasemap:false, settings}
    }
    const image = await page.screenshot({type:'jpeg', quality:85, clip, style})
    if (modernRequests.length) throw new Error(`Modern scene assets requested in ${eraId}: ${[...new Set(modernRequests)].join(', ')}`)
    await writeFile(join(root,file), image)
    return {approach, file, ...(frame ? {frame} : {camera}), url:link.href, ...(source && {source}), ...(caption && {caption}), ...early}
  } finally {
    if (water) page.off('request', watchRequests)
    if (work) await page.emulateMedia({reducedMotion:null})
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
  const browserVersion = browser.version()
  const viewport = {width:1280,height:800}
  const records = []
  try {
    const page = await browser.newPage({viewport})
    // On a shared software renderer the dense market and its people can take over 30 seconds to draw.
    page.setDefaultTimeout(120000)
    for (const {photos, ...record} of plan) {
      const captures = []
      for (const photo of photos) captures.push(await capture(page, base, root, record.era, photo))
      records.push({...record,photos:captures})
    }
  } finally { await browser.close() }
  const current = await globalThis.fetch(manifest).then(r => r.json())
  if (current.version !== version) throw new Error('Release changed during review capture')
  await writeFile(join(root,'records.json'),JSON.stringify({version,browserVersion,viewport,records},null,2))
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
