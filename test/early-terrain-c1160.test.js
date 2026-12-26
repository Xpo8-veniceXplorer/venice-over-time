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

test('c. 1160 has the water of the same fit at the year 1160, its working level between c. 1120 and c. 1200', () => {
  const levels = seaLevels.editions.c1160
  assert.equal(levels.year, 1160)
  for (const water of ['low', 'working', 'high']) assert.equal(earlySeaLevels.c1160[water], levels[water])
  assert.ok(seaLevels.editions.c1120.working <= levels.working && levels.working <= seaLevels.editions.c1200.working)
  assert.ok(earlySeaLevels.c1160.sourceIds.every(id => earlyLandscapeSources[id]))
})

test('the 58 discs of c. 1160 are the packet’s selectedIds, 80 m round each locator, the 48 of c. 1120 and 10 new', () => {
  assert.equal(rule.selectBy, 'selectedIds')
  assert.equal(rule.selectedIds.length, 58)
  assert.equal(rule.newAtC1160.length, 10)
  const older = before.builtGround.c1120.parts.find(({ id }) => id === 'church-discs').selectedIds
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
  // About 6.6 ha more before the terrain partition assigns the overlapping ground.
  assert.ok(area(after) - area(before) > 5e4, `${area(before)} → ${area(after)}`)
})

test('the Brenta enters the lagoon at Sant’Ilario at c. 1160, after the diversion of the 1140s, and not at c. 1120', () => {
  const zones = era => new Set(earlyLandscape(era, 'working').features.map(({ properties }) => properties.zone))
  assert.ok(zones('c1160').has('brenta-sant-ilario'))
  assert.ok(!zones('c1120').has('brenta-sant-ilario'))
  assert.ok(zones('c1160').has('castello-salt-pans') && !zones('c1160').has('rivoalto-salt-pans'))
})

// The terrain and settlement outputs of the editions before c. 1160, which it must leave byte for byte.
const pinned = {
  'early-lagoon/geometry.json': '6a1063ce4989762af965d647c53b82d3badad0eef254471057529e206d8374dc',
  'early-lagoon/geometry-c1100.json': '5d9401622f24986488ad1bb1a27412db9b80de45939d7c0a852f9f137c59a19b',
  'early-lagoon/geometry-c1120.json': '775f6e46434985ba8cbea11858ebd6f13708179f1662b9c5d3d11bf4cf9264fc',
  'early-lagoon/rivoalto-archipelago-c1000.json': '7826554cb5da9fa56e43d5e9c90662c17282361c3476546eae8c34ba7d6b9ec9',
  'early-lagoon/rivoalto-archipelago-c1100.json': '86ded0aef35542674393b3924c6787cf38c239a3e6c801b1fd86c8f98e61c9cc',
  'early-lagoon/rivoalto-archipelago-c1120.json': 'e01480044ae081d1e894e8bb31b8b0b2cffed4c520d65a6052496dc07a4d2f20',
  'early-lagoon/waterway-banks.json': '459cb442b4f992db9a083385b687abace23cea8b95cadd24e6d4529d54d7aa03',
  'early-settlement-c700.geojson': 'ebc0d8d7f4b45d9b05c03e74ae5ac94a5bcf6a9a78c2065eb8adcd88a1e6eb19',
  'early-settlement-c840.geojson': 'd1633aaf052ed1a0951dd0544185b546cae9f2b01a07414db6aaf9b43cef8796',
  'early-settlement-c1000.geojson': 'd5e3b48eb63d7c34b3c1cb3f9db542a7aec89da0190fa03d6431a7d491f490e3',
  'early-settlement-c1100.geojson': '6735a64649982bf8b6779320fee5002ceff6289dd8d68f7057bf22aba80b5d1b',
  'early-settlement-c1120.geojson': '7df0b0b4dee18b826ef74d18098d31cbc7ef9857ed35bea2f02aed3562e57a6b',
}

test('adding c. 1160 leaves the earlier terrain and settlement outputs byte for byte, and writes c. 1160 to files of its own', () => {
  for (const [path, hash] of Object.entries(pinned)) assert.equal(createHash('sha256').update(text(path)).digest('hex'), hash, path)
  assert.deepEqual(Object.keys(read('early-lagoon/geometry-c1160.json').editions), ['c1160'])
  for (const file of ['geometry.json', 'geometry-c1100.json', 'geometry-c1120.json']) assert.ok(!Object.hasOwn(read('early-lagoon/' + file).editions, 'c1160'), file)
})
