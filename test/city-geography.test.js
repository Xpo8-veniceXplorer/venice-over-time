import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { editions } from '../src/catalog.js'
import { cityStyle } from '../src/city-style.js'

globalThis.location ??= new URL('https://example.com')

test('every reconstruction is a valid MapLibre style', () => {
  for (const { id } of editions('en')) {
    assert.deepEqual(validateStyleMin(cityStyle(id)), [], id)
  }
})

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
  }
  return inside
}

test('the Rialto arch, its outer edge and the Redentore entrance are clear of generic masonry', () => {
  const zoom = 16
  const angle = -42 * Math.PI / 180
  const spans = [-12, 0, 12].map(distance => [
    12.335939 + distance * Math.cos(angle) / 78100,
    45.438053 + distance * Math.sin(angle) / 111100,
  ])
  const stairs = [12.33258, 45.425275]
  for (const coordinate of [...spans, [12.335707, 45.438055], stairs]) {
    const point = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const x = Math.floor(point.x * 2 ** zoom)
    const y = Math.floor(point.y * 2 ** zoom)
    const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
    for (let i = 0; i < layer.length; i++) {
      const tileFeature = layer.feature(i)
      if (coordinate === stairs && tileFeature.properties.last < 1) continue
      const { geometry } = tileFeature.toGeoJSON(x, y, zoom)
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
      assert.ok(!polygons.some(([outline, ...holes]) => insideRing(coordinate, outline) &&
        !holes.some(hole => insideRing(coordinate, hole))), `unexpected volume at ${coordinate}`)
    }
  }
})

test('early lagoon masks extend across the western ends of the reclaimed islands', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  for (const coordinate of [[12.30901, 45.42687], [12.30518, 45.43511]]) {
    for (let edition = 0; edition < 6; edition++) {
      const surfaces = features.filter(({ properties: { first, last }, geometry }) =>
        first <= edition && last >= edition && geometry.type === 'Polygon' &&
        insideRing(coordinate, geometry.coordinates[0]))
      assert.ok(surfaces.some(({ properties }) => properties.kind === 'water'), String(coordinate))
      assert.ok(!surfaces.some(({ properties }) => properties.kind === 'reclaimed'), String(coordinate))
    }
  }
})

test('survey eaves reach Today wall tiles with auditable measurements and edition bounds', () => {
  const zoom = 16
  const point = maplibregl.MercatorCoordinate.fromLngLat([12.339, 45.437])
  const x = Math.floor(point.x * 2 ** zoom)
  const y = Math.floor(point.y * 2 ** zoom)
  const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  const surveyIds = new Set()
  for (let i = 0; i < layer.length; i++) {
    const properties = layer.feature(i).properties
    assert.equal(typeof properties.building_id, 'string')
    assert.ok(['C', 'D'].includes(properties.height_grade))
    if (properties.building_id.startsWith('ctrn-')) assert.equal(properties.height_grade, 'C')
    if (properties.tier !== 'wall' || properties.height_source !== 'arpav-ctrn-edifici') continue
    surveyIds.add(properties.height_source_id)
    assert.equal(properties.first, 7)
    assert.equal(properties.last, 7)
    assert.equal(properties.height_grade, 'C')
    assert.equal(properties.height, properties.survey_eaves_m)
    assert.ok(Math.abs(properties.survey_eaves_m - properties.survey_foot_m - properties.survey_height_m) <= 0.15)
    assert.ok(properties.survey_cover >= 0.75 && properties.survey_cover <= 1)
  }
  assert.ok(surveyIds.size >= 10)
})

test('Today leaves the five Fondaco canal bays clear and keeps the adjoining surveyed walls', () => {
  // One sample at each bay centre, inside the duplicate survey strip canalward of the mesh.
  const bays = [
    [12.3363460, 45.4382309], [12.3363622, 45.4382733], [12.3363783, 45.4383157],
    [12.3363945, 45.4383581], [12.3364107, 45.4384006],
  ]
  const x = 35013
  const y = 23461
  const path = new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  const surveyWalls = new Set()
  for (let i = 0; i < layer.length; i++) {
    const feature = layer.feature(i)
    const properties = feature.properties
    if (properties.last !== 7 || properties.tier !== 'wall') continue
    surveyWalls.add(properties.height_source_id)
    const { geometry } = feature.toGeoJSON(x, y, 16)
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const bay of bays) {
      assert.ok(!polygons.some(([outline, ...holes]) => insideRing(bay, outline) &&
        !holes.some(hole => insideRing(bay, hole))), `${properties.building_id} in front of Fondaco bay at ${bay}`)
    }
  }
  assert.ok(!surveyWalls.has('2848960'))
  assert.ok(surveyWalls.has('2847782'))
  assert.ok(surveyWalls.has('2848963'))
})

test('present ACTV boarding platform roofs only appear as building volumes in Today', () => {
  const platforms = [
    [12.328693, 45.431624], [12.328513, 45.431723], // Accademia
    [12.334562, 45.436971], [12.334756, 45.437057], // Rialto A and B
    [12.335404, 45.437413], [12.335568, 45.437573], // Rialto C and D
    [12.335555, 45.437443], // Rialto ticket point
    [12.335290, 45.439431], // Rialto Mercato
    [12.333912, 45.440560], // Ca’ d’Oro
    [12.333188, 45.436811], // San Silvestro
    [12.325447, 45.426867], [12.325604, 45.426859], // Palanca
    [12.332060, 45.425564], // Redentore
    [12.326800, 45.429148], [12.326274, 45.429259], // Zattere
    [12.329504, 45.448689], // Sant’Alvise
    [12.321233, 45.440221], // Ferrovia D
    [12.318454, 45.439386], // Piazzale Roma Parisi E
  ]
  for (const coordinate of platforms) {
    const point = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const x = Math.floor(point.x * 65536)
    const y = Math.floor(point.y * 65536)
    const path = new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
    const editions = new Set()
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i)
      if (feature.properties.tier !== 'wall') continue
      const {geometry} = feature.toGeoJSON(x,y,16)
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
      if (polygons.some(([ring,...holes]) => insideRing(coordinate,ring) && !holes.some(h => insideRing(coordinate,h)))) {
        for (let n=feature.properties.first; n<=feature.properties.last; n++) editions.add(n)
      }
    }
    assert.deepEqual([...editions], [7], String(coordinate))
  }
})
