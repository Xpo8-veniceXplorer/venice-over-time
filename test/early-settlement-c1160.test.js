import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { toLocal } from '../src/early-settlement-placement.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const packet = JSON.parse(read('research/data/early-1160.json'))
const { data } = editionInputs('c1160')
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
    assert.equal(now.households, old.households, old.setting)
    // The hamlets of c. 1120 are placed in their own pass, before the churches new at c. 1160: their free disc ground
    // moves only as far as the nuclei of c. 1100 lay out afresh (settlement-1160.md, departures).
    if (old.disc_ground_ha !== undefined) assert.ok(Math.abs(now.disc_ground_ha - old.disc_ground_ha) <= 0.2, old.setting)
  }
})

test('the hamlets of the churches new at c. 1160 take 14 households per ha on the land of their disc that no c. 1120 disc covers', () => {
  const older = rule.selectedIds.filter(id => !rule.newAtC1160.includes(id)).map(id => toLocal(rows.get(id).locator.coordinate))
  const fresh = groups.filter(({ setting }) => !groupsOf(before).some(old => old.setting === setting))
  assert.deepEqual(fresh.map(({ setting }) => setting).toSorted(), rule.newAtC1160.filter(id => id !== 'santa-ternita').toSorted())
  for (const hamlet of fresh) {
    assert.ok(Math.abs(hamlet.households_target - hamlet.disc_ground_ha * 14) < 1, hamlet.setting)
    assert.deepEqual(hamlet.households_range, [Math.round(hamlet.disc_ground_ha * 8), Math.round(hamlet.disc_ground_ha * 20)], hamlet.setting)
    const church = toLocal(rows.get(hamlet.setting).locator.coordinate)
    for (const building of buildings.filter(({ properties }) => properties.setting === hamlet.setting)) {
      const middle = centroid(building)
      assert.ok(distance(middle, church) <= 80, building.properties.id)
      assert.ok(older.every(centre => distance(middle, centre) > 80), `${building.properties.id} on a c. 1120 disc`)
    }
  }
  // Santa Ternita’s disc lies in the model’s Olivolo channel: no hamlet.
  assert.equal(group('santa-ternita'), undefined)
  assert.ok(output.summary.rivoaltoHouseholds.placed > before.summary.rivoaltoHouseholds.placed)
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
