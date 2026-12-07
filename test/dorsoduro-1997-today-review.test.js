import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import audit from '../public/reviews/district-audits/dorsoduro-today.json' with { type: 'json' }
import { featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { evidenceAttributes } from '../src/evidence-editions.js'
import { escape as html } from '../src/template.js'
import { gunzipSync } from 'node:zlib'

const todayHeights = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/today-heights.json.gz', import.meta.url))))
const city1997 = Object.fromEntries(JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/city-1997.geojson.gz', import.meta.url))))
  .features.map(({ id, properties }) => [id, properties]))
// The pipeline value each edition's re-bake applies. A 1997 wall without a 1997 row carries the Today estimate back.
const pipelineHeight = { 6: id => city1997[id]?.height ?? todayHeights[id]?.height, 7: id => todayHeights[id]?.height }
const pipelineSource = { 6: 'period-city-1997', 7: 'period-city-today' }

test('The Salute and San Stae landing shelters cite sources for every graded attribute', () => {
  for (const id of ['osm-19269730-97040a654017b1be', 'osm-19269730-4e070eaacc71335a']) {
    for (const era of ['1997', 'today']) {
      const record = featureEvidence(era, id)
      for (const attribute of evidenceAttributes) {
        assert.ok(record.attributes[attribute].sourceIds.length, `${era} / ${id} / ${attribute}`)
      }
    }
  }
})

test('Open landing decks and the Accademia footways grade their roof not applicable, with a reason', () => {
  const decks = [['1997', 'salute-landing-deck-1997'], ['today', 'salute-landing-deck-today'], ['1997', 'san-stae-landing-deck-1997'],
    ['today', 'san-stae-landing-deck-today'], ['today', 'accademia-platform-connections']]
  for (const [era, id] of decks) {
    const { roof } = featureEvidence(era, id).attributes
    assert.equal(roof.grade, 'N', id)
    assert.ok(roof.sourceIds.length, id)
    assert.match(roof.note.en, /no roof/, id)
    assert.match(roof.note.it, /non ha(nno)? copertura/, id)
  }
})

test('Dorsoduro Today draw cards mark the placeholder wall tops that the Today pipeline replaced', () => {
  const placeholders = [...audit.previousOrdinary, ...audit.ordinary].filter(row => row.height?.grade === 'D')
  assert.equal(placeholders.length, 33)
  // The note holds only while the pipeline draws every one of these walls.
  for (const row of placeholders) {
    const layer = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${row.wall.tile}.pbf`, import.meta.url)))).layers.buildings
    const walls = Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties)
      .filter(p => p.building_id === row.id && p.tier === 'wall' && p.first <= 7 && p.last >= 7)
    assert.ok(walls.length && walls.every(p => p.height_source === 'period-city-today' && p.height_grade === 'C'), `draw ${row.draw}`)
  }
  const notes = {
    en: 'The Today height pipeline has since replaced this placeholder. The height grade below describes the wall as drawn now.',
    it: 'La pipeline delle altezze di Oggi ha poi sostituito questo valore provvisorio. Il grado dell’altezza riportato più sotto descrive il muro come è disegnato ora.',
  }
  for (const locale of /** @type {const} */ (['en', 'it'])) {
    for (const row of placeholders) {
      const card = featureCard('today', 'ordinary-building', locale, { building_id: row.id, tier: 'wall' })
      assert.ok(card.includes(html(notes[locale])), `draw ${row.draw}`)
    }
    const measured = audit.ordinary.find(row => row.height?.grade === 'C')
    const card = featureCard('today', 'ordinary-building', locale, { building_id: measured.id, tier: 'wall' })
    assert.ok(!card.includes(html(notes[locale])))
  }
})

test('A 1997 review wall with a pipeline height is not labelled schematic', () => {
  const wall = {
    building_id: 'osm-18047380-e9822143a0b169b9', tier: 'wall', base: 0, height: 14.7, first: 6, last: 6,
    height_source: 'period-city-1997', height_grade: 'C', ordinary_review: 'unlocated', wall_height: 14.7,
  }
  const placeholder = { ...wall, height_source: 'atlas-modern-massing', height_grade: 'D' }
  for (const [locale, schematic, plain] of [['en', 'Schematic wall height', 'Wall height'], ['it', 'Altezza schematica del muro', 'Altezza del muro']]) {
    const card = featureCard('1997', 'ordinary-building', locale, wall)
    assert.ok(!card.includes(schematic))
    assert.ok(card.includes(plain + ' · '))
    assert.ok(featureCard('1997', 'ordinary-building', locale, placeholder).includes(schematic + ' · '))
  }
})

const stageRecord = (era, stage) =>
  JSON.parse(readFileSync(new URL(`../public/reviews/district-audits/dorsoduro-${era}-${stage}.json`, import.meta.url), 'utf8'))

test('The Dorsoduro 1997 and Today stage records draw the 5% sample from active walls and score every finding', () => {
  for (const [era, slot] of /** @type {const} */ ([['1997', 6], ['today', 7]])) {
    const records = ['research', 'artist', 'editor'].map(stage => stageRecord(era, stage))
    assert.equal(new Set(records.map(record => record.reviewer)).size, 3)
    const independent = stageRecord(era, 'independent')
    assert.ok(!records.some(record => record.reviewer.toLowerCase() === independent.reviewer.toLowerCase()))
    assert.equal(independent.registryEntry.record, `/reviews/district-audits/dorsoduro-${era}-independent.json`)
    assert.deepEqual(independent.registryEntry.note, independent.note)
    for (const text of [...independent.reasons, ...independent.openItems]) assert.ok(text.en && text.it && text.en !== text.it)
    for (const [index, record] of records.entries()) {
      assert.equal(record.key, `dorsoduro/${era}`)
      assert.equal(record.record, `/reviews/district-audits/dorsoduro-${era}-${['research', 'artist', 'editor'][index]}.json`)
      assert.ok(record.note.en && record.note.it && record.note.en !== record.note.it)
    }
    const editor = records[2]
    const { population, ordinaryCount, mandatoryCount } = editor.sampling
    assert.equal(ordinaryCount, Math.max(30, Math.ceil(population * 0.05)))
    assert.equal(editor.ordinary.length, ordinaryCount)
    assert.equal(editor.mandatory.length, mandatoryCount)
    assert.deepEqual(editor.ordinary.map(row => row.draw), Array.from({ length: ordinaryCount }, (_, i) => i + 1))
    const layers = new Map()
    for (const row of editor.ordinary) {
      const walls = row.tiles.flatMap(tile => {
        if (!layers.has(tile)) {
          const layer = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${tile}.pbf`, import.meta.url)))).layers.buildings
          layers.set(tile, Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties))
        }
        return layers.get(tile).filter(p => p.building_id === row.id && p.tier === 'wall' && p.first <= slot && slot <= p.last)
      })
      if (slot === 7) {
        // Today no longer draws the CTRN survey walls, which also split the stock outlines into more parts.
        if (!walls.length) {
          assert.ok(row.id.startsWith('ctrn-'), `${era} draw ${row.draw}`)
          continue
        }
        assert.ok(walls.length <= row.parts, `${era} draw ${row.draw}`)
      } else assert.equal(walls.length, row.parts, `${era} draw ${row.draw}`)
      // The stage records keep the heights they reviewed. The re-bake after the CTRN attachment (PR #256)
      // applies the new 1997 and Today estimates, so a pipeline wall carries its lookup value. A tall component
      // that keeps its tagged extract height (osm-render-height) and a wall outside the pipeline keep the
      // reviewed height.
      for (const [part, wall] of walls.entries()) {
        if (wall.height_source === pipelineSource[slot] && wall.height_method !== 'osm-render-height') {
          assert.ok(Math.abs(wall.height - pipelineHeight[slot](row.id)) < 0.006, `${era} draw ${row.draw} part ${part}`)
        } else {
          assert.equal(wall.height, row.tileHeightM, `${era} draw ${row.draw} part ${part}`)
        }
      }
      for (const attribute of evidenceAttributes) {
        const finding = row.attributes[attribute]
        const tileGrade = walls[0][attribute + '_grade'] ?? 'C'
        // The re-bake applied the pending bake corrections: pipeline grades replace reviewed D grades, and Today
        // publishes the mapped outline at B (research/notes/city/period-city-modern.md). A grade may only improve.
        if (finding.grade !== tileGrade) {
          const pipeline = slot === 7 && attribute === 'footprint' ? 'B' : 'C'
          assert.ok(tileGrade === pipeline && 'ABCD'.indexOf(pipeline) < 'ABCD'.indexOf(finding.grade) &&
            walls[0].height_source === pipelineSource[slot], `${era} draw ${row.draw} ${attribute}`)
        }
        for (const id of finding.sourceIds) assert.ok(editor.sources[id], id)
      }
    }
    const findings = [...editor.ordinary, ...editor.mandatory].flatMap(row => Object.values(row.attributes))
      .filter(finding => finding.outcome !== 'not-applicable')
    const failed = findings.filter(finding => finding.outcome.startsWith('fails'))
    assert.equal(editor.gradeScore.applicableChecks, findings.length)
    assert.equal(editor.gradeScore.failed, failed.length)
    assert.equal(editor.gradeScore.failedOverclaim, failed.filter(finding => finding.outcome === 'fails-overclaim').length)
    assert.equal(editor.status, failed.length / findings.length > 0.02 ? 'corrections-required' : 'passed')
  }
})
