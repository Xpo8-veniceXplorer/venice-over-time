import { giudeccaTodayFeatureIds } from '../src/giudecca-today-evidence.js'
import { dieciSaviChimney } from '../src/dieci-savi-chimney.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import maplibregl from 'maplibre-gl'
import { Box3 } from 'three'
import { Color, createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { places, legacyEditions } from '../src/catalog.js'
import { cityStyle } from '../src/city-style.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { cannaregioHouse } from '../src/cannaregio-c1863-facade.js'
import { gradeColors } from '../src/review-style.js'
import { evidenceAttributes, evidenceGrade } from '../src/city-evidence.js'
import { readState, stateURL } from '../src/state.js'
import { reviewCamera, reviewRoute } from '../src/review-cameras.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const eras = legacyEditions('en')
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

test('every per-building review colour is defined, including grade N', () => {
  // An undefined colour in the lookup stalls the 3D review view (the monument's roof is N).
  const literals = value => Array.isArray(value)
    ? value[0] === 'literal' && value[1] && typeof value[1] === 'object' && !Array.isArray(value[1]) ? [value[1]] : value.flatMap(literals)
    : []
  for (const era of eras) for (const grade of evidenceAttributes) {
    for (const layer of cityStyle(era, {grade}).layers.filter(layer => layer.type === 'fill-extrusion')) {
      for (const table of literals(layer.paint['fill-extrusion-color'])) {
        for (const [id, colour] of Object.entries(table)) assert.equal(typeof colour, 'string', `${era.id} ${grade} ${layer.id} ${id}`)
      }
    }
  }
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
  // A pipeline wall with its evidence key takes its own grade first. Other walls look up their feature record.
  assert.deepEqual(colors.slice(0, 2), ['case', ['has', 'evidence_id']])
  const records = colors.at(-1)
  assert.equal(records[1][2][1]['atlas-transport-1'], gradeColors.C)
  // Pipeline walls take their own date grade. Every other wall falls back to the ordinary record.
  for (const [operator, input, ...cases] of [colors[2], records.at(-1)]) {
    assert.deepEqual([operator, input], ['match', ['get', 'date_grade']])
    assert.deepEqual(cases, ['A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'D', gradeColors.D, gradeColors.D])
  }
})

test('individually researched tile walls use the grades in their dated cards', () => {
  const cases = {
    '1846': ['osm-19269730-c4878cc25064f2d5'],
    today: ['osm-813451654', ...giudeccaTodayFeatureIds, dieciSaviChimney.featureId],
  }
  for (const [era, ids] of Object.entries(cases)) {
    for (const grade of ['position', 'footprint', 'roof', 'appearance', 'date']) {
      const layer = cityStyle(era, { grade }).layers.find(layer => layer.id === 'city-buildings')
      const expression = createPropertyExpression(layer.paint['fill-extrusion-color'],
        latest['paint_fill-extrusion']['fill-extrusion-color'])
      assert.equal(expression.result, 'success')
      for (const id of ids) {
        const actual = expression.value.evaluate({ zoom: 18 },
          { type: 3, properties: { building_id: id, tier: 'wall', base: 0, height: 12 } })
        assert.deepEqual(actual, Color.parse(gradeColors[evidenceGrade(era, id, grade)]), era + '/' + id + '/' + grade)
      }
    }
  }
})

test('Appearance keeps the base water grade on the shoreline over a subdued water fill', () => {
  for (const era of eras) {
    const layer = (id, grade = '') => cityStyle(era, {grade}).layers.find(layer => layer.id === id)
    const water = grade => layer('city-water', grade).paint
    const appearance = water('appearance')
    const outline = appearance['fill-outline-color']
    assert.equal(outline, gradeColors[evidenceGrade(era.id, 'modern-water', 'appearance')])
    assert.equal(layer('city-quays', 'appearance').paint['line-color'], outline)
    assert.equal(appearance['fill-color'], '#f4f9fb')
    assert.equal(water()['fill-color'], '#5d918d')
    for (const grade of evidenceAttributes.filter(attribute => attribute !== 'appearance')) {
      assert.equal(water(grade)['fill-color'], gradeColors[evidenceGrade(era.id, 'modern-water', grade)])
      // The grade views keep the original shoreline outline; the normal render's kerbs replace it.
      assert.equal(water(grade)['fill-outline-color'], era.id === '1997' ? undefined : '#637a6d')
    }
  }
})

function projectAtAltitude(camera, width, height, coordinate, altitude = 0) {
  const mercator = maplibregl.MercatorCoordinate.fromLngLat
  const center = mercator(camera.center)
  const world = mercator(coordinate, altitude)
  const worldSize = 512 * 2 ** camera.zoom
  const bearing = camera.bearing * Math.PI / 180
  const pitch = camera.pitch * Math.PI / 180
  const x = (world.x - center.x) * worldSize
  const y = (world.y - center.y) * worldSize
  const z = world.z * worldSize
  const along = x * Math.cos(bearing) + y * Math.sin(bearing)
  const depth = y * Math.cos(bearing) - x * Math.sin(bearing)
  // MapLibre's default vertical field of view gives a camera distance of 1.5 viewport heights.
  const distance = height * 1.5
  const perspective = distance / (distance - depth * Math.sin(pitch) - z * Math.cos(pitch))
  return [width / 2 + along * perspective,
    height / 2 + (depth * Math.cos(pitch) - z * Math.sin(pitch)) * perspective]
}

test('the Sacca Fisola route stop frames both c. 1886 patches and their channel', () => {
  const place = places.find(({id}) => id === 'sacca-fisola')
  const camera = reviewCamera(place, 'route')
  const geography = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const ids = ['sacca-fisola-north-patch', 'san-biagio-unbroken-patch']
  const patches = ids.map(id => geography.features.find(({properties}) =>
    properties.id === id && properties.first <= 4 && properties.last >= 4).geometry.coordinates[0])

  for (const [width, height] of [[1280, 588], [390, 640], [360, 560]]) {
    const project = point => projectAtAltitude(camera, width, height, point)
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

test('the Campanile first approach faces the piazza and frames both tower forms', () => {
  const id = 'campanile-di-san-marco'
  const place = places.find(p => p.id === id)
  const camera = reviewCamera(place, 'first')
  assert.equal(camera.bearing, 65)
  assert.equal(reviewCamera(place, 'second').bearing, 100)
  assert.equal(reviewCamera(place, 'third').bearing, 220)
  for (const era of ['1500', 'today']) {
    const tower = landmarkDefinitions(era).find(site => site.id === id)
    const { min, max } = new Box3().setFromObject(tower.build(false))
    for (const [width, height] of [[1280, 589], [360, 388]]) {
      const [, foot] = projectAtAltitude(camera, width, height, tower.coordinate, min.z)
      const [, finial] = projectAtAltitude(camera, width, height, tower.coordinate, max.z)
      assert.ok(finial >= 40 && foot <= height - 40, `${era} tower clips the map viewport`)
      assert.ok(foot - finial >= 64, `${era} tower is too small at this approach`)
    }
  }
})

test('1997 ordinary cards link their district download and the edition panel offers both', () => {
  const districtCases = [
    ['santa-croce', 'osm-19269730-ce80a21211d73f72'],
    ['dorsoduro', 'osm-20804300-16cd6fba9e7834f1'],
  ]
  for (const locale of ['en', 'it']) {
    const era = legacyEditions(locale).find(item => item.id === '1997')
    const panel = reviewPanel(era, places[0], places, '', locale)
    for (const [district, buildingId] of districtCases) {
      const card = featureCard(era.id, 'ordinary-building', locale, { building_id: buildingId })
      const download = '/reviews/ordinary/' + district + '-1997.json'
      assert.deepEqual([...card.matchAll(/href="([^"]*\/reviews\/ordinary\/[^"]+)"/g)].map(match => match[1]), [download])
      assert.ok(panel.includes('href="' + download + '"'))
    }
  }
})

test('the c. 1863 canal house uses its depicted façade grade only on the dated wall', () => {
  const color = (era, grade, layer) => cityStyle(era, {grade}).layers.find(item => item.id === layer).paint['fill-extrusion-color']
  const wall = color('c1863', 'appearance', 'city-buildings')
  assert.deepEqual(wall.slice(0, 3), ['case',
    ['all', ['==', ['get', 'building_id'], cannaregioHouse.id], ['==', ['get', 'base'], 0]], gradeColors.B])
  for (const control of [color('c1886', 'appearance', 'city-buildings'), color('c1863', 'appearance', 'city-roofs'),
    color('c1863', 'height', 'city-buildings')]) {
    assert.ok(!JSON.stringify(control).includes(cannaregioHouse.id))
  }
})
