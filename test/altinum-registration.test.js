import assert from 'node:assert/strict'
import test from 'node:test'
import north from '../research/data/early-north.json' with { type: 'json' }
import { earlySiteRecord } from '../src/early-sites.js'
import { fitSheet, nearestRank, readControls, registrationResults, traceGeometry } from '../scripts/altinum-registration.mjs'

const controls = readControls()
const traced = ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-odeon',
  'altinum-amphitheatre', 'altinum-canal-alignment', 'altinum-campo-rialto-late']

test('the Altinum controls publish held-out residuals that the script reproduces', () => {
  assert.deepEqual(controls.results, registrationResults(controls))
  const { sheets } = controls.results
  assert.deepEqual(Object.keys(sheets), ['ninfo-aerial-plan', 'altino-archaeological-map'])
  for (const sheet of controls.sheets) {
    const { heldOut, points } = sheets[sheet.id]
    assert.ok(heldOut.count >= 5, sheet.id)
    assert.equal(heldOut.count, sheet.points.filter(({ group }) => group === 'check').length)
    const errors = points.filter(({ group }) => group === 'check').map(({ errorM }) => errorM)
    assert.equal(heldOut.p90M, nearestRank(errors, 0.9))
    assert.ok(heldOut.rmsM > 0 && heldOut.rmsM <= heldOut.p90M, sheet.id)
    for (const point of sheet.points) {
      assert.ok(point.location.every(url => url.startsWith('https://www.openstreetmap.org/')), point.id)
      assert.ok(point.reading, point.id)
    }
  }
  assert.deepEqual([sheets['ninfo-aerial-plan'].heldOut.rmsM, sheets['ninfo-aerial-plan'].heldOut.p90M], [10.4, 19.2])
  assert.deepEqual([sheets['altino-archaeological-map'].heldOut.rmsM, sheets['altino-archaeological-map'].heldOut.maxM], [3.1, 5.8])
  assert.ok(controls.results.crossChecks.every(({ separationM }) => separationM < 20))
})

test('check points stay out of the fit', () => {
  for (const sheet of controls.sheets) {
    const moved = { ...sheet, points: sheet.points.map(point =>
      point.group === 'check' ? { ...point, coordinate: [point.coordinate[0] + 0.01, point.coordinate[1]] } : point) }
    assert.deepEqual(fitSheet(controls.datum, moved), fitSheet(controls.datum, sheet), sheet.id)
  }
})

test('the controls name both sources, and the sources cite the controls', () => {
  const [aerial, map] = controls.sheets
  for (const { source } of [aerial, map]) {
    assert.equal(source.url, 'https://doi.org/10.30687/978-88-6969-284-0')
    assert.match(source.imageSha256, /^[0-9a-f]{64}$/)
    assert.match(source.rights, /no image/)
  }
  assert.match(aerial.source.figure, /Ninfo, Fontana, Mozzi and Ferrarese 2009/)
  for (const id of ['altinum-aerial-plan', 'altinum-archaeological-map']) {
    assert.equal(north.sources[id].url, aerial.source.url)
    for (const locale of ['en', 'it']) assert.match(north.sources[id].rights[locale], /data\/early-work\/altinum-controls\.json/)
  }
  for (const id of traced) assert.ok(controls.traces[id].method, id)
  assert.equal(traceGeometry(controls, 'altinum-theatre').type, 'MultiPolygon')
})

test('Altinum in 421 and c. 540 has no placeholder grade outside height and roof', () => {
  const imaged = ['altinum-city-wall', 'altinum-theatre', 'altinum-odeon', 'altinum-amphitheatre', 'altinum-canal-alignment']
  const expected = era => [
    ...imaged.map(id => [id, { position: 'A', footprint: ['altinum-theatre', 'altinum-odeon'].includes(id) ? 'C' : 'A',
      appearance: 'C', date: 'C' }]),
    ['altinum-forum', { position: 'C', footprint: 'C', appearance: 'C', date: 'C' }],
    ['altinum-harbour-gate', { position: 'C', footprint: 'C', appearance: 'C', date: 'C' }],
    ...(era === '421'
      ? [['altinum-episcopal-church-site', { position: 'C', footprint: 'C', appearance: 'C', date: 'C' }]]
      : [['altinum-campo-rialto-late', { position: 'C', footprint: 'C', appearance: 'C', date: 'C' }],
        ['altinum-episcopal-church', { position: 'C', footprint: 'C', appearance: 'C', date: 'C' }]]),
  ]
  for (const era of ['421', 'c540']) {
    for (const [id, grades] of expected(era)) {
      const { properties } = earlySiteRecord(id, era)
      for (const [attribute, grade] of Object.entries(grades)) assert.equal(properties.grades[attribute], grade, `${era}/${id}/${attribute}`)
      for (const locale of ['en', 'it']) assert.ok(properties.note[locale], id)
    }
  }
  for (const id of imaged) {
    for (const [locale, error] of [['en', /10\.4 m RMS, 19\.2 m at the 90th percentile/], ['it', /10,4 m in media quadratica, 19,2 m al 90° percentile/]]) {
      assert.match(earlySiteRecord(id, '421').properties.note[locale], error, id)
    }
  }
  // Each Roman monument's c. 540 date rests on a stripping or continued-occupation source.
  for (const id of [...imaged, 'altinum-forum', 'altinum-harbour-gate']) {
    const { properties, sources } = earlySiteRecord(id, 'c540')
    assert.match(properties.note.en, /around 540/, id)
    assert.match(properties.note.it, /intorno al 540/, id)
    assert.ok(properties.sourceIds.some(key => ['altinum-forum-phases-2026', 'altinum-romanus-590', 'altinum-marano-590',
      'altinum-vitality-2021'].includes(key) && sources[key]), id)
  }
})
