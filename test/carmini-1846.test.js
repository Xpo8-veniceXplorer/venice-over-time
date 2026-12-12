import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setTimeout } from 'node:timers/promises'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Box3, Matrix4, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { carminiDrawId, carminiEdition, carminiLandmark, carminiPlaceId, carminiTowerId } from '../src/carmini-1846.js'
import { coverageFor, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import { editions, places } from '../src/catalog.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { installSceneDoubles } from './support/scene-entry.js'
import draws from '../public/reviews/building-draws.json' with { type: 'json' }
import roofIndex from '../public/roofscape/index.json' with { type: 'json' }
import { editionSlot } from '../src/evidence-editions.js'

const { MercatorCoordinate } = maplibregl
const churchWallId = 'osm-1388414470-b4e983193cce910a'
const tiles = [[12, 2188, 1466], [13, 4376, 2932], [14, 8752, 5865], [15, 17505, 11731], [16, 35011, 23463]]
const editionIndex = editionSlot(carminiEdition)
const towerParts = /^osm-81804013[12]2-/
// The tagged pyramidal cap of the tower's roof mesh in c. 1863.
const CAP_VERTICES = 24

function tileFeatures([z, x, y]) {
  const bytes = readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url))
  const { buildings } = new VectorTile(new Pbf(bytes)).layers
  return Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
}

const active = (feature, index) => feature.properties.first <= index && index <= feature.properties.last

test('all five vector zooms and the pitched roofs retire only the 1846 tower stock', () => {
  for (const tile of tiles) {
    const features = tileFeatures(tile)
    const parts = features.filter(({ properties }) => towerParts.test(properties.building_id))
    assert.ok(parts.some(({ properties }) => properties.building_id === carminiDrawId))
    assert.ok(parts.every(part => !active(part, editionIndex)))
    // The cap rebuilt after the 1756 lightning strike belongs only to the later tower.
    const earlier = parts.filter(part => active(part, 1)).map(part => part.properties)
    assert.deepEqual(earlier.map(part => part.tier), ['wall'])
    assert.equal(earlier[0].roof_grade, 'D')
    const later = parts.filter(part => active(part, 3)).map(part => part.properties.tier)
    assert.deepEqual(later.filter(tier => tier !== 'spire-overview'), ['wall'])
    assert.ok(later.includes('spire-overview'))
    for (const index of [6, 7]) {
      assert.deepEqual(parts.filter(part => active(part, index)).map(part => part.properties.tier), ['wall', 'roof'])
    }
    const church = features.filter(feature => active(feature, editionIndex) && feature.properties.building_id === churchWallId)
    assert.ok(church.some(part => part.properties.tier === 'wall'))
    assert.ok(church.some(part => part.properties.tier === 'roof'))
  }

  const { origin: anchor, quantization } = roofIndex
  const origin = MercatorCoordinate.fromLngLat(anchor)
  const tower = MercatorCoordinate.fromLngLat(carminiLandmark.coordinate)
  const scale = origin.meterInMercatorCoordinateUnits()
  const [x, y] = [(tower.x - origin.x) / scale + 1080, (origin.y - tower.y) / scale + 540]
  const batches = JSON.parse(gunzipSync(readFileSync(new URL('../public/roofscape/-1080_-540.json.gz', import.meta.url))))
  const isTowerVertex = (px, py, z) => Math.hypot(px - x, py - y) < 5 && z >= 38
  for (const index of [1, editionIndex, 3, 6, 7]) {
    const { positions, ridges } = roofscapeBuffers(batches, index, quantization)
    const towerVertices = values => values.filter((px, i) => i % 3 === 0 && isTowerVertex(px, values[i + 1], values[i + 2])).length
    const modern = index >= 6
    assert.equal(towerVertices(positions), modern ? 90 : index === editionIndex ? 0 : CAP_VERTICES)
    if (index === 1 || index === 3) {
      const heights = new Set(positions.filter((height, i) => i % 3 === 2 && isTowerVertex(positions[i - 2], positions[i - 1], height)))
      // The generic flat surface sits one quantisation step above the wall to avoid z-fighting.
      assert.deepEqual([...heights].sort((a, b) => a - b), index === 1 ? [44.125] : [44, 46])
    }
    assert.equal(towerVertices(ridges) > 0, modern)
  }
})

test('overview and detail models leave round-headed belfry bays open above the square shaft', () => {
  for (const overview of [true, false]) {
    const tower = carminiLandmark.build(overview)
    tower.updateMatrixWorld(true)
    const occupied = (x, z) => new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0))
      .intersectObject(tower, true).length > 0
    assert.ok(occupied(0, 1))
    assert.ok(occupied(0, 34))
    for (const x of [-1.23, 1.23]) {
      assert.equal(occupied(x, 35), false)
      assert.equal(occupied(x, 37.7), false)
      assert.ok(occupied(x + .65, 37.95))
      assert.ok(occupied(x, 38.5))
    }
    const sizes = ['Polygonal turret', 'Shallow crown', 'Schematic summit figure'].map(name =>
      new Box3().setFromObject(tower.getObjectByName(name)))
    const [turret, crown, statue] = sizes
    assert.ok(turret.max.x < 3 && turret.min.z > 40)
    assert.ok(Math.abs(crown.min.z - turret.max.z) < 1e-5)
    assert.ok(Math.abs(statue.min.z - crown.max.z) < 1e-5)
    assert.ok(statue.max.x < 1)
  }
})

test('the bilingual tower record is scoped to 1846 and the frozen draw keeps its provenance', () => {
  assert.equal(draws.run, 'source-verification-8058ed684a30-1')
  assert.equal(draws.inventoryComplete, false)
  const packet = draws.packets.find(packet => packet.eraId === carminiEdition && packet.area === 'dorsoduro')
  assert.equal(packet.population, 584)
  assert.equal(packet.ordinary.length, 30)
  assert.deepEqual(packet.ordinary[23], [carminiDrawId, 12.322205, 45.433041])
  assert.ok(packet.mandatory.includes(carminiTowerId))
  for (const era of evidenceEditionIds) {
    const visible = era === carminiEdition
    assert.equal(landmarkDefinitions(era).some(model => model.id === carminiTowerId), visible)
    assert.equal(coverageFor(era, 'dorsoduro').featureIds.includes(carminiTowerId), visible)
    assert.equal(Boolean(featureEvidence(era, carminiTowerId)), visible)
  }
  assert.deepEqual(Object.values(featureEvidence(carminiEdition, carminiTowerId).attributes).map(attr => attr.grade),
    ['C', 'C', 'D', 'C', 'C', 'B'])
  for (const [locale, title, finish] of [
    ['en', 'Santa Maria dei Carmini · bell tower', 'pitch and covering remain unresolved (D)'],
    ['it', 'Santa Maria dei Carmini · campanile', 'Pendenza e manto del 1846 restano da verificare (D)'],
  ]) {
    const card = featureCard(carminiEdition, carminiTowerId, locale)
    for (const phrase of [title, finish, '1688', '1847', '1890', '1982', '66 m', 'ASVE_MA_003279', 'tav. II, M']) {
      assert.ok(card.includes(phrase), phrase)
    }
    const era = editions(locale).find(era => era.id === carminiEdition)
    const place = places.find(place => place.id === carminiPlaceId)
    assert.ok(reviewPanel(era, place, places, '', locale).includes(title))
    assert.equal(featureCard('c1729', carminiTowerId, locale), '')
    assert.ok(!featureCard(carminiEdition, 'ordinary-building', locale, { building_id: churchWallId, tier: 'wall' }).includes(title))
  }
})

function drawToward(layer, target, offset) {
  const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const localToMercator = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0)
  const camera = new OrthographicCamera(-60, 60, 45, -45, .1, 250)
  camera.position.copy(target).add(offset)
  camera.up.set(0, 0, 1)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(localToMercator.invert())
  layer.render({ isContextLost: () => false, drawingBufferWidth: 800, drawingBufferHeight: 600 }, {
    defaultProjectionData: { mainMatrix: mainMatrix.elements }, projectionMatrix: camera.projectionMatrix.elements,
  })
}

test('normal overview and detail clicks pick the visible tower and respect the church foreground', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const open = async (edition, zoom, selection = '') => {
    const previous = app.maps.at(-1)?.styleLoads ?? 0
    await app.open(`/?era=${edition}&view=3d&place=${carminiPlaceId}&cam=12.32221,45.43304,${zoom},42,15${selection}`)
    for (let i = 0; i < 100 && !(app.maps.at(-1)?.styleLoads > previous); i++) await setTimeout(10)
    assert.ok(app.maps.at(-1)?.styleLoads > previous)
    return app.maps.at(-1)
  }
  const models = () => app.draw(carminiLandmark.coordinate).scene.children
    .filter(object => object.name === 'Santa Maria dei Carmini campanile' && object.visible)
  const map = await open(carminiEdition, 14.8)
  for (const zoom of [14.8, 17.5]) {
    map.jumpTo({ zoom })
    map.fire('move', {})
    const model = models()
    assert.equal(model.length, 1)
    const period = map.getLayer('period-scene')
    assert.deepEqual(period.pickCityLandmark(app.click, map), { layer: 'city-landmark', properties: { id: carminiTowerId } })
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    assert.match(app.get('dialog-content').innerHTML, /Santa Maria dei Carmini · bell tower/)
  }

  const lowShaft = models()[0].localToWorld(new Vector3(0, 0, 3))
  const period = map.getLayer('period-scene')
  drawToward(period, lowShaft, new Vector3(45, 0, 9))
  assert.equal(period.pickCityLandmark(app.click, map)?.properties.id, carminiTowerId)
  const [tile] = tiles.slice(-1)
  const [z, x, y] = tile
  const wall = tileFeatures(tile).find(part => active(part, editionIndex) &&
    part.properties.building_id === churchWallId && part.properties.tier === 'wall').toGeoJSON(x, y, z)
  map.foreground = [{ ...wall, layer: { id: 'city-buildings', type: 'fill-extrusion',
    paint: { 'fill-extrusion-height': wall.properties.height } } }]
  assert.equal(period.pickCityLandmark(app.click, map), undefined)
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  assert.ok(app.get('dialog-content').innerHTML.includes(churchWallId))
  assert.doesNotMatch(app.get('dialog-content').innerHTML, /Santa Maria dei Carmini · bell tower/)

  const reviewKey = app.get('review-key')
  reviewKey.insertAdjacentHTML = (_, html) => { reviewKey.innerHTML += html }
  await open(carminiEdition, 18, '&inspect=height&building=' + carminiDrawId)
  assert.match(reviewKey.innerHTML, /data-open-building/)
  assert.ok(reviewKey.innerHTML.includes(carminiDrawId))
  const button = app.get('sample-button')
  globalThis.Element = button.constructor
  t.after(() => { delete globalThis.Element })
  button.closest = selector => selector === 'button' ? button : null
  button.hasAttribute = name => name === 'data-open-building'
  const activate = new Event('click')
  Object.defineProperty(activate, 'target', { value: button })
  document.dispatchEvent(activate)
  assert.match(app.get('dialog-content').innerHTML, /Santa Maria dei Carmini · bell tower/)

  const other = await open('c1863', 17.5)
  assert.equal(models().length, 0)
  assert.equal(other.getLayer('period-scene').pickCityLandmark(app.click, other), undefined)
})
