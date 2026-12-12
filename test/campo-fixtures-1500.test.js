// The wellheads and flagstaff of 1500 (research/data/period-city/campo-fixtures-1500.json): the readings, the grades,
// the ground they stand on in the baked 1500 tiles, and the meshes and card the map shows.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Scene } from 'three'
import labels from '../research/data/woodcut-labels.json' with { type: 'json' }
import fixturesC1600 from '../research/data/period-city/campo-fixtures-c1600.json' with { type: 'json' }
import {
  campoFixtureEvidence, campoFixtureForms, campoFixtureHolds1500, campoFixtures1500, campoFixtureSources, campoFixturesFor,
  campoFixturesLater,
} from '../src/campo-fixture-evidence.js'
import { attachCampoFixtures, mastGeometry, pedestalGeometry, wellheadGeometry } from '../src/campo-fixtures-1500.js'
import { editionSlot, evidenceEditionIds } from '../src/evidence-editions.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')

const bilingual = value => typeof value?.en === 'string' && value.en.length > 10 && typeof value?.it === 'string' && value.it.length > 10
const metres = ([ax, ay], [bx, by]) => Math.hypot((ax - bx) * 78100, (ay - by) * 111200)
const edition = evidenceEditionIds.indexOf('1500')

test('every wellhead and flagstaff tracing on the woodcut is drawn or held exactly once', () => {
  const traced = labels.labels.filter(({ type }) => type === 'wellhead' || type === 'flagstaff').map(({ vpc }) => vpc)
  assert.equal(traced.length, 23)
  const recorded = [...campoFixtures1500.flatMap(({ vpc, alsoVpc }) => alsoVpc ? [vpc, alsoVpc] : [vpc]),
    ...campoFixtureHolds1500.map(({ vpc }) => vpc)]
  assert.deepEqual([...recorded].sort(), [...traced].sort())
  assert.equal(campoFixtures1500.filter(({ kind }) => kind === 'wellhead').length, 15)
  assert.equal(campoFixtures1500.filter(({ kind }) => kind === 'flagstaff').length, 1)
  const ids = [...campoFixtures1500, ...campoFixtureHolds1500].map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length, 'ids are unique')
})

test('every drawn fixture records its reading and resolves six graded attributes with registered sources', () => {
  for (const fixture of campoFixtures1500) {
    const name = fixture.id
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, name)
    assert.ok(bilingual(fixture.name) && bilingual(fixture.reading), name)
    assert.ok(fixture.pixel[0] > 0 && fixture.pixel[0] < 3400 && fixture.pixel[1] > 0 && fixture.pixel[1] < 1637, `${name}: a proof pixel`)
    assert.ok(['high', 'medium'].includes(fixture.confidence), name)
    // A present-day wellhead is cited by its OpenStreetMap node; the other placements have none.
    assert.equal(fixture.placement === 'osm-well', Number.isInteger(fixture.osm), name)
    if (fixture.kind === 'flagstaff') assert.equal(fixture.placement, 'pedestal-centre', name)
    const { grades, sourceIds } = campoFixtureEvidence(fixture)
    assert.deepEqual(Object.keys(grades), ['position', 'footprint', 'height', 'roof', 'appearance', 'date'], name)
    for (const [attribute, { grade, reason }] of Object.entries(grades)) {
      assert.ok([...'ABC', ...attribute === 'roof' ? ['N'] : []].includes(grade), `${name} ${attribute}: ${grade}`)
      assert.ok(bilingual(reason), `${name} ${attribute}: reasoning`)
    }
    // The black-and-white woodcut depicts presence in 1500, never the material or a measurement.
    assert.equal(grades.date.grade, 'B', name)
    assert.ok(['position', 'footprint', 'height', 'appearance'].every(attribute => grades[attribute].grade === 'C'), name)
    assert.ok(sourceIds.length && sourceIds.every(id => Object.hasOwn(campoFixtureSources, id)), name)
  }
  for (const hold of campoFixtureHolds1500) {
    assert.ok(['not-confirmed', 'not-a-wellhead', 'no-present-position'].includes(hold.reason), hold.id)
    assert.ok(bilingual(hold.name) && bilingual(hold.note), hold.id)
    assert.equal(hold.pixelSource, 'vpc', hold.id)
  }
})

test('no two drawn fixtures overlap', () => {
  // The widest footprint is a wellhead's step. Two squares that far apart across their diagonal cannot overlap.
  const reach = campoFixtureForms.wellhead.step[0] * Math.SQRT2
  for (const [i, a] of campoFixtures1500.entries()) {
    for (const b of campoFixtures1500.slice(i + 1)) {
      assert.ok(metres(a.coordinate, b.coordinate) > reach, `${a.id} and ${b.id}`)
    }
  }
})

/** The wall footprints of an edition's baked z16 tiles around a point, as rings of longitude and latitude. */
function walls1500([lng, lat], slot = edition) {
  const n = 2 ** 16
  const x = Math.floor((lng + 180) / 360 * n)
  const y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)
  const polygons = []
  for (const tx of [x - 1, x, x + 1]) {
    for (const ty of [y - 1, y, y + 1]) {
      let bytes
      try {
        bytes = readFileSync(new URL(`../public/city/tiles/16/${tx}/${ty}.pbf`, import.meta.url))
      } catch {
        continue
      }
      // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
      const layer = new VectorTile(new Pbf(Uint8Array.from(bytes))).layers.buildings
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const feature = layer.feature(i)
        const { tier, first, last } = feature.properties
        if (tier !== 'wall' || first > slot || last < slot) continue
        const geometry = feature.toGeoJSON(tx, ty, 16).geometry
        polygons.push(...(geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates))
      }
    }
  }
  return polygons
}

const inRing = ([px, py], ring) => {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > py) !== (by > py) && px < ax + (bx - ax) * (py - ay) / (by - ay)) inside = !inside
  }
  return inside
}

test('each fixture and its footprint stand on open ground in the baked 1500 city', () => {
  for (const fixture of campoFixtures1500) {
    const width = fixture.kind === 'wellhead' ? campoFixtureForms.wellhead.step[0] : campoFixtureForms.flagstaff.pedestal[0]
    const [lng, lat] = fixture.coordinate
    const half = width / 2
    const points = [[0, 0], [-half, -half], [-half, half], [half, -half], [half, half]]
      .map(([east, north]) => [lng + east / 78100, lat + north / 111200])
    const polygons = walls1500(fixture.coordinate)
    assert.ok(polygons.length > 20, `${fixture.id}: the 1500 tiles around it hold walls`)
    for (const point of points) {
      const wall = polygons.find(([outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole)))
      assert.equal(wall, undefined, `${fixture.id}: ${point} lies inside a 1500 wall`)
    }
  }
})

test('the geometry matches the recorded dimensions', () => {
  const box = geometry => (geometry.computeBoundingBox(), geometry.boundingBox)
  const well = box(wellheadGeometry())
  assert.ok(Math.abs(well.max.z - campoFixtureForms.wellhead.step[1] - campoFixtureForms.wellhead.vera[1]) < 1e-6)
  assert.ok(Math.abs(well.min.z) < 1e-6)
  assert.ok(Math.abs(well.max.x - campoFixtureForms.wellhead.step[0] / 2) < 1e-6)
  assert.ok(Math.abs(box(pedestalGeometry()).max.z - campoFixtureForms.flagstaff.pedestal[1]) < 1e-6)
  const mast = box(mastGeometry())
  assert.ok(Math.abs(mast.max.z - campoFixtureForms.flagstaff.mast[1]) < 1e-6)
  assert.ok(Math.abs(mast.min.z - campoFixtureForms.flagstaff.pedestal[1]) < 1e-6)
})

test('only the 1500 scene gets the meshes, one instance per fixture on the ground, and removing them clears the scene', () => {
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  // c. 1600 keeps them too (test/c1600-edition.test.js), and c. 1729 to c. 1886 keep the wellheads (below).
  for (const eraId of evidenceEditionIds.filter(id => !['1500', 'c1600', ...Object.keys(campoFixturesLater)].includes(id))) {
    const scene = new Scene()
    const remove = attachCampoFixtures(scene, eraId, origin, scale)
    assert.equal(scene.children.length, 0, eraId)
    remove()
  }
  const scene = new Scene()
  const remove = attachCampoFixtures(scene, '1500', origin, scale)
  assert.deepEqual(scene.children.map(mesh => [mesh.name, mesh.count]),
    [['campo-fixtures/wellhead', 15], ['campo-fixtures/pedestal', 1], ['campo-fixtures/mast', 1]])
  const [wells] = scene.children
  assert.deepEqual(wells.userData.campoFixtures.map(({ id }) => id),
    campoFixtures1500.filter(({ kind }) => kind === 'wellhead').map(({ id }) => id))
  wells.updateMatrixWorld()
  const matrix = new wells.matrix.constructor()
  wells.getMatrixAt(0, matrix)
  const anchor = maplibregl.MercatorCoordinate.fromLngLat(campoFixtures1500[0].coordinate)
  // The instance matrices are single precision: within a millimetre.
  assert.ok(Math.abs(matrix.elements[12] - (anchor.x - origin.x) / scale) < 1e-3)
  assert.ok(Math.abs(matrix.elements[13] - (origin.y - anchor.y) / scale) < 1e-3)
  assert.equal(matrix.elements[14], 0)
  remove()
  assert.equal(scene.children.length, 0)
})

test('the record card shows the reading, six grades and the sources in both languages', () => {
  const fixture = campoFixtures1500.find(({ kind }) => kind === 'flagstaff')
  for (const locale of ['en', 'it']) {
    const card = featureCard('1500', 'campo-fixture', locale, { id: 'campo-fixture', campoFixture: campoFixtureEvidence(fixture) })
    assert.match(card, /data-campo-fixture-record/)
    assert.ok(card.includes(fixture.name[locale].replace(/’/g, '&#39;').split('&#39;')[0]))
    assert.equal(card.match(/<dt>/g).length, 6)
    assert.equal(card.match(/<li><a href=/g).length, campoFixtureEvidence(fixture).sourceIds.length)
  }
})

test('c. 1729 to c. 1886 keep each wellhead of c. 1600 that stands on their open ground, and hold the rest with a reason', () => {
  const wells = fixturesC1600.standing.filter(id => campoFixtures1500.find(fixture => fixture.id === id).kind === 'wellhead')
  assert.deepEqual(Object.keys(campoFixturesLater).sort(), ['1846', 'c1729', 'c1863', 'c1886'])
  for (const [eraId, { standing, held, date }] of Object.entries(campoFixturesLater)) {
    assert.deepEqual([...standing, ...held.map(({ id }) => id)].sort(), [...wells].sort(), eraId)
    for (const hold of held) assert.ok(bilingual(hold.reason), `${eraId} ${hold.id}`)
    assert.equal(date.grade, 'C', eraId)
    assert.ok(bilingual(date.reason), eraId)
    assert.deepEqual(campoFixturesFor(eraId).map(({ id }) => id), campoFixtures1500.map(({ id }) => id).filter(id => standing.includes(id)))
    for (const fixture of campoFixturesFor(eraId)) {
      const [lng, lat] = fixture.coordinate
      const half = campoFixtureForms.wellhead.step[0] / 2
      const polygons = walls1500(fixture.coordinate, editionSlot(eraId))
      for (const point of [[0, 0], [-half, -half], [-half, half], [half, -half], [half, half]]
        .map(([east, north]) => [lng + east / 78100, lat + north / 111200])) {
        const wall = polygons.find(([outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole)))
        assert.equal(wall, undefined, `${eraId} ${fixture.id}: ${point} lies inside a wall`)
      }
      const { grades } = campoFixtureEvidence(fixture, eraId)
      assert.deepEqual(grades.date, date, `${eraId} ${fixture.id}`)
      assert.deepEqual(grades.position, campoFixtureEvidence(fixture).grades.position)
    }
    // Every edition after c. 1886 draws none.
    for (const later of ['1913', '1997', 'today']) assert.deepEqual(campoFixturesFor(later), [])
  }
})

test('a later edition draws only its wellheads, and their card cites the date’s sources', () => {
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const scene = new Scene()
  const remove = attachCampoFixtures(scene, 'c1886', origin, scale)
  assert.deepEqual(scene.children.map(mesh => [mesh.name, mesh.count]), [['campo-fixtures/wellhead', 14]])
  const [record] = scene.children[0].userData.campoFixtures
  assert.ok(record.sourceIds.includes('aqueduct-1884'))
  for (const locale of ['en', 'it']) {
    const card = featureCard('c1886', 'campo-fixture', locale, { id: 'campo-fixture', campoFixture: record })
    assert.equal(card.match(/<li><a href=/g).length, record.sourceIds.length)
    assert.ok(card.includes('veneziatoday.it'))
  }
  remove()
  assert.equal(scene.children.length, 0)
})
