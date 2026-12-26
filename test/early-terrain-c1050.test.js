import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const text = path => readFileSync(new URL(`../research/data/${path}`, import.meta.url), 'utf8')
const read = path => JSON.parse(text(path))
const archipelago = read('early-lagoon/rivoalto-archipelago-c1050.json')
const seaLevels = read('early-lagoon/sea-levels.json')
const packet = read('early-1050.json')
const rule = packet.builtGround.c1050.parts.find(({ id }) => id === 'church-discs')

test('c. 1050 has the water of the same fit at the year 1050, its working level between c. 1000 and c. 1100', () => {
  const levels = seaLevels.editions.c1050
  assert.equal(levels.year, 1050)
  assert.deepEqual([levels.low, levels.working, levels.high], [packet.terrain.water.lowM, packet.terrain.water.workingM, packet.terrain.water.highM])
  for (const water of ['low', 'working', 'high']) assert.equal(earlySeaLevels.c1050[water], levels[water])
  assert.ok(seaLevels.editions.c1000.working <= levels.working && levels.working <= seaLevels.editions.c1100.working)
  assert.ok(earlySeaLevels.c1050.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the 20 discs of c. 1050 are the packet’s churches, 60 m round the centre of each one’s c. 1100 disc', () => {
  assert.equal(rule.radiusM, 60)
  assert.equal(rule.churches.length, 20)
  const c1100 = new Map(read('early-lagoon/rivoalto-archipelago-c1100.json').method.discs.map(([id, centre]) => [id, centre]))
  const eligible = packet.parishes.filter(row => rule.eligibleStatuses.includes(row.c1050) && c1100.has(row.id))
  assert.deepEqual(rule.churches.toSorted(), eligible.map(row => row.id).toSorted())
  assert.equal(eligible.find(row => row.id === 'san-samuele').c1050, 'probable')
  assert.deepEqual(archipelago.method.discs.map(([id]) => id), rule.churches)
  for (const [id, centre, radius] of archipelago.method.discs) {
    assert.deepEqual(centre, c1100.get(id), id)
    assert.equal(radius, 60, id)
  }
  // The zones without houses of c. 1000 hold, less the Frari–San Tomà ponds, where the Badoer had house plots by 1038.
  assert.deepEqual(archipelago.neverAt1050.map(([id]) => id), packet.builtGround.c1050.neverZones.hold)
  assert.ok(!archipelago.neverAt1050.some(([id]) => id === 'frari-san-toma-ponds'))
})

test('the made ground of c. 1050 keeps all of c. 1000’s, adds the discs’ ground and lies inside c. 1100’s', () => {
  // Plain geometry in local metres, independent of the terrain code.
  const [lng0, lat0] = [12.335, 45.437]
  const local = ([lng, lat]) => [(lng - lng0) * 111320 * Math.cos(lat0 * Math.PI / 180), (lat - lat0) * 110540]
  const polygonsOf = geometry => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .map(rings => rings.map(ring => ring.map(local))).map(rings => ({ rings, box: boxOf(rings[0]) }))
  const boxOf = ring => [0, 1].flatMap(axis => [Math.min(...ring.map(point => point[axis])), Math.max(...ring.map(point => point[axis]))])
  const inRing = ([x, y], ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j]
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
    }
    return inside
  }
  const within = ([x, y], made) => made.some(({ rings: [outer, ...holes], box: [x0, x1, y0, y1] }) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1 && inRing([x, y], outer) && !holes.some(hole => inRing([x, y], hole)))
  const grid = function* (polygons) {
    for (const { rings: [outer, ...holes], box: [x0, x1, y0, y1] } of polygons) {
      for (let x = Math.ceil(x0 / 5) * 5; x <= x1; x += 5) {
        for (let y = Math.ceil(y0 / 5) * 5; y <= y1; y += 5) if (inRing([x, y], outer) && !holes.some(hole => inRing([x, y], hole))) yield [x, y]
      }
    }
  }
  const [c1000, c1050, c1100] = ['c1000', 'c1050', 'c1100'].map(era => polygonsOf(read(`early-lagoon/rivoalto-archipelago-${era}.json`).made))
  let kept = 0
  for (const point of grid(c1000)) {
    kept++
    if (!within(point, c1050)) assert.fail(`${point.map(Math.round)} of c. 1000 is not made ground at c. 1050`)
  }
  assert.ok(kept > 10000, `${kept} points`)
  let added = 0
  for (const point of grid(polygonsOf(archipelago.churchDiscs))) {
    added++
    if (!within(point, c1100)) assert.fail(`${point.map(Math.round)} of c. 1050 is not made ground at c. 1100`)
  }
  // Before the terrain partition gives overlapping areas to higher-priority features.
  assert.ok(added * 25 > 14000 && added * 25 < 16000, `${added * 25} m²`)
})

test('c. 1050 keeps the Luprio and Murano salt pans and draws no San Nicolò shore, salt pans of 1106 or Brenta', () => {
  const zones = new Set(earlyLandscape('c1050', 'working').features.map(({ properties }) => properties.zone))
  for (const zone of ['rivoalto-salt-pans', 'murano-salt-pans', 'san-marco-campanile-ground', 'priuli-manfrin-bank']) assert.ok(zones.has(zone), zone)
  for (const zone of ['san-nicolo-shore', 'castello-salt-pans', 'brenta-sant-ilario']) assert.ok(!zones.has(zone), zone)
})

// The other editions' outputs are pinned by the generators' reproducibility and earlier-edition hash tests.
test('c. 1050 writes its terrain to files of its own', () => {
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1050.json').editions), ['c1050'])
  for (const file of ['geometry.json', 'geometry-c1100.json', 'geometry-c1120.json', 'geometry-c1160.json']) {
    assert.ok(!Object.hasOwn(read('early-lagoon/' + file).editions, 'c1050'), file)
  }
})
