import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { editions } from '../src/catalog.js'
import { cityStyle } from '../src/city-style.js'
import approach from '../research/data/railway-1846-approach.json' with { type: 'json' }
import palace from '../research/data/period-city/doges-palace.json' with { type: 'json' }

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

test('the 1846 ordinary ground leaves Colombola and the water beside it open', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const opening = JSON.parse(readFileSync(new URL('../public/city/railway-1846.geojson', import.meta.url), 'utf8')).features
  const at = (era, layerId, type) => {
    return cityStyle(era).layers.filter(({ id }) => id === layerId || id === layerId + '-1846').flatMap(({ source, filter }) => {
      const matches = featureFilter(filter).filter
      return (source === 'railway-1846' ? opening : features).filter(({ geometry, properties }) => geometry.type.includes(type) &&
        matches({ zoom: 16 }, { type: type === 'Polygon' ? 3 : 2, properties }))
    })
  }
  const ordinary = at('1846', 'city-raised-ground', 'Polygon')
  const water = at('1846', 'city-historic-ground', 'Polygon')
  const contains = ({ geometry }, point) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .some(([outline, ...holes]) => insideRing(point, outline) && !holes.some(hole => insideRing(point, hole)))
  const angle = approach.bearing * Math.PI / 180
  const point = (x, y = 0) => [
    approach.colombola[0] + (x * Math.cos(angle) + y * Math.sin(angle)) / 78100,
    approach.colombola[1] + (-x * Math.sin(angle) + y * Math.cos(angle)) / 111100,
  ]
  for (const sample of [point(0), point(0, -18), point(0, 18), point(-43)]) {
    assert.ok(water.some(feature => contains(feature, sample)), String(sample))
    assert.ok(!ordinary.some(feature => contains(feature, sample)), String(sample))
  }
  const rail = ordinary.find(({ properties }) => properties.id === 'railway-1846')
  assert.ok(contains(rail, point(approach.masonryStart - 2)))
  assert.ok(contains(rail, point(approach.rampEnd + 2)))
  for (const [era, expected] of [['c1729', 0], ['1846', 2], ['c1863', 2], ['c1886', 2], ['1913', 2], ['1997', 0], ['today', 0]]) {
    const tracks = at(era, 'city-track-beds', 'LineString').filter(({ properties }) => properties.id.startsWith('railway-track-'))
    assert.equal(tracks.length, expected, era)
    assert.ok(tracks.every(({ geometry }) => geometry.type === (era === '1846' ? 'MultiLineString' : 'LineString')), era)
    const road = at(era, 'city-raised-ground', 'Polygon').some(({ properties }) => properties.id === 'rome-causeway')
    assert.equal(road, era === '1997' || era === 'today', era)
  }
})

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

test('the pre-dock Arsenale editions show open lagoon at the later dock mouths', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  // c. 1600 is built back from the c. 1729 water (scripts/period_city/c1600.py).
  for (const [first, last, suffix] of [[0, 0, ''], [0.5, 1, '-c1729'], [2, 2, '-1846'], [3, 3, '-c1863']]) {
    const id = 'arsenale-before-dry-docks' + suffix
    const water = features.find(({ properties }) => properties.id === id)
    assert.deepEqual(water.properties, { id, kind: 'water', first, last })
    const ring = water.geometry.coordinates[0]
    for (const point of [
      [12.358, 45.4392], [12.3625, 45.4404], [12.3629, 45.4386],
      [12.3618, 45.4392], [12.3622, 45.43803], [12.3595, 45.43694],
    ]) {
      assert.ok(insideRing(point, ring), `${id}: ${point}`)
    }
    // The neighboring Arsenale enclosure and San Pietro island stay clear.
    for (const point of [[12.3557, 45.43768], [12.356, 45.4405], [12.3605, 45.43465]]) {
      assert.ok(!insideRing(point, ring), `${id}: ${point}`)
    }
  }

  const tilePath = new URL('../public/city/tiles/16/35018/23461.pbf', import.meta.url)
  const volumes = new VectorTile(new Pbf(Uint8Array.from(readFileSync(tilePath)))).layers.buildings
  for (const [point, start] of [
    [[12.3600109, 45.4398026], 4],
    [[12.3600027, 45.440375], 4],
    [[12.3630708, 45.4381695], 5],
    [[12.3628218, 45.4381735], 5],
    [[12.3614269, 45.4405725], 5],
  ]) {
    const editions = new Set()
    for (let index = 0; index < volumes.length; index += 1) {
      const volume = volumes.feature(index)
      const { first, last, tier } = volume.properties
      if (tier !== 'wall') continue
      const { geometry } = volume.toGeoJSON(35018, 23461, 16)
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
      if (polygons.some(([outline, ...holes]) => insideRing(point, outline) &&
          !holes.some(hole => insideRing(point, hole)))) {
        for (let edition = first; edition <= last; edition += 1) editions.add(edition)
      }
    }
    assert.deepEqual(editions, new Set(Array.from({ length: 8 - start }, (_, index) => start + index)), String(point))
  }
})

test('Today stock walls carry the CTRN eaves record that supplied their height', () => {
  const zoom = 16
  const point = maplibregl.MercatorCoordinate.fromLngLat([12.339, 45.437])
  const x = Math.floor(point.x * 2 ** zoom)
  const y = Math.floor(point.y * 2 ** zoom)
  const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  const today = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/today-heights.json.gz', import.meta.url))))
  const surveyIds = new Set()
  for (let i = 0; i < layer.length; i++) {
    const properties = layer.feature(i).properties
    assert.equal(typeof properties.building_id, 'string')
    assert.ok(['B', 'C', 'D'].includes(properties.height_grade))
    // The degenerate CTRN outlines no longer draw walls here (research/notes/city/period-city-modern.md).
    assert.ok(!properties.building_id.startsWith('ctrn-'), properties.building_id)
    if (properties.tier !== 'wall' || properties.height_method !== 'arpav-ctrn-edifici' ||
        !['period-city-1997', 'period-city-today'].includes(properties.height_source)) continue
    // A wall that keeps its own massing publishes the CTRN grade only within 0.5 m of the record's eaves.
    assert.ok(Math.abs(properties.height - properties.survey_eaves_m) <= 0.5, properties.building_id)
    assert.equal(properties.height_grade, 'C')
    if (properties.first === 7) {
      assert.equal(properties.height_source, 'period-city-today')
      assert.equal(properties.footprint_grade, 'B')
      // The Doge's Palace pieces name the CTRN record of their own reviewed eaves (research/data/period-city/doges-palace.json).
      const piece = palace.pieces[properties.building_id]
      assert.equal(properties.height_source_id, piece?.ctrn ?? today[properties.building_id].sourceId, properties.building_id)
      // The survey field reports the record's own eaves, also where a kept wall's model height differs.
      assert.equal(properties.survey_eaves_m, piece?.eaves ?? today[properties.building_id].height, properties.building_id)
      surveyIds.add(properties.height_source_id)
    }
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
  const surveyWalls = new Map()
  for (let i = 0; i < layer.length; i++) {
    const feature = layer.feature(i)
    const properties = feature.properties
    if (properties.last !== 7 || properties.tier !== 'wall') continue
    surveyWalls.set(properties.height_source_id, properties.building_id)
    const { geometry } = feature.toGeoJSON(x, y, 16)
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const bay of bays) {
      assert.ok(!polygons.some(([outline, ...holes]) => insideRing(bay, outline) &&
        !holes.some(hole => insideRing(bay, hole))), `${properties.building_id} in front of Fondaco bay at ${bay}`)
    }
  }
  // The Fondaco strip's survey record draws nothing. The adjoining stock outline carries CTRN 2847782's eaves.
  assert.ok(!surveyWalls.has('2848960'))
  assert.equal(surveyWalls.get('2847782'), 'osm-20658890-e99fc06af358a4aa')
})

test('Today retains the five San Marco dome masses and adjacent surveyed eaves', () => {
  // Sample the mapped roof surfaces just east of the lantern footprints.
  const domePoints = [
    [12.33995, 45.434566], [12.340029, 45.434392], [12.339722, 45.434516],
    [12.340173, 45.434605], [12.339879, 45.434737],
  ]
  const path = new URL('../public/city/tiles/16/35014/23462.pbf', import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  const today = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
    .filter(feature => feature.properties.last === 7)
  for (const point of domePoints) {
    const tiers = today.filter(feature => {
      const { geometry } = feature.toGeoJSON(35014, 23462, 16)
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
      return polygons.some(([outline, ...holes]) => insideRing(point, outline) &&
        !holes.some(hole => insideRing(point, hole)))
    }).map(({ properties }) => properties)
    // The drums keep their full mapped heights (41 and 45 m), no longer capped at 38 m, with pipeline evidence.
    const wall = tiers.find(({ tier }) => tier === 'wall')
    assert.equal(wall?.height_source, 'period-city-today', String(point))
    assert.equal(wall.height_method, 'osm-height', String(point))
    assert.equal(wall.height_grade, 'C', String(point))
    assert.ok(wall.height > 38, String(point))
    assert.ok(tiers.some(({ tier, building_id }) => tier === 'roof' && building_id === wall.building_id), String(point))
  }
  // CTRN 2848191 attaches to no stock component, so the lower west front takes its tagged OSM height. The adjoining
  // Piazzetta wing of the Doge’s Palace takes the 26.29 m eaves of CTRN 2848386 (research/data/period-city/doges-palace.json).
  for (const [id, height, method] of [['osm-4310036192-c08fc67cd3272692', 26, 'osm-height'],
    ['osm-4310037262-9a9c323a96cad073', 26.29, 'arpav-ctrn-edifici']]) {
    const wall = today.map(({ properties }) => properties).find(({ tier, building_id }) => tier === 'wall' && building_id === id)
    assert.equal(wall?.height_method, method, id)
    assert.equal(wall.height, height, id)
  }
})

test('Today preserves mapped landmark silhouettes with adjacent survey eaves', () => {
  // Silhouette, kept height (the San Giorgio dome is no longer capped at 38 m), anchor, the adjoining
  // stock wall's height method and height, and its anchor.
  const landmarks = [
    ['osm-3978244582-ff984173b2dd1d17', 40, [12.343204, 45.429437], 'osm-render-height', 20, [12.3432514, 45.4295475]],
    ['osm-8158546642-a39f496389bde33d', 35, [12.325403, 45.442645], 'ctrn-type-median', 11.46, [12.325162, 45.4426521]],
    // The neighbour tags a 3 m gabled roof on its 21 m, so it stands at 18 m (research/data/period-city/tagged-roofs.json).
    ['osm-8146217882-06325432c85e1012', 28, [12.344782, 45.435428], 'osm-roof-height', 18, [12.3446606, 45.4354556]],
    ['osm-8149364012-4a716921fac5b7ba', 35, [12.359965, 45.434547], 'arpav-ctrn-edifici', 14.91, [12.360099, 45.434568]],
    ['osm-8201732402-19e65abfd80be860', 34, [12.357677, 45.430615], 'arpav-ctrn-edifici', 17.36, [12.3576114, 45.4306493]],
  ]
  const roofRoot = new URL('../public/roofscape/', import.meta.url)
  const { origin, quantization, chunks } = JSON.parse(readFileSync(new URL('index.json', roofRoot), 'utf8'))
  const mercatorOrigin = maplibregl.MercatorCoordinate.fromLngLat(origin)
  const scale = mercatorOrigin.meterInMercatorCoordinateUnits()

  function sample(coordinate) {
    const zoom = 16
    const point = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const x = Math.floor(point.x * 2 ** zoom)
    const y = Math.floor(point.y * 2 ** zoom)
    const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
    const walls = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
      .filter(({ properties }) => properties.tier === 'wall' && properties.last >= 6)
      .filter(feature => {
        const { geometry } = feature.toGeoJSON(x, y, zoom)
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
        return polygons.some(([outline, ...holes]) => insideRing(coordinate, outline) &&
          !holes.some(hole => insideRing(coordinate, hole)))
      }).map(({ properties }) => properties)

    const roofX = (point.x - mercatorOrigin.x) / scale
    const roofY = (mercatorOrigin.y - point.y) / scale
    const roofs = [0, 0]
    for (const [chunk, cx, cy, west, south, east, north] of chunks) {
      if (roofX < west || roofX > east || roofY < south || roofY > north) continue
      const batches = JSON.parse(gunzipSync(readFileSync(new URL(chunk + '.json.gz', roofRoot))))
      const px = (roofX - cx) * quantization
      const py = (roofY - cy) * quantization
      for (const [first, last, , faces] of batches) {
        if (last < 6) continue
        for (let i = 0; i < faces.length; i += 9) {
          const [ax, ay, az, bx, by, bz, dx, dy, dz] = faces.slice(i, i + 9)
          const area = (by - dy) * (ax - dx) + (dx - bx) * (ay - dy)
          if (!area) continue
          const a = ((by - dy) * (px - dx) + (dx - bx) * (py - dy)) / area
          const b = ((dy - ay) * (px - dx) + (ax - dx) * (py - dy)) / area
          const d = 1 - a - b
          if (Math.min(a, b, d) < -1e-9) continue
          const height = (az * a + bz * b + dz * d) / quantization
          if (first <= 6) roofs[0] = Math.max(roofs[0], height)
          if (last === 7) roofs[1] = Math.max(roofs[1], height)
        }
      }
    }
    return { walls, roofs }
  }

  for (const [id, height, point, method, adjacentHeight, adjacent] of landmarks) {
    const { walls, roofs } = sample(point)
    for (const [edition, source] of [[6, 'period-city-1997'], [7, 'period-city-today']]) {
      const wall = walls.find(wall => wall.first <= edition && edition <= wall.last)
      assert.equal(wall?.building_id, id, `${id} on edition ${edition}`)
      assert.equal(wall.height, height)
      assert.equal(wall.height_source, source)
      assert.equal(wall.height_grade, 'C')
      assert.equal(wall.facade_type, 'none')
      assert.ok(roofs[edition - 6] > height && roofs[edition - 6] <= height + 4.6, id)
    }
    assert.ok(Math.abs(roofs[0] - roofs[1]) < 0.08, id)

    const control = sample(adjacent)
    const neighbour = control.walls.find(({ last }) => last === 7)
    assert.notEqual(neighbour?.building_id, id)
    assert.equal(neighbour.height_source, 'period-city-today')
    assert.equal(neighbour.height_method, method)
    assert.equal(neighbour.height_grade, 'C')
    assert.equal(neighbour.height, adjacentHeight)
    if (method === 'arpav-ctrn-edifici') assert.equal(neighbour.survey_eaves_m, adjacentHeight)
    assert.ok(control.roofs[1] > adjacentHeight && control.roofs[1] <= adjacentHeight + 4.6, id)
  }

  const feniceId = 'osm-813451654'
  const ridge = sample([12.3331986, 45.4333941])
  const wall = ridge.walls.find(({ building_id }) => building_id === feniceId)
  assert.equal(wall?.first, 7)
  assert.equal(wall.last, 7)
  assert.equal(wall.height, 28)
  assert.ok(Math.abs(ridge.roofs[1] - 35.75) < 0.07)
  for (const slope of [[12.3332529, 45.4333127], [12.3331442, 45.4334756]]) {
    const shoulder = sample(slope)
    assert.ok(shoulder.walls.some(({ building_id }) => building_id === feniceId), String(slope))
    assert.ok(Math.abs(shoulder.roofs[1] - 30.52) < 0.09, String(slope))
  }
  // The adjoining west stage range stands at its tagged 31.4 m less its tagged 3.4 m single-pitch roof in Today, and
  // without a roof after the January 1996 fire in 1997 (research/data/period-city/tagged-roofs.json).
  const feniceControl = sample([12.3330470, 45.4333819])
  const feniceRange = feniceControl.walls.find(({ last }) => last === 7)
  assert.equal(feniceRange?.building_id, 'osm-4500894290-2f718d4352430e7a')
  assert.equal(feniceRange.height_method, 'osm-roof-height')
  assert.equal(feniceRange.height, 28)
  assert.ok(feniceControl.roofs[1] > 28 && feniceControl.roofs[1] <= 28 + 3.4 + 0.2)
  // In 1997 the range is an open perimeter, so the point inside it meets neither its wall nor any roof
  // (test/i5-rebake.test.js checks the wall's height and inner ring).
  assert.ok(!feniceControl.walls.some(({ building_id, first, last }) =>
    building_id === 'osm-4500894290-2f718d4352430e7a' && first <= 6 && 6 <= last))
  assert.equal(feniceControl.roofs[0], 0)
})

test('La Fenice omits the burned volumes in 1997 and keeps the Today stage-house gable', () => {
  const tower = 'osm-8134516540-da53e793ec184949'
  const auditorium = 'osm-1388013470-5134baa0d6344681'
  const apollinee = 'osm-1388013470-c4a4dd6cefccd1fa'
  const entrance = 'osm-1388025550-a5990fdd7724038e'
  const gable = 'osm-813451654'
  for (const tile of ['15/17506/11731', '16/35013/23462']) {
    const path = new URL(`../public/city/tiles/${tile}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
    const records = Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
    for (const id of [tower, auditorium, apollinee]) {
      const historical = records.filter(({ building_id, first }) => building_id === id && first < 7)
      assert.deepEqual(new Set(historical.map(({ tier }) => tier)), new Set(['wall', 'roof', 'ridge']), tile)
      assert.ok(historical.every(({ first, last }) => first === 2 && last === 5), tile)
    }
    assert.ok(records.every(({ building_id, last }) => building_id !== tower || last < 7), tile)
    // The entrance stands from 1846 and takes the pipeline heights in 1997 and Today.
    for (const edition of [2, 6, 7]) {
      assert.ok(records.some(({ building_id, tier, first, last }) =>
        building_id === entrance && tier === 'wall' && first <= edition && edition <= last), `${tile} ${edition}`)
    }
    assert.ok(records.some(({ building_id, tier, first }) => building_id === entrance && tier === 'wall' && first === 2), tile)
    assert.ok(records.some(({ building_id, tier, first, last }) =>
      building_id === gable && tier === 'wall' && first === 7 && last === 7), tile)
  }
})

test('verified ACTV walls and roofs follow their edition cutoffs', () => {
  const platforms = [
    ['osm-19269730-ac5ce62d3d4976ef', 6, [12.3485975, 45.4327480]], // Arsenale "A"
    ['osm-19269730-c992c2096dbeea14', 7, [12.3483090, 45.4329182]], // Arsenale "B"
    ['osm-20716090-611b8babe086db07', 7, [12.3572528, 45.4391654]], // Bacini
    ['osm-19269730-48ae8023ad15e254', 6, [12.3339506, 45.4405388]], // Ca' D' Oro
    ['osm-19269730-54316cffcc368e92', 6, [12.3271270, 45.4332264]], // Ca' Rezzonico
    ['osm-20716090-5fc6baac89981480', 6, [12.3496169, 45.4390811]], // Celestia
    ['osm-20716090-f40828225465ef98', 6, [12.3675253, 45.4304156]], // Certosa
    ['osm-19225260-5199182861099c94', 7, [12.3459520, 45.4486404]], // Cimitero
    ['osm-22910980-db358d748f80a2f5', 6, [12.3210641, 45.4452917]], // Crea
    ['osm-918676790-4e696f00f801e18e', 6, [12.3221802, 45.4409992]], // Ferrovia "A"
    ['osm-918676790-43f988531c6efa10', 6, [12.3220190, 45.4409153]], // Ferrovia "B"
    ['osm-918676790-72dbd811a44a2ebd', 6, [12.3213708, 45.4403424]], // Ferrovia "C"
    ['osm-918676790-85db291adb0ec20b', 6, [12.3212651, 45.4402525]], // Ferrovia "D"
    ['osm-918676790-dd28f27516383c93', 7, [12.3209645, 45.4399738]], // Ferrovia "E"
    ['osm-1388002230-77fc8165eceb099f', 7, [12.3391875, 45.4439203]], // Fondamente Nove "A"
    ['osm-19269730-a8dc30af692ce83f', 6, [12.3406393, 45.4431510]], // Fondamente Nove "B"
    ['osm-19269730-9ee052fbe0a9558d', 6, [12.3408484, 45.4430305]], // Fondamente Nove "C"
    ['osm-19269730-58adc034d8ca2506', 6, [12.3411824, 45.4428359]], // Fondamente Nove "D"
    ['osm-20716090-35181364347ddcfd', 7, [12.3548202, 45.4298718]], // Giardini "B"
    ['osm-19222710-320fe9e1d7dc0eb4', 7, [12.3560941, 45.4289111]], // Giardini della Biennale "A"
    ['osm-19222710-b3a268d8d2907bd3', 6, [12.3559919, 45.4290192]], // Giardini della Biennale "B"
    ['osm-19269730-f99ad71f74d48bb7', 6, [12.3326951, 45.4314507]], // Giglio
    ['osm-23827960-9db2732c76a08c44', 7, [12.3254646, 45.4268747]], // Giudecca Palanca "A"
    ['osm-23827960-4294914177c46fc2', 7, [12.3255864, 45.4268513]], // Giudecca Palanca "B"
    ['osm-918676790-74ec9716aa85253c', 7, [12.3244909, 45.4442712]], // Guglie "A"
    ['osm-918676790-3716b6b4227c9cbe', 7, [12.3242083, 45.4444120]], // Guglie "B"
    ['osm-19225260-0d67609cb08e084f', 6, [12.3488872, 45.4511099]], // Murano Colonna
    ['osm-19225260-2e872513ea92c1ca', 6, [12.3329362, 45.4476492]], // Orto
    ['osm-19269730-da7c00dda217060a', 6, [12.3447258, 45.4408834]], // Ospedale
    ['osm-18047380-053d8b18236d521c', 6, [12.3182925, 45.4395809]], // Piazzale Roma Parisi "D"
    ['osm-18047380-1fd599518957227c', 6, [12.3184280, 45.4394196]], // Piazzale Roma Parisi "E"
    ['osm-18047380-ad47e796ae963e38', 7, [12.3159659, 45.4388505]], // Piazzale Roma Sant'Andrea "B"
    ['osm-18047380-5ee1779c5fd62e1f', 6, [12.3187777, 45.4389342]], // Piazzale Roma Santa Chiara "F"
    ['osm-18047380-f1c09b9a43a2c45f', 6, [12.3189953, 45.4388310]], // Piazzale Roma Santa Chiara "G"
    ['osm-18047380-d79ff2c968a5cc5c', 6, [12.3178040, 45.4398350]], // Piazzale Roma Scomenzera "C"
    ['osm-19269850-21fa3d14d91a908a', 6, [12.3320006, 45.4255667]], // Redentore
    ['osm-19269730-b195092f8da1b1e1', 7, [12.3345222, 45.4369530]], // Rialto "A"
    ['osm-19269730-cb867f47dd06c397', 6, [12.3347155, 45.4370398]], // Rialto "B"
    ['osm-1388002230-18500f85a49267fe', 6, [12.3354584, 45.4374485]], // Rialto "C"
    ['osm-1388002230-e809a20713e6e9e8', 6, [12.3356002, 45.4376052]], // Rialto "D"
    ['osm-19269730-52b0d120540ce444', 7, [12.3353222, 45.4394048]], // Rialto Mercato
    ['osm-1388002230-1ad4bd46c53b8ff5', 6, [12.3355573, 45.4374520]], // Rialto ticket point
    ['osm-18047380-22eef814e6b0ac6e', 6, [12.3251270, 45.4418291]], // Riva di Biasio "A"
    ['osm-18047380-81bb8c9187260bf3', 7, [12.3257276, 45.4419922]], // Riva di Biasio "B"
    ['osm-19222710-33f2a1e9c4cb098d', 6, [12.3607775, 45.4253269]], // S.Elena-Stadio Penzo "B"
    ['osm-19222710-76b2797e5d23c63a', 6, [12.3606388, 45.4254057]], // S.Elena-Stadio Penzo "C"
    ['osm-23827960-1b85285a31ba89c6', 6, [12.3156817, 45.4289883]], // Sacca Fisola "A"
    ['osm-23827960-786a83cffcb4c262', 7, [12.3162806, 45.4289426]], // Sacca Fisola "B"
    ['osm-19269730-97040a654017b1be', 6, [12.33438, 45.431114], 6], // 1997 Salute
    ['osm-19269730-97040a654017b1be', 7, [12.3343335, 45.4311554]], // Today Salute
    ['osm-19269730-571e5c7308f66c6e', 8, [12.336857, 45.431055]], // Dogana vessel proxy omitted
    ['osm-19225260-9fba280c8d54c3e6', 6, [12.3295438, 45.4486779]], // San Alvise
    ['osm-18047380-0b8fb623795ceaca', 6, [12.3207826, 45.4305537]], // San Basilio
    ['osm-19269730-cdfbaca74544d944', 6, [12.3422268, 45.4294204]], // San Giorgio
    ['osm-19269730-18ae0a04ff4a1722', 7, [12.3379356, 45.4323080]], // San Marco Giardinetti
    ['osm-19269730-2e3c94326f759486', 7, [12.3383451, 45.4324223]], // San Marco Giardinetti "A"
    ['osm-19269730-bc37e3aadb151c3d', 6, [12.3375442, 45.4321849]], // San Marco Vallaresso "A"
    ['osm-19269730-5a30e85193724998', 6, [12.3373205, 45.4321170]], // San Marco Vallaresso "B"
    ['osm-19269730-9e6f2407cc49ab07', 6, [12.3288881, 45.4424402]], // San Marcuola "A"
    ['osm-19269730-976e78b122991dfc', 7, [12.3282753, 45.4424978]], // San Marcuola "B"
    ['osm-20716090-7cc6becf022615dc', 7, [12.3618375, 45.4337997]], // San Pietro di Castello
    ['osm-19269730-85282d2dc06cfd9d', 6, [12.3276364, 45.4334434]], // San Samuele
    ['osm-19269730-db407b8b675e7dde', 6, [12.3332385, 45.4368272]], // San Silvestro
    ['osm-19269730-4e070eaacc71335a', 6, [12.3307564, 45.4417573]], // San Stae
    ['osm-19269730-ba89a3c334406f4f', 6, [12.3280779, 45.4352463]], // San Tomà "A"
    ['osm-19269730-ec1bac521f76099f', 6, [12.3278583, 45.4351709]], // San Tomà "B"
    ['osm-19269730-e3e6531d08b1ad99', 6, [12.3423020, 45.4333652]], // San Zaccaria (Danieli) "E"
    ['osm-19269730-592515a92fd8c39b', 7, [12.3418642, 45.4332926]], // San Zaccaria (Danieli) "F"
    ['osm-19269730-6e12ab3b56b3506c', 7, [12.341484, 45.433449]], // Riva ferry approach west of Danieli
    ['osm-19269730-c6487c1d589c225d', 7, [12.341549, 45.433276]], // Riva outer ferry landing west of Danieli
    ['osm-19269730-0d122d1c31d0507a', 6, [12.3420700, 45.4334800]], // San Zaccaria (Danieli) access pier
    ['osm-1388002230-a86c8f2c25ac6043', 6, [12.3429000, 45.4336100]], // San Zaccaria (Jolanda) access pier
    ['osm-19269730-97c03a65f91397e2', 6, [12.3427618, 45.4334564]], // San Zaccaria (Jolanda) "D"
    ['osm-19269730-3adc3aeb98caeb13', 6, [12.3429919, 45.4334813]], // San Zaccaria - (Jolanda) "C"
    ['osm-19269730-d5d3fcc20ce3df5a', 6, [12.3303295, 45.4355658]], // Sant'Angelo
    ['osm-18047380-fd8be5511c68bb91', 6, [12.3112791, 45.4335582]], // Santa Marta
    ['osm-19269850-4c43f80704b33017', 7, [12.3319145, 45.4283063]], // Spirito Santo
    ['osm-22910980-8c126e10c68bff0f', 6, [12.3197458, 45.4463136]], // Tre Archi
    ['osm-18047380-3b9027e42e9a3221', 6, [12.3064957, 45.4402715]], // Tronchetto
    ['osm-18047380-ec5ea6dad2154865', 6, [12.3063582, 45.4401082]], // Tronchetto
    ['osm-18047380-48ac382ff9f5bcdf', 7, [12.3093708, 45.4413866]], // Tronchetto Mercato
    ['osm-18047380-b17e17e64829ee0f', 6, [12.3267439, 45.4291581]], // Zattere "A"
    ['osm-18047380-2abcfedace54a67b', 7, [12.3262254, 45.4292718]], // Zattere "B"
    ['osm-19269850-7718ffdf64bc9440', 7, [12.3376287, 45.4266045]], // Zitelle "A"
    ['osm-19269850-377b481b294f77da', 6, [12.3378628, 45.4266920]], // Zitelle "B"
    // OpenStreetMap tags this unverified Rialto waterfront footprint as a pier, which the storey rule no longer
    // carries back before 1997 (public/reviews/district-audits/bake-i2-corrections.json).
    ['osm-19269730-f1e68ac6040f8e90', 6, [12.3355832, 45.4390890]],
    ['osm-918676790-688a86f8f30d2e0f', 7, [12.322854, 45.441301]], // Ferrovia by Scalzi
    ['osm-19269730-d1f9d46499b7d838', 7, [12.3286522, 45.4316449]], // Accademia east
    ['osm-19269730-a80af33be9cb7afb', 7, [12.3284779, 45.4317483]], // Accademia west
  ]
  const tiles = new Map()
  const roofChunks = new Map()
  const roofRoot = new URL('../public/roofscape/', import.meta.url)
  const { origin, quantization, chunks } = JSON.parse(readFileSync(new URL('index.json', roofRoot), 'utf8'))
  const mercatorOrigin = maplibregl.MercatorCoordinate.fromLngLat(origin)
  const scale = mercatorOrigin.meterInMercatorCoordinateUnits()

  for (const [id, first, coordinate, last = 7] of platforms) {
    const point = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const zoom = 16
    const x = Math.floor(point.x * 2 ** zoom)
    const y = Math.floor(point.y * 2 ** zoom)
    const path = `../public/city/tiles/${zoom}/${x}/${y}.pbf`
    if (!tiles.has(path)) {
      const bytes = readFileSync(new URL(path, import.meta.url))
      tiles.set(path, new VectorTile(new Pbf(Uint8Array.from(bytes))).layers.buildings)
    }
    const layer = tiles.get(path)
    const walls = new Set()
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i)
      const props = feature.properties
      if (props.building_id !== id || props.tier !== 'wall') continue
      const { geometry } = feature.toGeoJSON(x, y, zoom)
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
      if (polygons.some(([outline, ...holes]) => insideRing(coordinate, outline) &&
          !holes.some(hole => insideRing(coordinate, hole)))) {
        for (let n = props.first; n <= props.last; n++) walls.add(n)
      }
    }

    // Roof chunks group quantized triangles by edition and tone, with no footprint IDs.
    const roofX = (point.x - mercatorOrigin.x) / scale
    const roofY = (mercatorOrigin.y - point.y) / scale
    const roofs = new Set()
    for (const [chunk, cx, cy, west, south, east, north] of chunks) {
      if (roofX < west || roofX > east || roofY < south || roofY > north) continue
      if (!roofChunks.has(chunk)) {
        const bytes = readFileSync(new URL(chunk + '.json.gz', roofRoot))
        roofChunks.set(chunk, JSON.parse(gunzipSync(bytes)))
      }
      const px = (roofX - cx) * quantization
      const py = (roofY - cy) * quantization
      for (const [roofFirst, roofLast, , faces] of roofChunks.get(chunk)) {
        for (let i = 0; i < faces.length; i += 9) {
          const [ax, ay, , bx, by, , dx, dy] = faces.slice(i, i + 8)
          if (px < Math.min(ax, bx, dx) || px > Math.max(ax, bx, dx) ||
              py < Math.min(ay, by, dy) || py > Math.max(ay, by, dy)) continue
          const a = [ax, ay]
          if (!insideRing([px, py], [a, [bx, by], [dx, dy], a])) continue
          for (let n = roofFirst; n <= roofLast; n++) roofs.add(n)
          break
        }
      }
    }
    const expected = new Set(Array.from({ length: last - first + 1 }, (_, n) => first + n))
    assert.deepEqual(walls, expected, `Wall editions for ${id}`)
    assert.deepEqual(roofs, expected, `Roof editions for ${id}`)
  }
})

test('the open Rio di San Leonardo joins the Cannaregio Canal only in the first two editions', () => {
  const cityPath = new URL('../public/city/revisions.geojson', import.meta.url)
  const { features: revisions } = JSON.parse(readFileSync(cityPath, 'utf8'))
  const rio = revisions.find(feature => feature.properties.id === 'rio-de-san-leonardo')
  const street = revisions.find(feature => feature.properties.id === 'rio-terra-san-leonardo')
  assert.deepEqual(rio.properties, { id: 'rio-de-san-leonardo', kind: 'water', first: 0, last: 1 })
  assert.deepEqual([street.properties.first, street.properties.last], [2, 7])

  const modernPath = new URL('../public/modern/14/8752/5865.pbf', import.meta.url)
  const water = new VectorTile(new Pbf(Uint8Array.from(readFileSync(modernPath)))).layers.water
  const canal = Array.from({ length: water.length }, (_, index) => water.feature(index))
    .find(feature => feature.id === 1773621192)
  const canalGeometry = canal.toGeoJSON(8752, 5865, 14).geometry
  const covers = (point, geometry) => {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    return polygons.some(([outline, ...holes]) => insideRing(point, outline) && !holes.some(hole => insideRing(point, hole)))
  }

  // Check across the width of the open cap in the larger canal, and across
  // the former land strip on the way to the main canal.
  const join = [[12.3255214, 45.4437846], [12.3255101, 45.4437495], [12.3254989, 45.4437143]]
  const cut = [[12.3257088, 45.443755], [12.3256975, 45.4437199], [12.3256863, 45.4436847]]
  assert.ok(join.every(point => covers(point, canalGeometry) && covers(point, rio.geometry)))
  assert.ok(cut.every(point => covers(point, rio.geometry) && !covers(point, canalGeometry)))
  const banks = [[12.3257158, 45.443777], [12.3256793, 45.4436627]]
  assert.ok(banks.every(point => !covers(point, rio.geometry)))

  const tilePath = new URL('../public/city/tiles/16/35011/23460.pbf', import.meta.url)
  const volumes = new VectorTile(new Pbf(Uint8Array.from(readFileSync(tilePath)))).layers.buildings
  for (let index = 0; index < volumes.length; index += 1) {
    const volume = volumes.feature(index)
    if (volume.properties.first > 1) continue
    const { geometry } = volume.toGeoJSON(35011, 23460, 16)
    assert.ok(cut.every(point => !covers(point, geometry)), volume.properties.building_id)
  }
})

test('the c. 1886 canopy and 1913 Pescheria retain their separate dated geometry', () => {
  const canopyId = 'san-polo-pescaria-iron-canopy-1886'
  const campoId = 'san-polo-pescaria-cleared-campo-1913'
  const loggiaId = 'san-polo-pescaria-wholesale-loggia-1913'
  const stalonId = 'san-polo-pescaria-stalon-1913'
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const surfaces = features.filter(({ properties }) => [canopyId, campoId].includes(properties.id))
  assert.deepEqual(surfaces.map(({ properties }) => properties), [
    { id: canopyId, kind: 'canopy-projection', first: 4, last: 4 },
    { id: campoId, kind: 'land', first: 5, last: 5 },
  ])
  const x = 35013
  const y = 23461
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(
    new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url),
  )))).layers.buildings
  const records = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
  const market = records.map(record => record.properties)
    .filter(properties => properties.building_id.startsWith('san-polo-pescaria-') && properties.first <= 5 &&
      properties.building_id !== canopyId)
  assert.deepEqual(new Set(market.map(({ building_id }) => building_id)), new Set([loggiaId, stalonId]))
  // The 1884 canopy's roof stands over open sides at the record's 6 m in c. 1886 only.
  const canopy = records.map(record => record.properties).filter(properties => properties.building_id === canopyId)
  assert.ok(canopy.length)
  assert.ok(canopy.every(({ tier, first, last, base, height }) => tier === 'wall' && first === 4 && last === 4 &&
    base === 5.5 && height === 6))
  for (const { tier, height, first, last, building_id, roof_grade } of market) {
    assert.equal(first, 5)
    assert.equal(last, 5)
    if (tier === 'wall') assert.equal(height, 12)
    assert.equal(roof_grade, building_id === loggiaId ? 'B' : 'C')
  }

  const wallsAt = (point, edition) => records.filter(record => {
    const { tier, first, last } = record.properties
    if (tier !== 'wall' || edition < first || edition > last || record.properties.base > 0) return false
    const { geometry } = record.toGeoJSON(x, y, 16)
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    return polygons.some(([outline, ...holes]) => insideRing(point, outline) &&
      !holes.some(hole => insideRing(point, hole)))
  }).map(record => record.properties.building_id)
  const openGround = [12.33441, 45.43975]
  const loggia = [12.33408, 45.43986]
  const stalon = [12.33381, 45.43965]
  const nearbyBuilding = [12.33345, 45.43948]
  assert.deepEqual(wallsAt(openGround, 4), [])
  assert.deepEqual(wallsAt(openGround, 5), [])
  assert.deepEqual(wallsAt(loggia, 4), [])
  assert.deepEqual(wallsAt(loggia, 5), [loggiaId])
  // The older Stalon area keeps its 1808 parcel in c. 1886, and the 1913 envelope replaces it.
  assert.deepEqual(wallsAt(stalon, 4), ['epfl1808-150'])
  assert.deepEqual(wallsAt(stalon, 5), [stalonId])
  for (const edition of [4, 5]) assert.deepEqual(wallsAt(nearbyBuilding, edition), ['epfl1808-152'])
})

test('the Redentore locator belongs to the 1500 reconstruction', () => {
  const locator = style => style.layers.find(layer => layer.id === 'city-redentore-locator')
  assert.equal(locator(cityStyle('1500')).type, 'circle')
  assert.equal(locator(cityStyle('1500', { cadastre: true })), undefined)
  assert.equal(locator(cityStyle('1500', { tracings: true })), undefined)
  assert.equal(locator(cityStyle('c1729')), undefined)
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const feature = features.find(item => item.properties.id === 'redentore-pre-church-site')
  assert.deepEqual(feature.geometry, { type: 'Point', coordinates: [12.332519, 45.425252] })
  assert.deepEqual(feature.properties, { id: 'redentore-pre-church-site', kind: 'site-locator', first: 0, last: 0 })
  const id = 'osm-19269850-a0fa32e2eb24a983'
  // The friary behind the apse now gives way to the model's plan from c. 1729, and its side beside the church stands
  // from c. 1729, where the 1500 circle still clears the site (landmark-cutouts.json).
  for (const [lon, lat, early, later] of [[12.3325189, 45.4252525, false, false], [12.3323284, 45.4246265, false, false],
    [12.3326981, 45.424979, false, true],
    [12.3327704, 45.425132, true, true], [12.3331575, 45.4247545, true, true]]) {
    const zoom = 16
    const point = maplibregl.MercatorCoordinate.fromLngLat([lon, lat])
    const x = Math.floor(point.x * 2 ** zoom)
    const y = Math.floor(point.y * 2 ** zoom)
    const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(readFileSync(path))).layers.buildings
    const hit = edition => Array.from({ length: layer.length }, (_, index) => layer.feature(index))
      .some(row => {
        const p = row.properties
        if (p.building_id !== id || p.tier !== 'wall' || p.first > edition || p.last < edition) return false
        const g = row.toGeoJSON(x, y, zoom).geometry
        return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)
          .some(([ring, ...holes]) => insideRing([lon, lat], ring) && !holes.some(hole => insideRing([lon, lat], hole)))
      })
    assert.equal(hit(0), early, String([lon, lat]))
    assert.equal(hit(1), later, String([lon, lat]))
  }
})
