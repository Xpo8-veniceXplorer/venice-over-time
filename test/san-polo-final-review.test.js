import assert from 'node:assert/strict'
import test from 'node:test'
import { featureEvidence } from '../src/city-evidence.js'
import { earlySiteRecord } from '../src/early-sites.js'
import { cadastre1808 } from '../src/cadastre-1808.js'
import { evidenceSources } from '../src/evidence-sources.js'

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

// The San Polo and Santa Croce final reviews failed six fill years that rested on Zucchetta's lists alone.
test('the six fill cards cite an independent dated source beside the 1808 cadastre', () => {
  // The ranges and grades come from the re-baked event surfaces: each range runs between independent dated sources.
  // The card cites every linked source of the event, the 1808 cadastre first as its primary record, and the atlas's own
  // record of each dated source in place of the event list's entry with the same link (I11 bake).
  for (const [event, added, range, grade] of [
    ['rio-de-le-carampane-fill', ['combatti-1846-san-polo'], [1808, 1846], 'B'],
    ['rio-de-san-silvestro-fill', ['combatti-1846-san-polo'], [1808, 1846], 'B'],
    ['rio-de-sant-aponal-fill', ['combatti-1846-san-polo'], [1808, 1846], 'B'],
    ['rio-dei-nomboli-fill', ['combatti-1846-san-polo'], [1808, 1846], 'B'],
    ['rio-de-l-isola-san-giacomo-fill', ['caniato-2000-rio-de-l-isola'], [1966, 1968], 'C'],
    ['rio-de-sant-andrea-piazzale-roma-fill', ['1913', 'mase-orthophoto-1994-1998'], [1913, 1996], 'C'],
  ]) {
    const { events, attributes } = featureEvidence('1500', event + '-before')
    assert.deepEqual(events.map(({ id }) => id), ['period-city-' + event], event)
    const [lead, ...others] = events[0].sourceIds
    assert.equal(evidenceSources[lead].url, cadastre1808.doi, event)
    assert.deepEqual(others.filter(id => added.includes(id)), added, event)
    assert.equal(new Set(events[0].sourceIds.map(id => evidenceSources[id].url)).size, events[0].sourceIds.length, event)
    assert.deepEqual([events[0].earliest, events[0].latest, attributes.date.grade, events[0].status], [...range, grade, 'primary-record'], event)
  }
})
