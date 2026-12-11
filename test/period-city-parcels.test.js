import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { islandAreas } from '../src/island-evidence.js'
import { gunzipSync } from 'node:zlib'

const attributes = ['appearance', 'date', 'footprint', 'height', 'position', 'roof']
const data = new URL('../research/data/period-city/', import.meta.url)

/** @param {Record<string, number>} counts @param {string} key */
function increment(counts, key) {
  counts[key] = (counts[key] ?? 0) + 1
}

test('the 1846 parcel export is traceable and reconciles to its summary', () => {
  const compressed = readFileSync(new URL('parcels-1846.geojson.gz', data))
  const summary = JSON.parse(readFileSync(new URL('parcels-1846-summary.json', data), 'utf8'))
  const { type, features, sources } = JSON.parse(gunzipSync(compressed).toString())
  const areas = JSON.parse(readFileSync(new URL('../research/data/production-areas.geojson', import.meta.url), 'utf8'))
  const cadastre = JSON.parse(readFileSync(new URL('../public/cadastre/source.json', import.meta.url), 'utf8'))
  /** @type {Record<string, number>} */
  // The 1808 register maps no island area (scripts/period_city/parcels_1846.py, production_areas).
  const byArea = Object.fromEntries(areas.features.filter(({ properties }) => !Object.hasOwn(islandAreas, properties.areaId))
    .map(({ properties }) => [properties.areaId, 0]))
  /** @type {Record<string, number>} */
  const byPersistence = {}
  /** @type {Record<string, number>} */
  const byHeightSource = {}
  /** @type {Record<string, Record<string, number>>} */
  const byGrade = Object.fromEntries(attributes.map(attribute => [attribute, {}]))
  let lastId = ''
  let passages = 0

  assert.equal(compressed.readUInt32LE(4), 0)
  assert.equal(type, 'FeatureCollection')
  assert.equal(features.length, cadastre.counts.building + cadastre.counts.sottoportico)
  for (const row of features) {
    const { id, area, kind, first, last, height, storeys, roof, ridge_deg, persistence, grades, note, base } = row.properties
    assert.equal(row.type, 'Feature')
    assert.ok(['Polygon', 'MultiPolygon'].includes(row.geometry.type))
    assert.match(id, /^epfl1808-(?:\d+(?:-(?:way|relation)-\d+)?|unassigned-(?:way|relation)-\d+)$/)
    assert.ok(id > lastId)
    lastId = id
    assert.ok(Object.hasOwn(byArea, area))
    assert.equal(kind, 'building')
    assert.deepEqual([first, last], [2, 5])
    assert.ok(Number.isFinite(height) && height > (base ?? 0))
    assert.ok(Number.isInteger(storeys) && storeys > 0)
    assert.equal(roof, 'pitched')
    assert.ok(ridge_deg >= 0 && ridge_deg < 180)
    assert.ok(['casa', 'casa-a-schiera', 'palazzetto', 'palazzo', 'institutional', 'industrial', 'church'].includes(row.properties.type))
    assert.ok(['persisted', 'modified', 'gone'].includes(persistence))
    assert.ok(note.en?.length && note.it?.length)
    assert.deepEqual(Object.keys(grades).sort(), attributes)
    assert.deepEqual(Object.keys(row.properties.sources).sort(), attributes)
    for (const attribute of attributes) {
      assert.match(grades[attribute], /^[ABC]$/)
      const ids = row.properties.sources[attribute]
      assert.ok(Array.isArray(ids) && ids.length > 0 && ids.every(source => sources[source]?.url))
      increment(byGrade[attribute], grades[attribute])
    }
    const heightSources = row.properties.sources.height
    const surveyed = heightSources.includes('arpav-ctrn-edifici')
    if (surveyed && heightSources.length === 1) {
      assert.equal(persistence, 'persisted')
      assert.match(note.en, /carried back from CTRN \(2007 or earlier\); footprint unchanged since 1808/)
    } else {
      assert.equal(height, Number(((base ?? 0) + storeys * 3.1).toFixed(2)))
    }
    if (base !== undefined) {
      assert.equal(base, 3.1)
      passages += 1
    }
    increment(byArea, area)
    increment(byPersistence, persistence)
    // The floors that the 1808 register names set a minimum above the area or neighbour estimate.
    const register = heightSources[0] === 'epfl-1808'
    if (register) assert.match(note.en, /^The 1808 register names the (first|second|third|fourth|fifth|sixth|seventh|eighth|ninth) floor of this parcel/)
    increment(byHeightSource, register ? 'register' : surveyed ? (heightSources.length === 1 ? 'ctrn' : 'neighbor') : 'typology')
  }

  assert.equal(passages, cadastre.counts.sottoportico)
  assert.equal(byArea.giudecca, 0)
  assert.equal(summary.features, features.length)
  assert.equal(summary.gzipBytes, compressed.length)
  const changed = features.find(row => row.properties.id === 'epfl1808-5162').properties
  assert.equal(changed.grades.footprint, 'C')
  assert.ok(changed.sources.footprint.includes('ASVE_MA_003280'))
  assert.ok(changed.sources.date.includes('ASVE_MA_003280'))
  assert.match(changed.note.en, /parcel subdivision/)
  assert.match(changed.note.it, /suddivisione catastale/)
  assert.deepEqual(summary.byArea, byArea)
  assert.deepEqual(summary.byPersistence, byPersistence)
  assert.deepEqual(summary.byHeightSource, byHeightSource)
  assert.deepEqual(summary.byGrade, byGrade)
  for (const [area, counts] of Object.entries(summary.inputByArea)) {
    assert.equal(counts.building + counts.sottoportico, byArea[area])
  }
  for (const source of Object.values(summary.modern)) {
    for (const counts of Object.values(source.byArea)) {
      assert.equal(counts.footprints, counts.matched + counts.new + counts.outside1808Coverage)
    }
    assert.equal(source.byArea.giudecca.new, 0)
    assert.equal(Object.values(source.historicalCoverage).reduce((sum, count) => sum + count, 0), features.length)
  }
})
