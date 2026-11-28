import test from 'node:test'
import assert from 'node:assert/strict'
import { coverageFor, evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { evidenceSources } from '../src/evidence-sources.js'
import { pipelineEvidence } from '../src/pipeline-evidence.js'

const editions = ['1997', 'today']

test('each Santa Croce 1997 and Today dated change at San Stae and the fourth bridge cites two sources', () => {
  for (const era of editions) {
    for (const site of ['san-stae', 'ponte-della-costituzione']) {
      for (const { id, sourceIds } of featureEvidence(era, site).events) {
        const distinct = new Set(sourceIds.map(sourceId => evidenceSources[sourceId]?.url))
        assert.ok(distinct.size >= 2 && !distinct.has(undefined), `${era} ${id}`)
      }
    }
  }
})

test('every mandatory Santa Croce 1997 and Today feature cites a source for each attribute', () => {
  for (const era of editions) {
    for (const id of coverageFor(era, 'santa-croce').featureIds) {
      const { attributes } = featureEvidence(era, id)
      for (const attribute of evidenceAttributes) {
        assert.ok(attributes[attribute].sourceIds.length, `${era} ${id} ${attribute}`)
        for (const sourceId of attributes[attribute].sourceIds) assert.ok(evidenceSources[sourceId]?.url, sourceId)
      }
    }
  }
})

test('a Today pipeline wall explains its outline apart from its height method in both languages', () => {
  const wall = {
    building_id: 'osm-18047380-fcd088c4f80a6ff0', tier: 'wall', evidence_id: 't6', height_source: 'period-city-today',
    position_grade: 'C', footprint_grade: 'C', height_grade: 'C', roof_grade: 'C', appearance_grade: 'C', date_grade: 'C',
  }
  const { attributes } = pipelineEvidence(wall, featureEvidence('today', 'ordinary-building'))
  for (const locale of ['en', 'it']) {
    assert.match(attributes.height.note[locale], locale === 'en' ? /median surveyed eaves/ : /mediana delle gronde/)
    for (const attribute of ['position', 'footprint', 'roof', 'appearance', 'date']) {
      assert.notEqual(attributes[attribute].note[locale], attributes.height.note[locale], `${locale} ${attribute}`)
      assert.match(attributes[attribute].note[locale], /OpenStreetMap/, `${locale} ${attribute}`)
    }
  }
  // A 1997 wall that carries the Today estimate back keeps its own note, which says so.
  const carried = pipelineEvidence({ ...wall, evidence_id: 't8', height_source: 'period-city-1997' }, featureEvidence('1997', 'ordinary-building'))
  assert.equal(carried.attributes.position.note, carried.attributes.height.note)
})
