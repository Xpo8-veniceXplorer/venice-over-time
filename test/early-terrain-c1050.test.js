import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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

test('the 19 discs of c. 1050 are the packet’s churches, 60 m round the centre of each one’s c. 1100 disc', () => {
  assert.equal(rule.radiusM, 60)
  assert.equal(rule.churches.length, 19)
  const c1100 = new Map(read('early-lagoon/rivoalto-archipelago-c1100.json').method.discs.map(([id, centre]) => [id, centre]))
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
  // About 1.2 ha (early-landscape.js, terrain1050Notes).
  assert.ok(added * 25 > 8000 && added * 25 < 16000, `${added * 25} m²`)
})

test('c. 1050 keeps the Luprio and Murano salt pans and draws no San Nicolò shore, salt pans of 1106 or Brenta', () => {
  const zones = new Set(earlyLandscape('c1050', 'working').features.map(({ properties }) => properties.zone))
  for (const zone of ['rivoalto-salt-pans', 'murano-salt-pans', 'san-marco-campanile-ground', 'priuli-manfrin-bank']) assert.ok(zones.has(zone), zone)
  for (const zone of ['san-nicolo-shore', 'castello-salt-pans', 'brenta-sant-ilario']) assert.ok(!zones.has(zone), zone)
})

// The terrain and settlement outputs of the other editions, which adding c. 1050 must leave byte for byte.
const pinned = {
  'early-lagoon/geometry.json': 'ed8c462ddce5b53a8b2b80e3f3ecb4031d8c92a909efa35012bad84c5df89991',
  'early-lagoon/geometry-c1100.json': '1a9779d457c07ba21e20c9e1d7cacca07f33c56d5d7e2aa8c7182bdc1932531b',
  'early-lagoon/geometry-c1120.json': '33c00625cbe7a289192a885ef5df9b167736dc027cadb3d84021297caaf30b61',
  'early-lagoon/geometry-c1160.json': 'ff20c893c36cdb48043d4d8bc0aea12fc3524248e4a6fef66323297f290ebebb',
  'early-lagoon/rivoalto-archipelago-c1000.json': '7826554cb5da9fa56e43d5e9c90662c17282361c3476546eae8c34ba7d6b9ec9',
  'early-lagoon/rivoalto-archipelago-c1100.json': 'e3095f39365a3f7d9e42b948f5d1ab017311a375afff1cacbd47ba5a6362024e',
  'early-lagoon/rivoalto-archipelago-c1120.json': '46711120d1c1efa62e86168cdcb86f991404261438add5f658ccb3f6f3b3f4a8',
  'early-lagoon/rivoalto-archipelago-c1160.json': '157869da64d0833482549e0a10f44a6bf4e4d276343e45f8c1396c2c0104c64f',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c700.geojson': 'b1b32bd8abef3cfa2228ecee8624a47c646996e2ce4dadcc3f2a48288e848824',
  'early-settlement-c840.geojson': '9194f700c3bc31c06e49cc8b7581fab9b4b70d0c5232efad428d55446239ebe4',
  'early-settlement-c1000.geojson': '6853a68ddff1268e9e2e58955eb7152a1e72eb7ad44704c891cd8fe88f3b9a5a',
  'early-settlement-c1100.geojson': 'bb8b4c5794300b95986c5e2411c4f2627aed2b3a4b5f809e51fa55da437b9890',
  'early-settlement-c1120.geojson': 'a80f15d7b33eeddde1dfd55d24668dff64a44ace41b7e5f25b40e7447392b258',
  'early-settlement-c1160.geojson': '099d7446bb8ecf0e55478e2949a2b493e234a73d28d90c6d0feff12aa6ef3a3d',
}

test('adding c. 1050 leaves the other terrain and settlement outputs byte for byte, and writes c. 1050 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1050.json').editions), ['c1050'])
  for (const file of ['geometry.json', 'geometry-c1100.json', 'geometry-c1120.json', 'geometry-c1160.json']) {
    assert.ok(!Object.hasOwn(read('early-lagoon/' + file).editions, 'c1050'), file)
  }
})
