import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteRecord } from '../src/early-sites.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const corrections = 'research/data/early-settlement-corrections.json'
const output = edition => JSON.parse(read(outputPath(edition)))
const inRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

test('corrections B keeps c. 840, c. 1000 and c. 1100 off the later land, and no later edition inherits the correction', () => {
  const zones = JSON.parse(read('research/data/period-city/medieval-edges.json')).zones.filter(({ kind }) => kind === 'later-land')
  const rings = zones.flatMap(({ geometry }) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .map(([outer]) => outer.map(toLocal)))
  for (const edition of ['c840', 'c1000', 'c1100']) {
    const { data, own } = editionInputs(edition)
    assert.equal(data.parameters[edition].laterLand.kind, 'later-land', edition)
    assert.ok(own.some(({ path }) => path === `${corrections}#${edition}`), edition)
    const settlement = output(edition)
    for (const { geometry, properties } of settlement.features) {
      if (geometry.type !== 'Polygon') continue
      const ring = geometry.coordinates[0].slice(0, -1).map(toLocal)
      const middle = [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length)
      assert.ok(![middle, ...ring].some(point => rings.some(later => inRing(point, later))), `${edition} ${properties.id}`)
    }
    // Olivolo keeps every household.
    const olivolo = settlement.features.find(({ properties }) => properties.kind === 'block-group' && properties.setting === 'olivolo').properties
    assert.equal(olivolo.households, olivolo.households_target, edition)
  }
  for (const edition of ['c1050', 'c1120', 'c1160']) {
    assert.ok(!editionInputs(edition).own.some(({ path }) => path.startsWith(corrections)), edition)
  }
})

test('c. 1100 draws the San Salvatore di Murano hamlet of c. 1120, and c. 1120 keeps its own entry', () => {
  const hamlet = output('c1100').features.find(({ properties }) => properties.kind === 'block-group' && properties.setting === 'murano-san-salvatore')
  assert.deepEqual([hamlet.properties.households, hamlet.properties.households_target], [3, 3])
  const entries = editionInputs('c1120').data.nuclei.filter(({ id }) => id === 'murano-san-salvatore')
  assert.deepEqual(entries.map(({ editions, introducedIn }) => [Object.keys(editions), introducedIn]), [[['c1120'], 'c1120']])
})

test('the hall is dated C from c. 1000, and the later Torcello notes say c. 1100 draws the campanile and Santa Fosca', () => {
  for (const era of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
    assert.equal(/** @type {any} */ (earlySiteRecord('ducal-castrum-hall', era)).properties.grades.date, 'C', era)
  }
  for (const era of ['c1120', 'c1160']) {
    for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
      const { note } = /** @type {any} */ (earlySiteRecord(id, era)).properties
      assert.match(note.en, /drawn since c\. 1100, on the same dating/, `${era} ${id}`)
      assert.match(note.it, /dal 1100 circa, sulla stessa datazione/, `${era} ${id}`)
      assert.doesNotMatch(note.en + note.it, /leaves it out|tralascia|reading of c\. 1100|lettura del 1100/, `${era} ${id}`)
    }
  }
})
