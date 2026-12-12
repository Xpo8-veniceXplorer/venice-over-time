import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import groupEvidence from '../research/data/district-work/giudecca-1500-group-evidence.json' with { type: 'json' }
import { editions, places } from '../src/catalog.js'
import { evidenceEditionIds, evidenceSources } from '../src/city-evidence.js'
import { evidenceCard, evidenceCards, evidenceCardsFor } from '../src/evidence-cards/index.js'
import { featureCard, reviewPanel, traceCard } from '../src/review-reader.js'
import { sanSimeonWalls } from '../src/san-simeon-1913-evidence.js'
import { santaSofiaFrontageHolds } from '../src/santa-sofia-frontage-evidence.js'
import { escape as h } from '../src/template.js'
import { editionSlot } from '../src/evidence-editions.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Every card the reader rendered before the registry, by the module or hub
// section that held it. Cards generated from data files are checked below.
const previousCards = {
  'castello-5136-1846-frontage.js': ['castello-5136-ruskin-1846'],
  'mendicanti-1913-frontage.js': ['cannaregio-mendicanti-house-1913'],
  'pieta-1913-frontage.js': ['castello-rio-pieta-arched-frontage-1913'],
  'grana-1913-frontage.js': ['castello-grana-1913-a1'],
  'fraterna-1913-frontage.js': ['castello-fraterna-1913-west-fragment'],
  'ponte-piccolo-frontage.js': ['giudecca-ponte-piccolo-317-upper'],
  'santa-croce-campo-frontage.js': ['santa-croce-campo-1501'],
  'sant-elena-frontage.js': ['sant-elena-calle-bainsizza-1'],
  'giustinian-recanati-1913.js': ['giustinian-recanati-water-gate'],
  'san-lorenzo-evidence.js': ['ponte-san-lorenzo-1500'],
  'paradiso-house.js': ['castello-paradiso-5744-canal-front'],
  'santa-giustina-c1886-evidence.js': ['castello-santa-giustina-c1886'],
  'gradenigo-1997-evidence.js': ['santa-croce-gradenigo-1997-garden-front'],
  'barbarigo-1913-evidence.js': ['san-polo-barbarigo-1913-rio-front'],
  'santa-croce-tobacco-frontage.js': ['santa-croce-tobacco-c1863-rio-front'],
  'giudecca-c1886-stucky-phase.json': ['giudecca-molini-stucky-c1886-phase'],
  'rialto-today-frontage.js': ['rialto-today-bridge-facing-house'],
  'ramo-quinto-today-frontage.js': ['ramo-quinto-today-east-face'],
  'bragora-1913-frontage.js': ['castello-bragora-1913-frontage'],
  'dieci-savi-chimney.js': ['san-polo-dieci-savi-roof'],
  'rialto-right-bank-1913.js': ['cannaregio-mosto-1913-canal-front', 'cannaregio-dolfin-1913-canal-front', 'cannaregio-benvenuti-1913-canal-front'],
  'ghetto-nuovo-frontage.js': ['cannaregio-ghetto-nuovo-today-west-range', 'cannaregio-ghetto-nuovo-1997-west-range'],
  'carmini-1846.js': ['dorsoduro-carmini-1846-campanile'],
  'ala-napoleonica-c1886.js': ['san-marco-ala-napoleonica-c1886-place'],
  'ala-napoleonica-1913.js': ['san-marco-ala-napoleonica-1913-place'],
  'review-reader.js papadopoliSourceNote': ['castello-papadopoli-c1886-plate-56'],
  'review-reader.js castello6218Section': ['castello-6218-1846'],
  'review-reader.js queriniFrontageSection': ['castello-querini-1913-square-front'],
  'review-reader.js calleOrbiFrontageSection': ['castello-calle-orbi-c1863-corner'],
  'review-reader.js ramoQuintoFrontageSection': ['dorsoduro-ramo-quinto-1997-east-face'],
  'review-reader.js formentiSouthFrontageSection': ['dorsoduro-formenti-south-1997'],
  'review-reader.js formentiSouthTodaySection': ['dorsoduro-formenti-south-today'],
  'review-reader.js Ponte Renier branch': ['dorsoduro-ponte-renier-c1863-north-front'],
  'review-reader.js ponteCroceChimneySection': ['santa-croce-ponte-croce-c1729-chimney'],
  'review-reader.js casaZane1846Section': ['santa-croce-casa-zane-1846'],
  'review-reader.js santaCroceFrontages': [
    'santa-croce-1997-later-photograph-osm-20223010-fe01fa54505a6669',
    'santa-croce-1997-later-photograph-osm-20804300-8ce3c9e69bebc9af',
  ],
  'review-reader.js chiovereteFrontageSection': ['santa-croce-chioverete-1997-southeast-front'],
  'review-reader.js sanZanDegolaWoodcut': ['santa-croce-san-zan-degola-1500-woodcut'],
  'review-reader.js sanGiorgioTowerNote': ['san-giorgio-1997-campanile'],
  'review-reader.js sanGiorgio1913TowerNote': ['san-giorgio-1846-1913-campanile'],
}
const generatedCards = [
  ...Object.keys(groupEvidence).map(trace => 'giudecca-1500-group-' + trace),
  ...Object.keys(santaSofiaFrontageHolds).map(building => 'cannaregio-santa-sofia-1500-' + building),
  ...[...sanSimeonWalls.keys()].map(building => 'santa-croce-san-simeon-1913-' + building),
]

/** Wall properties that satisfy a card's match rule in one of its editions. */
function selectionFor(card) {
  const eraId = [card.edition].flat()[0]
  const index = editionSlot(eraId)
  const { match: m } = card
  const properties = {
    tier: m.tier ?? 'wall', base: m.base ?? 0, height: m.height ?? 15, first: index, last: index,
    height_source: m.heightSource ?? 'atlas-modern-massing',
  }
  if (m.building) properties.building_id = [m.building].flat()[0]
  if (m.sample) properties.building_id = [m.sample].flat()[0]
  if (m.facade) properties.facade_id = m.facade
  if (m.flag) properties[m.flag] = true
  return { eraId, feature: m.feature ?? 'ordinary-building', properties }
}

function rendered(card, locale) {
  const { eraId, feature, properties } = selectionFor(card)
  if (card.slot === 'trace') {
    const grades = Object.fromEntries(['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => [a, 'C']))
    const trace = { id: card.match.trace, label: { en: 'Trace', it: 'Traccia' }, note: { en: '', it: '' }, grades, sourceIds: [] }
    return traceCard(eraId, trace, {}, locale)
  }
  if (card.slot === 'place') {
    const era = editions(locale).find(({ id }) => id === eraId)
    return reviewPanel(era, places.find(({ id }) => id === card.match.place), places, '', locale)
  }
  return featureCard(eraId, feature, locale, properties)
}

function expectedText(card, eraId, locale) {
  if (card.slot === 'card') return `<h3>${h(card.title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(card.recordId)}</p>`
  if (card.slot === 'intro') return `<p>${h(card.text[locale])}</p>`
  if (card.slot === 'place') return featureCard(eraId, card.feature, locale)
  if (card.periodRoof) return h(card.periodRoof[locale])
  return `<details data-${card.marker}${card.open ? ' open' : ''}><summary>${h(card.title[locale])}</summary>`
}

test('every card the reader rendered before the registry is still reachable in both languages', () => {
  const ids = [...Object.values(previousCards).flat(), ...generatedCards]
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(generatedCards.length, Object.keys(groupEvidence).length + Object.keys(santaSofiaFrontageHolds).length + sanSimeonWalls.size)
  for (const id of ids) {
    const card = evidenceCard(id)
    assert.ok(card, id)
    const { eraId } = selectionFor(card)
    for (const locale of ['en', 'it']) assert.ok(rendered(card, locale).includes(expectedText(card, eraId, locale)), `${id} · ${locale}`)
  }
})

test('cards match only their edition, wall, face and edition range', () => {
  const querini = evidenceCard('castello-querini-1913-square-front')
  const wall = { building_id: querini.match.building, tier: 'wall', base: 0, first: 5, last: 5 }
  const lookup = (eraId, properties, feature = 'ordinary-building') =>
    evidenceCardsFor('section', eraId, { feature, properties }).map(({ id }) => id)
  assert.deepEqual(lookup('1913', wall), [querini.id])
  assert.deepEqual(lookup('1846', { ...wall, first: 2, last: 2 }), [])
  assert.deepEqual(lookup('1913', { ...wall, tier: 'roof' }), [])
  assert.deepEqual(lookup('1913', { ...wall, base: 5 }), [])
  assert.deepEqual(lookup('1913', { ...wall, first: 6, last: 7 }), [])
  assert.deepEqual(lookup('1913', wall, 'city-landmark'), [])

  const fraterna = evidenceCard('castello-fraterna-1913-west-fragment')
  const face = { building_id: fraterna.match.building, facade_id: fraterna.id, tier: 'wall', base: 0, height: 15, first: 5, last: 5 }
  const record = properties => evidenceCardsFor('card', '1913', { feature: 'ordinary-building', properties }).map(({ id }) => id)
  assert.deepEqual(record(face), [fraterna.id])
  assert.deepEqual(record({ ...face, first: 4 }), [], 'exact range')
  assert.deepEqual(record({ ...face, height: 19 }), [], 'proxy height')
  assert.deepEqual(record({ ...face, facade_id: fraterna.match.building }), [], 'whole-wall pick')

  const gradenigo = evidenceCard('santa-croce-gradenigo-1997-garden-front')
  const garden = { building_id: gradenigo.match.building, tier: 'wall', base: 0, first: 6, last: 6 }
  assert.deepEqual(lookup('1997', garden), [])
  assert.deepEqual(lookup('1997', { ...garden, gradenigoFrontage: true }), [gradenigo.id])
})

test('every card is well formed, bilingual and cites known sources', () => {
  const slots = new Set(['card', 'intro', 'record', 'appearance', 'section', 'trace', 'place'])
  const labels = new Set(['measured', 'depicted', 'inferred', 'placeholder', 'unresolved'])
  const keys = new Set(['feature', 'trace', 'place', 'sample', 'building', 'facade', 'tier', 'base', 'height', 'range', 'flag', 'heightSource', 'parcelEdges'])
  const bilingual = (value, where) => {
    assert.ok(typeof value?.en === 'string' && value.en.trim() && typeof value.it === 'string' && value.it.trim(), where)
  }
  const source = (value, where) => {
    if (typeof value === 'string') return assert.ok(Object.hasOwn(evidenceSources, value), `${where}: ${value}`)
    bilingual(value.title, where)
    assert.match(value.url, /^https:\/\//, where)
  }
  assert.equal(new Set(evidenceCards.map(({ id }) => id)).size, evidenceCards.length)
  for (const card of evidenceCards) {
    const where = card.id
    assert.ok(slots.has(card.slot), where)
    assert.ok([card.edition].flat().every(eraId => evidenceEditionIds.includes(eraId)), where)
    for (const key of Object.keys(card.match)) assert.ok(keys.has(key), `${where}: match.${key}`)
    assert.ok(!card.match.range || ['within', 'exact'].includes(card.match.range), where)
    if (card.slot === 'place') { assert.ok(card.feature && card.match.place, where); continue }
    if (card.slot === 'intro') bilingual(card.text, where)
    else if (!card.periodRoof) bilingual(card.title, where)
    if (card.slot === 'card') assert.ok(card.recordId && card.sources.length, where)
    if (['appearance', 'section', 'record', 'trace'].includes(card.slot) && !card.periodRoof) assert.match(card.marker, /^[a-z0-9-]+$/, where)
    for (const block of card.blocks ?? []) {
      if ('text' in block) bilingual(block.text, where)
      if ('label' in block) assert.ok(labels.has(block.label) && /^[A-D]$/.test(block.grade), where)
      if ('paragraphs' in block) bilingual(block.paragraphs, where)
      for (const finding of block.findings ?? []) {
        bilingual(finding.label, where)
        bilingual(finding.note, where)
        // N marks an attribute the feature does not have, with its reason (accuracy standard).
        assert.match(finding.grade, /^[A-DN]$/, where)
        assert.ok(!finding.gradeLabel || labels.has(finding.gradeLabel), where)
        for (const item of finding.sources ?? []) source(item, where)
      }
    }
    for (const item of card.sources ?? []) source(item, where)
  }
})

/** Static import closure of a source file, with the bare package names it reaches. */
function importGraph(entry) {
  const pattern = /^\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm
  const files = new Set([resolve(root, entry)])
  const packages = new Map()
  for (const file of files) {
    if (!file.endsWith('.js')) continue
    for (const match of readFileSync(file, 'utf8').matchAll(pattern)) {
      const specifier = match[1] ?? match[2]
      if (!specifier.startsWith('.')) packages.set(specifier.split('/')[0], relative(root, file))
      else if (existsSync(resolve(dirname(file), specifier))) files.add(resolve(dirname(file), specifier))
    }
  }
  return { files: [...files].map(file => relative(root, file)), packages }
}

test('the registry is data only and the reader reaches no mesh module', () => {
  const registry = importGraph('src/evidence-cards/index.js')
  assert.ok(!registry.packages.has('three'), registry.packages.get('three'))
  assert.ok(!registry.packages.has('maplibre-gl'), registry.packages.get('maplibre-gl'))
  const reader = importGraph('src/review-reader.js')
  assert.ok(!reader.packages.has('three'), reader.packages.get('three'))
  for (const mesh of ['src/castello-5136-1846-frontage.js', 'src/pieta-1913-frontage.js', 'src/carmini-1846.js', 'src/mosto-1913-frontage.js'])
    assert.ok(!reader.files.includes(mesh), mesh)
})

test('an intro card without sources renders its note alone', t => {
  const card = { id: 'test-intro-without-sources', edition: '1997', slot: 'intro', match: { heightSource: 'test-intro-source' },
    text: { en: 'Test intro note', it: 'Nota introduttiva di prova' } }
  evidenceCards.push(card)
  t.after(() => evidenceCards.splice(evidenceCards.indexOf(card), 1))
  for (const locale of ['en', 'it']) {
    const html = featureCard('1997', 'ordinary-building', locale, { tier: 'wall', base: 0, height_source: 'test-intro-source' })
    assert.ok(html.includes(`<p>${card.text[locale]}</p>`), locale)
  }
})
