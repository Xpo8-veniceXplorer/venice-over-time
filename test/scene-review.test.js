import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import maplibregl from 'maplibre-gl'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { places, editions } from '../src/catalog.js'
import { cityStyle } from '../src/city-style.js'
import { gradeColors } from '../src/review-style.js'
import { evidenceAttributes } from '../src/city-evidence.js'
import { readState, stateURL } from '../src/state.js'
import { reviewCamera, reviewRoute } from '../src/review-cameras.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const eras = editions('en')
test('every attribute inspection is a valid style and survives an edition link', () => {
  for (const era of eras) for (const grade of evidenceAttributes) {
    assert.deepEqual(validateStyleMin(cityStyle(era, {grade})), [], era.id + grade)
    const state = readState('?view=3d&era=' + era.id + '&inspect=' + grade, eras, places)
    assert.equal(state.inspection, grade)
    assert.deepEqual(readState(stateURL(state, location.href).search, eras, places), state)
  }
  assert.equal(readState('?view=3d&inspect=invalid', eras, places).inspection, '')
  assert.equal(readState('?view=historic&era=1846&inspect=roof', eras, places).inspection, '')
})
test('fixed cameras and both readers resolve across the complete route and all editions', () => {
  for (const [id] of reviewRoute) {
    const place = places.find(p => p.id === id)
    const cameras = ['first', 'second', 'third'].map(approach => reviewCamera(place, approach))
    assert.equal(new Set(cameras.map(({bearing}) => bearing)).size, 3)
    for (const era of eras) for (const lang of ['en','it']) {
      const html = reviewPanel(era, place, places, 'height', lang)
      assert.ok(!html.includes('undefined'))
      assert.ok(html.includes('San Giorgio Maggiore') && html.includes('Sacca Fisola'))
    }
  }
  assert.match(featureCard('1500','ponte-di-rialto','it'), /legno/)
})

test('schematic transport volumes use the evidence grades in their individual feature records', () => {
  const walls = cityStyle('1846', {grade:'date'}).layers.find(layer => layer.id === 'city-buildings')
  const colors = walls.paint['fill-extrusion-color']
  assert.equal(colors[1][2][1]['atlas-transport-1'], gradeColors.C)
  assert.equal(colors.at(-1), gradeColors.D)
})

test('the Sacca Fisola route stop frames both c. 1886 patches and their channel', () => {
  const place = places.find(({id}) => id === 'sacca-fisola')
  const camera = reviewCamera(place, 'route')
  const geography = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const ids = ['sacca-fisola-north-patch', 'san-biagio-unbroken-patch']
  const patches = ids.map(id => geography.features.find(({properties}) =>
    properties.id === id && properties.first <= 4 && properties.last >= 4).geometry.coordinates[0])
  const mercator = point => maplibregl.MercatorCoordinate.fromLngLat(point)
  const center = mercator(camera.center)
  const worldSize = 512 * 2 ** camera.zoom
  const bearing = camera.bearing * Math.PI / 180
  const pitch = camera.pitch * Math.PI / 180

  for (const [width, height] of [[1280, 588], [390, 640], [360, 560]]) {
    const project = point => {
      const world = mercator(point)
      const x = (world.x - center.x) * worldSize
      const y = (world.y - center.y) * worldSize
      const along = x * Math.cos(bearing) + y * Math.sin(bearing)
      const depth = y * Math.cos(bearing) - x * Math.sin(bearing)
      // MapLibre's default vertical field of view gives a camera distance of 1.5 viewport heights.
      const distance = height * 1.5
      const perspective = distance / (distance - depth * Math.sin(pitch))
      return [width / 2 + along * perspective, height / 2 + depth * Math.cos(pitch) * perspective]
    }
    for (const patch of patches) {
      for (const vertex of patch) {
        const [x, y] = project(vertex)
        assert.ok(x >= 16 && x <= width - 16 && y >= 16 && y <= height - 16,
          `A patch is clipped in the ${width} × ${height} map viewport`)
      }
    }
    // Two points just inside the opposing banks at the channel's central transect.
    const [south, north] = [[12.3158, 45.42609], [12.3158, 45.42650]].map(project)
    assert.ok(Math.hypot(north[0] - south[0], north[1] - south[1]) >= 24)
  }
})
