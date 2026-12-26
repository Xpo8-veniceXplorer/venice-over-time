import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { editions } from '../src/catalog.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const packet = JSON.parse(read('research/data/early-1160.json'))
const { data, terrain } = editionInputs('c1160')
const E = data.parameters.c1160
const output = JSON.parse(read(outputPath('c1160')))
const before = JSON.parse(read(outputPath('c1120')))
const groupsOf = collection => collection.features.filter(({ properties }) => properties.kind === 'block-group').map(({ properties }) => properties)
const groups = groupsOf(output)
const group = id => groups.find(({ setting }) => setting === id)
const buildings = output.features.filter(({ properties }) => properties.kind === 'roof-unit')
const centroid = feature => {
  const ring = feature.geometry.coordinates[0].slice(0, -1).map(toLocal)
  return [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length)
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const rule = packet.builtGround.c1160.parts.find(({ id }) => id === 'church-discs')
const rows = new Map(packet.parishes.map(row => [row.id, row]))
// San Daniele’s disc is one of c. 1120’s. Its hamlet is new after the grant of 1138.
const newHamlets = [...rule.newAtC1160, 'san-daniele']

test('c. 1160 builds on c. 1120 from files of its own', () => {
  assert.equal(JSON.parse(read('research/data/early-settlement-1160.json')).inherits, 'c1120')
  assert.equal(output.method, 'research/notes/early/settlement-1160.md')
  assert.deepEqual(Object.keys(output.inputs).slice(0, 4), ['research/data/early-settlement.json', 'research/data/early-settlement-1100.json',
    'research/data/early-settlement-1120.json', 'research/data/early-settlement-1160.json'])
  assert.equal(output.summary.rivoaltoHouseholds.workingValue, output.summary.rivoaltoHouseholds.target)
})

test('every nucleus and hamlet of c. 1120 keeps its households at c. 1160, the hamlets placed before the new churches take theirs', () => {
  for (const old of groupsOf(before)) {
    const now = group(old.setting)
    assert.ok(now, old.setting)
    assert.equal(now.households_target, old.households_target, old.setting)
    // Murano San Salvatore draws 2 of its 3: Murano keeps off the Donato channel drawn at c. 1160, and the ground it holds
    // instead takes half the hamlet's (settlement-1160.md, departures).
    assert.equal(now.households, old.households - (old.setting === 'murano-san-salvatore' ? 1 : 0), old.setting)
    // The hamlets of c. 1120 are placed in their own pass, before the churches new at c. 1160: their free disc ground
    // moves only as far as the nuclei of c. 1100 lay out afresh (settlement-1160.md, departures).
    if (old.disc_ground_ha !== undefined) assert.ok(Math.abs(now.disc_ground_ha - old.disc_ground_ha) <= 0.3, old.setting)
  }
})

test('the hamlets new at c. 1160 take 14 households per ha on the land of their disc that no other church’s c. 1120 disc covers', () => {
  const older = rule.selectedIds.filter(id => !rule.newAtC1160.includes(id)).map(id => ({ id, centre: toLocal(rows.get(id).locator.coordinate) }))
  const fresh = groups.filter(({ setting }) => !groupsOf(before).some(old => old.setting === setting))
  assert.deepEqual(fresh.map(({ setting }) => setting).toSorted(), newHamlets.toSorted())
  for (const hamlet of fresh) {
    assert.ok(Math.abs(hamlet.households_target - hamlet.disc_ground_ha * 14) < 1, hamlet.setting)
    assert.deepEqual(hamlet.households_range, [Math.round(hamlet.disc_ground_ha * 8), Math.round(hamlet.disc_ground_ha * 20)], hamlet.setting)
    const church = toLocal(rows.get(hamlet.setting).locator.coordinate)
    for (const building of buildings.filter(({ properties }) => properties.setting === hamlet.setting)) {
      const middle = centroid(building)
      assert.ok(distance(middle, church) <= 80, building.properties.id)
      assert.ok(older.every(({ id, centre }) => id === hamlet.setting || distance(middle, centre) > 80), `${building.properties.id} on another church’s c. 1120 disc`)
    }
  }
  assert.ok(group('santa-ternita')?.households > 0, 'houses at Santa Ternita')
  assert.ok(output.summary.rivoaltoHouseholds.placed > before.summary.rivoaltoHouseholds.placed)
})

test('the c. 1160 shortfall is confined to San Daniele and San Salvatore di Murano', () => {
  const short = groups.filter(group => group.households < group.households_target)
  assert.deepEqual(short.map(group => [group.setting, group.households, group.households_target]), [
    ['murano-san-salvatore', 2, 3],
    ['san-daniele', 1, 5],
  ])
  const { households, rivoaltoHouseholds } = output.summary
  assert.equal(households.target - households.placed, 5)
  assert.equal(rivoaltoHouseholds.target - rivoaltoHouseholds.placed, 4)
})

test('the reader distinguishes available ground from the extent of the houses drawn around the new churches', () => {
  prepareEarlyBlocks(output)
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1160')
    const area = value => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
    for (const id of newHamlets) {
      const g = group(id)
      const card = earlyBlockCard(g.id, era, locale)
      const available = locale === 'en' ? 'ha available within 80 m' : 'ha disponibili entro 80 m'
      const occupied = locale === 'en' ? 'ha of firm ground' : 'ha di terreno solido'
      assert.ok(card.includes(`${area(g.disc_ground_ha)} ${available}`), id)
      assert.ok(card.includes((locale === 'en' ? 'estimate of ' : 'stima di ') + g.households_target), id)
      assert.ok(card.includes(`${area(g.extent_ha)} ${occupied}`), id)
      assert.doesNotMatch(card, /disc_ground_ha/)
    }
  }
})

test('7% of the households are masonry by the packet, drawn in the first row on the bank where there is one, and no tile', () => {
  assert.deepEqual([E.masonry.sharePct.value, ...E.masonry.sharePct.range], [7, 5, 10])
  const houses = buildings.filter(({ properties }) => ['house', 'elite'].includes(properties.building))
  const masonry = houses.filter(({ properties }) => properties.wall !== 'wattle-and-daub')
  assert.ok(masonry.length / houses.length >= 0.05 && masonry.length / houses.length <= 0.1, `${masonry.length} of ${houses.length}`)
  const firstRow = new Set(buildings.filter(({ properties }) => properties.row === 1).map(({ properties }) => properties.setting))
  for (const { properties } of masonry) if (firstRow.has(properties.setting)) assert.equal(properties.row, 1, properties.id)
  assert.ok(buildings.every(({ properties }) => ['reed-thatch', 'shingle'].includes(properties.roof)))
  assert.match(output.profiles.murano.reasoning.appearance.en, /Murano is the exception/)
})

test('the market keeps its rows and the Gradenigo front of c. 1120, and nothing stands on the later land', () => {
  const stalls = collection => collection.features.filter(({ properties }) => properties.building === 'stall').map(({ geometry }) => JSON.stringify(geometry))
  assert.deepEqual(stalls(output), stalls(before))
  assert.equal(output.profiles['gradenigo-canal-front'].grades.colour, 'C')
  assert.equal(output.profiles['rialto-market'].grades.colour, 'C')
  const zones = JSON.parse(read(E.laterLand.file)).zones.filter(({ kind }) => kind === 'later-land')
  const inRing = ([x, y], ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i], [x2, y2] = ring[j]
      if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
    }
    return inside
  }
  const rings = zones.flatMap(({ geometry }) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(([outer]) => outer.map(toLocal)))
  for (const feature of output.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
    const middle = centroid(feature)
    assert.ok(!rings.some(ring => inRing(middle, ring)), feature.properties.id)
  }
})

// Plain geometry in local metres, independent of the placement code.
/** A footprint in local metres, its corners pulled 1 cm inside, so that a side lying on a cell's edge does not count. */
const ringOf = feature => {
  const ring = feature.geometry.coordinates[0].map(toLocal)
  const middle = centroid(feature)
  return ring.map(point => {
    const length = distance(point, middle)
    return point.map((value, axis) => value + (middle[axis] - value) / length * 0.01)
  })
}
const inRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}
const crosses = ([a, b], [c, d]) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}
const edgesOf = ring => ring.slice(1).map((point, i) => [ring[i], point])
const cellsOf = (points, size) => {
  const [x0, x1, y0, y1] = [0, 0, 1, 1].map((axis, i) => Math[i % 2 ? 'max' : 'min'](...points.map(point => point[axis])))
  const keys = []
  for (let x = Math.floor(x0 / size); x <= Math.floor(x1 / size); x++) for (let y = Math.floor(y0 / size); y <= Math.floor(y1 / size); y++) keys.push(`${x},${y}`)
  return keys
}
/** Each polygon of some geometries with its box and its sides filed by 10 m cell and by 10 m row, so that a footprint
 * meets only the sides near it and a ray east from a point only the sides of its row. */
const indexOf = geometries => geometries.flatMap(geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
  .map(rings => {
    const local = rings.map(ring => ring.map(toLocal))
    const cells = new Map()
    const rows = new Map()
    for (const edge of local.flatMap(edgesOf)) {
      for (const key of cellsOf(edge, 10)) cells.set(key, [...(cells.get(key) ?? []), edge])
      for (let row = Math.floor(Math.min(edge[0][1], edge[1][1]) / 10); row <= Math.floor(Math.max(edge[0][1], edge[1][1]) / 10); row++) {
        rows.set(row, [...(rows.get(row) ?? []), edge])
      }
    }
    const [outer] = local
    const box = [0, 1].flatMap(axis => [Math.min(...outer.map(point => point[axis])), Math.max(...outer.map(point => point[axis]))])
    return { box, cells, rows }
  })
/** Whether a footprint shares ground with any of the polygons: two sides crossing, a corner of the polygon inside the
 * footprint, or, when neither, the footprint's middle inside the polygon, by the sides a ray east of it crosses. */
const meetsAny = (ring, polygons) => {
  const keys = cellsOf(ring, 10)
  const [x, y] = [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
  return polygons.some(({ box: [x0, x1, y0, y1], cells, rows }) => {
    if (ring.every(([px]) => px < x0) || ring.every(([px]) => px > x1) || ring.every(([, py]) => py < y0) || ring.every(([, py]) => py > y1)) return false
    const near = [...new Set(keys.flatMap(key => cells.get(key) ?? []))]
    if (near.some(edge => edgesOf(ring).some(side => crosses(side, edge)) || inRing(edge[0], ring))) return true
    return (rows.get(Math.floor(y / 10)) ?? [])
      .filter(([[ax, ay], [bx, by]]) => (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax).length % 2 === 1
  })
}

test('no chain of buildings each within 25 m of the next joins Rialto to San Marco', () => {
  const centres = buildings.map(feature => ({ setting: feature.properties.setting, point: centroid(feature) }))
  const parent = centres.map((_, i) => i)
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]))
  const cells = new Map()
  for (const [i, { point: [x, y] }] of centres.entries()) {
    const key = `${Math.floor(x / 25)},${Math.floor(y / 25)}`
    cells.set(key, [...(cells.get(key) ?? []), i])
  }
  for (const [i, { point: [x, y] }] of centres.entries()) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const j of cells.get(`${Math.floor(x / 25) + dx},${Math.floor(y / 25) + dy}`) ?? []) {
        if (distance(centres[j].point, [x, y]) <= 25) parent[find(i)] = find(j)
      }
    }
  }
  const parts = settings => new Set(centres.flatMap(({ setting }, i) => settings.includes(setting) ? [find(i)] : []))
  const sanMarco = parts(['civitas-strip', 'san-zulian'])
  for (const part of parts(['rialto-rise', 'rialto-market', 'gradenigo-canal-front', 'rialto-nova'])) assert.ok(!sanMarco.has(part))
})

test('no house, shed or plot stands in the Donato channel, and every house and shed stands wholly on firm ground', () => {
  const channel = earlySiteFeatures('c1160').features.find(({ properties }) => properties.id === 'medieval-murano-donato-channel')
  assert.ok(channel, 'the channel is drawn at c. 1160')
  const water = indexOf([channel.geometry])
  for (const feature of output.features.filter(({ geometry, properties }) => geometry.type === 'Polygon' && !['boat', 'landing'].includes(properties.kind))) {
    assert.ok(!meetsAny(ringOf(feature), water), feature.properties.id)
  }
  // The ground that is not land at the working level: channels, flats and marsh, slivers among them.
  const wet = indexOf(terrain.editions.c1160.features.filter(({ classes }) => classes[1] !== 'land').map(({ geometry }) => geometry))
  for (const feature of buildings) assert.ok(!meetsAny(ringOf(feature), wet), feature.properties.id)
  // The Donato ground is drawn dry at every water level, and so are the houses wholly on it.
  const ground = indexOf([earlySiteFeatures('c1160').features.find(({ properties }) => properties.id === 'medieval-murano-donato-ground').geometry])
  const outside = indexOf([{ type: 'Polygon', coordinates: [[[12.3, 45.4], [12.4, 45.4], [12.4, 45.5], [12.3, 45.5], [12.3, 45.4]],
    earlySiteFeatures('c1160').features.find(({ properties }) => properties.id === 'medieval-murano-donato-ground').geometry.coordinates[0]] }])
  const onGround = buildings.filter(feature => meetsAny(ringOf(feature), ground) && !meetsAny(ringOf(feature), outside))
  assert.ok(onGround.length >= 10, `${onGround.length} on the ground`)
  for (const feature of onGround) assert.ok(!feature.properties.marsh_at_high, feature.properties.id)
})
