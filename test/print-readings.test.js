import assert from 'node:assert/strict'
import test from 'node:test'
import sanPolo from '../research/data/period-city/bridges-1500/san-polo.json' with { type: 'json' }
import towers from '../research/data/period-city/bell-tower-readings-1500.json' with { type: 'json' }
import controls from '../research/data/woodcut-controls.json' with { type: 'json' }
import names from '../research/data/woodcut-labels.json' with { type: 'json' }
import { campoBridges, printLabels } from '../src/print-readings.js'

const proofPixel = ([x, y]) => [Math.round(x * controls.proof.width), Math.round(y * controls.proof.height)]

test('the five Campo San Polo markers follow the arches read on the print, excluding duplicate VPC entries', () => {
  const arches = sanPolo.holds.filter(row => row.reason === 'no-present-outline')
  assert.deepEqual(arches.map(row => row.vpc), ['2322', '2324', '2326', '2327', '2329'])
  assert.ok(arches.every(row => row.pixelSource === 'read'))
  assert.deepEqual(campoBridges.crossings.map(proofPixel), arches.map(row => row.pixel))
  assert.deepEqual(campoBridges.at, campoBridges.crossings[2])
  assert.ok(printLabels.includes(campoBridges))
  for (const locale of ['en', 'it']) {
    assert.match(campoBridges.name[locale], /campo San Polo/i)
    assert.match(campoBridges.note[locale], /27 .* 1761/)
  }
})

test('Santa Marta retains one searchable tower label on its directly read shaft, with the other VPC labels unchanged', () => {
  const tower = towers.readings.find(row => row.name.en === 'Santa Marta')
  assert.equal(tower.identification, 'confirmed')
  assert.equal(tower.form, 'spire')
  const labels = printLabels.filter(label => label.vpc === tower.vpc)
  assert.equal(labels.length, 1)
  assert.equal(labels[0].type, 'bell-tower')
  assert.deepEqual(proofPixel(labels[0].at), tower.pixel)
  assert.match(labels[0].note.en, /spire/)
  assert.match(labels[0].note.it, /cuspide/)
  const other = label => label.vpc !== tower.vpc && label !== campoBridges
  assert.deepEqual(printLabels.filter(other), names.labels.filter(other))
})
