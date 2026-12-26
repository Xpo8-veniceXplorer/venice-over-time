import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeBounds, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { reliefCells, reliefExaggeration, reliefHeight } from '../src/early-relief.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const text = path => readFileSync(new URL(`../research/data/${path}`, import.meta.url), 'utf8')
const read = path => JSON.parse(text(path))
const archipelago = read('early-lagoon/rivoalto-archipelago-c1100.json')
const seaLevels = read('early-lagoon/sea-levels.json')
const packet = read('early-1000-1100.json')
const cores = new Map(read('period-city/medieval-edges.json').parishCores.map(({ id, coordinate }) => [id, coordinate]))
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

/** The distance in metres from a point to a geometry, 0 inside it. */
function distance(geometry, [lon, lat]) {
  if (includesPoint(geometry, [lon, lat])) return 0
  const local = ([x, y]) => [(x - lon) * metresPerLongitude, (y - lat) * metresPerDegree]
  let nearest = Infinity
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = local(ring[i - 1])
      const [bx, by] = local(ring[i])
      const t = Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
      nearest = Math.min(nearest, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)))
    }
  }
  return nearest
}

/** The shortest chord through the water at a point, in metres: the canal's width there. */
function chord(geometry, [lon, lat]) {
  const at = (bearing, length) => [lon + Math.cos(bearing) * length / metresPerLongitude, lat + Math.sin(bearing) * length / metresPerDegree]
  const reach = bearing => {
    let inside = 0
    while (includesPoint(geometry, at(bearing, inside + 2))) inside += 2
    let outside = inside + 2
    while (outside - inside > 0.01) {
      const middle = (inside + outside) / 2
      if (includesPoint(geometry, at(bearing, middle))) inside = middle
      else outside = middle
    }
    return inside
  }
  let shortest = Infinity
  for (let degree = 0; degree < 180; degree += 2) {
    const bearing = degree * Math.PI / 180
    shortest = Math.min(shortest, reach(bearing) + reach(bearing + Math.PI))
  }
  return shortest
}

// The churches the packet marks yes, yes-c or probable at c. 1100, each with the centre of its disc: the parish core of
// medieval-edges.json, or the packet's locator.
const rule = packet.builtGround.c1100.parts.find(({ id }) => id === 'church-discs')
const churches = packet.parishes.filter(parish => rule.eligibleStatuses.includes(parish.c1100))

test('c. 1100 has the water of the same fit at the year 1100, its working level between c. 1000 and c. 1200', () => {
  const levels = seaLevels.editions.c1100
  assert.equal(levels.year, 1100)
  assert.ok(levels.indexPointIds.length >= 1)
  for (const water of scenarios) assert.equal(earlySeaLevels.c1100[water], levels[water])
  assert.ok(seaLevels.editions.c1000.working < levels.working && levels.working < seaLevels.editions.c1200.working)
  // The band widens with the date, as the index points thin out after 1000.
  assert.ok(levels.high - levels.low >= seaLevels.editions.c1000.high - seaLevels.editions.c1000.low)
  assert.ok(earlySeaLevels.c1100.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the packet’s c. 1100 discs: 80 m round each church marked yes, yes-c or probable, on its parish core or locator', () => {
  assert.deepEqual([rule.radiusM, rule.eligibleStatuses], [80, ['yes', 'yes-c', 'probable']])
  // Corrections B adds San Salvatore di Murano, built before April 1068, whose disc fills no open water.
  assert.equal(churches.length, 28)
  const chapel = churches.find(row => row.id === 'san-samuele')
  assert.deepEqual([chapel.c1000, chapel.c1100], ['unknown', 'yes'])
  assert.match(chapel.evidence, /30 June 1064/)
  const discs = new Map(archipelago.method.discs.map(([id, centre, radius]) => [id, { centre, radius }]))
  assert.deepEqual([...discs.keys()], churches.map(({ id }) => id))
  for (const church of churches) {
    const { centre, radius } = discs.get(church.id)
    assert.equal(radius, 80, church.id)
    const expected = cores.get(church.id) ?? church.locator?.coordinate
    // San Severo and San Boldo have only their 1808 parcels; their discs stand on the parcels' centroids.
    if (expected) assert.deepEqual(centre, expected, church.id)
    else assert.deepEqual(church.locator.epfl1808Ids.length > 0, true, church.id)
  }
  assert.ok(metres(discs.get('san-severo').centre, [12.34357, 45.43619]) < 2, 'San Severo on its 1808 church')
  // The churches no record dates by 1100 have no disc.
  for (const id of ['san-salvador', 'san-polo', 'santa-maria-della-carita', 'san-nicolo-dei-mendicoli']) assert.ok(!discs.has(id), id)
})

test('c. 1100 keeps the c. 1000 ground and fills the archipelago’s marsh within each disc, outside the zones without houses', () => {
  const [made1000, made1100] = ['c1000', 'c1100'].map(era => cell(era, 'rivoalto-made-ground'))
  const [a1000, a1100] = [made1000, made1100].map(({ geometry }) => hectares(geometry))
  assert.ok(a1100 - a1000 >= 12 && a1100 - a1000 <= 12.2, `${a1000.toFixed(2)} → ${a1100.toFixed(2)} ha`)
  assert.equal(Math.round((made1100.properties.surfaceM - earlySeaLevels.c1100.working) * 100), Math.round((made1000.properties.surfaceM - earlySeaLevels.c1000.working) * 100))
  assert.equal(made1100.properties.classification, 'land')
  // The fill the discs add; the ground of the early churches and of San Marco keeps its own cells over part of it.
  const fresh = archipelago.churchDiscs
  assert.ok(hectares(fresh) >= a1100 - a1000 - 0.05, `${hectares(fresh).toFixed(2)} ha of fill`)
  // No marsh of the archipelago is left within a disc, except in the San Gregorio marsh and the zones without houses.
  const absent = archipelago.neverAt1100
  assert.deepEqual(absent.map(([id]) => id).toSorted(), ['east-castello', 'giudecca', 'north-cannaregio', 'san-gregorio-marsh', 'west-dorsoduro'])
  const marsh = cell('c1100', 'rivoalto-marsh-islands').geometry
  const gregorio = cell('c1100', 'san-gregorio-marsh').geometry
  for (const [id, centre] of archipelago.method.discs) {
    for (let r = 10; r <= 70; r += 15) {
      for (let k = 0; k < 24; k++) {
        const point = [centre[0] + r * Math.cos(k * Math.PI / 12) / metresPerLongitude, centre[1] + r * Math.sin(k * Math.PI / 12) / metresPerDegree]
        if (absent.some(([, at, radius]) => metres(point, at) < radius) || includesPoint(gregorio, point)) continue
        // The build snaps the outlines to a grid of about 1 m, which can leave a sliver along the made ground's edge.
        assert.ok(!includesPoint(marsh, point) || distance(made1100.geometry, point) < 2, `${id}: marsh ${r} m from the church`)
      }
    }
  }
  // The made ground stays out of the zones without houses at either date.
  for (const [place, at, radius] of absent) {
    for (let k = 0; k < 36; k++) {
      const point = [at[0] + (radius - 3) * Math.cos(k * Math.PI / 18) / metresPerLongitude, at[1] + (radius - 3) * Math.sin(k * Math.PI / 18) / metresPerDegree]
      assert.ok(!includesPoint(fresh, point), `${place}`)
    }
  }
  // The reader's note gives the areas drawn.
  assert.ok(made1100.properties.note.en.includes(`about ${Math.round(a1100)} ha`), made1100.properties.note.en)
  assert.ok(made1100.properties.note.it.includes(`circa ${Math.round(a1100)} ha`), made1100.properties.note.it)
  assert.match(made1100.properties.note.en, /80 m/)
})

test('the bilingual reclamation and marsh notes report the areas visible after terrain partitioning', () => {
  for (const era of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
    for (const zone of ['rivoalto-made-ground', 'rivoalto-marsh-islands']) {
      const { geometry, properties: { note } } = cell(era, zone)
      const area = Math.round(hectares(geometry))
      assert.ok(note.en.includes(`about ${area} ha`), `${era} ${zone} en: ${area}`)
      assert.ok(note.it.includes(`circa ${area} ha`), `${era} ${zone} it: ${area}`)
    }
  }
})

// The measuring points of island-geography.md (section 5) on the canal's centre line.
const measuringPoints = [
  ['San Marcuola', [12.328582, 45.442259], 50, 90], ['San Stae', [12.330935, 45.441743], 50, 90],
  ['Ca’ d’Oro', [12.333591, 45.440539], 50, 90], ['Rialto bridge', [12.335909, 45.43805], 50, 90],
  ['Sant’Angelo', [12.332037, 45.436278], 90, 130], ['Ca’ Foscari bend', [12.327295, 45.434359], 90, 130],
  ['Accademia', [12.328962, 45.431723], 90, 130],
]

test('the Grand Canal, lakes, salt pans and mill lake of c. 1100 are those of c. 1000', () => {
  for (const zone of ['rivoalto-channel', 'rivoalto-lakes', 'rivoalto-salt-pans', 'murano-salt-pans', 'san-giorgio-mill-lake']) {
    // Noding against the new cells can add a vertex to an outline, but not move it.
    assert.ok(Math.abs(hectares(cell('c1100', zone).geometry) - hectares(cell('c1000', zone).geometry)) < 0.01, zone)
    for (const water of scenarios) assert.equal(cell('c1100', zone, water).properties.classification, 'channel', `${zone} ${water}`)
  }
  const canal = cell('c1100', 'rivoalto-channel')
  for (const [name, point, least, most] of measuringPoints) {
    const width = chord(canal.geometry, point)
    assert.ok(width >= least && width <= most, `${name} ${width.toFixed(1)} m`)
  }
  assert.match(canal.properties.note.en, /as at c\. 1000/)
  assert.match(canal.properties.note.it, /come intorno al 1000/)
})

test('every church of c. 1100 stands on land at working water', () => {
  const features = earlyLandscape('c1100', 'working').features
  for (const [id, centre] of archipelago.method.discs) {
    const here = features.filter(({ geometry }) => includesPoint(geometry, centre))
    assert.equal(here.length, 1, id)
    assert.equal(here[0].properties.classification, 'land', `${id} on ${here[0].properties.zone}`)
  }
})

test('the San Nicolò shore joins the Lido at c. 1100, after the monastery’s foundation of 1053–1063', () => {
  const shore = cell('c1100', 'san-nicolo-shore')
  assert.ok(shore)
  for (const water of scenarios) assert.equal(cell('c1100', 'san-nicolo-shore', water).properties.classification, 'land', water)
  assert.equal(cell('c1000', 'san-nicolo-shore'), undefined)
  assert.ok(includesPoint(shore.geometry, packet.parishes.find(({ id }) => id === 'san-nicolo-al-lido').locator.coordinate))
  assert.match(shore.properties.note.en, /1053–1063/)
  // The Brenta still reaches the lagoon only after the cut of 1143; the Piave Vecchia stays.
  assert.equal(cell('c1100', 'brenta-sant-ilario'), undefined)
  assert.ok(cell('c1100', 'piave-vecchia'))
})

test('c. 1100 keeps every landform of c. 1000 at its height above the water, and changes the made ground, marsh and flats around the churches', () => {
  const working = era => earlySeaLevels[era].working
  const [c1000, c1100] = ['c1000', 'c1100'].map(era => new Map(earlyLandscape(era).features.map(feature => [feature.properties.zone, feature])))
  const changed = new Set(['rivoalto-made-ground', 'rivoalto-marsh-islands', 'rivoalto-flats', 'dorsoduro-flats', 'lagoon', 'lagoon-channels', 'lido-barrier'])
  for (const [zone, feature] of c1000) {
    const later = c1100.get(zone)
    assert.ok(later, zone)
    assert.equal(Math.round((later.properties.surfaceM - working('c1100')) * 100), Math.round((feature.properties.surfaceM - working('c1000')) * 100), zone)
    if (!changed.has(zone)) assert.ok(Math.abs(hectares(later.geometry) - hectares(feature.geometry)) < 0.01, zone)
  }
  assert.deepEqual([...c1100.keys()].filter(zone => !c1000.has(zone)), ['san-nicolo-shore'])
})

test('c. 1100 partitions the map at every water level, with sources and grades for each cell, and stands on the relief', () => {
  const [west, south, east, north] = earlyLandscapeBounds
  const extent = hectares({ type: 'Polygon', coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] })
  const [low, working, high] = scenarios.map(water => earlyLandscape('c1100', water))
  assert.equal(new Set(working.features.map(({ id }) => id)).size, working.features.length)
  assert.ok(Math.abs(working.features.reduce((sum, { geometry }) => sum + hectares(geometry), 0) - extent) < 0.01)
  const cells = new Map(reliefCells('c1100', 'working').map(({ id, height }) => [id, height]))
  for (const [index, { id, geometry, properties }] of working.features.entries()) {
    assert.ok(id.startsWith('c1100-'), id)
    assert.equal(geometry.type, 'MultiPolygon', id)
    assert.deepEqual(low.features[index].geometry, geometry)
    assert.deepEqual(high.features[index].geometry, geometry)
    assert.ok(properties.label.en && properties.label.it, id)
    assert.ok(properties.sourceIds.length && properties.sourceIds.every(source => earlyLandscapeSources[source]), id)
    assert.deepEqual(Object.keys(properties.grades), ['position', 'footprint', 'height', 'roof', 'appearance', 'date'])
    assert.equal(properties.grades.roof, 'N', id)
    assert.ok(!properties.note || (properties.note.en && properties.note.it), id)
    assert.ok(!/\bc\. 1000\b|\b1000 circa\b/.test(properties.label.en + properties.label.it), id)
    assert.equal(cells.get(id), Math.max(0, properties.surfaceM - earlySeaLevels.c1100.working) * reliefExaggeration, id)
  }
  assert.ok(reliefHeight('c1100', 'working', [12.3328, 45.43262]) > 0)
})

// Pin the earlier outputs independently of the additional neighbourhoods at c. 1100.
const pinned = {
  'early-lagoon/geometry.json': 'ea90c71d60c1c796278565b07daf1f492188d5b935efd9b4c758a5004c00750b',
  'early-lagoon/rivoalto-archipelago-c1000.json': '7826554cb5da9fa56e43d5e9c90662c17282361c3476546eae8c34ba7d6b9ec9',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c1000.geojson': 'b52545deaece600185dedb2c80bf5c14461678831d89b366aee349e84c6a59b9',
  'early-settlement-c840.geojson': 'd785ce3396180099d8999c3857b7a1bf5fb3f0cc67918c0df700e33abb35125f',
  'early-settlement-c700.geojson': 'cb35d1b78328c50fc9b6867a137500361621ef6d4abaf3e697133756e1172d67',
}

test('adding c. 1100 leaves the c. 1000 terrain and settlement outputs byte for byte, and writes c. 1100 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1100.json').editions), ['c1100'])
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry.json').editions, 'c1100'))
})

test('the five pre-fire neighbourhoods have dry cores by c. 1100 without backdating that ground to c. 1000', () => {
  const parishes = read('early-1120.json').parishes
  assert.ok(cell('c1100', 'rivoalto-made-ground').properties.sourceIds.includes('annales-venetici-breves'))
  const ids = ['san-barnaba', 'san-basilio', 'angelo-raffaele', 'san-trovaso', 'san-vidal']
  for (const id of ids) {
    const { locator: { coordinate }, evidence } = parishes.find(p => p.id === id)
    assert.match(evidence, /1106/)
    assert.ok(includesPoint(cell('c1000', 'dorsoduro-flats').geometry, coordinate), id)
    assert.ok(includesPoint(cell('c1100', 'rivoalto-made-ground').geometry, coordinate), id)
  }
})
