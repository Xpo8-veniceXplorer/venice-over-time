import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { auditPlan, auditResult } from '../scripts/evidence-audit.mjs'
import { coverageFor, evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { evidenceSources } from '../src/evidence-sources.js'

const editions = ['1997', 'today']
const read = path => JSON.parse(readFileSync(new URL('../public' + path, import.meta.url), 'utf8'))

test('every mandatory Cannaregio 1997 and Today feature cites a source for each attribute', () => {
  for (const era of editions) {
    for (const id of coverageFor(era, 'cannaregio').featureIds) {
      const { attributes } = featureEvidence(era, id)
      for (const attribute of evidenceAttributes) {
        assert.ok(attributes[attribute].sourceIds.length, `${era} ${id} ${attribute}`)
        for (const sourceId of attributes[attribute].sourceIds) assert.ok(evidenceSources[sourceId]?.url, sourceId)
      }
    }
  }
})

test('the street over the Rio di San Leonardo has no roof and gives its reasons', () => {
  for (const era of editions) {
    const { height, roof } = featureEvidence(era, 'rio-terra-san-leonardo').attributes
    assert.equal(roof.grade, 'N')
    assert.equal(height.grade, 'C')
    for (const locale of ['en', 'it']) {
      assert.match(roof.note[locale], locale === 'en' ? /no roof/ : /non ha copertura/)
      assert.match(height.note[locale], locale === 'en' ? /surrounding ground/ : /terreno circostante/)
    }
    // The 1997 and Today bridge is masonry; only its predecessor was timber.
    const { note } = featureEvidence(era, 'ponte-delle-guglie')
    assert.match(note.en, /earlier timber crossing is inferred\. The masonry arch/)
    assert.match(note.it, /precedente ponte ligneo è ipotetico\. L’arcata in muratura/)
  }
})

test('the Cannaregio 1997 and Today editor draws reproduce from their populations and match their records', () => {
  for (const [era, file] of [['1997', '/reviews/ordinary/cannaregio-1997-draws.json'], ['today', '/reviews/ordinary/cannaregio-today-draws.json']]) {
    const { draw, record } = read(file)
    const { populationIds: ordinaryIds, run, inventoryComplete } = draw
    assert.equal(createHash('sha256').update(JSON.stringify(ordinaryIds)).digest('hex'), draw.populationSha256)
    const plan = auditPlan({ eraId: era, area: 'cannaregio', run, ordinaryIds, inventoryComplete })
    assert.deepEqual([plan.ordinary, plan.mandatory, plan.population], [draw.ordinary, draw.mandatory, draw.population], era)
    assert.deepEqual(draw.samples.map(({ id }) => id), draw.ordinary)
    const score = auditResult(plan, draw.findings)
    assert.deepEqual([score.checked, score.failed], [draw.score.checked, draw.score.failed], era)
    assert.equal(score.status, 'corrections-required')
    const editor = read(record)
    assert.deepEqual([editor.stage, editor.status, editor.score.failed], ['editor', 'corrections-required', score.failed], era)
    assert.deepEqual(editor.failures, draw.findings.filter(finding => !finding.supportsGrade))
    // The San Leonardo street fixed in this branch now passes in both draws.
    assert.ok(draw.findings.filter(({ id }) => id === 'rio-terra-san-leonardo').every(({ supportsGrade }) => supportsGrade))
  }
})
