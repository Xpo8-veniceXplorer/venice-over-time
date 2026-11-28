import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { auditPlan, auditResult } from '../scripts/evidence-audit.mjs'
import { areaReview } from '../src/area-review.js'

const read = path => JSON.parse(readFileSync(new URL('../public' + path, import.meta.url), 'utf8'))

test('the Castello 1997 and Today editor draws reproduce from their populations and match their records', () => {
  for (const era of ['1997', 'today']) {
    const { draw, record, draws, score } = read(`/reviews/ordinary/castello-${era}.json`)
    const { populationIds: ordinaryIds, run, inventoryComplete } = draw
    assert.equal(createHash('sha256').update(JSON.stringify(ordinaryIds)).digest('hex'), draw.populationSha256)
    const plan = auditPlan({ eraId: era, area: 'castello', run, ordinaryIds, inventoryComplete })
    assert.deepEqual([plan.ordinary, plan.mandatory, plan.population], [draw.ordinary, draw.mandatory, draw.population], era)
    assert.deepEqual(draws.map(row => row.id), plan.ordinary, era)
    const result = auditResult(plan, draw.findings)
    assert.deepEqual([result.status, result.checked, result.failed], [draw.toolScore.status, draw.toolScore.checked, draw.toolScore.failed], era)
    // Each sampled attribute in the draw rows is the finding scored above.
    const failed = draws.flatMap(row => Object.values(row.attributes)).filter(attribute => !attribute.supportsGrade).length
    assert.equal(failed, score.ordinaryFailed, era)
    const editor = read(record)
    assert.deepEqual([editor.stage, editor.status, editor.gradeScore], ['editor', 'corrections-required', score], era)
    assert.ok(score.combinedFailurePercentAfterCorrection > score.threshold, era)
  }
})

test('the Castello 1997 and Today stage records form valid registry entries with distinct reviewers', () => {
  for (const era of ['1997', 'today']) {
    const recorded = Object.fromEntries(['research', 'artist', 'editor'].map(stage => {
      const audit = read(`/reviews/district-audits/castello-${era}-${stage}.json`)
      assert.deepEqual([audit.key, audit.stage, audit.record], [`castello/${era}`, stage, `/reviews/district-audits/castello-${era}-${stage}.json`])
      assert.deepEqual(audit.registryEntry, { status: audit.status, reviewer: audit.reviewer, date: audit.date, note: audit.note, record: audit.record })
      assert.ok(audit.note.en && audit.note.it && audit.note.en !== audit.note.it)
      return [stage, audit.registryEntry]
    }))
    const { review, status } = areaReview('castello', era, recorded)
    assert.equal(new Set(Object.values(recorded).map(entry => entry.reviewer)).size, 3)
    assert.deepEqual([review.research.status, review.artist.status, review.editor.status, status],
      ['corrections-required', 'corrections-required', 'corrections-required', 'open'])
  }
})
