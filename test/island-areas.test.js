import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { coverageRows, productionAreas } from '../src/city-evidence.js'
import { islandAreas, islandCoverage } from '../src/island-evidence.js'
import { cityBounds, cityModelBounds, insideBounds, insideModel } from '../src/lagoon-coverage.js'
import { pipelineEvidence } from '../src/pipeline-evidence.js'
import { districtCamera, islandOrbit } from '../src/review-cameras.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const islandIds = Object.keys(islandAreas)
const areas = read('research/data/production-areas.geojson').features
const islands = areas.filter((/** @type {any} */ { properties }) => islandIds.includes(properties.areaId))
/** @param {number[]} point */
const islandOf = point => islands.find((/** @type {any} */ { geometry }) =>
  insideRing(/** @type {[number, number]} */ (point), geometry.coordinates[0]) &&
  !geometry.coordinates.slice(1).some((/** @type {number[][]} */ hole) => insideRing(/** @type {[number, number]} */ (point), hole)))?.properties.areaId
// Every wall of the z14 tiles, which hold each wall of the model at least once, with its rings in degrees.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => {
    const y = Number(file.slice(0, -4))
    return tileFeatures(14, Number(x), y).map(feature => ({ feature, x: Number(x), y }))
  }))
  .filter(({ feature }) => feature.properties.tier === 'wall')
  .map(({ feature, x, y }) => ({ ...feature.properties, rings: () => {
    const { geometry } = feature.toGeoJSON(x, y, 14)
    return geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
  } }))
const stock = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/island-stock.geojson.gz', import.meta.url)))).features
/** Metres between a point and a ring's edges, near Venice. @param {number[]} point @param {number[][]} ring */
function ringDistance([px, py], ring) {
  let best = Infinity
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1].map((value, k) => (value - [px, py][k]) * [78100, 111100][k])
    const [bx, by] = ring[i].map((value, k) => (value - [px, py][k]) * [78100, 111100][k])
    const length = (bx - ax) ** 2 + (by - ay) ** 2
    const t = length ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / length)) : 0
    best = Math.min(best, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)))
  }
  return best
}

test('the five island areas join the production areas with names, extents and 45 area–editions', () => {
  assert.deepEqual(islandIds, ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands'])
  for (const id of islandIds) {
    assert.ok(Object.hasOwn(productionAreas, id), id)
    assert.ok(islands.some((/** @type {any} */ { properties }) => properties.areaId === id), id)
    assert.ok(islandAreas[/** @type {keyof typeof islandAreas} */ (id)].label.it, id)
  }
  // San Michele and San Cristoforo stay with the San Michele work, Pellestrina outside the plan.
  for (const name of ['San Michele', 'San Cristoforo', 'Isola di Pellestrina']) assert.ok(!islands.some((/** @type {any} */ { properties }) => properties.name === name), name)
  assert.equal(islandOf([12.3520, 45.4585]), 'murano')
  assert.equal(islandOf([12.4167, 45.4855]), 'burano-torcello')
  assert.equal(islandOf([12.3730, 45.4345]), 'sant-erasmo')
  assert.equal(islandOf([12.3680, 45.4130]), 'lido')
  assert.equal(islandOf([12.3574, 45.4186]), 'minor-islands')
  const rows = coverageRows.filter(row => islandIds.includes(row.areaId))
  assert.equal(rows.length, 45)
  for (const row of rows) {
    // Island rows carry their own geometry notes, not the city's 1808 or Austrian pipelines.
    assert.doesNotMatch(row.geometry.en, /1808|Austrian|ARPAV/, `${row.areaId}/${row.eraId}`)
    assert.equal(Object.keys(row.grades).length, 6)
    // An edition without dated input draws no island building and grades D; one with input takes the input's grades.
    // c. 1600 is built back from c. 1729 (scripts/period_city/c1600.py), so it takes c. 1729's.
    const entry = read(`research/data/islands/${row.areaId}.json`).editions[row.eraId === 'c1600' ? 'c1729' : row.eraId]
    if (entry) assert.deepEqual(row.grades, entry.grades, `${row.areaId}/${row.eraId}`)
    else if (row.eraId !== 'today') assert.ok(Object.values(row.grades).every(grade => grade === 'D'), `${row.areaId}/${row.eraId}`)
  }
})

test('island stock draws nothing before Today until the area’s dated input supplies the edition', () => {
  const inputs = Object.fromEntries(islandIds.map(id => [id, read(`research/data/islands/${id}.json`)]))
  for (const [id, input] of Object.entries(inputs)) {
    assert.equal(input.area, id)
    assert.ok(!Object.hasOwn(input.editions, 'today'), id)
  }
  const early = walls.filter(wall => {
    const area = islandOf([wall.building_lon, wall.building_lat])
    if (!area) return false
    return eras.slice(wall.first, Math.min(wall.last, 6) + 1).some(era => !Object.hasOwn(inputs[area].editions, era))
  })
  // Certosa's modern outlines stood from 1500 to 1913 before the area joined sant-erasmo.
  assert.deepEqual(early.map(wall => `${wall.building_id}/${eras[wall.first]}`), [])
  for (const id of islandIds) {
    assert.ok(walls.some(wall => wall.first === 7 && wall.island_area === id && islandOf([wall.building_lon, wall.building_lat]) === id), id)
  }
})

test('stock stands only in the city rectangle and the island areas, never on the mainland, Pellestrina or the Treporti shore', () => {
  const outside = walls.filter(wall => !insideBounds([wall.building_lon, wall.building_lat], cityBounds) && !wall.island_area)
  assert.deepEqual(outside.map(wall => wall.building_id), [])
  // Each island wall has its footing on its own area's registered polygons, whatever its tag says: a vertex inside
  // them or, for the tile's quantized edge, within a metre of them.
  const off = walls.filter(wall => wall.island_area).filter(wall => {
    const own = islands.filter((/** @type {any} */ { properties }) => properties.areaId === wall.island_area)
    return !wall.rings().flat().some(point => own.some((/** @type {any} */ { geometry }) =>
      insideRing(/** @type {[number, number]} */ (point), geometry.coordinates[0]) || ringDistance(point, geometry.coordinates[0]) < 1))
  })
  assert.deepEqual([...new Set(off.map(wall => wall.building_id))], [])
  // Every piece of the island stock has its own ID, so a keep or remove list selects one wall.
  const ids = stock.map((/** @type {any} */ item) => item.properties.id)
  assert.equal(new Set(ids).size, ids.length)
  const metres = (/** @type {number[]} */ [a, b], /** @type {number[]} */ [c, d]) => Math.hypot((a - c) * 78100, (b - d) * 111100)
  const excluded = {
    'Tessera airport': [12.3520, 45.5050], 'Campalto village': [12.2960, 45.4740], 'Mestre, San Giuliano': [12.2750, 45.4720],
    'Porto Marghera, Isola dei Petroli': [12.2660, 45.4510], 'Treporti': [12.4500, 45.4650], 'Punta Sabbioni': [12.4250, 45.4400],
    'Pellestrina, Santa Maria del Mare': [12.3150, 45.3300],
  }
  for (const [name, point] of Object.entries(excluded)) {
    assert.ok(!walls.some(wall => metres(point, [wall.building_lon, wall.building_lat]) < 400), name)
    assert.ok(!insideModel(point), name)
  }
})

test('the stock summary counts the stock’s own grades, and a type only OpenStreetMap gives grades appearance C', () => {
  const summary = read('research/data/period-city/island-stock-summary.json')
  for (const id of islandIds) {
    const own = stock.filter((/** @type {any} */ item) => item.properties.area === id)
    for (const [attribute, counts] of Object.entries(summary.areas[id].byGrade)) {
      /** @type {Record<string, number>} */
      const tally = {}
      for (const item of own) tally[item.properties.grades[attribute]] = (tally[item.properties.grades[attribute]] ?? 0) + 1
      assert.deepEqual(tally, counts, `${id} ${attribute}`)
    }
  }
  // The footprint's size gives only a house or a small building (scripts/island-stock.py, kind_of). What a site model leaves
  // of its church's footprint takes no type from that church (MODEL_REMNANTS).
  const typed = stock.filter((/** @type {any} */ item) => !['house', 'small'].includes(item.properties.kind) && !item.properties.modelRemnant)
  assert.ok(typed.length)
  assert.deepEqual(typed.filter((/** @type {any} */ item) => item.properties.grades.appearance !== 'C').map((/** @type {any} */ item) => item.properties.id), [])
})

test('named island buildings take their dated heights Today, and roof-only outlines grade appearance D', () => {
  /** @param {string} id */
  const wall = id => stock.find((/** @type {any} */ item) => item.properties.id === id)?.properties
  // The Excelsior and the Des Bains in place of a LiDAR proxy of a low part, the Hungaria in place of OpenStreetMap's
  // four storeys and Malamocco's bell tower in place of the storey rule (lido-today-independent.json).
  const dated = {
    'island-ctrn-c44d9675-c3ae-474c-b8fb-2f3f8648a818': [18.6, ['baedeker-1913-hotels', 'nicoletto-2024']],
    'island-ctrn-31ff4c39-5c7a-4b2e-a5ab-ff13da9b0345': [18.6, ['nicoletto-2024', 'osm-islands-2026-12-11']],
    'island-ctrn-8d90cdac-66cf-41e8-9529-b75a78ca3f83': [20, ['nicoletto-2024', 'osm-islands-2026-12-11']],
    'island-ctrn-945ceb48-5b36-4797-9227-8d904d93b01f': [19, ['levi-1890']],
    'island-ctrn-b9479446-ec5f-45cc-94c5-f9c72fff1f30': [32, ['levi-1890-murano']],
  }
  for (const [id, [metres, sources]] of Object.entries(dated)) {
    const props = wall(id)
    assert.deepEqual([props.height, props.method, props.grades.height], [metres, 'dated-height', 'C'], id)
    assert.deepEqual(props.heightSources.map((/** @type {any} */ source) => source.id), sources, id)
    assert.ok(props.heightNote.en && props.heightNote.it && props.heightNote.en !== props.heightNote.it, id)
  }
  assert.deepEqual(stock.filter((/** @type {any} */ item) => item.properties.method === 'dated-height')
    .map((/** @type {any} */ item) => item.properties.id).sort(), Object.keys(dated).sort())
  const tower = 'island-ctrn-b9479446-ec5f-45cc-94c5-f9c72fff1f30'
  const today = walls.find(w => w.building_id === tower && w.first === 7)
  assert.deepEqual([today.height, today.taper_rise, today.height_method], [32, 14, 'dated-height'])
  const previous = walls.find(w => w.building_id === tower && w.first === 6)
  assert.equal(previous.height, 6.2)
  const record = pipelineEvidence(previous, { events: [], attributes: {} })
  assert.match(record.form.en, /storey rule/)
  assert.match(record.form.it, /regola dei piani/)
  assert.equal(record.attributes.height.grade, 'D')
  assert.match(record.attributes.height.note.en, /two storeys/)
  assert.match(record.attributes.height.note.it, /due piani/)
  assert.match(pipelineEvidence(today, { events: [], attributes: {} }).form.en, /height from a dated source/)
  for (const locale of ['en', 'it']) assert.match(wall(tower).heightNote[locale], /46 m/)
  const centre = maplibregl.MercatorCoordinate.fromLngLat([today.building_lon, today.building_lat])
  for (const z of [12, 13, 14, 15, 16]) {
    const tiers = tileFeatures(z, Math.floor(centre.x * 2 ** z), Math.floor(centre.y * 2 ** z))
      .map(feature => feature.properties).filter(p => p.building_id === tower && p.tier === 'spire-overview')
    assert.ok(tiers.length && tiers.every(p => p.first === 7 && p.last === 7))
    assert.equal(Math.max(...tiers.map(p => p.height)), 46)
  }
  // An open roof such as Burano's waterbus-stop shelter is drawn as a closed pavilion, so its appearance is D.
  const burano = wall('island-ctrn-d4ffcd2c-af5d-4bed-8006-bc0d9fe024ae')
  assert.deepEqual([burano.openRoof, burano.kind, burano.grades.appearance], [true, 'small', 'D'])
  const open = stock.filter((/** @type {any} */ item) => item.properties.openRoof)
  assert.deepEqual(open.filter((/** @type {any} */ item) => item.properties.grades.appearance !== 'D' || item.properties.kind !== 'small'), [])
  /** @type {Record<string, number>} */
  const byArea = {}
  for (const item of open) byArea[item.properties.area] = (byArea[item.properties.area] ?? 0) + 1
  assert.deepEqual(byArea, { murano: 15, 'burano-torcello': 13, 'sant-erasmo': 2, lido: 4, 'minor-islands': 2 })
  // The Ottagono Alberoni rampart's survey outline carries no roof on any orthophoto since 1994 (minor-islands-1997-independent.json).
  assert.equal(wall('island-ctrn-b8d364fe-5910-45b4-b2e5-1f34d7c00a7c'), undefined)
  // What the Torcello cathedral and Santi Maria e Donato models leave of the footprints their church outlines typed.
  for (const id of ['island-ctrn-e55fecc1-d72b-4b70-b856-4efb5776c127', 'island-ctrn-d993b7d3-b36b-4544-a02e-33a29f6fb9ec']) {
    assert.deepEqual([wall(id).kind, wall(id).grades.appearance, wall(id).modelRemnant], ['church', 'D', true], id)
  }
  // The summary counts the stock's own height methods.
  const summary = read('research/data/period-city/island-stock-summary.json')
  for (const id of islandIds) {
    /** @type {Record<string, number>} */
    const tally = {}
    for (const item of stock.filter((/** @type {any} */ item) => item.properties.area === id)) tally[item.properties.method] = (tally[item.properties.method] ?? 0) + 1
    assert.deepEqual(tally, summary.areas[id].byHeightMethod, id)
  }
})

test('each island area’s Today note counts the height of every drawn wall', () => {
  const summary = read('research/data/period-city/island-stock-summary.json')
  for (const id of islandIds) {
    for (const locale of /** @type {const} */ (['en', 'it'])) {
      const note = islandCoverage(id, 'today').note[locale]
      const counts = [...note.slice(note.indexOf(locale === 'en' ? 'Heights:' : 'Altezze:')).split('.')[0].matchAll(/\d+/g)]
        .map(match => Number(match[0])).filter(count => count !== 2008)
      assert.equal(counts.reduce((sum, count) => sum + count, 0), summary.areas[id].drawnWalls, `${id} ${locale}`)
    }
  }
})

test('every island review camera opens inside the model, and each orbit circles its landmark’s footprint', () => {
  for (const id of islandIds) {
    for (const approach of ['overview', 'boundary']) assert.ok(insideModel(districtCamera(id, approach).center), `${id} ${approach}`)
    const [{ center }] = islandOrbit(id)
    assert.ok(insideModel(center), id)
    assert.ok(stock.some((/** @type {any} */ { properties, geometry }) => properties.area === id &&
      (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
        .some((/** @type {number[][][]} */ [shell]) => insideRing(/** @type {[number, number]} */ (center), shell))), id)
  }
})

test('the model covers the city and every island area, and the status knows the islands from the mainland', () => {
  for (const { geometry, properties } of islands) {
    for (const point of geometry.coordinates[0]) assert.ok(insideBounds(point, cityModelBounds), properties.name)
  }
  const views = { Murano: [12.3530, 45.4560], Burano: [12.4170, 45.4855], 'Lido, Santa Maria Elisabetta': [12.3680, 45.4130],
    Alberoni: [12.3180, 45.3450], 'Sant’Erasmo': [12.4100, 45.4600], Certosa: [12.3670, 45.4320], Rialto: [12.3359, 45.4380] }
  for (const [name, point] of Object.entries(views)) assert.ok(insideModel(point), name)
  // The building tiles cover the model's bounds, so a request over open water finds an empty tile, not an error.
  for (let z = 12; z <= 16; z++) {
    const world = 2 ** z
    const nw = maplibregl.MercatorCoordinate.fromLngLat([cityModelBounds[0], cityModelBounds[3]])
    const se = maplibregl.MercatorCoordinate.fromLngLat([cityModelBounds[2], cityModelBounds[1]])
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        assert.ok(existsSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)), `${z}/${x}/${y}`)
      }
    }
  }
})
