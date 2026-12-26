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
const packet1120 = read('early-1120.json')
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
function distance(geometry, point) {
  return includesPoint(geometry, point) ? 0 : distanceToEdge(geometry, point)
}

/** The distance in metres from a point to the nearest edge of a geometry. */
function distanceToEdge(geometry, [lon, lat]) {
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

// The churches the packet marks yes, yes-c or probable at c. 1100, less those it holds, each with the centre of its disc:
// the parish core of medieval-edges.json, or the packet's locator.
const rule = packet.builtGround.c1100.parts.find(({ id }) => id === 'church-discs')
const churches = packet.parishes.filter(({ id, c1100 }) => rule.eligibleStatuses.includes(c1100) && !rule.notSelected.includes(id))
const rows1120 = new Map(packet1120.parishes.map(row => [row.id, row]))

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

test('the packet’s c. 1100 discs: 80 m round each of the 47 churches selected, on its parish core or locator', () => {
  assert.deepEqual([rule.radiusM, rule.eligibleStatuses], [80, ['yes', 'yes-c', 'probable']])
  // Corrections B adds San Salvatore di Murano, built before April 1068, whose disc fills no open water.
  assert.equal(churches.length, 47)
  // Santa Scolastica is probable, but two sites are proposed for it, so it has no locator and no disc.
  assert.deepEqual(rule.notSelected, ['santa-scolastica'])
  const held = packet.parishes.find(({ id }) => id === 'santa-scolastica')
  assert.deepEqual([held.c1100, held.drawn, held.locator], ['probable', false, undefined])
  assert.match(held.evidence, /5 April 1106/)
  for (const id of ['san-trovaso', 'san-cassiano', 'san-marcuola', 'san-simeone-profeta', 'san-daniele', 'san-toma', 'sant-agnese', 'san-salvador']) {
    const row = packet.parishes.find(parish => parish.id === id)
    assert.ok(rule.eligibleStatuses.includes(row.c1100), `${id}: ${row.c1100}`)
    assert.equal(row.c1000, 'unknown', id)
  }
  const chapel = churches.find(row => row.id === 'san-samuele')
  assert.deepEqual([chapel.c1000, chapel.c1100], ['unknown', 'yes'])
  assert.match(chapel.evidence, /30 June 1064/)
  const discs = new Map(archipelago.method.discs.map(([id, centre, radius]) => [id, { centre, radius }]))
  assert.deepEqual([...discs.keys()], churches.map(({ id }) => id))
  for (const church of churches) {
    const { centre, radius } = discs.get(church.id)
    assert.equal(radius, 80, church.id)
    assert.deepEqual(centre, rows1120.get(church.id).locator.coordinate, `${church.id} as at c. 1120`)
    const expected = cores.get(church.id) ?? church.locator?.coordinate
    // San Severo and San Boldo have only their 1808 parcels; their discs stand on the parcels' centroids.
    if (expected) assert.deepEqual(centre, expected, church.id)
    else assert.deepEqual(church.locator.epfl1808Ids.length > 0, true, church.id)
  }
  assert.ok(metres(discs.get('san-severo').centre, [12.34357, 45.43619]) < 2, 'San Severo on its 1808 church')
  // The churches held, those no record dates by 1100 and those new at c. 1120 have no disc.
  const { newAtC1120 } = packet1120.builtGround.c1120.parts.find(({ id }) => id === 'church-discs')
  for (const id of [...rule.notSelected, 'san-polo', 'santa-maria-della-carita', ...newAtC1120]) assert.ok(!discs.has(id), id)
})

test('c. 1100 keeps the c. 1000 ground and fills the archipelago’s marsh within each disc, outside the zones without houses', () => {
  const [made1000, made1100] = ['c1000', 'c1100'].map(era => cell(era, 'rivoalto-made-ground'))
  const [a1000, a1100] = [made1000, made1100].map(({ geometry }) => hectares(geometry))
  // The twelve pre-fire neighbourhoods and the other discs. Mendicoli, San Paternian, Sant’Angelo and San Maurizio alone add 6.4 ha.
  assert.ok(a1100 - a1000 >= 21.6 && a1100 - a1000 <= 21.8, `${a1000.toFixed(2)} → ${a1100.toFixed(2)} ha`)
  assert.ok(a1100 >= 51.1 && a1100 <= 51.3, `${a1100.toFixed(2)} ha`)
  // Sample the c. 1000 ground every 12 m: none of it returns to marsh, flat or water.
  let kept = 0
  for (const rings of polygonsOf(made1000.geometry)) {
    const [xs, ys] = [0, 1].map(axis => rings[0].map(point => point[axis]))
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 12 / metresPerLongitude) {
      for (let y = Math.min(...ys); y < Math.max(...ys); y += 12 / metresPerDegree) {
        if (!includesPoint({ type: 'Polygon', coordinates: rings }, [x, y])) continue
        kept++
        assert.ok(distance(made1100.geometry, [x, y]) < 2, `c. 1000 ground lost at ${x}, ${y}`)
      }
    }
  }
  assert.ok(kept > 1900, `${kept} samples`)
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

test('San Daniele has only a small provisional patch on the tidal flat at c. 1100, not a filled 80 m disc', () => {
  const [, centre] = archipelago.method.discs.find(([id]) => id === 'san-daniele') ?? assert.fail('San Daniele has no disc')
  const [made, flats] = ['rivoalto-made-ground', 'rivoalto-flats'].map(zone => cell('c1100', zone).geometry)
  const flats1000 = cell('c1000', 'rivoalto-flats').geometry
  const patches = polygonsOf(made).filter(coordinates => includesPoint({ type: 'Polygon', coordinates }, centre))
  assert.equal(patches.length, 1)
  const area = hectares({ type: 'Polygon', coordinates: patches[0] })
  assert.ok(area > 0.145 && area < 0.155, `${area.toFixed(4)} ha`)
  // A 0.15 ha circle has a radius of about 21.9 m. The flat was open there at c. 1000 and stays open round the patch.
  for (const [r, ground] of [[0, made], [20, made], [24, flats], [30, flats]]) {
    for (let k = 0; k < 24; k++) {
      const point = [centre[0] + r * Math.cos(k * Math.PI / 12) / metresPerLongitude, centre[1] + r * Math.sin(k * Math.PI / 12) / metresPerDegree]
      assert.ok(includesPoint(flats1000, point), `c. 1000, ${r} m`)
      assert.ok(includesPoint(ground, point), `c. 1100, ${r} m`)
    }
  }
})

test('the San Marcuola and San Simeone Profeta discs fill marsh beside firm ground and leave the Grand Canal open', () => {
  const zoneAt = (era, point) => earlyLandscape(era, 'working').features.find(({ geometry }) => includesPoint(geometry, point))?.properties.zone
  const made = cell('c1100', 'rivoalto-made-ground').geometry
  for (const id of ['san-marcuola', 'san-simeone-profeta']) {
    const [, centre, radius] = archipelago.method.discs.find(([church]) => church === id) ?? assert.fail(`${id} has no disc`)
    // Both cores were firm ground already, so the church does not depend on the fill.
    for (const era of ['c1000', 'c1100']) assert.equal(zoneAt(era, centre), 'rivoalto-north', `${id} ${era}`)
    const seen = { canal: 0, marsh: 0 }
    for (let x = -radius; x <= radius; x += 4) {
      for (let y = -radius; y <= radius; y += 4) {
        if (Math.hypot(x, y) > radius - 3) continue
        const point = [centre[0] + x / metresPerLongitude, centre[1] + y / metresPerDegree]
        const before = zoneAt('c1000', point)
        if (before === 'rivoalto-channel') {
          seen.canal++
          assert.ok(!includesPoint(archipelago.churchDiscs, point), `${id}: fill in the canal at ${point}`)
          assert.ok(distance(cell('c1100', 'rivoalto-channel').geometry, point) < 2, `${id}: canal lost at ${point}`)
        } else if (before === 'rivoalto-marsh-islands') {
          seen.marsh++
          assert.ok(distance(made, point) < 2, `${id}: marsh left at ${point}`)
        }
      }
    }
    assert.ok(seen.canal > 0 && seen.marsh > 0, `${id}: ${JSON.stringify(seen)}`)
  }
})

test('the San Nicolò shore joins the Lido at c. 1100, after the monastery’s foundation of 1053–1063', () => {
  const shore = cell('c1100', 'san-nicolo-shore')
  assert.ok(shore)
  for (const water of scenarios) assert.equal(cell('c1100', 'san-nicolo-shore', water).properties.classification, 'land', water)
  assert.equal(cell('c1000', 'san-nicolo-shore'), undefined)
  assert.ok(includesPoint(shore.geometry, packet.parishes.find(({ id }) => id === 'san-nicolo-al-lido').locator.coordinate))
  assert.match(shore.properties.note.en, /1053–1063/)
  // The Brenta still reaches the lagoon only after the cut of 1143.
  // The Piave Vecchia’s direct inflow is disputed and its main course lies east of the frame (CARG sheet 128, pp. 88–89, 102–103).
  assert.equal(cell('c1100', 'brenta-sant-ilario'), undefined)
  assert.equal(cell('c1100', 'piave-vecchia'), undefined)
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
// The terrain hashes follow the refitted sea levels, the 2002 channel mask, the barrier outlines, the rio Batario, the
// narrower Olivolo channel and the church selections.
const pinned = {
  'early-lagoon/geometry.json': '141b870598ee1493e23188771ee3dded46324c872e3cb7f3ae3a88f124bf269c',
  'early-lagoon/rivoalto-archipelago-c1000.json': 'a04c432f1e7dec9f3d53fdc412d4815fa94dde6c419317aa4eccba528f34b9ab',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c1000.geojson': '580c2bc1184668e8295ad96638281f4e7141c21c4ebd1069f9da4b7258f9fa97',
  'early-settlement-c840.geojson': '691be6b0ec5d6166d57c0a8cc270ddba7e6ad074e8c1c4a1dc97c6f170e0b511',
  'early-settlement-c700.geojson': '26c9cf048fd5880632e37245abd688afb5f9f3f90387dd7729bb545eff378247',
}

test('adding c. 1100 leaves the c. 1000 terrain and settlement outputs byte for byte, and writes c. 1100 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1100.json').editions), ['c1100'])
  assert.ok(!Object.hasOwn(read('early-lagoon/geometry.json').editions, 'c1100'))
})

// The ground of c. 1000 under each church whose neighbourhood of 1106 the packet carries back to c. 1100.
const preFireZones = {
  'san-provolo': 'rivoalto-south', 'san-basso': 'rivoalto-made-ground', 'san-geminiano': 'san-marco-settlement-ground',
  'sant-angelo': 'rivoalto-flats', 'san-maurizio': 'rivoalto-flats', 'san-paternian': 'rivoalto-marsh-islands',
  'san-vidal': 'dorsoduro-flats', 'san-barnaba': 'dorsoduro-flats', 'san-basilio': 'dorsoduro-flats', 'san-trovaso': 'dorsoduro-flats',
  'angelo-raffaele': 'dorsoduro-flats', 'san-nicolo-dei-mendicoli': 'dorsoduro-flats',
}

test('the twelve pre-fire neighbourhoods have dry cores by c. 1100 without backdating that ground to c. 1000', () => {
  assert.ok(cell('c1100', 'rivoalto-made-ground').properties.sourceIds.includes('annales-venetici-breves'))
  assert.deepEqual(rule.preFireGround.toSorted(), Object.keys(preFireZones).toSorted())
  assert.deepEqual(Object.keys(archipelago.method.preFireLocators).toSorted(), rule.preFireGround.toSorted())
  const lists = packet1120.fires.lists
  for (const [id, zone] of Object.entries(preFireZones)) {
    const church = churches.find(row => row.id === id)
    assert.ok(church, `${id} is selected`)
    // The priest of San Basso signs in 1093, but a namesake at Malamocco leaves the identification uncertain.
    const named = { 'san-trovaso': 'yes', 'san-paternian': 'yes', 'san-basso': 'yes-c' }
    assert.equal(church.c1100, named[id] ?? 'probable', id)
    // Only Dandolo adds San Paternian to the fire of April 1106.
    assert.ok(lists[id === 'san-paternian' ? '1106-04-05-dandolo-only' : '1106-04-05'].includes(id), id)
    const { locator: { coordinate }, evidence } = rows1120.get(id)
    for (const text of [church.evidence, evidence]) assert.match(text, /1106/, id)
    assert.deepEqual(archipelago.method.preFireLocators[id], coordinate, id)
    assert.ok(includesPoint(cell('c1000', zone).geometry, coordinate), `${id} on ${zone} at c. 1000`)
    // Cores on flats or marsh are filled. The three already dry keep the ground they had.
    const later = /flats|marsh/.test(zone) ? 'rivoalto-made-ground' : zone
    assert.ok(includesPoint(cell('c1100', later).geometry, coordinate), `${id} on ${later} at c. 1100`)
  }
})

test('the pre-fire ground fills the tidal flats only round its twelve churches, inside the later town and clear of the channels', () => {
  const { islands, laterTown, channels: creeks } = read('early-lagoon/rivoalto-archipelago.json')
  const { channels } = read('early-lagoon/bathymetry-2002.json')
  const fresh = archipelago.churchDiscs
  const locators = rule.preFireGround.map(id => [id, rows1120.get(id).locator.coordinate])
  const daniele = rows1120.get('san-daniele').locator.coordinate
  const flats = ['rivoalto-flats', 'dorsoduro-flats'].map(zone => cell('c1000', zone).geometry)
  const land = earlyLandscape('c1100', 'working').features.filter(({ properties }) => properties.classification === 'land')
  // Each footprint has the area of an 80 m disc, drawn as an ellipse 1.5 times as long as wide with an uneven edge. Its
  // edge runs between 47 and 122 m from the church. San Daniele has its own patch, about 22 m in radius.
  const [inner, outer] = [45, 123]
  const filled = Object.fromEntries(locators.map(([id]) => [id, 0]))
  let dry = 0
  for (const [id, at] of locators) {
    for (let x = -outer; x <= outer; x += 6) {
      for (let y = -outer; y <= outer; y += 6) {
        const r = Math.hypot(x, y)
        if (r > inner) continue
        const point = [at[0] + x / metresPerLongitude, at[1] + y / metresPerDegree]
        if (!flats.some(geometry => includesPoint(geometry, point)) || !includesPoint(laterTown, point)) continue
        // The build snaps outlines to a grid of about 1 m, so leave 2 m along the channels.
        if (distance(channels, point) < 2 || distance(creeks, point) < 2) continue
        dry++
        assert.ok(land.some(({ geometry }) => distance(geometry, point) < 2), `${id}: flat left ${r.toFixed(0)} m from the church`)
      }
    }
  }
  assert.ok(dry > 0)
  for (const rings of polygonsOf(fresh)) {
    const [xs, ys] = [0, 1].map(axis => rings[0].map(point => point[axis]))
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 6 / metresPerLongitude) {
      for (let y = Math.min(...ys); y < Math.max(...ys); y += 6 / metresPerDegree) {
        const point = [x, y]
        if (!includesPoint({ type: 'Polygon', coordinates: rings }, point)) continue
        for (const water of [channels, creeks]) {
          if (includesPoint(water, point)) assert.ok(distanceToEdge(water, point) < 2, `fill in a channel at ${point}`)
        }
        if (distance(islands, point) < 2 || metres(point, daniele) < 23) continue
        assert.ok(distance(laterTown, point) < 2, `fill outside the later town at ${point}`)
        const near = locators.filter(([, at]) => metres(point, at) <= outer)
        assert.ok(near.length, `flat filled away from the pre-fire churches at ${point}`)
        for (const [id] of near) filled[id]++
      }
    }
  }
  for (const id of rule.preFireGround.filter(id => /flats/.test(preFireZones[id]))) assert.ok(filled[id] > 0, id)
})
