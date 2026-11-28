import assert from 'node:assert/strict'
import test from 'node:test'
import { featureEvidence } from '../src/city-evidence.js'
import { earlySiteRecord } from '../src/early-sites.js'

// The final San Polo review found open ground, marsh and water graded with a placeholder roof.
test('San Polo ground, marsh and water in c. 1200 and c. 1346 grade the roof not applicable', () => {
  const roofless = {
    c1200: ['medieval-rialto-west-bank', 'medieval-rialto-market-open', 'medieval-badoer-low-ground', 'medieval-grand-canal'],
    c1346: ['medieval-rialto-west-bank', 'medieval-rialto-market-open', 'medieval-badoer-remnant', 'medieval-frari-rio', 'medieval-grand-canal'],
  }
  for (const [eraId, ids] of Object.entries(roofless)) {
    for (const id of ids) {
      const { kind, grades } = earlySiteRecord(id, eraId).properties
      assert.ok(['land', 'marsh', 'water'].includes(kind), `${eraId} ${id}`)
      assert.equal(grades.roof, 'N', `${eraId} ${id}`)
    }
  }
})

test('the cleared 1913 Pescaria campo grades its height and roof not applicable', () => {
  const { attributes, note } = featureEvidence('1913', 'san-polo-pescaria-cleared-campo-1913')
  assert.equal(attributes.height.grade, 'N')
  assert.equal(attributes.roof.grade, 'N')
  assert.match(note.en, /height and roof are inapplicable/)
})
