import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'

// The 1961–62 trench west of Santa Fosca held a glass workshop, then paving, then graves, and no house. It is 14.9 × 6.2 m,
// placed to about 3 m from fig. 1 of the 1962 report; the ring adds that 3 m (research/notes/early/north.md).
const ring = [[12.4184, 45.498381], [12.418476, 45.498477], [12.418702, 45.498376], [12.418626, 45.49828], [12.4184, 45.498381]].map(toLocal)

test('no conjectural building or landing stands on the workshop and graves west of Santa Fosca from c. 840 to c. 1160', () => {
  for (const edition of ['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
    const { features } = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8'))
    const built = features.filter(({ properties }) => ['roof-unit', 'landing'].includes(properties.kind))
    assert.ok(built.some(({ properties }) => properties.setting === 'torcello'), `${edition} still draws Torcello`)
    assert.deepEqual(built.filter(({ geometry }) => polygonMeetsQuad([ring], geometry.coordinates[0].slice(0, 4).map(toLocal)))
      .map(({ properties }) => properties.id), [], edition)
  }
})
