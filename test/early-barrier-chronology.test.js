// Sant’Erasmo, the Lido and their openings in the published terrain, 421 to 1500. Constraints and sources:
// research/notes/early/gaps-lagoon-medieval-landforms.md#early-lagoon-inlets. Points are probes well inside the schematic
// outlines, not surveyed positions.
import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'
import { toLngLat, toLocal } from '../src/early-settlement-placement.js'
import { insideRing } from './support/tile-walls.js'

/** @typedef {[number, number]} Point */

const editions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500']
const late = ['c1346', '1500']

/** @param {any} feature @returns {number[][][][]} */
const polygons = ({ geometry }) => geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
/** @param {any[]} features @param {Point} point */
const at = (features, point) => features.find(feature => polygons(feature).some(([outer, ...holes]) =>
  insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))))?.properties
/** @param {string} era @param {string} zone @returns {any[]} */
const cells = (era, zone) => earlyLandscape(era).features.filter(({ properties }) => properties.zone === zone)

/** Checks the zone and class of a probe at every water level.
 * @param {string} era @param {Point} point @param {string} zone @param {string} classification */
function expect(era, point, zone, classification) {
  for (const water of ['low', 'working', 'high']) {
    const found = at(earlyLandscape(era, water).features, point)
    assert.deepEqual([found?.zone, found?.classification], [zone, classification], `${era} ${water} ${point}`)
  }
}

test('Sant’Erasmo stands on the mapped sand, and the ground to seaward is open sea', () => {
  for (const era of editions) {
    for (const point of /** @type {Point[]} */ ([[12.396, 45.4515], [12.405, 45.4535], [12.4145, 45.459], [12.4245, 45.468]])) {
      expect(era, point, 'sant-erasmo', 'land')
    }
    for (const point of /** @type {Point[]} */ ([[12.420, 45.4545], [12.430, 45.460], [12.440, 45.4685]])) expect(era, point, 'adriatic', 'channel')
  }
})

test('Sant’Erasmo keeps one footprint in every edition', () => {
  const control = cells('c700', 'sant-erasmo')
  const corners = control.flatMap(feature => polygons(feature).flat(2)).map(toLocal)
  const xs = corners.map(([x]) => x), ys = corners.map(([, y]) => y)
  /** @param {any[]} features @param {number} x @param {number} y */
  const covers = (features, x, y) => Boolean(at(features, /** @type {Point} */ (toLngLat([x, y]))))
  let inside = 0
  const eras = editions.map(era => ({ era, features: cells(era, 'sant-erasmo') }))
  for (let x = Math.min(...xs) - 1000; x < Math.max(...xs) + 1000; x += 150) {
    for (let y = Math.min(...ys) - 1000; y < Math.max(...ys) + 1000; y += 150) {
      const expected = covers(control, x, y)
      // Skip the 80 m by the edge: corners are rounded before c. 1200.
      if ([[80, 0], [-80, 0], [0, 80], [0, -80]].some(([dx, dy]) => covers(control, x + dx, y + dy) !== expected)) continue
      inside += Number(expected)
      for (const { era, features } of eras) assert.equal(covers(features, x, y), expected, `${era} ${toLngLat([x, y])}`)
    }
  }
  assert.ok(inside > 50, `${inside} places inside`)
})

test('the port by Vignole opens only from c. 1346, and San Nicolò turns south by 1500', () => {
  for (const era of editions) {
    assert.equal(cells(era, 'sant-erasmo-port').length > 0, late.includes(era), era)
    if (late.includes(era)) expect(era, [12.388, 45.451], 'sant-erasmo-port', 'channel')
    expect(era, [12.42, 45.437], era === '1500' ? 'adriatic' : 'san-nicolo-inlet', 'channel')
    expect(era, [12.402, 45.422], era === '1500' ? 'san-nicolo-southern-bend' : 'adriatic', 'channel')
  }
})

test('the Lido ends short of the sea off San Nicolò and carries San Nicolò and New Malamocco from c. 1100', () => {
  for (const era of editions) {
    expect(era, [12.3665, 45.4085], 'lido-barrier', 'land')
    expect(era, [12.396, 45.4315], 'adriatic', 'channel')
    if (editions.indexOf(era) < editions.indexOf('c1100')) continue
    for (const point of /** @type {Point[]} */ ([[12.3835, 45.4275], [12.33831, 45.37245]])) expect(era, point, 'lido-barrier', 'land')
  }
})

test('one schematic Malamocco opening lies south of San Leonardo and farther south from c. 1346', () => {
  for (const era of editions) {
    const south = late.includes(era), opening = cells(era, 'malamocco-inlet')
    expect(era, [12.3273, 45.3548], 'lido-barrier', 'land')
    expect(era, [12.322, 45.347], south ? 'lido-barrier' : 'malamocco-inlet', south ? 'land' : 'channel')
    expect(era, [12.316, 45.334], south ? 'malamocco-inlet' : 'lido-barrier', south ? 'channel' : 'land')
    for (const [, lat] of opening.flatMap(feature => polygons(feature).flat(2))) assert.equal(lat < 45.342, south, `${era} ${lat}`)
    for (const { properties: { grades } } of opening) assert.deepEqual([grades.position, grades.footprint], [era === '1500' ? 'C' : 'D', 'D'], era)
  }
})

test('the Lio Maggiore outlet of 1500 runs through the barrier to the sea at every water level', () => {
  const zone = 'lio-maggiore-inlet-reference'
  /** @type {Point[]} */
  const course = [[12.4935, 45.496], [12.498, 45.4885], [12.5015, 45.481], [12.5025, 45.475]]
  for (const [index, [lng, lat]] of course.slice(1).entries()) {
    const [fromLng, fromLat] = course[index]
    for (let step = 0; step <= 10; step++) {
      expect('1500', [fromLng + (lng - fromLng) * step / 10, fromLat + (lat - fromLat) * step / 10], zone, 'channel')
    }
  }
  // The mouth meets open sea, between two banks of the barrier.
  expect('1500', [12.503, 45.4715], 'adriatic', 'channel')
  for (const point of /** @type {Point[]} */ ([[12.494, 45.478], [12.510, 45.485]])) expect('1500', point, 'east-barrier', 'land')
})
