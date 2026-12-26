import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeBounds, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { reliefCells, reliefExaggeration } from '../src/early-relief.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const text = path => readFileSync(new URL(`../research/data/${path}`, import.meta.url), 'utf8')
const read = path => JSON.parse(text(path))
const archipelago = read('early-lagoon/rivoalto-archipelago-c1120.json')
const before = read('early-lagoon/rivoalto-archipelago-c1100.json')
const seaLevels = read('early-lagoon/sea-levels.json')
const packet = read('early-1120.json')
const scenarios = ['low', 'working', 'high']
const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(45.445 * Math.PI / 180)
const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : [coordinates]
const cell = (era, zone, water = 'working') => earlyLandscape(era, water).features.find(({ properties }) => properties.zone === zone)
const ringArea = points => Math.abs(points.reduce((sum, [x1, y1], i) => {
  const [x2, y2] = points[(i + 1) % points.length]
  return sum + x1 * y2 - x2 * y1
}, 0)) / 2 * metresPerLongitude * metresPerDegree
const hectares = geometry => polygonsOf(geometry).reduce((sum, [outer, ...holes]) =>
  sum + ringArea(outer) - holes.reduce((cut, hole) => cut + ringArea(hole), 0), 0) / 10_000
const metres = ([lon, lat], [lon0, lat0]) => Math.hypot((lon - lon0) * metresPerLongitude, (lat - lat0) * metresPerDegree)

/** Whether a point lies in a geometry, by the even-odd rule over all its rings. */
function includesPoint(geometry, [x, y]) {
  let result = false
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) result = !result
    }
  }
  return result
}

const rule = packet.builtGround.c1120.parts.find(({ id }) => id === 'church-discs')
const rows = new Map(packet.parishes.map(row => [row.id, row]))

test('c. 1120 has the water of the same fit at the year 1120, its working level between c. 1100 and c. 1200', () => {
  const levels = seaLevels.editions.c1120
  assert.equal(levels.year, 1120)
  for (const water of scenarios) assert.equal(earlySeaLevels.c1120[water], levels[water])
  assert.ok(seaLevels.editions.c1100.working <= levels.working && levels.working <= seaLevels.editions.c1200.working)
  assert.ok(earlySeaLevels.c1120.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the 48 discs of c. 1120 are the packet’s selectedIds, 80 m round each locator, 20 of them new', () => {
  assert.equal(rule.selectBy, 'selectedIds')
  assert.equal(rule.selectedIds.length, 48)
  assert.equal(rule.newAtC1120.length, 20)
  const discs = new Map(archipelago.method.discs.map(([id, centre, radius, where, fresh]) => [id, { centre, radius, where, fresh }]))
  assert.deepEqual([...discs.keys()], rule.selectedIds)
  for (const id of rule.selectedIds) {
    const { centre, radius, where, fresh } = discs.get(id)
    assert.equal(radius, 80, id)
    assert.deepEqual(centre, rows.get(id).locator.coordinate, id)
    assert.equal(where, rows.get(id).locator.method, id)
    assert.equal(fresh, rule.newAtC1120.includes(id), id)
  }
  // The 28 discs of c. 1100 include San Samuele at Rialto and San Salvatore di Murano.
  const old = new Map(before.method.discs.map(([id, centre]) => [id, centre]))
  assert.equal(old.size, 28)
  for (const [id, centre] of old) assert.deepEqual(discs.get(id).centre, centre, id)
  assert.deepEqual(rule.selectedIds.filter(id => !old.has(id)).toSorted(), rule.newAtC1120.toSorted())
  for (const id of rule.carriedToC1100) assert.ok(old.has(id) && !rule.newAtC1120.includes(id), id)
  // The held rows have no disc: Santa Scolastica, San Secondo and San Giacomo in Paludo.
  for (const id of rule.notSelected) assert.ok(!discs.has(id), id)
  for (const id of ['santa-maria-della-carita', 'san-stae', 'santa-ternita']) assert.ok(!discs.has(id), id)
})

test('the new discs fill marsh and tidal flats inside the later town, and nothing at Murano, San Servolo or the zones without houses', () => {
  const [made1100, made1120] = ['c1100', 'c1120'].map(era => cell(era, 'rivoalto-made-ground'))
  const [a1100, a1120] = [made1100, made1120].map(({ geometry }) => hectares(geometry))
  assert.ok(a1120 - a1100 >= 11.7 && a1120 - a1100 <= 11.9, `${a1100.toFixed(2)} → ${a1120.toFixed(2)} ha`)
  assert.equal(made1120.properties.classification, 'land')
  assert.equal(Math.round((made1120.properties.surfaceM - earlySeaLevels.c1120.working) * 100), 45)
  const fresh = archipelago.churchDiscs
  const absent = archipelago.neverAt1120
  assert.deepEqual(absent.map(([id]) => id).toSorted(), ['east-castello', 'giudecca', 'north-cannaregio', 'san-gregorio-marsh', 'west-dorsoduro'])
  for (const [place, at, radius] of absent) {
    for (let k = 0; k < 36; k++) {
      const point = [at[0] + (radius - 3) * Math.cos(k * Math.PI / 18) / metresPerLongitude, at[1] + (radius - 3) * Math.sin(k * Math.PI / 18) / metresPerDegree]
      assert.ok(!includesPoint(fresh, point), place)
    }
  }
  // The c. 1120 rule also fills the slivers of flat by San Samuele that the earlier marsh-only rule left.
  const fresh1120 = archipelago.method.discs.filter(([, , , , isNew]) => isNew)
  const samuele = rows.get('san-samuele').locator.coordinate
  assert.ok(rule.carriedToC1100.includes('san-samuele'))
  let carriedM2 = 0
  for (const [outer] of polygonsOf(fresh)) {
    if (fresh1120.some(([, centre, radius]) => metres(outer[0], centre) <= radius + 1)) continue
    assert.ok(outer.every(point => metres(point, samuele) <= 81), `unexpected fill at ${outer[0]}`)
    carriedM2 += ringArea(outer)
  }
  assert.ok(carriedM2 > 35 && carriedM2 < 40, `${carriedM2} m² at San Samuele`)
  for (const id of ['san-cipriano-di-murano', 'murano-san-salvatore', 'san-servolo']) {
    const { 1: centre } = archipelago.method.discs.find(([church]) => church === id)
    for (const [outer] of polygonsOf(fresh)) assert.ok(outer.every(point => metres(point, centre) > 80), id)
  }
  // The churches that stood on the model's tidal flats now stand on made ground.
  for (const id of ['sant-angelo', 'san-maurizio', 'san-trovaso', 'san-basilio', 'angelo-raffaele', 'san-nicolo-dei-mendicoli']) {
    assert.ok(includesPoint(made1120.geometry, rows.get(id).locator.coordinate), id)
  }
  assert.ok(made1120.properties.note.en.includes(`about ${Math.round(a1120)} ha`), made1120.properties.note.en)
  assert.ok(made1120.properties.note.it.includes(`circa ${Math.round(a1120)} ha`), made1120.properties.note.it)
  assert.match(made1120.properties.note.en, /tidal flats/)
})

test('the Luprio salt pans are gone at c. 1120, and the complex of 1106 lies in Castello between the two rios, clear of San Pietro', () => {
  assert.ok(cell('c1100', 'rivoalto-salt-pans'))
  assert.equal(cell('c1120', 'rivoalto-salt-pans'), undefined)
  const pans = cell('c1120', 'castello-salt-pans')
  assert.ok(pans)
  for (const water of scenarios) assert.equal(cell('c1120', 'castello-salt-pans', water).properties.classification, 'channel', water)
  const area = hectares(pans.geometry)
  assert.ok(area >= 10 && area <= 15, `${area.toFixed(1)} ha`)
  assert.equal(cell('c1100', 'castello-salt-pans'), undefined)
  assert.deepEqual(archipelago.method.removedSaltPans, ['luprio-margin'])
  // Outside the San Pietro di Castello disc, on the flats west of the canal of San Pietro.
  const pietro = rows.get('san-pietro-di-castello').locator.coordinate
  for (const [outer] of polygonsOf(pans.geometry)) for (const point of outer) assert.ok(metres(point, pietro) > 80, 'clear of San Pietro')
  const [lon] = archipelago.method.saltPans.castello[0][1]
  assert.ok(lon > 12.350 && lon < 12.357)
  assert.match(pans.properties.note.en, /1106/)
  assert.equal(pans.properties.grades.position, 'C')
  assert.equal(pans.properties.grades.footprint, 'D')
  // The Luprio complex's ground is the flats and marsh of c. 840 again: no made ground where it stood.
  const luprio = read('early-lagoon/rivoalto-archipelago-c1000.json').saltPans.rivoalto
  const made = cell('c1120', 'rivoalto-made-ground').geometry
  for (const [outer] of polygonsOf(luprio)) {
    const [[w, s], , [e, n]] = [outer[0], outer[1], outer[2]].map(point => point)
    const middle = [(w + e) / 2, (s + n) / 2]
    assert.ok(!includesPoint(made, middle), 'no made ground in the old salt pans')
  }
  // Murano keeps its three complexes; the settlement counts four in all.
  assert.ok(Math.abs(hectares(cell('c1120', 'murano-salt-pans').geometry) - hectares(cell('c1100', 'murano-salt-pans').geometry)) < 0.01)
})

test('every church disc of c. 1120 centres on land at working water, and the Grand Canal, lakes and mill lake are those of c. 1100', () => {
  const features = earlyLandscape('c1120', 'working').features
  // San Teodoro's centre lies on the edge of the ducal ground, which the build snaps to a grid of about 1 m, so a centre
  // counts as on land where land lies within 2 m of it. The churches' own volumes are tested in full in
  // early-settlement-c1120.test.js.
  for (const [id, centre] of archipelago.method.discs) {
    const near = [[0, 0], ...Array.from({ length: 8 }, (_, k) => [2 * Math.cos(k * Math.PI / 4), 2 * Math.sin(k * Math.PI / 4)])]
      .map(([dx, dy]) => [centre[0] + dx / metresPerLongitude, centre[1] + dy / metresPerDegree])
    const classes = near.map(point => features.find(({ geometry }) => includesPoint(geometry, point))?.properties.classification)
    assert.ok(classes.includes('land'), `${id}: ${classes[0]}`)
  }
  for (const zone of ['rivoalto-channel', 'rivoalto-lakes', 'san-giorgio-mill-lake']) {
    assert.ok(Math.abs(hectares(cell('c1120', zone).geometry) - hectares(cell('c1100', zone).geometry)) < 0.05, zone)
  }
  assert.match(cell('c1120', 'rivoalto-channel').properties.note.en, /c\. 1120 is drawn as at c\. 1000/)
  // The central Brenta inflow follows the 1140s diversion. The San Nicolò shore stays as at c. 1100.
  assert.equal(cell('c1120', 'brenta-sant-ilario'), undefined)
  assert.ok(cell('c1120', 'piave-vecchia'))
  assert.ok(cell('c1120', 'san-nicolo-shore'))
})

test('c. 1120 keeps every landform of c. 1100 at its height above the water, and changes only the ground the discs and salt pans touch', () => {
  const working = era => earlySeaLevels[era].working
  const [c1100, c1120] = ['c1100', 'c1120'].map(era => new Map(earlyLandscape(era).features.map(feature => [feature.properties.zone, feature])))
  const changed = new Set(['rivoalto-made-ground', 'rivoalto-marsh-islands', 'rivoalto-flats', 'dorsoduro-flats', 'rivoalto-creeks',
    'lagoon', 'lagoon-channels', 'lagoon-marshes', 'western-flats', 'olivolo-channel'])
  for (const [zone, feature] of c1100) {
    if (zone === 'rivoalto-salt-pans') continue
    const later = c1120.get(zone)
    assert.ok(later, zone)
    assert.equal(Math.round((later.properties.surfaceM - working('c1120')) * 100), Math.round((feature.properties.surfaceM - working('c1100')) * 100), zone)
    if (!changed.has(zone)) assert.ok(Math.abs(hectares(later.geometry) - hectares(feature.geometry)) < 0.05, zone)
  }
  assert.deepEqual([...c1120.keys()].filter(zone => !c1100.has(zone)), ['castello-salt-pans'])
})

test('c. 1120 partitions the map at every water level, with sources and grades for each cell, and stands on the relief', () => {
  const [west, south, east, north] = earlyLandscapeBounds
  const extent = hectares({ type: 'Polygon', coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] })
  const [low, working, high] = scenarios.map(water => earlyLandscape('c1120', water))
  assert.equal(new Set(working.features.map(({ id }) => id)).size, working.features.length)
  assert.ok(Math.abs(working.features.reduce((sum, { geometry }) => sum + hectares(geometry), 0) - extent) < 0.01)
  const cells = new Map(reliefCells('c1120', 'working').map(({ id, height }) => [id, height]))
  for (const [index, { id, geometry, properties }] of working.features.entries()) {
    assert.ok(id.startsWith('c1120-'), id)
    assert.deepEqual(low.features[index].geometry, geometry)
    assert.deepEqual(high.features[index].geometry, geometry)
    assert.ok(properties.sourceIds.length && properties.sourceIds.every(source => earlyLandscapeSources[source]), id)
    assert.equal(properties.grades.roof, 'N', id)
    assert.ok(!properties.note || (properties.note.en && properties.note.it), id)
    assert.equal(cells.get(id), Math.max(0, properties.surfaceM - earlySeaLevels.c1120.working) * reliefExaggeration, id)
  }
})

// The terrain and settlement outputs of the editions before c. 1120, which it must leave byte for byte.
const pinned = {
  'early-lagoon/geometry.json': '6a1063ce4989762af965d647c53b82d3badad0eef254471057529e206d8374dc',
  'early-lagoon/geometry-c1100.json': '5d9401622f24986488ad1bb1a27412db9b80de45939d7c0a852f9f137c59a19b',
  'early-lagoon/rivoalto-archipelago-c1000.json': '7826554cb5da9fa56e43d5e9c90662c17282361c3476546eae8c34ba7d6b9ec9',
  'early-lagoon/rivoalto-archipelago-c1100.json': '86ded0aef35542674393b3924c6787cf38c239a3e6c801b1fd86c8f98e61c9cc',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c700.geojson': 'ebc0d8d7f4b45d9b05c03e74ae5ac94a5bcf6a9a78c2065eb8adcd88a1e6eb19',
  'early-settlement-c840.geojson': 'd1633aaf052ed1a0951dd0544185b546cae9f2b01a07414db6aaf9b43cef8796',
  'early-settlement-c1000.geojson': 'd5e3b48eb63d7c34b3c1cb3f9db542a7aec89da0190fa03d6431a7d491f490e3',
  'early-settlement-c1100.geojson': '6735a64649982bf8b6779320fee5002ceff6289dd8d68f7057bf22aba80b5d1b',
}

test('adding c. 1120 leaves the earlier terrain and settlement outputs byte for byte, and writes c. 1120 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1120.json').editions), ['c1120'])
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry.json').editions, 'c1120'))
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry-c1100.json').editions, 'c1120'))
})
