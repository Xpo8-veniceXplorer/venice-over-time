import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { coverageRows, productionAreas } from '../src/city-evidence.js'
import { islandAreas } from '../src/island-evidence.js'
import { cityBounds, cityModelBounds, insideBounds, insideModel } from '../src/lagoon-coverage.js'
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
// Every wall of the z14 tiles, which hold each wall of the model at least once.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => tileFeatures(14, Number(x), Number(file.slice(0, -4)))))
  .map(({ properties }) => properties).filter(properties => properties.tier === 'wall')

test('the five island areas join the production areas with names, extents and 40 area–editions', () => {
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
  assert.equal(rows.length, 40)
  for (const row of rows) {
    // Island rows carry their own geometry notes, not the city's 1808 or Austrian pipelines.
    assert.doesNotMatch(row.geometry.en, /1808|Austrian|ARPAV/, `${row.areaId}/${row.eraId}`)
    assert.equal(Object.keys(row.grades).length, 6)
    if (row.eraId !== 'today') assert.ok(Object.values(row.grades).every(grade => grade === 'D'), `${row.areaId}/${row.eraId}`)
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
