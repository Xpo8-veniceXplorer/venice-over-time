import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { arsenaleLocal, arsenaleMeshIds, arsenalePlans, earlyArsenaleLandmarks } from '../src/early-arsenale.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { landmarkNearView } from '../src/engraving.js'
import { arsenaleGate } from '../src/scene-location.js'
import { appearanceFieldsFor, appearanceFor } from '../src/period-materials.js'
import { churchReadings, defaultChurchReading } from '../src/state.js'

const site = 'medieval-arsenale'
const medieval = ['c1200', 'c1346']
const romanFoot = 0.2968
const arsenale = eraId => earlySiteFeatures(eraId).features.filter(({ properties }) => properties.site === site)
const feature = (eraId, id) => arsenale(eraId).find(({ properties }) => properties.id === id)
const centre = ({ west, south, east, north }) => [(west + east) / 2, (south + north) / 2]

// Built vertices inside a plan rectangle that reach the given height.
function reaches(group, { west, south, east, north }, height) {
  return group.children.some(({ geometry }) => {
    const position = geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
      if (x >= west - 0.01 && x <= east + 0.01 && y >= south - 0.01 && y <= north + 0.01 && z >= height - 0.01) return true
    }
    return false
  })
}

// Distinct ridge lines among the highest vertices, measured along the given local axis.
// The sign of the other axis keeps the two slip rows on either side of the old basin apart.
function ridgeCount(group, axis) {
  const tops = group.children.flatMap(({ geometry }) => {
    const position = geometry.getAttribute('position')
    return Array.from({ length: position.count }, (_, i) => [position.getX(i), position.getY(i), position.getZ(i)])
  })
  const height = Math.max(...tops.map(([, , z]) => z))
  return new Set(tops.filter(([, , z]) => z > height - 0.01)
    .map(point => `${Math.sign(point[1 - axis])}:${Math.round(point[axis] * 10)}`)).size
}

function inside(ring, [x, y]) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [ring[i], ring[j]]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result
  }
  return result
}

const landmark = (eraId, id) => earlyArsenaleLandmarks(arsenale(eraId)).find(item => item.id === id)

function meshNames(eraId, features) {
  return earlySceneLandmarks(eraId, features, defaultChurchReading).map(({ id, build }) => {
    const group = build(false)
    return [id, group.name, group.children.length]
  })
}

test('both medieval editions show the corner towers and the towered water gate as meshes', () => {
  for (const eraId of medieval) {
    const features = earlySiteFeatures(eraId).features
    const meshes = meshNames(eraId, features)
    for (const [id, towers, height] of [
      ['medieval-arsenale-corner-towers', 4, 13.2],
      ['medieval-arsenale-water-gate', 2, 15.2],
      ['medieval-arsenale-walls', 5, 8.2],
      ['medieval-arsenale-old-sheds', eraId === 'c1200' ? 2 : 3, 6.4],
    ]) {
      const { geometry, properties } = feature(eraId, id)
      assert.equal(properties.kind, 'building', id)
      assert.equal(properties.height, height, id)
      assert.equal(arsenalePlans(geometry).length, towers, id)
      const mesh = meshes.find(([meshId]) => meshId === id)
      assert.ok(mesh && mesh[2] > 0, `${eraId} ${id}`)
    }
    // The pair flanks the channel into the old basin, about 16 m apart.
    const [west, east] = arsenalePlans(feature(eraId, 'medieval-arsenale-water-gate').geometry).map(centre)
    assert.ok(Math.abs(east[0] - west[0] - 16) < 0.2 && Math.abs(east[1] - west[1]) < 0.2)
    // Each tower is built to its full height at its own position.
    for (const id of ['medieval-arsenale-corner-towers', 'medieval-arsenale-water-gate']) {
      const { geometry, properties } = feature(eraId, id)
      const group = landmark(eraId, id).build(false)
      for (const plan of arsenalePlans(geometry)) assert.ok(reaches(group, plan, properties.height), `${eraId} ${id}`)
    }
  }
  const laterOnly = ['medieval-arsenale-gorne-wall', 'medieval-arsenale-north-wall', 'medieval-arsenale-new-yards']
  const later = new Set(meshNames('c1346', earlySiteFeatures('c1346').features).map(([id]) => id))
  assert.ok(laterOnly.every(id => later.has(id)))
  const earlier = new Set(meshNames('c1200', earlySiteFeatures('c1200').features).map(([id]) => id))
  assert.ok(laterOnly.every(id => !earlier.has(id)))
  assert.equal(arsenalePlans(feature('c1346', 'medieval-arsenale-north-wall').geometry).length, 2)
})

test('the corner towers keep Dorigo’s 480 by 600 Roman feet in both editions', () => {
  for (const eraId of medieval) {
    const corners = arsenalePlans(feature(eraId, 'medieval-arsenale-corner-towers').geometry).map(centre)
    const xs = corners.map(([x]) => x)
    const ys = corners.map(([, y]) => y)
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 480 * romanFoot) < 0.2, eraId)
    assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 600 * romanFoot) < 0.2, eraId)
  }
  // In c. 1346 the 1329 Gorne wall takes the place of the old west side.
  const gorne = arsenalePlans(feature('c1346', 'medieval-arsenale-gorne-wall').geometry)[0]
  const westTowers = arsenalePlans(feature('c1346', 'medieval-arsenale-corner-towers').geometry).map(centre)
    .filter(([x]) => x < 0)
  assert.ok(westTowers.every(([x]) => Math.abs(x - centre(gorne)[0]) < 0.2))
  const walls = arsenalePlans(feature('c1346', 'medieval-arsenale-walls').geometry)
  assert.ok(walls.every(plan => plan.west > gorne.east || plan.north - plan.south < 2))
})

test('the Porta Magna appears in no edition before 1500', () => {
  for (const eraId of earlyEditionIds) {
    assert.deepEqual(landmarkDefinitions(eraId), [], eraId)
    for (const reading of churchReadings) {
      const features = earlySiteFeatures(eraId, reading).features
      assert.ok(features.every(({ properties }) => !/Porta Magna/i.test(properties.label.en + properties.label.it)), eraId)
      for (const [id, name] of meshNames(eraId, features)) {
        assert.notEqual(id, 'arsenale', eraId)
        assert.doesNotMatch(name, /Porta Magna/i, `${eraId} ${id}`)
      }
    }
  }
  for (const eraId of medieval) {
    const phase = earlyLandmarksForEra(eraId).find(({ siteId }) => siteId === 'arsenale')
    assert.equal(phase.state, 'present')
    assert.match(phase.note.en, /Porta Magna|land portal/)
    assert.match(phase.note.en, /about 1460/)
    assert.match(phase.note.it, /1460 circa/)
  }
  const gate = landmarkDefinitions('1500').find(({ id }) => id === 'arsenale')
  assert.match(gate.build(false).name, /Porta Magna/)
})

test('no Arsenale attribute is graded D in either medieval edition', () => {
  for (const eraId of medieval) {
    const features = arsenale(eraId)
    assert.ok(features.length >= (eraId === 'c1200' ? 7 : 9), eraId)
    for (const { properties } of features) {
      const { id, grades, height } = properties
      for (const [attribute, grade] of Object.entries(grades)) {
        assert.ok(['A', 'B', 'C'].includes(grade) || (attribute === 'roof' && height === 0 && grade === 'N'),
          `${eraId} ${id} ${attribute} ${grade}`)
      }
      for (const locale of ['en', 'it']) {
        const card = earlyFeatureCard(id, eraId, defaultChurchReading, locale)
        assert.doesNotMatch(card, /<dd>D<\/dd>/, `${eraId} ${id} ${locale}`)
      }
    }
    // The meshes replace the flat extrusions.
    const volume = earlyStyle(eraId).layers.find(layer => layer.id === 'early-site-volume')
    for (const id of arsenaleMeshIds) {
      assert.ok(!featureFilter(volume.filter).filter({ zoom: 17 }, { type: 3, properties: { id, height: 8, base: 0 } }), id)
    }
  }
})

test('close views keep the far Isolotto slips and north wall, and distant slip roofs keep their posts', () => {
  // A close view over the east end of the Isolotto lies far from the gate anchor.
  const view = /** @type {[number, number, number, number]} */ ([12.3536, 45.4348, 12.3560, 45.4362])
  assert.ok(!landmarkNearView({ coordinate: arsenaleGate }, view))
  for (const id of ['medieval-arsenale-new-yards', 'medieval-arsenale-north-wall']) {
    assert.ok(landmarkNearView(landmark('c1346', id), view), id)
  }
  assert.ok(!landmarkNearView(landmark('c1346', 'medieval-arsenale-water-gate'), view))
  for (const eraId of medieval) {
    for (const overview of [false, true]) {
      const group = landmark(eraId, 'medieval-arsenale-old-sheds').build(overview)
      const lowest = Math.min(...group.children.map(({ geometry }) => {
        geometry.computeBoundingBox()
        return geometry.boundingBox.min.z
      }))
      assert.ok(Math.abs(lowest) < 1e-6, `${eraId} overview ${overview}`)
    }
  }
})

test('the Isolotto row ends at the surviving slip and takes its surveyed eaves', () => {
  const survey = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/ctrn-venice.json.gz', import.meta.url))).toString())
  const slip = survey.features.find(({ id }) => id === '2859209')
  const corners = slip.geometry.coordinates.flat(2).map(arsenaleLocal)
  const [row] = arsenalePlans(feature('c1346', 'medieval-arsenale-new-yards').geometry)
  for (const [x, y] of corners) assert.ok(x > row.east - 20 && x < row.east + 0.5 && y > row.south - 0.5 && y < row.north + 0.5, `${x} ${y}`)
  const eaves = Math.round(slip.properties.altezza * 10) / 10
  assert.equal(feature('c1346', 'medieval-arsenale-new-yards').properties.height, eaves)
  assert.equal(feature('c1346', 'medieval-arsenale-old-sheds').properties.height, eaves)
})

test('each Arsenale mesh has its own sourced material and colour record', () => {
  const expected = {
    c1200: { 'medieval-arsenale-walls': ['altinella-brick', 'altinella-brick'], 'medieval-arsenale-corner-towers': ['altinella-brick', 'altinella-brick'],
      'medieval-arsenale-water-gate': ['altinella-brick', 'altinella-brick'], 'medieval-arsenale-old-sheds': ['timber', 'timber'] },
    c1346: { 'medieval-arsenale-walls': ['altinella-brick', 'altinella-brick'], 'medieval-arsenale-gorne-wall': ['gothic-brick', 'gothic-brick'],
      'medieval-arsenale-north-wall': ['gothic-brick', 'gothic-brick'],
      'medieval-arsenale-corner-towers': ['altinella-brick', 'altinella-brick'], 'medieval-arsenale-water-gate': ['altinella-brick', 'altinella-brick'],
      'medieval-arsenale-old-sheds': ['timber', 'timber'], 'medieval-arsenale-new-yards': ['gothic-brick', 'clay-roof-tile'] },
  }
  for (const [eraId, records] of Object.entries(expected)) {
    assert.deepEqual(Object.keys(records).sort(), arsenaleMeshIds.filter(id => feature(eraId, id)).sort())
    for (const [id, [wall, roof]] of Object.entries(records)) {
      assert.deepEqual(appearanceFieldsFor(eraId, id), ['wall', 'roof', 'colour'], id)
      const appearance = appearanceFor(eraId, id)
      assert.deepEqual([appearance.wall.value, appearance.roof.value], [wall, roof], `${eraId} ${id}`)
      for (const field of ['wall', 'roof', 'colour']) {
        assert.equal(appearance[field].grade, 'C', `${eraId} ${id} ${field}`)
        assert.ok(appearance[field].note.en && appearance[field].note.it, `${eraId} ${id} ${field}`)
      }
    }
  }
})

test('the slip rows build their counted bays and every Isolotto slip opens onto the new basin', () => {
  const sheds = eraId => landmark(eraId, 'medieval-arsenale-old-sheds').build(false)
  assert.equal(ridgeCount(sheds('c1200'), 1), 24)
  assert.equal(ridgeCount(sheds('c1346'), 1), 22)
  const isolotto = landmark('c1346', 'medieval-arsenale-new-yards').build(false)
  assert.equal(ridgeCount(isolotto, 0), 18)
  const [row] = arsenalePlans(feature('c1346', 'medieval-arsenale-new-yards').geometry)
  const basin = feature('c1346', 'medieval-arsenale-nuovo').geometry.coordinates[0].map(arsenaleLocal)
  const bay = (row.east - row.west) / 18
  for (let i = 0; i < 18; i++) {
    for (const offset of [0.25, 0.5, 0.75]) {
      assert.ok(inside(basin, [row.west + (i + offset) * bay, row.south - 2]), `bay ${i + 1}`)
    }
  }
})
