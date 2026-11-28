import assert from 'node:assert/strict'
import { test } from 'node:test'
import audit from '../public/reviews/district-audits/dorsoduro-today.json' with { type: 'json' }
import { featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { evidenceAttributes } from '../src/evidence-editions.js'
import { escape as html } from '../src/template.js'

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

test('Dorsoduro Today draw cards mark the placeholder wall tops that the Today pipeline replaced', () => {
  const placeholders = [...audit.previousOrdinary, ...audit.ordinary].filter(row => row.height?.grade === 'D')
  assert.equal(placeholders.length, 33)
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
