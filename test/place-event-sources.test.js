import assert from 'node:assert/strict'
import test from 'node:test'
import { placeEvents } from '../src/evidence-landmarks.js'
import { evidenceSources } from '../src/evidence-sources.js'
import catalogue from '../research/data/period-city/events.json' with { type: 'json' }

// Place observations that date the same change as an entry in the dated event list.
const pairs = [
  ['ponte-di-rialto', 1588, 'rialto-stone-bridge'],
  ['il-redentore', 1577, 'redentore-built'],
  ['il-redentore', 1592, 'redentore-built'],
  ['ponte-dell-accademia', 1854, 'accademia-iron-bridge'],
  ['ponte-dell-accademia', 1933, 'accademia-timber-bridge'],
  ['ponte-degli-scalzi', 1858, 'scalzi-iron-bridge'],
  ['ponte-degli-scalzi', 1934, 'scalzi-stone-bridge'],
  ['santa-maria-della-salute', 1687, 'salute-built'],
  ['giardini-della-biennale', 1907, 'biennale-first-pavilions'],
]
const byId = Object.fromEntries(catalogue.events.map(event => [event.id, event]))
// The basis of a date under the dated-change rule (test/dated-change-rule.test.js).
const status = event => event.primaryRecord ? 'primary-record' : event.corroborationPending ? 'lead' : 'corroborated'

test('a place observation that dates a catalogued change cites its sources and carries the basis of its date', () => {
  for (const [place, year, id] of pairs) {
    const event = byId[id]
    const observation = placeEvents[place].find(({ earliest }) => earliest === year)
    assert.ok(observation, `${place} ${year}`)
    assert.equal(observation.status, status(event), `${place} ${year}`)
    // A card lists each link once, so a source given twice in the catalogue appears once.
    const linked = [...new Set([event.primaryRecord, ...event.secondarySources].filter(source => source?.url).map(({ url }) => url))]
    const cited = observation.sourceIds.map(sourceId => evidenceSources[sourceId].url)
    assert.deepEqual(cited.slice(0, linked.length), linked, `${place} ${year}`)
    assert.equal(new Set(cited).size, cited.length, `${place} ${year} lists a link twice`)
  }
})
