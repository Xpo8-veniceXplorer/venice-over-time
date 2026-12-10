// Bell towers on the 1500 woodcut: the readings of the VPC towers (research/data/period-city/bell-tower-readings-1500.json)
// and the carried rule of the tower rule (research/data/period-city/bell-towers.json), checked on the baked tiles.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import towers from '../research/data/period-city/bell-towers.json' with { type: 'json' }
import readings from '../research/data/period-city/bell-tower-readings-1500.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const root = new URL('../public/city/tiles/16/', import.meta.url)
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
const grades = wall => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => wall[a + '_grade']).join('')
const note = wall => evidence.records[wall.evidence_id].note
const carried = Object.entries(towers.outlines).filter(([, row]) => row.carried)
const eventById = Object.fromEntries((Array.isArray(events.events) ? events.events : Object.values(events.events)).map(e => [e.id, e]))

test('a tower outline carried back to 1500 has a positive woodcut reading and stands there as itself', () => {
  const in1500 = carried.filter(([, row]) => row.carried.includes('1500'))
  assert.deepEqual(in1500.map(([id]) => id).sort(), [
    'osm-1388025222-2cfa74b0165dd266', 'osm-1625090162-dab9100e2c3cfa51', 'osm-8194664252-4d567bdc86541b55'])
  for (const [id, row] of in1500) {
    const reading = readings.readings.find(r => r.outline === id)
    assert.deepEqual([reading?.tower, reading?.in1500, reading?.identification], [true, 'added', 'confirmed'], id)
    const [wall, ...rest] = drawn(id, 0)
    assert.deepEqual(rest, [], id)
    assert.equal(wall.height_source, 'period-city-persisted', id)
    // A woodcut tower is drawn flat at its eaves: no house roof and no cap.
    assert.deepEqual([wall.gable_across_rise, wall.taper_rise, wall.roof_grade], [0, undefined, 'D'], id)
    for (const locale of ['en', 'it']) {
      assert.ok(note(wall)[locale].includes(row.editions['1500'].note[locale]), `${id} ${locale}`)
      assert.match(note(wall)[locale], /bell-tower-readings-1500\.json/, `${id} ${locale}`)
    }
  }
  assert.deepEqual(drawn('osm-1625090162-dab9100e2c3cfa51', 0).map(w => [w.height, grades(w)]), [[45.33, 'CCCDCC']])
  assert.deepEqual(drawn('osm-8194664252-4d567bdc86541b55', 0).map(w => [w.height, grades(w)]), [[31.96, 'CDDDCC']])
  assert.deepEqual(drawn('osm-1388025222-2cfa74b0165dd266', 0).map(w => [w.height, grades(w)]), [[40, 'CCDDCC']])
})

test('a tower whose construction is dated after 1500 stays out of 1500 even where the woodcut shows a tower there', () => {
  // San Giovanni Grisostomo: the woodcut shows the old tower, which the Senate pulled down in 1531; the present one is 1590's.
  const grisostomo = towers.outlines['osm-1629510362-14bba8ce62308626']
  assert.ok(eventById[grisostomo.event].effect.before.includes(0))
  assert.equal(grisostomo.carried, undefined)
  assert.deepEqual(drawn('osm-1629510362-14bba8ce62308626', 0), [])
  assert.equal(drawn('osm-1629510362-14bba8ce62308626', 1).length, 1)
  // No outline is carried back before a dated construction of its own.
  for (const [id, row] of carried) {
    if (!row.event) continue
    for (const era of row.carried) assert.ok(!eventById[row.event].effect.before.includes(eras.indexOf(era)), `${id} ${era}`)
  }
  // Every held outline stays out of 1500: rebuilt later, unidentified or under the 1500 lagoon band.
  const held = towers.holds.towers.filter(row => row.outline)
  assert.deepEqual(held.map(row => row.reason).sort(), ['identity', 'later', 'later', 'later', 'water'])
  for (const row of held) assert.deepEqual(drawn(row.outline, 0), [], row.outline)
})

test('c. 1729 carries the same towers back on Levi’s dates, with the Madonna dell’Orto cupola that 1500 lacks', () => {
  const in1729 = carried.filter(([, row]) => row.carried.includes('c1729')).map(([id]) => id).sort()
  assert.deepEqual(in1729, ['osm-1388025222-2cfa74b0165dd266', 'osm-1625090162-dab9100e2c3cfa51',
    'osm-8159542892-625d829f779bb33b', 'osm-8194664252-4d567bdc86541b55'])
  for (const id of in1729) {
    const [wall] = drawn(id, 1)
    assert.match(note(wall).en, /Levi \(1890, pp?\. [\d–]+\) dat/, id)
  }
  assert.deepEqual(drawn('osm-8159542892-625d829f779bb33b', 0), [])
  assert.deepEqual(drawn('osm-8159542892-625d829f779bb33b', 1).map(w => [w.height, grades(w)]), [[53.92, 'CCCDCC']])
  // San Pietro’s upper part names the shaft beside it once the shaft is drawn.
  for (const edition of [0, 1]) {
    assert.match(note(drawn('osm-8149363962-cec2b5c6b68a35b6', edition)[0]).en, /osm-1388025222-2cfa74b0165dd266, draws the tower’s shaft/)
  }
})

test('the readings and the holds agree, and every reading is bilingual', () => {
  const held = new Set(towers.holds.towers.map(row => row.vpc))
  assert.equal(held.size, towers.holds.towers.length)
  for (const reading of readings.readings) {
    assert.equal(held.has(reading.vpc), reading.in1500 === 'held', reading.vpcName)
    assert.ok(reading.note.en && reading.note.it && reading.name.en && reading.name.it, reading.vpcName)
    assert.ok(Number.isInteger(reading.pixel[0]) && reading.pixel[0] >= 0 && reading.pixel[0] <= readings.proof[0], reading.vpcName)
    assert.ok(Number.isInteger(reading.pixel[1]) && reading.pixel[1] >= 0 && reading.pixel[1] <= readings.proof[1], reading.vpcName)
    if (reading.outline.startsWith('osm-')) assert.ok(towers.outlines[reading.outline], reading.outline)
  }
  for (const row of towers.holds.towers) {
    assert.ok(towers.holds.reasons[row.reason], row.vpc)
    assert.ok(readings.readings.some(r => r.vpc === row.vpc && r.tower === true), row.vpc)
  }
  const count = key => readings.readings.filter(r => r.in1500 === key).length
  assert.deepEqual([readings.readings.length + readings.outside.length, count('added'), count('held')],
    [readings.counts.traced, readings.counts.added, readings.counts.held])
})
