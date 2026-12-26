import assert from 'node:assert/strict'
import test from 'node:test'
import north from '../research/data/early-north.json' with { type: 'json' }
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { readControls } from '../scripts/altinum-registration.mjs'

const quarter = 'altinum-campo-rialto-late'

test('the c. 540 record puts the excavated quarter at Ghiacciaia, east of the monuments', () => {
  const { note } = earlySiteRecord(quarter, 'c540').properties
  assert.match(note.en, /lies in this locality, east of the monumental quarter/)
  assert.match(note.it, /si trova in questa località, a est del quartiere monumentale/)
  assert.doesNotMatch(note.en, /West of Ghiacciaia/)
  assert.doesNotMatch(note.it, /A ovest della Ghiacciaia/)
})

test('the fourth- or fifth-century demolition belongs to the second house, not to the apsed building', () => {
  const { note } = earlySiteRecord(quarter, 'c540').properties
  assert.match(note.en, /apsed building of 20 × 14\.5 m replaced a demolished house there from the second or third century, and was probably still standing in 421\. A second house was demolished while the apsed building was in use\. Its robber trenches held material from the fourth or fifth century onward/)
  assert.match(note.it, /Dal II o III secolo un edificio absidato di 20 × 14,5 m vi sostituì una casa demolita, e nel 421 era probabilmente ancora in piedi\. Una seconda casa fu demolita mentre l’edificio absidato era in uso\. Le sue fosse di spoliazione contenevano materiali dal IV o V secolo in poi/)
})

test('the unplotted apsed building has no outline of its own in either edition', () => {
  const citing = north.features.filter(({ properties }) => properties.sourceIds.includes('altinum-campo-rialto'))
  assert.deepEqual(citing.map(({ properties }) => properties.id), [quarter])
  assert.equal(citing[0].properties.height, 0)
  assert.ok(!earlySiteFeatures('421').features.some(({ properties }) => properties.id === quarter))
})

test('a hull cut by its search window is not graded as an imaged footprint', () => {
  const { traces } = readControls()
  for (const id of ['altinum-theatre', 'altinum-odeon']) {
    const [, radius, x, y] = traces[id].method.match(/within (\d+) pixels of \((\d+), (\d+)\)/).map(Number)
    const corners = traces[id].pixelPolygons[0][0].slice(0, -1)
    // Outlines follow pixel edges, so a corner within a pixel of the limit was cut by it.
    const cut = corners.filter(([px, py]) => Math.hypot(px - x, py - y) >= radius - 1)
    assert.ok(cut.length > corners.length / 2, id)
    for (const era of ['421', 'c540']) {
      const { grades, note } = earlySiteRecord(id, era).properties
      assert.equal(grades.footprint, 'C', `${era}/${id}`)
      assert.match(note.en, /not the building’s measured edge/)
      assert.match(note.it, /non il margine misurato dell’edificio/)
    }
  }
})
