import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { arsenaleMeshIds, arsenalePlans } from '../src/early-arsenale.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { churchReadings, defaultChurchReading } from '../src/state.js'

const site = 'medieval-arsenale'
const medieval = ['c1200', 'c1346']
const romanFoot = 0.2968
const arsenale = eraId => earlySiteFeatures(eraId).features.filter(({ properties }) => properties.site === site)
const feature = (eraId, id) => arsenale(eraId).find(({ properties }) => properties.id === id)
const centre = ({ west, south, east, north }) => [(west + east) / 2, (south + north) / 2]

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
      ['medieval-arsenale-walls', eraId === 'c1200' ? 5 : 7, 8.2],
      ['medieval-arsenale-old-sheds', eraId === 'c1200' ? 2 : 3, 6],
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
  }
  const later = new Set(meshNames('c1346', earlySiteFeatures('c1346').features).map(([id]) => id))
  assert.ok(later.has('medieval-arsenale-gorne-wall') && later.has('medieval-arsenale-new-yards'))
  const earlier = new Set(meshNames('c1200', earlySiteFeatures('c1200').features).map(([id]) => id))
  assert.ok(!earlier.has('medieval-arsenale-gorne-wall') && !earlier.has('medieval-arsenale-new-yards'))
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
    // Mesh review colours use the appearance record for material and colour.
    for (const id of arsenaleMeshIds.filter(id => features.some(({ properties }) => properties.id === id))) {
      const { wall, roof, colour } = appearanceFor(eraId, id)
      assert.deepEqual([wall.grade, roof.grade, colour.grade], ['C', 'C', 'C'], id)
    }
    // The meshes replace the flat extrusions.
    const volume = earlyStyle(eraId).layers.find(layer => layer.id === 'early-site-volume')
    for (const id of arsenaleMeshIds) {
      assert.ok(!featureFilter(volume.filter).filter({ zoom: 17 }, { type: 3, properties: { id, height: 8, base: 0 } }), id)
    }
  }
})
