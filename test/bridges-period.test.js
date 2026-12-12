import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import {
  formIn, periodBridgeEdition, periodBridgeEditions, periodBridgeFiles, periodBridgeHolds, periodBridges, periodBridgeYears, standsIn,
} from '../src/bridges-period.js'
import { cityStyle } from '../src/city-style.js'
import { bridgeDeckZoom } from '../src/city-ground.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { evidenceSources } from '../src/evidence-sources.js'
import { giudeccaWaterTile, omittedWaterIds } from '../src/giudecca-water.js'
import { datedGround } from '../scripts/shore-tiles.mjs'

globalThis.location ??= new URL('https://example.org')

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const folder = 'research/data/period-city/bridges-1729-1997/'
const note = 'research/notes/city/bridges-1729-1997.md'
const areas = ['cannaregio', 'castello', 'dorsoduro', 'giudecca', 'san-marco', 'san-polo', 'santa-croce']
const editions = ['c1729', '1846', 'c1863', 'c1886', '1913', '1997']
// The edition slots of the event list: 0 is 1500 and 7 is Today.
const slots = ['1500', ...editions, 'today']
const bilingual = value => typeof value?.en === 'string' && value.en.length > 20 && typeof value?.it === 'string' && value.it.length > 20
const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const surveys = new Map(JSON.parse(read('research/data/surveys.json')).map(({ id, year }) => [id, year]))
const { events } = JSON.parse(read('research/data/period-city/events.json'))
const eventsById = new Map(events.map(event => [event.id, event]))
/** Metres between two points near Venice. */
const metres = ([ax, ay], [bx, by]) => Math.hypot((ax - bx) * 78100, (ay - by) * 111200)
/** The centre of the bounds of some points. */
const centre = points => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}

// The geometry helpers below repeat those of test/bridges-1500.test.js.

/** Decoded z14 tiles by path. */
const tiles = new Map()
const tileAt = path => {
  if (!tiles.has(path)) tiles.set(path, existsSync(new URL('../' + path, import.meta.url)) ? new VectorTile(new Pbf(readFileSync(new URL('../' + path, import.meta.url)))) : undefined)
  return tiles.get(path)
}
const tileOf = ([lng, lat]) => {
  const n = 2 ** 14
  return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)]
}

/** The basemap's bridge outlines with this feature id, or all of them, from the z14 tiles around a point. */
function basemapParts(id, point) {
  const [x, y] = tileOf(point)
  const parts = []
  for (const tx of [x - 1, x, x + 1]) {
    for (const ty of [y - 1, y, y + 1]) {
      const layer = tileAt(`public/modern/14/${tx}/${ty}.pbf`)?.layers.transportation
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const feature = layer.feature(i)
        if (id === undefined ? feature.properties.class === 'bridge' : feature.id === id) parts.push({ feature, geometry: feature.toGeoJSON(tx, ty, 14).geometry })
      }
    }
  }
  return parts
}

/** Points, lines and rings of a GeoJSON geometry. */
const shapes = geometry => geometry.type === 'Polygon' ? [{ ring: geometry.coordinates[0] }]
  : geometry.type === 'MultiPolygon' ? geometry.coordinates.map(polygon => ({ ring: polygon[0] }))
    : geometry.type === 'LineString' ? [{ line: geometry.coordinates }]
      : geometry.type === 'MultiLineString' ? geometry.coordinates.map(line => ({ line })) : []

function insideRing([x, y], ring) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result
  }
  return result
}
const insidePolygon = (point, polygon) => polygon.reduce((within, ring) => insideRing(point, ring) !== within, false)

/** Metres from a point to a line or ring, or zero inside the ring. */
function distance(point, { ring, line }) {
  if (ring && insideRing(point, ring)) return 0
  const path = (ring ?? line).map(([x, y]) => [(x - point[0]) * 78100, (y - point[1]) * 111200])
  let best = Infinity
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]
    const [bx, by] = path[i]
    const t = Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
    best = Math.min(best, Math.hypot(ax + (bx - ax) * t, ay + (by - ay) * t))
  }
  return best
}

/** The editions that draw a bridge. */
const drawnIn = bridge => editions.filter(edition => standsIn(bridge, periodBridgeYears[edition]))

// The format of the area files (research/notes/city/bridges-1729-1997.md).
const bridgeFields = ['id', 'name', 'features', 'outline', 'outlineSource', 'lonLat', 'first', 'last', 'forms', 'seen', 'confidence', 'grades']
const dateFields = ['year', 'bound', 'source', 'grade', 'reading']
const formFields = ['from', 'to', 'material', 'profile', 'parapets', 'source', 'grade', 'reading']
const holdFields = ['id', 'name', 'editions', 'reason', 'note', 'candidates']
const attributes = ['position', 'footprint', 'height', 'roof', 'material', 'colour', 'date']
const reasons = ['not-confirmed', 'ambiguous', 'no-present-outline', 'landmark', 'duplicate', 'not-a-bridge']
const choices = { material: ['timber', 'stone', 'iron'], profile: ['flat', 'ramped', 'arched'], parapets: ['walls', 'rails', 'none'] }
const inVenice = point => Array.isArray(point) && point.length === 2 && point[0] > 12.29 && point[0] < 12.38 && point[1] > 45.41 && point[1] < 45.46
/** A survey id, an event id, a key of the evidence sources, the EPFL 1808 register or a link. */
const knownSource = source => typeof source === 'string' &&
  (surveys.has(source) || eventsById.has(source) || Object.hasOwn(evidenceSources, source) || source === 'epfl-1808' || /^https:\/\/\S+$/.test(source))
const asve = /asve/i

/**
 * Every way the area files depart from the format.
 * @returns {string[]}
 */
function formatProblems(files) {
  const found = []
  const fail = (id, message) => found.push(`${id}: ${message}`)
  const unknownKeys = (id, object, fields) => {
    for (const key of Object.keys(object ?? {})) if (!fields.includes(key)) fail(id, 'unknown field ' + key)
  }
  for (const file of files) {
    const name = file.area
    if (!areas.includes(name)) fail(name, 'unknown area')
    unknownKeys(name, file, ['$comment', 'area', 'bridges', 'holds'])
    if (typeof file.$comment !== 'string' || !file.$comment || file.$comment.includes('\n')) fail(name, '$comment is one line')
    else if ((file.bridges.length || file.holds.length) && !file.$comment.includes(note)) fail(name, '$comment points to ' + note)
  }
  const bridges = files.flatMap(({ bridges }) => bridges)
  const holds = files.flatMap(({ holds }) => holds)
  const checkDate = (id, label, date) => {
    unknownKeys(id, date, dateFields)
    if (!Number.isInteger(date?.year)) return fail(id, label + ' year')
    if (!['in', 'by'].includes(date.bound)) fail(id, label + ' bound')
    if (!knownSource(date.source)) fail(id, `${label}: unknown source ${date.source}`)
    if (!['A', 'B', 'C'].includes(date.grade)) fail(id, label + ' grade')
    if (!bilingual(date.reading)) fail(id, label + ' reading')
    // A plan dates what it shows to its own year, and depicts it: grade B, or C where inferred.
    if (surveys.has(date.source)) {
      if (date.year !== surveys.get(date.source)) fail(id, `${label} year is not the year of plan ${date.source}`)
      if (date.grade === 'A') fail(id, `${label}: a plan grades a date B or C`)
    }
    const event = eventsById.get(date.source)
    if (event) {
      if (date.year < event.earliest || date.year > event.latest) fail(id, `${label} year is outside event ${event.id}`)
      if (date.grade < event.dateGrade) fail(id, `${label} grade is above event ${event.id}`)
    }
  }
  const seenIds = new Set()
  for (const bridge of bridges) {
    const id = bridge.id
    if (!kebab.test(id ?? '')) fail(id, 'id is kebab-case')
    if (seenIds.has(id)) fail(id, 'listed twice')
    seenIds.add(id)
    unknownKeys(id, bridge, bridgeFields)
    if (typeof bridge.name !== 'string' || bridge.name.length <= 3) fail(id, 'name')
    if (!Array.isArray(bridge.features) || !bridge.features.every(Number.isInteger)) fail(id, 'features are basemap feature ids')
    const outlined = 'outline' in bridge || 'outlineSource' in bridge
    if (bridge.features?.length && outlined) fail(id, 'outline only when features is []')
    if (!bridge.features?.length) {
      const ring = bridge.outline
      if (!Array.isArray(ring) || ring.length < 4 || !ring.every(inVenice) || ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1]) {
        fail(id, 'a bridge without features needs a closed outline')
      }
      if (asve.test(bridge.outlineSource ?? '')) fail(id, 'an outline never comes from an ASVe sheet')
      else if (bridge.outlineSource !== 'epfl-1808' && !surveys.has(bridge.outlineSource)) fail(id, 'outlineSource is epfl-1808 or a registered plan')
    }
    if (!inVenice(bridge.lonLat)) fail(id, 'lonLat')
    checkDate(id, 'first', bridge.first)
    if (bridge.last !== null) checkDate(id, 'last', bridge.last)
    if (bridge.last && !(bridge.first?.year < bridge.last.year)) fail(id, 'first before last')
    const forms = Array.isArray(bridge.forms) ? bridge.forms : []
    if (!forms.length) fail(id, 'forms')
    forms.forEach((form, i) => {
      unknownKeys(id, form, formFields)
      if (!Number.isInteger(form.from) || !(form.to === null || (Number.isInteger(form.to) && form.from < form.to))) fail(id, `form ${i} years`)
      for (const [field, values] of Object.entries(choices)) if (!values.includes(form[field])) fail(id, `form ${i} ${field}`)
      if (!knownSource(form.source)) fail(id, `form ${i}: unknown source ${form.source}`)
      if (!['B', 'C'].includes(form.grade)) fail(id, `form ${i} grade`)
      if (!bilingual(form.reading)) fail(id, `form ${i} reading`)
      if (i && !(forms[i - 1].to !== null && forms[i - 1].to <= form.from)) fail(id, `form ${i} overlaps the one before`)
    })
    if (bridge.first && forms.length) for (const edition of drawnIn(bridge)) if (!formIn(bridge, periodBridgeYears[edition])) fail(id, 'no form in ' + edition)
    const seen = bridge.seen ?? {}
    if (Object.keys(seen).sort().join() !== [...editions].sort().join()) fail(id, 'seen names the six editions')
    for (const value of Object.values(seen)) if (![true, false, 'unclear', null].includes(value)) fail(id, 'seen value ' + value)
    // A date read on a plan as the earliest or latest plan that shows the bridge agrees with what that plan shows.
    if (bridge.first?.bound === 'by' && surveys.has(bridge.first.source) && seen[bridge.first.source] !== true) fail(id, 'seen: the plan that first shows it')
    if (bridge.last?.bound === 'by' && surveys.has(bridge.last.source) && seen[bridge.last.source] !== false) fail(id, 'seen: the plan that shows it gone')
    if (!['high', 'medium'].includes(bridge.confidence)) fail(id, 'confidence')
    if (Object.keys(bridge.grades ?? {}).sort().join() !== [...attributes].sort().join()) fail(id, 'grades name the seven attributes')
    for (const [attribute, { grade, reason } = {}] of Object.entries(bridge.grades ?? {})) {
      // A bridge has no roof, and only a colour source of the date grades a colour, at B (the accuracy standard).
      if (!(attribute === 'roof' ? ['N'] : attribute === 'colour' ? ['B', 'C'] : ['A', 'B', 'C']).includes(grade)) fail(id, `${attribute} grade ${grade}`)
      if (!bilingual(reason)) fail(id, attribute + ' reasoning')
    }
  }
  // A feature carries one bridge at a time.
  for (const [i, a] of bridges.entries()) {
    for (const b of bridges.slice(i + 1)) {
      const overlap = a.first?.year < (b.last?.year ?? Infinity) && b.first?.year < (a.last?.year ?? Infinity)
      for (const feature of a.features ?? []) if (overlap && b.features?.includes(feature)) fail(a.id, `feature ${feature} is also ${b.id} at the same dates`)
    }
  }
  const holdIds = new Set()
  for (const hold of holds) {
    const id = hold.id
    if (!kebab.test(id ?? '')) fail(id, 'id is kebab-case')
    if (holdIds.has(id)) fail(id, 'held twice')
    holdIds.add(id)
    unknownKeys(id, hold, holdFields)
    if (typeof hold.name !== 'string' || hold.name.length <= 3) fail(id, 'name')
    if (!Array.isArray(hold.editions) || !hold.editions.length || !hold.editions.every(edition => editions.includes(edition)) ||
      new Set(hold.editions).size !== hold.editions.length) fail(id, 'editions')
    if (!reasons.includes(hold.reason)) fail(id, 'reason ' + hold.reason)
    if (!bilingual(hold.note)) fail(id, 'note')
    if (hold.candidates !== undefined && !(Array.isArray(hold.candidates) && hold.candidates.every(Number.isInteger))) fail(id, 'candidates')
    // A crossing held in some editions may be drawn in others, never in the same one.
    const drawn = bridges.find(bridge => bridge.id === id)
    if (drawn && (hold.editions ?? []).some(edition => drawnIn(drawn).includes(edition))) fail(id, 'held in an edition that draws it')
  }
  return found
}

// A fixture with every branch: timber, stone, iron, a period outline and a crossing removed and rebuilt.
const text = en => ({ en: `In the fixture, ${en}.`, it: `Nella prova di questo test: ${en}.` })
const date = (year, bound, source, grade = 'B') => ({ year, bound, source, grade, reading: text(`the date from ${source}`) })
const form = (from, to, material, profile, parapets, source = 'c1729', grade = 'C') =>
  ({ from, to, material, profile, parapets, source, grade, reading: text(`a ${material} deck, ${profile}`) })
const seen = values => Object.fromEntries(editions.map((edition, i) => [edition, values[i]]))
const fixtureBridge = (id, fields) => ({
  id, name: 'Ponte ' + id, features: [], lonLat: [12.33, 45.435], first: date(1729, 'by', 'c1729'), last: null,
  forms: [form(1729, null, 'timber', 'flat', 'none')], seen: seen([true, true, true, true, true, null]), confidence: 'medium',
  grades: Object.fromEntries(attributes.map(attribute => [attribute, { grade: attribute === 'roof' ? 'N' : 'C', reason: text(`the ${attribute} reasoning`) }])),
  ...fields,
})
// A point on the Rio de Sant’Agnese, filled in 1863–65, and a small outline across it.
const agnese = [12.327412, 45.4294]
const square = ([x, y], dx = 0.00006, dy = 0.000012) => [[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy], [x - dx, y - dy]]
const fixture = () => [
  fixtureBridge('ponte-fixture-timber', { features: [101], forms: [form(1729, null, 'timber', 'ramped', 'rails')] }),
  fixtureBridge('ponte-fixture-rebuilt-in-stone', { features: [102],
    forms: [form(1729, 1850, 'timber', 'flat', 'none'), form(1850, null, 'stone', 'arched', 'walls', 'c1863', 'B')] }),
  fixtureBridge('ponte-fixture-iron', { features: [103], first: date(1863, 'by', 'c1863'), seen: seen([false, false, true, true, true, null]),
    forms: [form(1858, null, 'iron', 'arched', 'rails', 'c1863', 'B')] }),
  fixtureBridge('ponte-fixture-outline', { outline: square(agnese), outlineSource: 'epfl-1808', lonLat: agnese,
    last: date(1864, 'in', 'rio-de-sant-agnese-south-fill', 'C'), forms: [form(1729, null, 'stone', 'arched', 'walls')] }),
  fixtureBridge('ponte-fixture-removed-1', { features: [104], last: date(1846, 'by', '1846'), seen: seen([true, false, false, true, true, null]) }),
  fixtureBridge('ponte-fixture-removed-2', { features: [104], first: date(1886, 'by', 'c1886'), seen: seen([true, false, false, true, true, null]),
    forms: [form(1886, null, 'stone', 'arched', 'walls', 'c1886', 'B')] }),
]
const fixtureFile = (bridges = fixture(), holds = []) =>
  ({ $comment: `A fixture of the bridge layer described in ${note}.`, area: 'castello', bridges, holds })
const fixtureHold = { id: 'ponte-fixture-landmark', name: 'Ponte fixture landmark', editions: ['c1863', 'c1886'], reason: 'landmark',
  note: text('a crossing drawn by its landmark model'), candidates: [105] }

test('one file per area merges into one list of bridges and holds', () => {
  assert.deepEqual(readdirSync(new URL('../' + folder, import.meta.url)).sort(), areas.map(area => area + '.json'))
  assert.deepEqual(periodBridgeFiles.map(({ area }) => area), areas)
  for (const area of areas) assert.deepEqual(JSON.parse(read(folder + area + '.json')), periodBridgeFiles[areas.indexOf(area)])
  assert.equal(periodBridges.length, periodBridgeFiles.reduce((sum, { bridges }) => sum + bridges.length, 0))
  assert.equal(periodBridgeHolds.length, periodBridgeFiles.reduce((sum, { holds }) => sum + holds.length, 0))
  assert.ok([...periodBridges, ...periodBridgeHolds].every(({ area }) => areas.includes(area)))
  assert.deepEqual(Object.keys(periodBridgeEditions).sort(), [...editions].sort())
  assert.deepEqual(Object.entries(periodBridgeYears).sort(), [['1846', 1846], ['1913', 1913], ['1997', 1997], ['c1729', 1729], ['c1863', 1863], ['c1886', 1886]])
})

test('every area file follows the bridge layer format', () => {
  assert.deepEqual(formatProblems(periodBridgeFiles), [])
})

test('the format check passes the fixture and names each fault put into it', () => {
  assert.deepEqual(formatProblems([fixtureFile(fixture(), [fixtureHold])]), [])
  /** The problems after one change to a fresh fixture. */
  const after = (change, holds = [fixtureHold]) => {
    const bridges = fixture()
    const byId = Object.fromEntries(bridges.map(bridge => [bridge.id.replace('ponte-fixture-', ''), bridge]))
    change(byId, holds)
    return formatProblems([fixtureFile(bridges, holds)])
  }
  assert.deepEqual(after(({ timber }) => Object.assign(timber, { outline: square(agnese), outlineSource: 'epfl-1808' })),
    ['ponte-fixture-timber: outline only when features is []'])
  assert.deepEqual(after(({ outline }) => { outline.outlineSource = 'ASVE_MA_003278' }), ['ponte-fixture-outline: an outline never comes from an ASVe sheet'])
  assert.deepEqual(after(({ outline }) => { outline.outline = outline.outline.slice(0, -1) }), ['ponte-fixture-outline: a bridge without features needs a closed outline'])
  assert.deepEqual(after(({ outline }) => { delete outline.outline }), ['ponte-fixture-outline: a bridge without features needs a closed outline'])
  assert.deepEqual(after(({ ['removed-2']: rebuilt }) => Object.assign(rebuilt.forms[0], { from: 1729 }) && Object.assign(rebuilt, { first: date(1729, 'by', 'c1729') })),
    ['ponte-fixture-removed-1: feature 104 is also ponte-fixture-removed-2 at the same dates'])
  assert.deepEqual(after(({ ['removed-2']: rebuilt }) => { rebuilt.first = date(1913, 'by', '1913'); rebuilt.seen['1913'] = 'unclear' }),
    ['ponte-fixture-removed-2: seen: the plan that first shows it'])
  assert.deepEqual(after(({ ['rebuilt-in-stone']: rebuilt }) => { rebuilt.forms[1].from = 1890 }), [
    'ponte-fixture-rebuilt-in-stone: no form in c1863', 'ponte-fixture-rebuilt-in-stone: no form in c1886',
  ])
  assert.deepEqual(after(({ ['rebuilt-in-stone']: rebuilt }) => { rebuilt.forms[0].to = 1860 }), ['ponte-fixture-rebuilt-in-stone: form 1 overlaps the one before'])
  assert.deepEqual(after(({ ['removed-1']: removed }) => { removed.last = date(1729, 'by', 'c1729') }), [
    'ponte-fixture-removed-1: first before last', 'ponte-fixture-removed-1: seen: the plan that shows it gone',
  ])
  assert.deepEqual(after(({ iron }) => { iron.first = date(1860, 'in', 'a-view-nobody-registered', 'A') }), ['ponte-fixture-iron: first: unknown source a-view-nobody-registered'])
  assert.deepEqual(after(({ iron }) => { iron.first.grade = 'A' }), ['ponte-fixture-iron: first: a plan grades a date B or C'])
  assert.deepEqual(after(({ outline }) => { outline.last = date(1870, 'in', 'rio-de-sant-agnese-south-fill', 'A') }), [
    'ponte-fixture-outline: last year is outside event rio-de-sant-agnese-south-fill', 'ponte-fixture-outline: last grade is above event rio-de-sant-agnese-south-fill',
  ])
  assert.deepEqual(after(({ timber }) => { timber.grades.roof.grade = 'C'; timber.grades.height.grade = 'D'; timber.grades.colour.grade = 'A' }),
    ['ponte-fixture-timber: height grade D', 'ponte-fixture-timber: roof grade C', 'ponte-fixture-timber: colour grade A'])
  assert.deepEqual(after(({ timber }) => { timber.forms[0].material = 'unclear'; timber.colour = 'grey' }),
    ['ponte-fixture-timber: unknown field colour', 'ponte-fixture-timber: form 0 material'])
  assert.deepEqual(after(({ iron }) => { iron.id = 'ponte-fixture-timber' }), ['ponte-fixture-timber: listed twice'])
  assert.deepEqual(after((bridges, holds) => { holds.push({ ...fixtureHold, editions: ['1846'], reason: 'unreadable' }) }),
    ['ponte-fixture-landmark: held twice', 'ponte-fixture-landmark: reason unreadable'])
  assert.deepEqual(after((bridges, holds) => { holds[0] = { ...fixtureHold, id: 'ponte-fixture-iron' } }), ['ponte-fixture-iron: held in an edition that draws it'])
  assert.deepEqual(formatProblems([{ ...fixtureFile(), $comment: 'Bridges.' }]), ['castello: $comment points to ' + note])
})

test('an edition draws a bridge from its first year until its last, in the form of that year', () => {
  const bridges = fixture()
  const accepts = (filter, ids) => {
    const keep = featureFilter(filter)
    return ids.filter(id => keep.filter({ zoom: 16 }, { type: 3, id, properties: {}, geometry: [] }))
  }
  const expected = {
    c1729: { 101: 'timber ramped rails', 102: 'timber flat none', 'ponte-fixture-outline': 'stone arched walls', 104: 'timber flat none' },
    1846: { 101: 'timber ramped rails', 102: 'timber flat none', 'ponte-fixture-outline': 'stone arched walls' },
    c1863: { 101: 'timber ramped rails', 102: 'stone arched walls', 103: 'iron arched rails', 'ponte-fixture-outline': 'stone arched walls' },
    c1886: { 101: 'timber ramped rails', 102: 'stone arched walls', 103: 'iron arched rails', 104: 'stone arched walls' },
  }
  expected[1913] = expected[1997] = expected.c1886
  for (const edition of editions) {
    const layer = periodBridgeEdition(edition, bridges)
    assert.equal(layer.year, periodBridgeYears[edition])
    const forms = Object.fromEntries([...layer.forms].map(([key, { material, profile, parapets }]) => [key, `${material} ${profile} ${parapets}`]))
    assert.deepEqual(forms, expected[edition], edition)
    assert.deepEqual(layer.bridges.map(({ id }) => id), bridges.filter(bridge => standsIn(bridge, layer.year)).map(({ id }) => id))
    // The filters keep only the drawn basemap bridges, and the outline goes to its own collection.
    const ids = [101, 102, 103, 104, 105]
    const drawn = ids.filter(id => id in expected[edition])
    assert.deepEqual(accepts(layer.filter, ids), drawn, edition)
    assert.deepEqual(accepts(layer.stone, ids), drawn.filter(id => expected[edition][id].startsWith('stone')), edition)
    assert.deepEqual(accepts(layer.iron, ids), drawn.filter(id => expected[edition][id].startsWith('iron')), edition)
    assert.deepEqual(layer.outlines, { type: 'FeatureCollection', features: 'ponte-fixture-outline' in expected[edition] ? [{
      type: 'Feature', properties: { bridge: 'ponte-fixture-outline', class: 'bridge', material: 'stone' },
      geometry: { type: 'Polygon', coordinates: [square(agnese)] },
    }] : [] }, edition)
  }
  // The years at the edges: drawn from the first year, gone in the last, and a form ends where the next begins.
  const [, rebuilt, , , removed] = bridges
  assert.equal(standsIn(removed, 1729), true)
  assert.equal(standsIn(removed, 1845), true)
  assert.equal(standsIn(removed, 1846), false)
  assert.equal(formIn(rebuilt, 1849).material, 'timber')
  assert.equal(formIn(rebuilt, 1850).material, 'stone')
  // An edition whose year no form covers stops the loader, naming the bridge.
  assert.throws(() => periodBridgeEdition('1846', [fixtureBridge('ponte-fixture-gap', { features: [106], forms: [form(1729, 1800, 'timber', 'flat', 'none')] })]),
    /ponte-fixture-gap: no form in 1846/)
})

test('the period layers draw in the six editions only, under the buildings, coloured by material', () => {
  for (const era of ['1500', ...editions, 'today']) {
    const style = cityStyle(era)
    assert.deepEqual(validateStyleMin(style), [], era)
    const ids = style.layers.map(({ id }) => id)
    const period = periodBridgeEditions[era]
    for (const id of ['city-period-bridges', 'city-period-bridge-outlines']) {
      assert.equal(ids.includes(id), Boolean(period), `${id} in ${era}`)
      if (period) assert.ok(ids.indexOf('city-kerbs') < ids.indexOf(id) && ids.indexOf(id) < ids.indexOf('city-buildings'), `${id} in ${era}`)
    }
    if (!period) continue
    const layer = /** @type {any} */ (style.layers.find(({ id }) => id === 'city-period-bridges'))
    const outlines = /** @type {any} */ (style.layers.find(({ id }) => id === 'city-period-bridge-outlines'))
    assert.deepEqual(layer.filter.at(-1), period.filter)
    assert.deepEqual(/** @type {any} */ (style.sources['period-bridges']).data, period.outlines)
    // Stone, iron and timber in three colours, flat until the raised decks take over.
    const [, stone, stoneColour, iron, ironColour, timberColour] = layer.paint['fill-color']
    assert.deepEqual([stone, iron], [period.stone, period.iron])
    assert.equal(new Set([stoneColour, ironColour, timberColour]).size, 3)
    assert.deepEqual(outlines.paint['fill-color'], ['match', ['get', 'material'], 'stone', stoneColour, 'iron', ironColour, timberColour])
    for (const { paint } of [layer, outlines]) assert.deepEqual(paint['fill-opacity'], ['step', ['zoom'], 1, bridgeDeckZoom, 0])
    // The filter keeps each drawn bridge and leaves the present-day bridges around it out.
    const keep = featureFilter(layer.filter)
    const accepts = feature => keep.filter({ zoom: 16 }, { type: 3, id: feature.id, properties: feature.properties, geometry: [] })
    for (const bridge of period.bridges.filter(({ features }) => features.length)) {
      for (const { feature } of basemapParts(undefined, bridge.lonLat)) {
        assert.equal(accepts(feature), period.forms.has(feature.id), `${feature.id} near ${bridge.id} in ${era}`)
      }
    }
  }
})

/** Each bridge whose features are not basemap bridges centred on its position, or whose outline is not centred there. */
function positionProblems(bridges) {
  const found = []
  for (const bridge of bridges) {
    if (!bridge.features.length) {
      if (metres(centre(bridge.outline), bridge.lonLat) >= 5) found.push(`${bridge.id}: lonLat is not the centre of its outline`)
      continue
    }
    const parts = []
    for (const id of bridge.features) {
      const matched = basemapParts(id, bridge.lonLat)
      if (!matched.length || matched.some(({ feature }) => feature.properties.class !== 'bridge')) found.push(`${bridge.id}: ${id} is not a basemap bridge`)
      parts.push(...matched)
    }
    const points = parts.flatMap(({ geometry }) => shapes(geometry).flatMap(({ ring, line }) => ring ?? line))
    if (points.length && metres(centre(points), bridge.lonLat) >= 5) found.push(`${bridge.id}: lonLat is not the centre of its features`)
  }
  return found
}

test('each recorded feature is a basemap bridge centred on the recorded position', () => {
  assert.deepEqual(positionProblems(periodBridges), [])
  // A bridge on the Rio Novo, as the basemap draws it, and the fixture's outline.
  const rioNovo = fixtureBridge('ponte-fixture-rio-novo', { features: [5562145342], lonLat: [12.31985, 45.4386] })
  const outline = fixture()[3]
  assert.deepEqual(positionProblems([rioNovo, outline]), [])
  assert.deepEqual(positionProblems([{ ...rioNovo, lonLat: [12.3201, 45.4386] }, { ...outline, lonLat: [12.3275, 45.4294] }]), [
    'ponte-fixture-rio-novo: lonLat is not the centre of its features', 'ponte-fixture-outline: lonLat is not the centre of its outline',
  ])
  assert.deepEqual(positionProblems([{ ...rioNovo, features: [101] }]), ['ponte-fixture-rio-novo: 101 is not a basemap bridge'])
})

/** Each canal cut or fill of the event list, with the rings it covers and the lines it follows. */
const canals = (() => {
  const { ways } = JSON.parse(read('research/data/period-city/event-ways.json'))
  const revisions = JSON.parse(read('public/city/revisions.geojson')).features
  const repo = new Map()
  const repoFeatures = file => {
    if (!repo.has(file)) repo.set(file, JSON.parse(read(file)).features ?? [])
    return repo.get(file)
  }
  return events.filter(({ kind }) => kind === 'canal-cut' || kind === 'canal-fill').map(event => {
    // A `site` reference shows the setting. A cut's `both` references outline the whole basin it opens into.
    const refs = event.geometryRef.filter(({ role }) => role !== 'site' && (event.kind === 'canal-fill' || role !== 'both'))
    const parts = [
      ...refs.flatMap(ref => ref.type === 'polygon' ? [{ type: 'Polygon', coordinates: [ref.coordinates] }]
        : ref.type === 'osm' ? (ref.ways ?? []).map(way => ways[way]?.geometry).filter(Boolean)
          : ref.type === 'repo' ? repoFeatures(ref.file).filter(({ properties }) => ref.ids.includes(properties?.id)).map(({ geometry }) => geometry) : []),
      // The atlas's own outline of the canal before the change, from the dated ground the bake draws.
      ...revisions.filter(({ properties }) => properties.id === event.id + '-before').map(({ geometry }) => geometry),
    ].flatMap(shapes)
    return { ...event, rings: parts.filter(({ ring }) => ring), lines: parts.filter(({ line }) => line) }
  })
})()

/**
 * Whether a canal event's course passes under a point: inside one of its rings, or by its lines, within 15 m of a
 * new canal's centre line, as in the 1500 check, or within 6 m of the street on a filled canal without a ring.
 */
const under = (canal, point) => canal.rings.some(({ ring }) => insideRing(point, ring)) ||
  ((canal.kind === 'canal-cut' || !canal.rings.length) && canal.lines.some(line => distance(point, line) <= (canal.kind === 'canal-cut' ? 15 : 6)))

/**
 * The editions in which a bridge stands where the event list puts no canal: before a canal was cut, or, for a
 * period outline, after its canal was filled. A present-day bridge crosses water that exists today, so a fill
 * leaves it dry only where the canal was later reopened, which the cut records. An edition that some event
 * shows with a canal at the point, such as the Rio de la Crea before its fill of 1834, keeps the bridge.
 */
function canalProblems(bridges) {
  const found = []
  for (const bridge of bridges) {
    const at = canals.filter(canal => under(canal, bridge.lonLat))
    for (const edition of drawnIn(bridge)) {
      const slot = slots.indexOf(edition)
      const open = at.some(({ kind, effect }) => (kind === 'canal-cut' ? effect.after : effect.before).includes(slot))
      const closed = at.filter(({ kind, effect }) => (kind === 'canal-cut' ? effect.before : bridge.features.length ? [] : effect.after).includes(slot))
      if (closed.length && !open) found.push(`${bridge.id} in ${edition}: ${closed.map(({ id }) => id).join(', ')}`)
    }
  }
  return found
}

test('no bridge stands on a canal cut after the edition, or on one filled by then', () => {
  for (const id of ['rio-novo-cut', 'rio-de-la-crea-reopened', 'rio-de-la-crea-fill', 'rio-de-sant-agnese-south-fill']) {
    assert.ok(canals.find(canal => canal.id === id)?.rings.length, `${id}: geometry`)
  }
  assert.ok(canals.filter(({ kind }) => kind === 'canal-cut').every(({ rings, lines }) => rings.length + lines.length), 'every cut has geometry')
  assert.deepEqual(canalProblems(periodBridges), [])
  // The Rio Novo was cut in 1932–33, and the Rio de la Crea was filled in 1834–35 and reopened after 1997.
  const rioNovo = fixtureBridge('ponte-fixture-rio-novo', { features: [5562145342], lonLat: [12.31985, 45.4386] })
  const crea = fixtureBridge('ponte-fixture-crea', { features: [5565517712], lonLat: [12.32159, 45.44504] })
  const outline = fixture()[3]
  assert.deepEqual(canalProblems([rioNovo, crea, outline]), [
    ...editions.slice(0, 5).map(edition => `ponte-fixture-rio-novo in ${edition}: rio-novo-cut`),
    ...editions.slice(1).map(edition => `ponte-fixture-crea in ${edition}: rio-de-la-crea-reopened`),
  ])
  assert.deepEqual(canalProblems([{ ...rioNovo, first: date(1997, 'by', '1997') },
    { ...crea, last: date(1834, 'in', 'rio-de-la-crea-fill', 'C') }]), [])
  // Left standing past the fill of the Rio de Sant’Agnese, the period outline would stand on the new street.
  assert.deepEqual(canalProblems([{ ...outline, last: null }]),
    editions.slice(3).map(edition => `ponte-fixture-outline in ${edition}: rio-de-sant-agnese-south-fill`))
})

/** The dated ground each edition paints, as the shore bake reads it, by edition. */
const ground = new Map()
/** Whether an edition draws water at a point: today's water tiles under the edition's dated ground, as the shore bake has it. */
/** Today's water polygons of a z14 tile that an edition keeps, decoded once. */
const waterPolygons = new Map()
function tileWater(base, x, y, edition) {
  const key = `${base}/${x}/${y}/${edition}`
  if (!waterPolygons.has(key)) {
    const layer = tileAt(`${base}/14/${x}/${y}.pbf`)?.layers.water
    const omitted = new Set(omittedWaterIds(edition))
    const polygons = []
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      if (omitted.has(Number(feature.properties.id))) continue
      const { type, coordinates } = feature.toGeoJSON(x, y, 14).geometry
      polygons.push(...(type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : []))
    }
    waterPolygons.set(key, polygons)
  }
  return waterPolygons.get(key)
}
function wet(point, edition) {
  const [x, y] = tileOf(point)
  const base = edition === '1997' && giudeccaWaterTile(14, x, y) ? 'public/city/giudecca-1997-water' : 'public/modern'
  let water = tileWater(base, x, y, edition).some(polygon => insidePolygon(point, polygon))
  if (!ground.has(edition)) ground.set(edition, datedGround(edition))
  for (const { polygons, water: paints } of ground.get(edition)) if (polygons.some(polygon => insidePolygon(point, polygon))) water = paints
  return water
}

/** The editions in which a period outline's centre is not over the water the edition draws. */
const dryOutlines = bridges => bridges.filter(({ features }) => !features.length)
  .flatMap(bridge => drawnIn(bridge).filter(edition => !wet(bridge.lonLat, edition)).map(edition => `${bridge.id} in ${edition}`))

test('every period outline stands over the water of each edition that draws it', () => {
  assert.deepEqual(dryOutlines(periodBridges), [])
  const outline = fixture()[3]
  assert.deepEqual(dryOutlines([outline]), [])
  assert.deepEqual(dryOutlines([{ ...outline, last: null }]), editions.slice(3).map(edition => `ponte-fixture-outline in ${edition}`))
})

/** Points on a 10 × 10 grid over an outline's bounds that fall inside it. */
function insidePoints(rings) {
  const points = rings.flat()
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  const [west, east, south, north] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const found = []
  for (let i = 0; i <= 9; i++) {
    for (let j = 0; j <= 9; j++) {
      const point = [west + (east - west) * i / 9, south + (north - south) * j / 9]
      if (rings.some(ring => insideRing(point, ring))) found.push(point)
    }
  }
  return found
}

/** The editions in which no part of a drawn bridge's outline lies over the water the edition draws. */
const dryDecks = bridges => bridges.flatMap(bridge => {
  const rings = bridge.features.length
    ? bridge.features.flatMap(id => basemapParts(id, bridge.lonLat)).flatMap(({ geometry }) => shapes(geometry).flatMap(({ ring }) => ring ? [ring] : []))
    : [bridge.outline]
  const points = insidePoints(rings)
  return drawnIn(bridge).filter(edition => !points.some(point => wet(point, edition))).map(edition => `${bridge.id} in ${edition}`)
})

test('every drawn deck has some of the edition\'s water under it', () => {
  assert.deepEqual(dryDecks(periodBridges), [])
  // The map draws no water for the Rio de Ca’ Michiel, so a deck there would stand on the paving in every edition.
  const caMichiel = fixtureBridge('ponte-fixture-ca-michiel', { features: [5578157252], lonLat: [12.33173, 45.435256] })
  assert.deepEqual(dryDecks([caMichiel]), editions.map(edition => `ponte-fixture-ca-michiel in ${edition}`))
})

// The two crossings of the Arsenale water gate, which the Arsenale model draws where its research supports
// (src/city-landmarks.js, test/arsenale-crossings.test.js). They stay with the model in every edition.
const arsenaleGate = [[12.3501657, 45.4345869], [12.35021, 45.4348683]]

/** The editions in which a bridge comes within 12 m of a landmark crossing, as the deck builder measures. */
function landmarkProblems(bridges) {
  const near = 12
  const found = []
  for (const bridge of bridges) {
    const points = bridge.features.length
      ? bridge.features.flatMap(id => basemapParts(id, bridge.lonLat)).flatMap(({ geometry }) => shapes(geometry).flatMap(({ ring, line }) => ring ?? line))
      : bridge.outline
    for (const edition of drawnIn(bridge)) {
      const anchors = [...landmarkDefinitions(edition).filter(({ id }) => id.startsWith('ponte-')).map(({ coordinate }) => coordinate), ...arsenaleGate]
      const hit = anchors.some(anchor => {
        const local = points.map(([x, y]) => [(x - anchor[0]) * 78100, (y - anchor[1]) * 111200])
        const [xs, ys] = [local.map(([x]) => x), local.map(([, y]) => y)]
        return Math.min(...xs) - near < 0 && Math.max(...xs) + near > 0 && Math.min(...ys) - near < 0 && Math.max(...ys) + near > 0
      })
      if (hit) found.push(`${bridge.id} in ${edition}`)
    }
  }
  return found
}

test('the crossings drawn as landmarks stay out of the ordinary bridges, edition by edition', () => {
  assert.deepEqual(landmarkProblems(periodBridges), [])
  // The iron Accademia bridge stands from 1854, and the Arsenale gate in every edition.
  const accademia = [12.328944, 45.431685]
  const atAccademia = fixtureBridge('ponte-fixture-accademia', { outline: square(accademia), outlineSource: 'epfl-1808', lonLat: accademia,
    first: date(1846, 'by', '1846') })
  const atGate = fixtureBridge('ponte-fixture-gate', { outline: square(arsenaleGate[0]), outlineSource: 'epfl-1808', lonLat: arsenaleGate[0],
    last: date(1846, 'by', '1846') })
  assert.deepEqual(landmarkProblems([atAccademia, atGate]), [
    ...editions.slice(2).map(edition => `ponte-fixture-accademia in ${edition}`), 'ponte-fixture-gate in c1729',
  ])
  assert.deepEqual(landmarkProblems([fixture()[3]]), [])
})
