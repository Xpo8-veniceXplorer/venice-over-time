import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { rows, rowsFor } from '../scripts/rights-check.mjs'
import { boatEditionIds } from '../src/boat-records.js'

const table = readFileSync(new URL('../docs/rights.md', import.meta.url), 'utf8').split('\n')
  .filter(line => line.startsWith('| ')).map(line => line.slice(2, line.indexOf(' | ')))

test('the rights checker gives each conjectural settlement export one row of the rights table', () => {
  // Vite names each export after its file and a content hash.
  for (const edition of ['c700', 'c840', 'c1000']) {
    const hits = rowsFor(`assets/early-settlement-${edition}-BFD4iS2P.geojson`)
    assert.equal(hits.length, 1, edition)
    assert.match(rows[hits[0]][0], new RegExp(`early-settlement-${edition}-`), edition)
  }
  assert.deepEqual(rowsFor('assets/early-settlement-c1200-BFD4iS2P.geojson'), [])
  // The medieval block exports keep their own row.
  assert.equal(rowsFor('assets/blocks-c1200.geojson-Ab12Cd34.gz').length, 1)
})

test('the rights checker gives the boat record of every edition with boats one shared row', () => {
  // Vite names each record after its file, research/data/boats/<edition>.json, and a content hash.
  const hitRows = boatEditionIds.map(edition => {
    const hits = rowsFor(`assets/${edition}-BFJB_cdV.json`)
    assert.equal(hits.length, 1, edition)
    return hits[0]
  })
  assert.equal(new Set(hitRows).size, 1)
})

test('the rights checker gives the place histories the map card loads the research directory’s row', () => {
  const hits = rowsFor('research/place-histories/ponte-di-rialto.json')
  assert.equal(hits.length, 1)
  assert.deepEqual(hits, rowsFor('research/place-forms.json'))
})

test('the rights checker gives the dated pictures on the place timelines their own row', () => {
  const hits = rowsFor('place-histories/ponte-di-rialto-1496.webp')
  assert.equal(hits.length, 1)
  assert.match(rows[hits[0]][0], /place-histories\/\*\.webp/)
})

test('every row of the rights checker is a row of the table in docs/rights.md', () => {
  for (const [label] of rows) assert.ok(table.includes(label), label)
})
