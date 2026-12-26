import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const packet = JSON.parse(read('research/data/early-1050.json'))
const { data, terrain } = editionInputs('c1050')
const E = data.parameters.c1050
const output = JSON.parse(read(outputPath('c1050')))
const before = JSON.parse(read(outputPath('c1000')))
const groupsOf = collection => collection.features.filter(({ properties }) => properties.kind === 'block-group').map(({ properties }) => properties)
const groups = groupsOf(output)
const group = id => groups.find(({ setting }) => setting === id)
const buildings = output.features.filter(({ properties }) => properties.kind === 'roof-unit')
const houses = buildings.filter(({ properties }) => ['house', 'elite'].includes(properties.building))
const centroid = feature => {
  const ring = feature.geometry.coordinates[0].slice(0, -1).map(toLocal)
  return [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length)
}
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const sites = new Map(earlySiteFeatures('c1050').features.map(feature => [feature.properties.id, feature]))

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

test('c. 1050 builds on c. 1000 from files of its own and keeps the shortfall at Ca’ Foscari separate from the target', () => {
  assert.equal(JSON.parse(read('research/data/early-settlement-1050.json')).inherits, 'c1000')
  assert.equal(output.method, 'research/notes/early/settlement-1050.md')
  assert.deepEqual(Object.keys(output.inputs).slice(0, 2), ['research/data/early-settlement.json', 'research/data/early-settlement-1050.json'])
  const { rivoaltoHouseholds } = output.summary
  assert.deepEqual([rivoaltoHouseholds.placed, rivoaltoHouseholds.target, rivoaltoHouseholds.workingValue],
    [1777, 1789, packet.houses.settlement.parameters.c1050.archipelagoHouseholds.value])
  const bank = group('ca-foscari')
  assert.equal(rivoaltoHouseholds.target - rivoaltoHouseholds.placed, bank.households_target - bank.households)
  assert.deepEqual([bank.households, bank.households_target, bank.density_per_ha], [33, 45, 24.3])
})

test('every nucleus of c. 1000 keeps its households but Rialto Nova, which loses the market ground of 1051, and San Stin is new', () => {
  const old = new Map(groupsOf(before).map(properties => [properties.setting, properties]))
  assert.deepEqual(packet.houses.settlement.inherits.nuclei.ids.toSorted(), [...old.keys()].filter(id => id !== 'priuli-manfrin').toSorted())
  for (const [setting, was] of old) {
    if (setting === 'rialto-nova') continue
    assert.equal(group(setting).households_target, was.households_target, setting)
    assert.equal(group(setting).households, was.households, setting)
  }
  assert.deepEqual([group('rialto-nova').households, group('rialto-nova').extent_target_ha], [63, 2.52])
  assert.deepEqual([group('san-stin').households, group('san-stin').households_range], [6, [4, 8]])
})

test('7.5% of the houses have an upper floor and 3% are masonry domus maiores in reused Roman brick, one the Badoer house', () => {
  const twoLevel = houses.filter(({ properties }) => properties.building === 'elite')
  const masonry = houses.filter(({ properties }) => !['wattle-and-daub', 'timber'].includes(properties.wall))
  const share = list => list.length / houses.length * 100
  assert.ok(share(twoLevel) >= 5 && share(twoLevel) <= 10, `${twoLevel.length} of ${houses.length}`)
  assert.ok(share(masonry) >= 2 && share(masonry) <= 5, `${masonry.length} of ${houses.length}`)
  for (const { properties } of masonry) {
    assert.deepEqual([properties.building, properties.wall, properties.storeys, properties.width, properties.length, properties.roof],
      ['elite', 'reused-roman-brick', 2, 8, 15, 'shingle'], properties.id)
  }
  assert.ok(buildings.every(({ properties }) => ['reed-thatch', 'shingle'].includes(properties.roof)))
  const stin = houses.filter(({ properties }) => properties.setting === 'san-stin')
  assert.equal(stin.length, 6)
  assert.deepEqual(stin.filter(house => masonry.includes(house)).map(({ properties }) => properties.building), ['elite'])
  assert.deepEqual(buildings.filter(({ properties }) => properties.fixed).map(({ properties }) => [properties.id, properties.fixed]),
    [['c1050-san-stin-elite-001', 'badoer-house-1038']])
})

test('the Badoer house’s card and review view take the deed’s appearance and date, and its modelled form stays D', async () => {
  const { prepareEarlyBlocks } = await import('../src/early-block-groups.js')
  const { earlyBlockCard } = await import('../src/early-reader.js')
  const { editions } = await import('../src/catalog.js')
  const { attributeName } = await import('../src/review-common.js')
  const { parts } = prepareEarlyBlocks(output)
  const grade = (id, attribute) => parts.find(({ properties }) => properties.id === id).properties[attribute + '_grade']
  const expected = { appearance: 'C', date: 'B', footprint: 'D', height: 'D', roof: 'D' }
  for (const [attribute, value] of Object.entries(expected)) {
    assert.equal(grade('c1050-san-stin-elite-001', attribute), value, attribute)
  }
  // The hamlet's other houses keep the nucleus's grades.
  assert.deepEqual(['appearance', 'date'].map(attribute => grade('c1050-san-stin-house-001', attribute)), ['D', 'C'])
  for (const [locale, deed] of [['en', /24 April 1038[\s\S]*arch[\s\S]*vault[\s\S]*heated room[\s\S]*boathouse \(cavanna\)/],
    ['it', /24 aprile 1038[\s\S]*arco[\s\S]*volta[\s\S]*stanza riscaldata[\s\S]*cavana per le barche \(cavanna\)/]]) {
    const card = earlyBlockCard('c1050-san-stin-elite-001', editions(locale).find(({ id }) => id === 'c1050'), locale)
    const row = attribute => card.split(`<dt>${attributeName(attribute, locale)}</dt>`)[1].split('</dd>')[0]
    for (const [attribute, value] of Object.entries(expected)) assert.match(row(attribute), new RegExp(`<b>${value}</b>`), `${locale} ${attribute}`)
    assert.match(row('appearance'), deed, locale)
    assert.match(row('date'), /1038/, locale)
    assert.match(card, /Archivio Veneto VI/, locale)
  }
})

test('the Gradenigo front of 1051 stands on the canal bank as at c. 1100, and no house stands on the market ground or the forum', () => {
  const stalls = buildings.filter(({ properties }) => properties.setting === 'gradenigo-canal-front')
  assert.equal(stalls.length, 10)
  for (const { properties } of stalls) {
    assert.deepEqual([properties.building, properties.storeys, properties.width, properties.wall, properties.roof, properties.pitch],
      ['stall', 2, 2.6, 'timber', 'shingle', 40], properties.id)
  }
  // The same ten stalls as at c. 1100, on the same bank.
  const front = collection => collection.features.filter(({ properties }) => properties.setting === 'gradenigo-canal-front' && properties.kind === 'roof-unit')
    .map(({ geometry }) => JSON.stringify(geometry))
  assert.deepEqual(front(output), front(JSON.parse(read(outputPath('c1100')))))
  assert.ok(!buildings.some(({ properties }) => properties.building === 'stall' && properties.setting !== 'gradenigo-canal-front'))
  const block = indexOf([sites.get('rialto-market-block').geometry])
  const forum = indexOf([{ type: 'Polygon', coordinates: [E.neverZones.find(({ id }) => id === 'rialto-forum').polygon] }])
  for (const feature of output.features.filter(({ geometry, properties }) => geometry.type === 'Polygon' && properties.kind !== 'boat')) {
    if (feature.properties.setting === 'gradenigo-canal-front') continue
    assert.ok(!meetsAny(ringOf(feature), block), feature.properties.id)
    assert.ok(!meetsAny(ringOf(feature), forum), feature.properties.id)
  }
})

test('nothing stands in a zone without houses that holds at c. 1050 or on the later land, no building on water or marsh, and none joins Rialto to San Marco', () => {
  const { file, key } = E.neverBefore1000
  const discs = JSON.parse(read(file))[key].map(([id, centre, radius]) => ({ id, centre: toLocal(centre), radius }))
  assert.deepEqual(discs.map(({ id }) => id), packet.builtGround.c1050.neverZones.hold)
  // The shared zones less the Frari–San Tomà ponds, which lapse at c. 1050.
  const zones = indexOf([...data.parameters.neverZones.filter(({ id }) => !E.lapsedZones.ids.includes(id)), ...E.neverZones]
    .map(({ polygon }) => ({ type: 'Polygon', coordinates: [polygon] })))
  assert.deepEqual(E.lapsedZones.ids, ['frari-san-toma-ponds'])
  const later = indexOf(JSON.parse(read(E.laterLand.file)).zones.filter(({ kind }) => kind === 'later-land').map(({ geometry }) => geometry))
  const wet = indexOf(terrain.editions.c1050.features.filter(({ classes }) => classes[1] !== 'land').map(({ geometry }) => geometry))
  for (const feature of buildings) {
    if (meetsAny(ringOf(feature), zones) || meetsAny(ringOf(feature), later) || meetsAny(ringOf(feature), wet)) assert.fail(feature.properties.id)
  }
  // Every landing, plot, boat and ship too keeps its middle off the later land and out of the discs.
  for (const feature of output.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
    const middle = centroid(feature)
    for (const { id, centre, radius } of discs) assert.ok(distance(middle, centre) > radius, `${feature.properties.id} in ${id}`)
    if (meetsAny([...Array(5)].map(() => middle), later)) assert.fail(`${feature.properties.id} on the later land`)
  }
  // Buildings joined in a chain, none more than 25 m from the next, centre to centre.
  const centres = buildings.map(feature => ({ setting: feature.properties.setting, point: centroid(feature) }))
  const parent = centres.map((_, i) => i)
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]))
  const cells = new Map()
  for (const [i, { point: [x, y] }] of centres.entries()) {
    const at = `${Math.floor(x / 25)},${Math.floor(y / 25)}`
    cells.set(at, [...(cells.get(at) ?? []), i])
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
  for (const part of parts(['rialto-rise', 'gradenigo-canal-front', 'rialto-nova'])) assert.ok(!sanMarco.has(part))
})
