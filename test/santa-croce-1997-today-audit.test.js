import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { auditPlan, auditResult } from '../scripts/evidence-audit.mjs'
import { coverageFor, evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { placeEvents } from '../src/evidence-landmarks.js'
import { evidenceSources } from '../src/evidence-sources.js'
import { pipelineEvidence } from '../src/pipeline-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { reader } from '../src/template.js'

const editions = ['1997', 'today']

test('each Santa Croce 1997 and Today dated change at San Stae and the fourth bridge cites two sources', () => {
  for (const era of editions) {
    for (const site of ['san-stae', 'ponte-della-costituzione']) {
      for (const { id, sourceIds } of featureEvidence(era, site).events) {
        const distinct = new Set(sourceIds.map(sourceId => evidenceSources[sourceId]?.url))
        assert.ok(distinct.size >= 2 && !distinct.has(undefined), `${era} ${id}`)
      }
      // The reader labels them as corroborated, not as leads still needing a record.
      for (const [locale, label] of [['en', 'Two independent sources'], ['it', 'Due fonti indipendenti']]) {
        const card = featureCard(era, site, locale)
        assert.equal(card.split(label).length - 1, 2, `${era} ${site} ${locale}`)
      }
    }
  }
})

test('the Santa Lucia demolition and station competition show their sourced ranges in the evidence and the public reader', () => {
  const ranges = { 'santa-lucia-1861': [1860, 1863], 'santa-lucia-1934': [1934, 1935] }
  for (const { id, earliest, latest } of placeEvents['santa-lucia']) assert.deepEqual([earliest, latest], ranges[id], id)
  for (const locale of ['en', 'it']) {
    const article = reader(locale).match(/<article id="read-santa-lucia">.*?<\/article>/s)[0]
    for (const { id, sourceIds } of placeEvents['santa-lucia']) {
      const [earliest, latest] = ranges[id]
      assert.ok(article.includes(`<h3>${earliest}–${String(latest).slice(2)} · `), `${locale} ${id}`)
      for (const sourceId of sourceIds) assert.ok(article.includes(`href="${evidenceSources[sourceId].url}"`), `${locale} ${sourceId}`)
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
  // Evidence keys are numbered by the bake, so find them by their notes.
  const { records } = JSON.parse(readFileSync(new URL('../research/data/period-city/tile-evidence.json', import.meta.url), 'utf8'))
  const keyFor = (kind, phrase) => Object.keys(records).find(key => records[key].kind === kind && records[key].note.en.startsWith(phrase))
  const blockMedian = keyFor('city-today', 'The height is the median surveyed eaves of the matched neighbours')
  const carriedBack = keyFor('city-1997', 'The 1997 pipeline has no entry for this component')
  assert.ok(blockMedian && carriedBack)
  const wall = {
    building_id: 'osm-18047380-fcd088c4f80a6ff0', tier: 'wall', evidence_id: blockMedian, height_source: 'period-city-today',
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
  const carried = pipelineEvidence({ ...wall, evidence_id: carriedBack, height_source: 'period-city-1997' }, featureEvidence('1997', 'ordinary-building'))
  assert.equal(carried.attributes.position.note, carried.attributes.height.note)
})

test('the Santa Croce 1997 and Today editor draws reproduce from their populations and match their records', () => {
  const read = path => JSON.parse(readFileSync(new URL('../public' + path, import.meta.url), 'utf8'))
  for (const [era, file, status] of [
    ['1997', '/reviews/ordinary/santa-croce-1997-draws.json', 'corrections-required'],
    ['today', '/reviews/ordinary/santa-croce-today.json', 'passed'],
  ]) {
    const { draw, record } = read(file)
    const { populationIds: ordinaryIds, run, inventoryComplete } = draw
    assert.equal(createHash('sha256').update(JSON.stringify(ordinaryIds)).digest('hex'), draw.populationSha256)
    const plan = auditPlan({ eraId: era, area: 'santa-croce', run, ordinaryIds, inventoryComplete })
    assert.deepEqual([plan.ordinary, plan.mandatory, plan.population], [draw.ordinary, draw.mandatory, draw.population], era)
    const score = auditResult(plan, draw.findings)
    assert.deepEqual([score.checked, score.failed], [draw.score.checked, draw.score.failed], era)
    assert.equal(score.status, status)
    assert.equal(score.failureRate > 0.02, status !== 'passed')
    const editor = read(record)
    assert.deepEqual([editor.stage, editor.status, editor.score.failed], ['editor', status, score.failed], era)
    assert.deepEqual(editor.failures, draw.findings.filter(finding => !finding.supportsGrade))
  }
})
