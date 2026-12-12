import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { forecast, productionBaseline } from '../scripts/city-forecast.mjs'
import { evidenceEditionIds, productionAreas } from '../src/city-evidence.js'

test('district ownership data includes both boundary islands under the named area', () => {
  const data = JSON.parse(readFileSync(new URL('../research/data/production-areas.geojson', import.meta.url), 'utf8'))
  assert.deepEqual(new Set(data.features.map((f) => f.properties.areaId)), new Set(Object.keys(productionAreas)))
  assert.equal(data.features.find((f) => f.properties.name === 'Isola di San Giorgio Maggiore').properties.areaId, 'san-marco')
  assert.equal(data.features.find((f) => f.properties.name === 'Sacca Fisola').properties.areaId, 'giudecca')
  const district = JSON.parse(readFileSync(new URL('../research/data/district-work/castello.json', import.meta.url), 'utf8'))
  const santElena = data.features.find((f) => f.properties.name === 'Sant’Elena')
  const trace = district.features.find((f) => f.properties.id === santElena.properties.sourceTrace)
  assert.equal(santElena.properties.areaId, 'castello')
  assert.deepEqual(santElena.geometry, trace.geometry)
  assert.equal(santElena.properties.source, district.sources[trace.properties.sourceIds[0]].url)
  const port = data.features.find((f) => f.properties.name === 'Stazione Marittima')
  assert.equal(port.properties.areaId, 'santa-croce')
  assert.equal(port.properties.source, 'https://www.openstreetmap.org/way/306834563')
  assert.equal(port.properties.sourceVersion, 21)
  assert.ok(data.features.filter((f) => f !== santElena).every(({ properties, geometry }) =>
    /^https:\/\/www.openstreetmap.org\/(way|relation)\/\d+$/.test(properties.source)
      && geometry.type === 'Polygon'))
})

test('baseline separates candidate work volumes from the pilot and difficult site record', () => {
  const editionCounts = Object.fromEntries(evidenceEditionIds.map((edition) => [
    edition, Object.fromEntries(Object.keys(productionAreas).map((area) => [area, 1])),
  ]))
  const unassigned = Object.fromEntries(evidenceEditionIds.map((edition) => [edition, []]))
  const crossBoundary = Object.fromEntries(evidenceEditionIds.map((edition) => [edition, {}]))
  const baseline = productionBaseline({ editionCounts, unassigned, crossBoundary })
  assert.equal(baseline.ordinaryFeatureEditionEntries, 108)
  assert.equal(baseline.rows.length, 108)
  assert.equal(baseline.principalSiteEditionReviews, 72)
  assert.equal(baseline.principalSiteForms, 17)
  assert.equal(baseline.accademiaPilot.states['1846'], 'absent')
  assert.equal(baseline.rialtoPilot.uniqueModeledForms, 2)
  assert.equal(baseline.accademiaPilot.editionReviews, 9)
  assert.ok(baseline.arsenaleCase.eventIds.includes('join-darsena-grande'))
})

test('forecast keeps missing measurements pending and calculates workload overlap and wait dependencies', () => {
  const capacity = { historian: 20, artist: 20 }
  const tasks = [
    { id: 'research', role: 'historian', units: 40, accepted: 20, hoursPerUnit: [1, 2] },
    { id: 'archive', waitWeeks: [1, 3], after: ['research'] },
    { id: 'unblocked-art', role: 'artist', units: 20, hoursPerUnit: [1, 1] },
    { id: 'sheet-modeling', role: 'artist', units: 20, hoursPerUnit: [1, 1], after: ['archive'] },
  ]
  const result = forecast({ tasks, capacity })
  assert.equal(result.status, 'estimated')
  assert.equal(result.low.remainingWeeks, 3)
  assert.equal(result.high.remainingWeeks, 6)
  assert.deepEqual(result.high.roleHours, { historian: 40, artist: 40 })
  assert.deepEqual(result.low.criticalPath, ['research', 'archive', 'sheet-modeling'])
  const credited = forecast({ tasks: [{ id: 'pilot', role: 'artist', units: 2, accepted: 2 }], capacity: {} })
  assert.equal(credited.low.remainingWeeks, 0)
  assert.deepEqual(credited.low.roleHours, {})
  assert.deepEqual(forecast({ tasks: [{ ...tasks[0], hoursPerUnit: null }], capacity }), {
    status: 'pending', missing: ['research: hoursPerUnit'],
  })
})
