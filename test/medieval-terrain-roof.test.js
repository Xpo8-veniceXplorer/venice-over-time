import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'

// The Dorsoduro c. 1346 review found the Dorsoduro shore, the Grand Canal and the Rivoalto flats with roof D.
test('c. 1200 and c. 1346 terrain carries no roof grade in any water scenario', () => {
  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      for (const { properties } of earlyLandscape(era, water).features) {
        assert.equal(properties.grades.roof, 'N', `${era} / ${water} / ${properties.id}`)
      }
    }
  }
})
