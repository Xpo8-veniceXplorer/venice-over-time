import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Box3, Matrix4, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { alaNapoleonicaEdge, alaNapoleonicaId, alaNapoleonicaSourceId, alaNapoleonicaSourceUrl,
  alaNapoleonicaStoneSwatch, alaNapoleonicaWallHeight, alaNapoleonicaWallId } from '../src/ala-napoleonica-1913.js'
import { alaNapoleonica1886Id } from '../src/ala-napoleonica-c1886.js'
import { editions, places } from '../src/catalog.js'
import { evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { cityStyle } from '../src/city-style.js'
import { gradeColors } from '../src/grade-colors.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'
import { editionSlot } from '../src/evidence-editions.js'

const era = '1913'
const editionIndex = editionSlot(era)
const [x, y, z] = [35013, 23462, 16]
const tilePath = new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)
const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(tilePath)))).layers.buildings
const features = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
const active = features.filter(({ properties: { first, last } }) => first <= editionIndex && last >= editionIndex)
const front = active.find(({ properties }) => properties.building_id === alaNapoleonicaWallId && properties.tier === 'wall')
const rear = 'osm-20658830-b818462088a70d73'

test('the relief follows the exact Piazza edge and the 1913 style keeps both stock masses and roofs', () => {
  const [ring] = front.toGeoJSON(x, y, z).geometry.coordinates
  assert.deepEqual([ring[1], ring[0]], alaNapoleonicaEdge)
  assert.equal(front.properties.height, alaNapoleonicaWallHeight)
  assert.equal(front.properties.height_grade, 'C')
  globalThis.location ??= new URL('https://example.com')
  const layers = cityStyle(era).layers
  // From 1846 the 1808 parcel epfl1808-15803-way-4724 replaces the adjoining stock wall osm-4528817562-517938c561eb25bb.
  for (const id of [alaNapoleonicaWallId, rear, 'epfl1808-15803-way-4724', 'osm-20658830-5d3d78397fd95275']) {
    for (const [tier, layerId] of [['wall', 'city-buildings'], ['roof', 'city-roofs']]) {
      const feature = active.find(({ properties }) => properties.building_id === id && properties.tier === tier)
      const { filter } = layers.find(({ id }) => id === layerId)
      assert.ok(feature && featureFilter(filter).filter({ zoom: 17 }, feature), `${tier} of ${id}`)
    }
  }
  for (const edition of evidenceEditionIds) {
    const landmark = landmarkDefinitions(edition).find(({ id }) => id === alaNapoleonicaId)
    assert.equal(Boolean(landmark), edition === era, edition)
    assert.equal(Boolean(featureEvidence(edition, alaNapoleonicaId)), edition === era, edition)
  }
})

test('both detail levels render fifteen recessed bays per storey and a continuous attic', () => {
  const { build, bearing, checkExtrusions } = landmarkDefinitions(era).find(({ id }) => id === alaNapoleonicaId)
  assert.ok(checkExtrusions)
  assert.ok(bearing < -90 && bearing > -120, 'the model faces east into the Piazza')
  for (const overview of [false, true]) {
    const model = build(overview)
    model.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(model)
    assert.ok(Math.abs(bounds.max.z - front.properties.height) < 0.0001)
    assert.ok(bounds.max.y < 0 && bounds.min.y > -1.5, 'the relief stays just ahead of the stock wall')
    const shadow = model.children.find(mesh => mesh.material.name === 'landmark-ink')
    const pitch = new Box3().setFromObject(shadow).getSize(new Vector3()).x / 15
    const visibleMaterial = (x, z) => new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0))
      .intersectObject(model)[0]?.object.material.name
    for (let i = 0; i < 15; i++) {
      const bay = (i - 7) * pitch
      for (const z of [2, 10]) assert.equal(visibleMaterial(bay, z * alaNapoleonicaWallHeight / 18), 'landmark-ink')
      for (const z of [2, 10]) assert.equal(visibleMaterial(bay - pitch / 2, z * alaNapoleonicaWallHeight / 18), 'landmark-wall')
      for (const z of [6.2, 14.2, 16.3]) assert.equal(visibleMaterial(bay, z * alaNapoleonicaWallHeight / 18), 'landmark-wall')
    }
  }
})

test('the app paints and picks the Piazza face in period materials and appearance inspection', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const toLocal = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0).invert()
  const gl = { isContextLost: () => false, drawingBufferWidth: 800, drawingBufferHeight: 600 }
  const roadView = '/?era=1913&view=3d&place=piazza-san-marco&cam=12.33745,45.43372,17,45,270'
  const stock = [front, active.find(({ properties }) => properties.building_id === rear && properties.tier === 'wall')]
  for (const [mode, colour] of [['', alaNapoleonicaStoneSwatch], ['&inspect=appearance', gradeColors.B]]) {
    const loads = app.maps.at(-1)?.styleLoads ?? 0
    await app.open(roadView + mode)
    for (let i = 0; i < 100 && !(app.maps.at(-1)?.styleLoads > loads); i++) await setTimeout(10)
    const map = app.maps.at(-1)
    assert.ok(map.styleLoads > loads)
    const layer = map.getLayer('period-scene')
    const model = app.draw().scene.children.find(object => object.name === 'Ala Napoleonica · Piazza façade')
    assert.ok(model)
    const wall = model.children.find(mesh => mesh.material.name === 'landmark-wall')
    assert.equal('#' + wall.material.color.getHexString(), colour)
    map.foreground = stock.map(feature => ({
      ...feature.toGeoJSON(x, y, z),
      layer: { id: 'city-buildings', type: 'fill-extrusion', paint: { 'fill-extrusion-height': feature.properties.height } },
    }))

    for (const distance of [-100, 100]) {
      const camera = new OrthographicCamera(-40, 40, 30, -30, 1, 200)
      camera.up.set(0, 0, 1)
      camera.position.copy(model.localToWorld(new Vector3(0, distance, 2)))
      camera.lookAt(model.localToWorld(new Vector3(0, -.28, 2)))
      camera.updateMatrixWorld(true)
      const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(toLocal)
      layer.render(gl, { projectionMatrix: camera.projectionMatrix.elements, defaultProjectionData: { mainMatrix: mainMatrix.elements } })
      map.fire('click', { point: app.click, lngLat: map.getCenter() })
      assert.equal(app.get('dialog-content').innerHTML.includes(alaNapoleonicaSourceUrl), distance < 0)
    }
  }
})

test('both bilingual inspectors give the plate and limits only for the 1913 Piazza face', () => {
  const record = featureEvidence(era, alaNapoleonicaId)
  assert.equal(record.attributes.appearance.grade, 'B')
  assert.deepEqual(record.attributes.appearance.sourceIds, [alaNapoleonicaSourceId])
  assert.equal(record.attributes.height.grade, 'C')
  assert.equal(record.attributes.roof.grade, 'D')
  const piazza = places.find(place => place.id === 'piazza-san-marco')
  const palazzo = places.find(place => place.id === 'palazzo-ducale')
  for (const locale of ['en', 'it']) {
    const timeline = editions(locale)
    const edition = timeline.find(item => item.id === era)
    const card = featureCard(era, alaNapoleonicaId, locale, { id: alaNapoleonicaId })
    for (const html of [card, reviewPanel(edition, piazza, places, 'appearance', locale)]) {
      assert.ok(html.includes(alaNapoleonicaSourceUrl))
      assert.ok(html.includes('A 4 007'))
      assert.ok(html.includes('CC0 1.0'))
      assert.ok(html.includes(record.attributes.appearance.note[locale]))
      assert.ok(html.includes(record.attributes.height.note[locale]))
      assert.match(html, /<summary>B · /)
      assert.match(html, /\(C\)/)
      assert.match(html, /\(D\)/)
    }
    assert.ok(!reviewPanel(edition, palazzo, places, 'appearance', locale).includes(alaNapoleonicaSourceUrl))
    for (const item of timeline.filter(item => ['c1886', '1997', 'today'].includes(item.id))) {
      assert.ok(!reviewPanel(item, piazza, places, '', locale).includes(alaNapoleonicaSourceUrl))
    }
    for (const feature of active.filter(({ properties }) => [rear, alaNapoleonicaWallId].includes(properties.building_id))) {
      assert.ok(!featureCard(era, 'ordinary-building', locale, feature.properties).includes(alaNapoleonicaSourceUrl))
    }
  }
})

test('c. 1886 registers the two fifteen-bay levels to the Piazza wall and scopes their evidence', () => {
  const edition = editionSlot('c1886')
  const stock = features.find(({ properties: p }) =>
    p.building_id === alaNapoleonicaWallId && p.tier === 'wall' && p.first <= edition && edition <= p.last)
  const [ring] = stock.toGeoJSON(x, y, z).geometry.coordinates
  assert.deepEqual([ring[1], ring[0]], alaNapoleonicaEdge)
  assert.equal(stock.properties.height, alaNapoleonicaWallHeight)

  for (const eraId of evidenceEditionIds) {
    const landmark = landmarkDefinitions(eraId).find(({ id }) => id === alaNapoleonica1886Id)
    const evidence = featureEvidence(eraId, alaNapoleonica1886Id)
    assert.equal(Boolean(landmark), eraId === 'c1886')
    assert.equal(Boolean(evidence), eraId === 'c1886')
    if (landmark) {
      const comparator = landmarkDefinitions('1913').find(({ id }) => id === alaNapoleonicaId)
      assert.equal(landmark.build, comparator.build, 'reuse the verified fifteen-bay arcade on each level')
      assert.deepEqual(landmark.coordinate, comparator.coordinate)
      assert.equal(landmark.bearing, comparator.bearing)
      assert.ok(landmark.checkExtrusions)
    }
  }

  const piazza = places.find(place => place.id === 'piazza-san-marco')
  const urls = ['https://commons.wikimedia.org/?curid=44820786', 'https://digitalcollections.smu.edu/digital/collection/eaa/id/59']
  for (const locale of ['en', 'it']) {
    const c1886 = editions(locale).find(({ id }) => id === 'c1886')
    const card = featureCard(c1886.id, alaNapoleonica1886Id, locale)
    for (const url of urls) {
      assert.ok(card.includes(url))
      assert.ok(reviewPanel(c1886, piazza, places, 'appearance', locale).includes(url))
      assert.ok(!featureCard(c1886.id, 'ordinary-building', locale, stock.properties).includes(url))
      assert.ok(!featureCard(c1886.id, 'ordinary-building', locale, { building_id: rear, tier: 'wall' }).includes(url))
    }
    assert.ok(!card.includes(alaNapoleonicaSourceUrl))
    assert.match(card, locale === 'it' ? /quindici campate ad arco per livello/ : /fifteen arch bays on each level/)
  }
})
