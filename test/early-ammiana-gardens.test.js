import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { insideFootprint, waterLevels } from '../src/state.js'

// A boundary of May 1152 names the gardens of Ammiana by the bridge of San Lorenzo. It fixes no plot and no bridge line, so
// c. 1160 alone shows a small dry patch on the shore of Santa Cristina that faces the Motta San Lorenzo.
const era = 'c1160'
const zone = 'ammiana-gardens'
const islandCore = [12.454, 45.5088]
const cunicci = [12.4553, 45.5131]
const motta = [12.4613508, 45.5033053]

const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : type === 'Polygon' ? [coordinates] : []
const holds = ([ring, ...holes], point) => insideFootprint(point, ring) && !holes.some(hole => insideFootprint(point, hole))
const cellsAt = (features, point) => features.filter(({ geometry }) => polygonsOf(geometry).some(polygon => holds(polygon, point)))
const zonesAt = (features, point) => cellsAt(features, point).map(({ properties }) => properties.zone)
const metres = ([lon, lat], [lon0, lat0]) => Math.hypot((lon - lon0) * Math.cos(lat0 * Math.PI / 180), lat - lat0) * 111195
const between = (a, b, share) => a.map((value, axis) => value + (b[axis] - value) * share)

/** The one garden record, its outline and its middle. */
function garden(water = 'working') {
  const records = earlyLandscape(era, water).features.filter(({ properties }) => properties.zone === zone)
  assert.equal(records.length, 1, `${zone} in ${era}: re-run research/data/early-lagoon/build.py`)
  const polygons = polygonsOf(records[0].geometry)
  assert.equal(polygons.length, 1, 'one patch')
  const [outline] = polygons[0]
  const middle = [0, 1].map(axis => {
    const values = outline.map(point => point[axis])
    return (Math.min(...values) + Math.max(...values)) / 2
  })
  return { properties: records[0].properties, outline, middle }
}

test('only c. 1160 draws the gardens, and the same spot stays covered by one cell in every edition', () => {
  const { middle } = garden()
  for (const id of earlyEditionIds) {
    const { features } = earlyLandscape(id)
    assert.equal(features.some(({ properties }) => properties.zone === zone), id === era, id)
    assert.deepEqual(zonesAt(features, middle), [id === era ? zone : 'ammiana'], id)
    // The island itself is dry here in the later editions, so leaving the patch out loses no land.
    if (['c1200', 'c1346'].includes(id)) assert.equal(cellsAt(features, middle)[0].properties.classification, 'land', id)
  }
})

test('the gardens lie on the main island of Santa Cristina, on the side facing the Motta', () => {
  const { outline, middle } = garden()
  const { features } = earlyLandscape(era)
  const island = features.filter(({ properties }) => properties.zone === 'ammiana')
    .flatMap(({ geometry }) => polygonsOf(geometry)).find(polygon => holds(polygon, islandCore))
  assert.ok(island && !holds(island, cunicci), 'main island, apart from the Motta dei Cunicci')
  // A ring just outside the patch stays on that island.
  for (const point of outline) assert.ok(holds(island, between(middle, point, 1.2)), `off the island at ${point}`)
  assert.ok(metres(middle, motta) < metres(islandCore, motta))
})

test('the gardens are dry at low and working water and marsh at high water', () => {
  assert.deepEqual(Object.fromEntries(waterLevels.map(water => [water, garden(water).properties.classification])),
    { low: 'land', working: 'land', high: 'marsh' })
})

test('the record grades the place and date C and the rest D, and counts in the northern lagoon', () => {
  const { properties } = garden()
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'C' })
  assert.equal(properties.basis, 'schematic')
  assert.ok(properties.sourceIds.includes('ammiana-orti'))
  for (const text of Object.values(earlyLandscapeSources['ammiana-orti'].note)) assert.match(text, /1152/)
  assert.deepEqual(earlyEvidence({ eraId: era, id: properties.id }).areaIds, ['northern-lagoon'])
})

test('open water parts the gardens from the Motta, and no house or bridge is invented there', () => {
  const { outline, middle } = garden()
  const { features } = earlyLandscape(era)
  const crossing = Array.from({ length: 101 }, (_, k) => between(middle, motta, k / 100))
  assert.deepEqual(zonesAt(features, motta), ['ammiana-motta'])
  assert.ok(crossing.some(point => cellsAt(features, point)
    .some(({ properties }) => ['mudflat', 'channel'].includes(properties.classification))), 'no water between')

  const settlement = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${era}.geojson`, import.meta.url), 'utf8'))
  const drawn = [...earlySiteFeatures(era).features, ...settlement.features]
  assert.ok(settlement.features.length)
  // Everything drawn keeps clear of the gardens and of the gap, up to the shore of the Motta.
  const gap = crossing.filter(point => !zonesAt(features, point).includes('ammiana-motta'))
  const pointsOf = coordinates => typeof coordinates[0] === 'number' ? [coordinates] : coordinates.flatMap(pointsOf)
  const intruders = drawn.filter(({ geometry }) =>
    pointsOf(geometry.coordinates).some(point => insideFootprint(point, outline) || gap.some(at => metres(point, at) < 10)) ||
    [...outline, ...gap].some(point => polygonsOf(geometry).some(polygon => holds(polygon, point))))
  assert.deepEqual(intruders.map(({ id, properties }) => properties.id ?? id), [])
})
