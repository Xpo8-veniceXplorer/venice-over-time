import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const text = path => readFileSync(new URL(`../research/data/${path}`, import.meta.url), 'utf8')
const read = path => JSON.parse(text(path))
const archipelago = read('early-lagoon/rivoalto-archipelago-c1160.json')
const seaLevels = read('early-lagoon/sea-levels.json')
const packet = read('early-1160.json')
const before = read('early-1120.json')
const rule = packet.builtGround.c1160.parts.find(({ id }) => id === 'church-discs')
const rows = new Map(packet.parishes.map(row => [row.id, row]))
const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(45.445 * Math.PI / 180)
const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : [coordinates]
const cell = (era, zone) => earlyLandscape(era, 'working').features.find(({ properties }) => properties.zone === zone)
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

/** Points on a 5 m grid within a radius of a centre. */
function* gridRound([lon, lat], radius) {
  for (let x = -radius; x <= radius; x += 5) {
    for (let y = -radius; y <= radius; y += 5) {
      if (Math.hypot(x, y) <= radius) yield [lon + x / metresPerLongitude, lat + y / metresPerDegree]
    }
  }
}

test('c. 1160 has the water of the same fit at the year 1160, its working level between c. 1120 and c. 1200', () => {
  const levels = seaLevels.editions.c1160
  assert.equal(levels.year, 1160)
  for (const water of ['low', 'working', 'high']) assert.equal(earlySeaLevels.c1160[water], levels[water])
  assert.ok(seaLevels.editions.c1120.working <= levels.working && levels.working <= seaLevels.editions.c1200.working)
  assert.ok(earlySeaLevels.c1160.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the 61 discs of c. 1160 are the packet’s selectedIds, 80 m round each locator, the 52 of c. 1120 and nine new', () => {
  assert.equal(rule.selectBy, 'selectedIds')
  assert.equal(rule.selectedIds.length, 61)
  assert.equal(rule.newAtC1160.length, 9)
  const older = before.builtGround.c1120.parts.find(({ id }) => id === 'church-discs').selectedIds
  assert.equal(older.length, 52)
  assert.deepEqual(rule.selectedIds.filter(id => !rule.newAtC1160.includes(id)).toSorted(), older.toSorted())
  const discs = new Map(archipelago.method.discs.map(([id, centre, radius, , fresh]) => [id, { centre, radius, fresh }]))
  assert.deepEqual([...discs.keys()], rule.selectedIds)
  for (const id of rule.selectedIds) {
    const { centre, radius, fresh } = discs.get(id)
    assert.deepEqual(centre, rows.get(id).locator.coordinate, id)
    assert.equal(radius, 80, id)
    assert.equal(fresh, rule.newAtC1160.includes(id), id)
  }
})

test('the made ground of c. 1160 keeps every part of c. 1120’s and adds to it', () => {
  // Plain geometry in local metres on a 5 m grid, independent of the terrain code.
  const [lng0, lat0] = [12.335, 45.437]
  const local = ([lng, lat]) => [(lng - lng0) * 111320 * Math.cos(lat0 * Math.PI / 180), (lat - lat0) * 110540]
  const polygons = era => read(`early-lagoon/rivoalto-archipelago-${era}.json`).made.coordinates.map(rings => rings.map(ring => ring.map(local)))
  const inRing = ([x, y], ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j]
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
    }
    return inside
  }
  const within = (point, made) => made.some(([outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole)))
  const area = made => made.reduce((sum, rings) => sum + rings.reduce((part, ring, i) =>
    part + (i ? -1 : 1) * Math.abs(ring.slice(1).reduce((twice, [x, y], k) => twice + ring[k][0] * y - x * ring[k][1], 0)) / 2, 0), 0)
  const [before, after] = [polygons('c1120'), polygons('c1160')]
  let samples = 0
  for (const [outer, ...holes] of before) {
    const xs = outer.map(([x]) => x), ys = outer.map(([, y]) => y)
    for (let x = Math.ceil(Math.min(...xs) / 5) * 5; x <= Math.max(...xs); x += 5) {
      for (let y = Math.ceil(Math.min(...ys) / 5) * 5; y <= Math.max(...ys); y += 5) {
        if (!inRing([x, y], outer) || holes.some(hole => inRing([x, y], hole))) continue
        samples++
        assert.ok(within([x, y], after), `${x.toFixed(0)}, ${y.toFixed(0)}`)
      }
    }
  }
  assert.ok(samples > 10000, `${samples} points`)
  // At least 5 ha more before the terrain partition assigns the overlapping ground.
  assert.ok(area(after) - area(before) > 5e4, `${area(before)} → ${area(after)}`)
})

test('the terrain of c. 1160 has more made ground than c. 1120, by no more than the new fill, at the same height above the water', () => {
  const [made1120, made1160] = ['c1120', 'c1160'].map(era => cell(era, 'rivoalto-made-ground'))
  const [a1120, a1160] = [made1120, made1160].map(({ geometry }) => hectares(geometry))
  const gain = a1160 - a1120
  // The partition gives part of the fill to other features, and snaps outlines to a grid of about 1 m.
  const fill = hectares(archipelago.churchDiscs)
  assert.ok(gain > fill / 2 && gain <= fill + 0.1, `${a1120.toFixed(2)} → ${a1160.toFixed(2)} ha, from ${fill.toFixed(2)} ha of fill`)
  assert.equal(made1160.properties.classification, 'land')
  assert.equal(Math.round((made1160.properties.surfaceM - earlySeaLevels.c1160.working) * 100), 45)
  assert.ok(made1160.properties.note.en.includes(`about ${Math.round(a1160)} ha`), made1160.properties.note.en)
  assert.ok(made1160.properties.note.it.includes(`circa ${Math.round(a1160)} ha`), made1160.properties.note.it)
  assert.ok(made1160.properties.note.en.includes(`about ${Math.round(gain)} ha more`), made1160.properties.note.en)
  assert.ok(made1160.properties.note.it.includes(`circa ${Math.round(gain)} ha in più`), made1160.properties.note.it)
})

test('all the new fill lies in the nine new discs, and every disc centres on land', () => {
  const fresh = archipelago.method.discs.filter(([, , , , isNew]) => isNew)
  for (const [outer] of polygonsOf(archipelago.churchDiscs)) {
    for (const point of outer) assert.ok(fresh.some(([, centre]) => metres(point, centre) <= 81), `unexpected fill at ${point}`)
  }
  const filled = id => [...gridRound(rows.get(id).locator.coordinate, 80)].some(point => includesPoint(archipelago.churchDiscs, point))
  for (const id of rule.newAtC1160) assert.equal(filled(id), id !== 'murano-san-martino', id)
  // A centre counts as on land where land lies within 2 m of it, as at c. 1120.
  const land = earlyLandscape('c1160', 'working').features.filter(({ properties }) => properties.classification === 'land')
  const offLand = archipelago.method.discs.filter(([, centre]) => ![[0, 0], ...Array.from({ length: 8 }, (_, k) => [2 * Math.cos(k * Math.PI / 4), 2 * Math.sin(k * Math.PI / 4)])]
    .some(([dx, dy]) => land.some(({ geometry }) => includesPoint(geometry, [centre[0] + dx / metresPerLongitude, centre[1] + dy / metresPerDegree]))))
  assert.deepEqual(offLand.map(([id]) => id), [])
  // The Olivolo channel narrows beside Santa Ternita: the ground made for the church stands clear of it. The 15 m hold the
  // 13 × 18 m church and 2 m round it, whichever way it faces.
  const channel = cell('c1160', 'olivolo-channel')
  assert.equal(channel.properties.classification, 'channel')
  for (const point of gridRound(rows.get('santa-ternita').locator.coordinate, 15)) {
    assert.ok(includesPoint(archipelago.churchDiscs, point), `no made ground at ${point}`)
    assert.ok(!includesPoint(channel.geometry, point), `channel at ${point}`)
  }
})

test('c. 1160 makes no ground in the zones without houses, the rio Batario, the salt pans of 1106 or at the later western and eastern churches', () => {
  assert.deepEqual(archipelago.neverAt1160.map(([id]) => id).toSorted(), ['east-castello', 'giudecca', 'north-cannaregio', 'san-gregorio-marsh', 'west-dorsoduro'])
  const { made } = archipelago
  for (const [place, at, radius] of archipelago.neverAt1160) {
    for (const point of gridRound(at, radius - 3)) assert.ok(!includesPoint(made, point), `${place}: ${point}`)
  }
  // The rio Batario stays open until the works of 1172–78.
  const { course } = read('early-lagoon/rivoalto-archipelago-c1000.json').method.batario
  for (let i = 1; i < course.length; i++) {
    for (let k = 0; k <= 40; k++) {
      const point = course[i].map((value, axis) => course[i - 1][axis] + (value - course[i - 1][axis]) * k / 40)
      assert.ok(!includesPoint(made, point), `rio Batario: ${point}`)
    }
  }
  const pans = cell('c1160', 'castello-salt-pans')
  assert.equal(pans.properties.classification, 'channel')
  assert.ok(Math.abs(hectares(pans.geometry) - hectares(cell('c1120', 'castello-salt-pans').geometry)) < 0.01)
  // Later parish cores have no disc at c. 1160, and no made ground at their centres.
  const cores = new Map(read('period-city/medieval-edges.json').parishCores.map(core => [core.id, core]))
  for (const id of ['santa-lucia', 'santi-biagio-e-cataldo', 'san-biagio']) {
    assert.ok(!rule.selectedIds.includes(id), id)
    assert.ok(!includesPoint(made, cores.get(id).coordinate), id)
  }
  // The western and eastern churches already standing keep their ground.
  for (const id of ['san-nicolo-dei-mendicoli', 'angelo-raffaele', 'san-basilio', 'santa-croce-di-luprio', 'san-daniele']) {
    assert.ok(includesPoint(cell('c1160', 'rivoalto-made-ground').geometry, rows.get(id).locator.coordinate), id)
  }
})

test('the Brenta enters the lagoon at Sant’Ilario at c. 1160, after the diversion of the 1140s, and not at c. 1120', () => {
  const zones = era => new Set(earlyLandscape(era, 'working').features.map(({ properties }) => properties.zone))
  assert.ok(zones('c1160').has('brenta-sant-ilario'))
  assert.ok(!zones('c1120').has('brenta-sant-ilario'))
  assert.ok(zones('c1160').has('castello-salt-pans') && !zones('c1160').has('rivoalto-salt-pans'))
})

// The terrain and settlement outputs of the editions before c. 1160, which it must leave byte for byte.
// The terrain hashes follow the refitted sea levels, the 2002 channel mask, the barrier outlines, the rio Batario, the
// narrower Olivolo channel and the church selections.
const pinned = {
  'early-lagoon/geometry.json': '141b870598ee1493e23188771ee3dded46324c872e3cb7f3ae3a88f124bf269c',
  'early-lagoon/geometry-c1100.json': '0a209fd72f20933ce7f58a7dadf5c243e66b73f3a5138ff7aa75feadc797928a',
  'early-lagoon/geometry-c1120.json': '608f3383024784161f909c6a612dfb244c771e6a74d832df0eadfa10a471d80a',
  'early-lagoon/rivoalto-archipelago-c1000.json': 'a04c432f1e7dec9f3d53fdc412d4815fa94dde6c419317aa4eccba528f34b9ab',
  'early-lagoon/rivoalto-archipelago-c1100.json': 'f571cd8025b1329eaecd1279aee8d8fd650ffa6859fb358419d70bb59be0b13e',
  'early-lagoon/rivoalto-archipelago-c1120.json': '711b10c3b4e66b221ee3ab9565c8b247de0e021ef3a0e14676331d298d00b79a',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c700.geojson': '26c9cf048fd5880632e37245abd688afb5f9f3f90387dd7729bb545eff378247',
  'early-settlement-c840.geojson': '691be6b0ec5d6166d57c0a8cc270ddba7e6ad074e8c1c4a1dc97c6f170e0b511',
  'early-settlement-c1000.geojson': '580c2bc1184668e8295ad96638281f4e7141c21c4ebd1069f9da4b7258f9fa97',
  'early-settlement-c1100.geojson': '0217a715ce9a0e2f7c9934cab1be88da646e44ad78d0c086477e5d05dfcf08a8',
  'early-settlement-c1120.geojson': 'ae2b6d55cce0f8c449aa6380282b8f4cc545075f88094c8e5cdd7ec71466e553',
}

test('adding c. 1160 leaves the earlier terrain and settlement outputs byte for byte, and writes c. 1160 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1160.json').editions), ['c1160'])
  for (const file of ['geometry.json', 'geometry-c1100.json', 'geometry-c1120.json']) assert.ok(!Object.hasOwn(read('early-lagoon/' + file).editions, 'c1160'), file)
})
