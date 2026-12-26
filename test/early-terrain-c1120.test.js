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
const rule1100 = read('early-1000-1100.json').builtGround.c1100.parts.find(({ id }) => id === 'church-discs')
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

/** The east–west intervals of a geometry along a latitude, by the even-odd rule. */
function intervalsAt(geometry, y) {
  const crossings = []
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [[x1, y1], [x2, y2]] = [ring[i - 1], ring[i]]
      if ((y1 > y) !== (y2 > y)) crossings.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
    }
  }
  crossings.sort((a, b) => a - b)
  return Array.from({ length: crossings.length / 2 }, (_, i) => [crossings[2 * i], crossings[2 * i + 1]])
}

/** The parts of the first geometries that the second leave uncovered, as [longitude, latitude, width in metres] on
 * lines 2 m apart between two latitudes. */
function uncovered(first, second, south, north) {
  const gaps = []
  for (let y = south; y < north; y += 2 / metresPerDegree) {
    const cover = second.flatMap(geometry => intervalsAt(geometry, y)).toSorted(([a], [b]) => a - b)
    for (const [start, end] of first.flatMap(geometry => intervalsAt(geometry, y))) {
      let from = start
      for (const [west, east] of [...cover, [end, end]]) {
        const to = Math.min(west, end)
        if (to > from) gaps.push([(from + to) / 2, y, (to - from) * metresPerLongitude])
        from = Math.max(from, east)
        if (from >= end) break
      }
    }
  }
  return gaps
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

test('the 52 discs of c. 1120 are the packet’s selectedIds, 80 m round each locator, five of them new', () => {
  assert.equal(rule.selectBy, 'selectedIds')
  assert.equal(new Set(rule.selectedIds).size, 52)
  assert.equal(rule.selectedIds.length, 52)
  assert.deepEqual(rule.newAtC1120.toSorted(), ['san-cipriano-di-murano', 'san-giacomo-dall-orio', 'san-lio', 'san-servolo', 'santa-croce-di-luprio'])
  // Every eligible church is either selected or held, and only once.
  const eligible = packet.parishes.filter(({ c1120 }) => rule.eligibleStatuses.includes(c1120)).map(({ id }) => id)
  assert.equal(eligible.length, 56)
  assert.deepEqual([...rule.selectedIds, ...rule.notSelected].toSorted(), eligible.toSorted())
  const discs = new Map(archipelago.method.discs.map(([id, centre, radius, where, fresh]) => [id, { centre, radius, where, fresh }]))
  assert.deepEqual([...discs.keys()], rule.selectedIds)
  for (const id of rule.selectedIds) {
    const { centre, radius, where, fresh } = discs.get(id)
    assert.equal(radius, 80, id)
    assert.deepEqual(centre, rows.get(id).locator.coordinate, id)
    assert.equal(where, rows.get(id).locator.method, id)
    assert.equal(fresh, rule.newAtC1120.includes(id), id)
  }
  // The 47 discs of c. 1100 include San Samuele at Rialto and San Salvatore di Murano.
  const old = new Map(before.method.discs.map(([id, centre]) => [id, centre]))
  assert.equal(old.size, 47)
  for (const id of ['san-trovaso', 'san-cassiano', 'san-marcuola', 'san-simeone-profeta', 'san-daniele', 'san-toma', 'sant-agnese', 'san-salvador']) {
    assert.ok(rule.eligibleStatuses.includes(rows.get(id).c1120), `${id}: ${rows.get(id).c1120}`)
    assert.ok(old.has(id) && discs.has(id) && !rule.newAtC1120.includes(id), id)
  }
  for (const [id, centre] of old) assert.deepEqual(discs.get(id).centre, centre, id)
  assert.deepEqual(rule.selectedIds.filter(id => !old.has(id)).toSorted(), rule.newAtC1120.toSorted())
  assert.equal(new Set(rule.carriedToC1100).size, 20)
  assert.equal(rule.carriedToC1100.length, 20)
  for (const id of rule1100.preFireGround) assert.ok(rule.carriedToC1100.includes(id), id)
  for (const id of rule.carriedToC1100) assert.ok(old.has(id) && !rule.newAtC1120.includes(id), id)
  // Santa Scolastica is undrawn. San Secondo and two Murano churches have markers only.
  for (const id of rule.notSelected) assert.ok(!discs.has(id), id)
  for (const id of ['santa-maria-della-carita', 'san-stae', 'santa-ternita', 'san-giacomo-in-paludo']) assert.ok(!discs.has(id), id)
})

test('the new discs fill marsh and tidal flats inside the later town, and nothing at Murano, San Servolo or the zones without houses', () => {
  const [made1100, made1120] = ['c1100', 'c1120'].map(era => cell(era, 'rivoalto-made-ground'))
  const [a1100, a1120] = [made1100, made1120].map(({ geometry }) => hectares(geometry))
  // Most of the ground round the twelve pre-fire churches is already filled at c. 1100, so less is left to add here.
  assert.ok(a1120 - a1100 >= 4.27 && a1120 - a1100 <= 4.37, `${a1100.toFixed(2)} → ${a1120.toFixed(2)} ha`)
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
  // The c. 1120 rule also fills the flats left at c. 1100 in the discs carried back to it: slivers by San Samuele and San
  // Simeone Profeta, the edges of the San Tomà and Sant’Agnese discs, and what the pre-fire ellipses left of their discs.
  const fresh1120 = archipelago.method.discs.filter(([, , , , isNew]) => isNew)
  // San Geminiano had no flat left either. San Trovaso stands clear of the other pre-fire discs, so its area is pinned below.
  const preFire = rule1100.preFireGround.filter(id => !['san-geminiano', 'san-trovaso'].includes(id))
  const inDisc = (point, id) => metres(point, rows.get(id).locator.coordinate) <= 81
  const reached = new Set()
  const carriedM2 = Object.fromEntries(rule.carriedToC1100.map(id => [id, 0]))
  for (const [outer] of polygonsOf(fresh)) {
    if (fresh1120.some(([, centre, radius]) => metres(outer[0], centre) <= radius + 1)) continue
    // Neighbouring pre-fire discs overlap, so one piece can cross from one to the next.
    if (outer.every(point => preFire.some(church => inDisc(point, church)))) {
      for (const church of preFire) if (outer.some(point => inDisc(point, church))) reached.add(church)
      continue
    }
    const id = rule.carriedToC1100.find(church => outer.every(point => inDisc(point, church)))
    assert.ok(id, `unexpected fill at ${outer[0]}`)
    carriedM2[id] += ringArea(outer)
  }
  const expectedM2 = { 'san-samuele': [35, 40], 'san-simeone-profeta': [20, 30], 'san-trovaso': [1700, 1820], 'san-toma': [900, 1010], 'sant-agnese': [4200, 4400] }
  for (const id of Object.keys(expectedM2)) assert.ok(Object.hasOwn(carriedM2, id), id)
  assert.deepEqual([...reached].toSorted(), preFire.toSorted())
  // The other carried discs had no flat left to fill.
  for (const [id, m2] of Object.entries(carriedM2)) {
    const [least, most] = expectedM2[id] ?? [0, 1]
    assert.ok(m2 >= least && m2 <= most, `${m2} m² at ${id}`)
  }
  for (const id of ['san-cipriano-di-murano', 'murano-san-salvatore', 'san-servolo']) {
    const { 1: centre } = archipelago.method.discs.find(([church]) => church === id)
    for (const [outer] of polygonsOf(fresh)) assert.ok(outer.every(point => metres(point, centre) > 80), id)
  }
  // The churches that stood on the model's tidal flats now stand on made ground.
  for (const id of ['sant-angelo', 'san-maurizio', 'san-trovaso', 'san-basilio', 'angelo-raffaele', 'san-nicolo-dei-mendicoli', 'santa-croce-di-luprio']) {
    assert.ok(includesPoint(made1120.geometry, rows.get(id).locator.coordinate), id)
  }
  assert.ok(made1120.properties.note.en.includes(`about ${Math.round(a1120)} ha`), made1120.properties.note.en)
  assert.ok(made1120.properties.note.it.includes(`circa ${Math.round(a1120)} ha`), made1120.properties.note.it)
  assert.match(made1120.properties.note.en, /tidal flats/)
})

test('c. 1120 keeps the land of c. 1100 outside the San Pietro canal, and the San Tomà disc keeps its ground and gains the flats', () => {
  const [south, north] = [45.415, 45.462]
  const land = era => earlyLandscape(era, 'working').features.filter(({ properties }) => properties.classification === 'land').map(({ geometry }) => geometry)
  const [made1100, made1120] = ['c1100', 'c1120'].map(era => cell(era, 'rivoalto-made-ground').geometry)
  // The build snaps outlines to a grid of about 1 m, which leaves slivers up to 2.5 m wide.
  for (const [name, first, second] of [
    ['source ground', [before.made], [archipelago.made]],
    ['made ground', [made1100], [made1120]],
    ['all land', land('c1100'), [...land('c1120'), cell('c1120', 'san-pietro-canal').geometry]],
  ]) {
    const gaps = uncovered(first, second, south, north)
    assert.deepEqual(gaps.filter(([, , width]) => width > 3), [], name)
    const lostM2 = gaps.reduce((sum, [, , width]) => sum + 2 * width, 0)
    assert.ok(lostM2 < 60, `${lostM2} m² of ${name} lost`)
  }
  // San Tomà moved back to c. 1100, so it is not new here. Its disc must still fill the flats at c. 1120.
  const { 1: centre, 2: radius } = archipelago.method.discs.find(([id]) => id === 'san-toma')
  const reach = radius / metresPerDegree
  const gainedM2 = uncovered([made1120], [made1100], centre[1] - reach, centre[1] + reach)
    .filter(([lon, lat]) => metres([lon, lat], centre) <= radius)
    .reduce((sum, [, , width]) => sum + 2 * width, 0)
  assert.ok(gainedM2 > 850 && gainedM2 < 1010, `${gainedM2} m² gained at San Tomà`)
  for (const made of [made1100, made1120]) assert.ok(includesPoint(made, centre))
})

test('the Luprio salt pans are gone at c. 1120, and the complex of 1106 lies in Castello between the two rios, clear of San Pietro', () => {
  assert.ok(cell('c1100', 'rivoalto-salt-pans'))
  assert.equal(cell('c1120', 'rivoalto-salt-pans'), undefined)
  const pans = cell('c1120', 'castello-salt-pans')
  assert.ok(pans)
  for (const water of scenarios) assert.equal(cell('c1120', 'castello-salt-pans', water).properties.classification, 'channel', water)
  const area = hectares(pans.geometry)
  // The inset between the navigable channels holds the schematic 280 × 260 m basins.
  assert.ok(Math.abs(area - 7.28) < 0.1, `${area.toFixed(1)} ha`)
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
  // The Piave Vecchia’s direct inflow is disputed and its main course lies east of the frame (CARG sheet 128, pp. 88–89, 102–103).
  assert.equal(cell('c1120', 'piave-vecchia'), undefined)
  assert.ok(cell('c1120', 'san-nicolo-shore'))
})

test('c. 1120 keeps every landform of c. 1100 at its height above the water, and changes only the ground touched by the discs, salt pans and San Pietro canal', () => {
  const working = era => earlySeaLevels[era].working
  const [c1100, c1120] = ['c1100', 'c1120'].map(era => new Map(earlyLandscape(era).features.map(feature => [feature.properties.zone, feature])))
  const changed = new Set(['rivoalto-made-ground', 'rivoalto-marsh-islands', 'rivoalto-flats', 'dorsoduro-flats', 'rivoalto-creeks',
    'lagoon', 'lagoon-channels', 'lagoon-marshes', 'western-flats', 'olivolo-channel', 'olivolo'])
  for (const [zone, feature] of c1100) {
    if (zone === 'rivoalto-salt-pans') continue
    const later = c1120.get(zone)
    assert.ok(later, zone)
    assert.equal(Math.round((later.properties.surfaceM - working('c1120')) * 100), Math.round((feature.properties.surfaceM - working('c1100')) * 100), zone)
    if (!changed.has(zone)) assert.ok(Math.abs(hectares(later.geometry) - hectares(feature.geometry)) < 0.05, zone)
  }
  assert.deepEqual([...c1120.keys()].filter(zone => !c1100.has(zone)), ['castello-salt-pans', 'san-pietro-canal'])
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
// The terrain hashes follow the refitted sea levels, the 2002 channel mask, the barrier outlines, the rio Batario, the
// narrower Olivolo channel and the church selections.
const pinned = {
  'early-lagoon/geometry.json': '141b870598ee1493e23188771ee3dded46324c872e3cb7f3ae3a88f124bf269c',
  'early-lagoon/geometry-c1100.json': '0a209fd72f20933ce7f58a7dadf5c243e66b73f3a5138ff7aa75feadc797928a',
  'early-lagoon/rivoalto-archipelago-c1000.json': 'a04c432f1e7dec9f3d53fdc412d4815fa94dde6c419317aa4eccba528f34b9ab',
  'early-lagoon/rivoalto-archipelago-c1100.json': 'f571cd8025b1329eaecd1279aee8d8fd650ffa6859fb358419d70bb59be0b13e',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c700.geojson': '26c9cf048fd5880632e37245abd688afb5f9f3f90387dd7729bb545eff378247',
  'early-settlement-c840.geojson': '691be6b0ec5d6166d57c0a8cc270ddba7e6ad074e8c1c4a1dc97c6f170e0b511',
  'early-settlement-c1000.geojson': '580c2bc1184668e8295ad96638281f4e7141c21c4ebd1069f9da4b7258f9fa97',
  'early-settlement-c1100.geojson': '0217a715ce9a0e2f7c9934cab1be88da646e44ad78d0c086477e5d05dfcf08a8',
}

test('adding c. 1120 leaves the earlier terrain and settlement outputs byte for byte, and writes c. 1120 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1120.json').editions), ['c1120'])
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry.json').editions, 'c1120'))
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry-c1100.json').editions, 'c1120'))
})
