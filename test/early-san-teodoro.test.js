import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlySiteFeatures } from '../src/early-sites.js'

const read = path => JSON.parse(readFileSync(new URL('../research/data/' + path, import.meta.url), 'utf8'))
const only = era => {
  const found = earlySiteFeatures(era).features.filter(({ properties }) => /teodoro/.test(properties.id))
  assert.deepEqual(found.map(({ properties }) => properties.id), ['san-teodoro-early-church'], era)
  return found[0]
}

test('San Teodoro stands as a volume at c. 1000 and c. 1050, its survival after 976 inferred (C)', () => {
  for (const era of ['c1000', 'c1050']) {
    const { geometry, properties: { kind, height, grades } } = only(era)
    assert.deepEqual([geometry.type, kind, height, grades.position, grades.date], ['Polygon', 'building', 7, 'C', 'C'], era)
  }
})

test('San Teodoro is a locator without a volume from c. 1100, after the Contarini rebuilding', () => {
  for (const era of ['c1100', 'c1120', 'c1160']) {
    const { geometry, properties: { kind, height, grades } } = only(era)
    assert.deepEqual([geometry.type, kind, height], ['Point', 'locator', 0], era)
    assert.deepEqual(grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'C' }, era)
  }
})

test('San Teodoro is yes-c from c. 1100 and keeps its 80 m disc', () => {
  for (const [packet, eras] of Object.entries({ 'early-1000-1100': ['c1100'], 'early-1120': ['c1100', 'c1120'], 'early-1160': ['c1120', 'c1160'] })) {
    const parish = read(packet + '.json').parishes.find(({ id }) => id === 'san-teodoro')
    for (const era of eras) assert.equal(parish[era], 'yes-c', `${packet} ${era}`)
  }
  for (const era of ['c1100', 'c1120', 'c1160']) {
    const discs = read(`early-lagoon/rivoalto-archipelago-${era}.json`).method.discs.filter(([id]) => id === 'san-teodoro')
    assert.deepEqual(discs.map(([, , radius]) => radius), [80], era)
  }
  // San Secondo has a dated grant. San Giacomo in Paludo comes after this edition.
  const statuses = read('early-1120.json').parishes.map(({ c1120 }) => c1120)
  assert.deepEqual(['yes', 'yes-c'].map(status => statuses.filter(value => value === status).length), [48, 6])
})
