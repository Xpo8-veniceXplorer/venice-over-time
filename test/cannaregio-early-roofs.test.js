import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteRecord } from '../src/early-sites.js'

test('the Cannaregio channel, marsh and ground of c. 1200 and c. 1346 have no roof', () => {
  // Cannaregio c. 1346 final review: open water, marsh and ground take roof N, as they already do in c. 1200.
  const features = {
    'medieval-cannaregio-channel': ['c1200', 'c1346'],
    'medieval-cannaregio-north-marsh': ['c1200', 'c1346'],
    'medieval-misericordia-marsh': ['c1200'],
    'medieval-misericordia-land': ['c1346'],
  }
  for (const [id, eras] of Object.entries(features)) {
    for (const era of eras) {
      const { kind, grades } = earlySiteRecord(id, era).properties
      assert.ok(['water', 'marsh', 'land'].includes(kind), `${era} ${id}`)
      assert.equal(grades.roof, 'N', `${era} ${id}`)
    }
  }
})
