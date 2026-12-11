import assert from 'node:assert/strict'
import test from 'node:test'
import { placeEvents } from '../src/evidence-landmarks.js'
import { evidenceSources } from '../src/evidence-sources.js'
import catalogue from '../research/data/period-city/events.json' with { type: 'json' }

// Dated observations on the place cards that date the same change as an entry in the dated event list.
// The 1933 Accademia observation dates the opening alone, while the event's primary record, Miozzi's report of
// March 1932, dates the design, so that card keeps its own source and label.
const pairs = [
  ['ponte-di-rialto', 1588, 'rialto-stone-bridge'],
  ['il-redentore', 1577, 'redentore-built'],
  ['il-redentore', 1592, 'redentore-built'],
  ['ponte-dell-accademia', 1854, 'accademia-iron-bridge'],
  ['ponte-degli-scalzi', 1858, 'scalzi-iron-bridge'],
  ['ponte-degli-scalzi', 1934, 'scalzi-stone-bridge'],
  ['santa-maria-della-salute', 1687, 'salute-built'],
  ['giardini-della-biennale', 1907, 'biennale-first-pavilions'],
  ['ponte-di-rialto', 1591, 'rialto-stone-bridge'],
  ['campanile-di-san-marco', 1902, 'campanile-collapse'],
  ['campanile-di-san-marco', 1912, 'campanile-rebuilt'],
  ['ponte-della-costituzione', 2008, 'ponte-della-costituzione'],
]
const byId = Object.fromEntries(catalogue.events.map(event => [event.id, event]))
// The basis of a date under the dated-change rule (test/dated-change-rule.test.js).
const status = event => event.primaryRecord ? 'primary-record' : event.corroborationPending ? 'lead' : 'corroborated'

test('a place observation that dates a catalogued change cites its sources and carries the basis of its date', () => {
  for (const [place, year, id] of pairs) {
    const event = byId[id]
    const observation = placeEvents[place].find(({ earliest }) => earliest === year)
    assert.ok(observation, `${place} ${year}`)
    // A contemporary written record that a reviewer read keeps that more specific label.
    if (observation.status === 'contemporary-record') assert.ok(event.primaryRecord, `${place} ${year}`)
    else assert.equal(observation.status, status(event), `${place} ${year}`)
    const linked = [...new Set([event.primaryRecord, ...event.secondarySources].filter(source => source?.url).map(({ url }) => url))]
    const cited = observation.sourceIds.map(sourceId => evidenceSources[sourceId].url)
    for (const url of linked) assert.ok(cited.includes(url), `${place} ${year} cites ${url}`)
    assert.equal(new Set(cited).size, cited.length, `${place} ${year} lists a link twice`)
  }
})
