import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'

const root = new URL('../data/period-city/', import.meta.url)
const data = name => JSON.parse(readFileSync(new URL(name, root), 'utf8'))
const artifact = name => {
  const bytes = readFileSync(new URL(name, root))
  assert.equal(bytes.readUInt32LE(4), 0, 'gzip modification time')
  const json = gunzipSync(bytes).toString()
  return JSON.parse(json)
}

test('modern height lookup and 1997 stock have traceable, non-placeholder heights', () => {
  const today = artifact('today-heights.json.gz')
  const historical = artifact('city-1997.geojson.gz')
  const summary = data('modern-summary.json')
  const checks = data('1997-aerial-checks.json')
  const inventory = data('post-1997.json')
  const keys = Object.keys(today)
  const idPattern = /^osm-\d+-[0-9a-f]{16}$/
  assert.equal(keys.length, summary.today.total)
  assert.deepEqual(keys, [...keys].sort())
  for (const [id, entry] of Object.entries(today)) {
    assert.match(id, idPattern)
    assert.ok(Number.isFinite(entry.height) && entry.height > 0, id)
    assert.equal(entry.grade, {
      'arpav-ctrn-edifici': 'A',
      'osm-height': 'B',
      'osm-levels': 'C',
      'ctrn-block-median': 'C',
      'ctrn-type-median': 'C'
    }[entry.source], id)
  }

  const attributes = ['appearance', 'date', 'footprint', 'height', 'position', 'roof']
  const features = new Map(historical.features.map(feature => [feature.id, feature]))
  assert.equal(historical.type, 'FeatureCollection')
  assert.equal(historical.edition, '1997-09-17')
  assert.equal(features.size, historical.features.length)
  assert.equal(features.size, summary.city1997.total)
  for (const [id, { properties, geometry }] of features) {
    assert.ok(today[id], id)
    assert.equal(properties.building_id, id)
    assert.equal(properties.first, 6)
    assert.equal(properties.last, 6)
    assert.ok(['Polygon', 'MultiPolygon'].includes(geometry.type), id)
    assert.ok(Number.isFinite(properties.height) && properties.height > 0, id)
    assert.equal(properties.area, today[id].area)
    assert.ok(properties.type && properties.note.en && properties.note.it, id)
    assert.deepEqual(Object.keys(properties.grades), attributes)
    assert.deepEqual(Object.keys(properties.sources), attributes)
    for (const name of attributes) {
      assert.ok(['B', 'C'].includes(properties.grades[name]), id)
      assert.ok(properties.sources[name].length > 0, id)
      assert.ok(properties.sources[name].every(source => historical.sources[source]), id)
    }
    assert.equal(properties.grades.height, properties.height_source === 'arpav-ctrn-edifici' ? 'B' : 'C', id)
    if (properties.height_source === 'ctrn-block-median') assert.ok(properties.surveyIds.length, id)
  }

  for (const entry of inventory.entries) {
    assert.ok(entry.sourceUrl.startsWith('https://') && Object.keys(entry.date).length, entry.id)
    for (const id of entry.buildingIds) {
      assert.ok(today[id], id)
      if (entry.action === 'omit' || entry.action === 'handled-by-bake') assert.ok(!features.has(id), id)
      if (entry.action === 'unresolved' && features.has(id)) {
        assert.equal(features.get(id).properties.grades.height, 'C', id)
      }
    }
  }

  assert.ok(!features.has('osm-2526376932-4679db2e23631b5d'), 'Campanile model')
  assert.ok(!features.has('osm-4307632002-898437d3eae43291'), 'Salute dome model')
  assert.ok(!features.has('osm-19269730-a80af33be9cb7afb'), 'Accademia platform')
  assert.ok(!features.has('osm-19269730-d1f9d46499b7d838'), 'Accademia platform')

  assert.ok(checks.buildings.length >= 40)
  assert.ok(checks.buildings.filter(row => today[row.buildingId].grade === 'A').length >= 40)
  assert.equal(new Set(checks.buildings.map(row => row.view)).size, 7)
  for (const row of checks.buildings) {
    const view = checks.views[row.view]
    assert.deepEqual(view.flights.map(flight => flight.date), ['1996-08', '1998-07-09'])
    assert.equal(view.mapUrls.length, 2)
    assert.ok(row.note.en && row.note.it)
    const { grades } = features.get(row.buildingId).properties
    assert.equal(grades.date, row.result === 'consistent' ? 'B' : 'C', row.buildingId)
    if (row.result !== 'consistent') assert.equal(grades.height, 'C', row.buildingId)
  }
})
