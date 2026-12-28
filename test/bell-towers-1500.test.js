// Bell towers on the 1500 woodcut: the readings of the VPC towers (research/data/period-city/bell-tower-readings-1500.json)
// and the carried rule of the tower rule (research/data/period-city/bell-towers.json), checked on the baked tiles.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import roofIndex from '../public/roofscape/index.json' with { type: 'json' }
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import towers from '../research/data/period-city/bell-towers.json' with { type: 'json' }
import readings from '../research/data/period-city/bell-tower-readings-1500.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const root = new URL('../public/city/tiles/16/', import.meta.url)
const features = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i)).filter(f => f.properties.tier === 'wall')
}))
const walls = features.map(f => f.properties)
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
// The rings of each tile piece of a wall in an edition: one for a solid footprint, more where it keeps a hole.
const rings = (id, edition) => features.filter(f => f.properties.building_id === id && f.properties.first <= edition &&
  edition <= f.properties.last).map(f => f.loadGeometry().length)
// The highest roof triangle of an edition that covers a point, in metres (scripts/roofscape-build.py).
function roofTop([lon, lat], edition) {
  const { origin: anchor, quantization } = roofIndex
  const origin = maplibregl.MercatorCoordinate.fromLngLat(anchor)
  const point = maplibregl.MercatorCoordinate.fromLngLat([lon, lat])
  const scale = origin.meterInMercatorCoordinateUnits()
  const [x, y] = [(point.x - origin.x) / scale, (origin.y - point.y) / scale]
  let top = -Infinity
  for (const [key, cx, cy] of roofIndex.chunks) {
    const batches = JSON.parse(gunzipSync(readFileSync(new URL(`../public/roofscape/${key}.json.gz`, import.meta.url))))
    for (const [first, last, , positions] of batches) {
      if (first > edition || edition > last) continue
      for (let i = 0; i < positions.length; i += 9) {
        const [ax, ay, az, bx, by, , qx, qy] = positions.slice(i, i + 9).map(value => value / quantization)
        const [px, py] = [x - cx, y - cy]
        const side = (ux, uy, vx, vy) => (vx - ux) * (py - uy) - (vy - uy) * (px - ux)
        const [s1, s2, s3] = [side(ax, ay, bx, by), side(bx, by, qx, qy), side(qx, qy, ax, ay)]
        if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) top = Math.max(top, az)
      }
    }
  }
  return top
}
const grades = wall => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => wall[a + '_grade']).join('')
const note = wall => evidence.records[wall.evidence_id].note
const carried = Object.entries(towers.outlines).filter(([, row]) => row.carried)
// The reference that the bake registers for a tower's Levi page (scripts/period_city/bake.py, levi_page).
const leviPage = row => 'levi-1890-' + row.leviUrl.split('/page/')[1].split('/')[0]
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
    // Its date cites the woodcut and Levi’s page besides the 1808 register (review round 1, S2).
    assert.deepEqual(evidence.records[wall.evidence_id].sources.date, ['1500', 'cadastre-1808', leviPage(row)], id)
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

test('c. 1729 carries the same towers back on Levi’s dates, with the Madonna dell’Orto upper volume that 1500 lacks', () => {
  const in1729 = carried.filter(([, row]) => row.carried.includes('c1729') && !row.editions.c1729.dated).map(([id]) => id).sort()
  assert.deepEqual(in1729, ['osm-1388025222-2cfa74b0165dd266', 'osm-1625090162-dab9100e2c3cfa51',
    'osm-8159542892-625d829f779bb33b', 'osm-8194664252-4d567bdc86541b55'])
  for (const id of in1729) {
    const [wall] = drawn(id, 1)
    assert.match(note(wall).en, /Levi \(1890, pp?\. [\d–]+\) dat/, id)
    assert.deepEqual(evidence.records[wall.evidence_id].sources.date, ['cadastre-1808', leviPage(towers.outlines[id])], id)
  }
  assert.deepEqual(drawn('osm-8159542892-625d829f779bb33b', 0), [])
  assert.deepEqual(drawn('osm-8159542892-625d829f779bb33b', 1).map(w => [w.height, grades(w)]), [[53.92, 'CCCDCC']])
  // San Pietro’s upper part names the shaft beside it once the shaft is drawn.
  for (const edition of [0, 1]) {
    assert.match(note(drawn('osm-8149363962-cec2b5c6b68a35b6', edition)[0]).en, /osm-1388025222-2cfa74b0165dd266, draws the tower’s shaft/)
  }
})

test('a shaft drawn without its upper part stands whole, with its flat top over the centre (review round 1, S1)', () => {
  // The Madonna dell’Orto shaft in 1500, before its upper part, and San Geremia’s shaft in 1500. The centre is a point
  // of the upper part’s outline, which OpenStreetMap cuts out of the shaft.
  for (const [shaft, centre, open, heights] of [
    ['osm-1625090162-dab9100e2c3cfa51', [12.332475, 45.446678], [0], [45.33]],
    ['osm-1388432942-13e83a38078f3014', [12.325539, 45.442901], [0], [45.39]],
  ]) {
    open.forEach((edition, i) => {
      assert.deepEqual(rings(shaft, edition), [1], `${shaft} ${eras[edition]}`)
      // The flat roof covers the filled outline just above the eaves; with the hole open nothing covers the centre.
      const top = roofTop(centre, edition)
      assert.ok(top >= heights[i] && top < heights[i] + 1, `${shaft} ${eras[edition]} ${top}`)
    })
    // Once the upper part is drawn the shaft keeps the hole, which the upper part fills.
    assert.ok(rings(shaft, 2).some(count => count > 1), shaft)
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

test('c. 1729 carries San Trovaso, San Vidal and the top of San Geremia back on Carlevarijs’s views of 1703', () => {
  const viewed = carried.filter(([, row]) => row.editions?.c1729?.dated)
  assert.deepEqual(viewed.map(([id, row]) => [row.name.en, ...row.carried, ...drawn(id, 1).map(w => [w.height, w.taper_rise, grades(w)])]).sort(), [
    ['San Geremia', 'c1729', [46, 2, 'CCCCCC']],
    ['San Trovaso', 'c1729', [34, undefined, 'CCDDCC']],
    ['San Vidal', 'c1729', [24, 8, 'CCCCCC']],
  ])
  for (const [id, row] of viewed) {
    assert.deepEqual(drawn(id, 0), [], id)
    // San Trovaso’s tower was rebuilt in 1690, and c. 1600 shows San Vidal’s site in its state of 1500, so only San Geremia
    // stands there.
    assert.equal(drawn(id, 0.5).length, row.name.en === 'San Geremia' ? 1 : 0, id)
    const [wall] = drawn(id, 1)
    for (const locale of ['en', 'it']) assert.ok(note(wall)[locale].includes(row.editions.c1729.note[locale]), `${id} ${locale}`)
    assert.ok(row.editions.c1729.dated.every(ref => evidence.records[wall.evidence_id].sources.date.includes(ref)), id)
  }
})
