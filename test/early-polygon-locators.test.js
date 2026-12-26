// A site marker stands where excavation gives a position but no plan. The polygon audit accepts it only as one point at
// ground level, and holds every drawn record to the same checks as before.
import assert from 'node:assert/strict'
import test from 'node:test'
import { auditEarlyPolygons, checkSite } from '../scripts/audit-early-polygons.mjs'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { earlySiteFeatures } from '../src/early-sites.js'

const baptistery = 'torcello-baptistery-first'
const { rows, sources } = earlyInventory()

/**
 * The audit errors of a stored record after `change` alters a copy of it.
 * @param {string} era @param {string} id @param {(feature: any) => void} [change]
 */
function errorsFor(era, id, change = () => {}) {
  const feature = structuredClone(earlySiteFeatures(era).features.find(({ properties }) => properties.id === id))
  assert.ok(feature, `${id} ${era}`)
  change(feature)
  const { errors, polygons } = checkSite(feature, era, rows.filter(row => row.eraId === era), sources)
  return [...errors, ...polygons.flatMap(part => part.errors)]
}

test('the first Torcello baptistery passes the audit as a marker without a plan', () => {
  const { editions } = auditEarlyPolygons()
  for (const era of ['c700', 'c840']) {
    const { sites, totals } = editions.find(({ eraId }) => eraId === era)
    const record = sites.find(({ id }) => id === baptistery)
    assert.equal(record.kind, 'locator', era)
    assert.deepEqual([record.errors, record.polygons, record.placeholderAttributes], [[], [], []], era)
    assert.equal(totals.geometryErrors, 0, era)
  }
})

test('a marker must be one finite point inside the map', () => {
  const ring = [[12.41, 45.49], [12.42, 45.49], [12.42, 45.5], [12.41, 45.49]]
  for (const geometry of [
    { type: 'Point', coordinates: [] },
    { type: 'Point', coordinates: [12.418953] },
    { type: 'Point', coordinates: [12.418953, 45.498454, 3] },
    { type: 'Point', coordinates: [NaN, 45.498454] },
    { type: 'Point', coordinates: ['12.418953', 45.498454] },
    { type: 'Point', coordinates: [45.498454, 12.418953] },
    { type: 'Point', coordinates: [12.2, 45.498454] },
    { type: 'Point', coordinates: [12.6, 45.498454] },
    { type: 'Point', coordinates: [12.418953, 45.3] },
    { type: 'Point', coordinates: [12.418953, 45.6] },
    { type: 'MultiPoint', coordinates: [[12.418953, 45.498454]] },
    { type: 'Polygon', coordinates: [ring] },
    { type: 'MultiPolygon', coordinates: [[ring]] },
  ]) {
    assert.deepEqual(errorsFor('c700', baptistery, feature => { feature.geometry = geometry }),
      ['invalid-locator-point'], JSON.stringify(geometry))
  }
})

test('a marker has no height or base', () => {
  for (const change of [{ height: 3 }, { height: -1 }, { height: undefined }, { height: '0' }, { base: -1 }, { base: 1 }]) {
    const errors = errorsFor('c840', baptistery, feature => Object.assign(feature.properties, change))
    assert.ok(errors.includes('locator-with-height'), JSON.stringify(change))
  }
})

test('a marker grades its position and date and nothing else', () => {
  const invalid = {
    position: ['N', 'B', undefined], date: ['N', 'B', undefined],
    footprint: ['C', 'D', undefined], height: ['C', 'D', undefined], roof: ['C', 'D', undefined], appearance: ['C', 'D', undefined],
  }
  for (const [attribute, grades] of Object.entries(invalid)) for (const grade of grades) {
    assert.deepEqual(errorsFor('c700', baptistery, feature => { feature.properties.grades[attribute] = grade }),
      ['invalid-locator-grade'], `${attribute} ${grade}`)
  }
})

test('a marker still needs both languages', () => {
  assert.deepEqual(errorsFor('c700', baptistery, feature => { feature.properties.note.it = '' }), ['missing-translation'])
})

test('a drawn record gains nothing from the marker rules', () => {
  const drawn = 'altinum-forum'
  assert.deepEqual(errorsFor('421', drawn), [])
  const point = { type: 'Point', coordinates: [12.418953, 45.498454] }
  assert.deepEqual(errorsFor('421', drawn, feature => { feature.geometry = point }), ['missing-polygon'])
  for (const attribute of ['position', 'footprint', 'height', 'appearance', 'date']) {
    assert.deepEqual(errorsFor('421', drawn, feature => { feature.properties.grades[attribute] = 'N' }),
      ['invalid-pre-900-grade'], attribute)
  }
  assert.deepEqual(errorsFor('421', drawn, feature => { feature.geometry.coordinates[0].pop() }), ['open-or-short-ring'])
  assert.deepEqual(errorsFor('421', drawn, feature => { feature.properties.height = 5 }), ['inconsistent-extrusion'])
  // Without the marker kind, the same point and grades fail as an undrawn record.
  assert.deepEqual(errorsFor('c700', baptistery, feature => { feature.properties.kind = 'block' }),
    ['invalid-pre-900-grade', 'missing-polygon'])
})
