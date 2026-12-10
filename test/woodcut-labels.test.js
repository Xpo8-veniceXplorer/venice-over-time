import assert from 'node:assert/strict'
import test from 'node:test'
import controls from '../research/data/woodcut-label-controls.json' with { type: 'json' }
import file from '../research/data/woodcut-labels.json' with { type: 'json' }
import {
  affine, areaCentroid, heldOut, insidePoint, labelFor, parseCsv, peakName, saints, sheetNames, sheetOf, transfer,
} from '../scripts/woodcut-labels.mjs'

test('the label controls cover all six sheets with fresh reads beyond the eleven shared landmarks', () => {
  assert.deepEqual(controls.proof, { width: 3400, height: 1637 })
  assert.ok(controls.points.length >= 41)
  assert.equal(new Set(controls.points.map(({ vpc }) => vpc)).size, controls.points.length)
  for (const name of sheetNames) {
    const own = controls.points.filter(({ pixel }) => sheetOf(pixel, controls.sheets) === name)
    assert.ok(own.length >= 4, name)
  }
  assert.ok(controls.points.every(({ detail, frame, pixel: [x, y] }) => detail.length > 10 && frame.every(Number.isFinite)
    && x >= 0 && x <= 3400 && y >= 0 && y <= 1637))
})

test('the sheet joins split the proof into its six sheets', () => {
  const { sheets } = controls
  assert.equal(sheetOf([100, 100], sheets), 'top-left')
  assert.equal(sheetOf([1500, 810], sheets), 'top-middle')
  assert.equal(sheetOf([1500, 812], sheets), 'bottom-middle')
  assert.equal(sheetOf([3000, 813], sheets), 'top-right')
  assert.equal(sheetOf([3000, 816], sheets), 'bottom-right')
  assert.equal(sheetOf([1101, 1200], sheets), 'bottom-left')
})

test('an affine fit recovers a synthetic plane and refuses collinear points', () => {
  const plane = ([u, v]) => [3 * u - v + 7, u + 2 * v - 4]
  const pairs = [[0, 0], [1, 0], [0, 1], [2, 3]].map(frame => ({ frame, pixel: plane(frame) }))
  const fit = affine(pairs)
  for (const point of [[5, -2], [0.5, 0.25]]) assert.ok(Math.hypot(...fit(point).map((value, i) => value - plane(point)[i])) < 1e-9)
  assert.equal(affine([[0, 0], [1, 1], [2, 2]].map(frame => ({ frame, pixel: frame }))), null)
})

test('a sheet that borrows a neighbour’s scale fits only its own offset', () => {
  const sheets = { columns: [10, 20], rows: [10, 10, 10], linearFrom: { 'top-right': 'top-middle' } }
  const middle = [[11, 1], [19, 1], [11, 9], [19, 9]].map(pixel => ({ frame: pixel, pixel }))
  const right = [[25, 5], [26, 5]].map(([x, y]) => ({ frame: [x, y], pixel: [x + 2, y - 1] }))
  const predict = transfer([...middle, ...right], sheets)
  assert.deepEqual(predict([24, 4]).map(Math.round), [26, 3])
  assert.deepEqual(predict([15, 5]).map(Math.round), [15, 5])
})

test('each control held out of the fit lands within ten proof pixels at the median', () => {
  const result = heldOut(controls)
  assert.equal(result.checks.length, controls.points.length)
  assert.ok(result.median < 10, `median ${result.median}`)
  assert.ok(result.max < 15, `max ${result.max}`)
  assert.deepEqual(file.heldOut, {
    controls: result.controls, medianPixels: Math.round(result.median * 10) / 10,
    p90Pixels: Math.round(result.p90 * 10) / 10, maxPixels: Math.round(result.max * 10) / 10,
  })
})

test('names expand saints and take the right article in Italian', () => {
  assert.equal(saints('Convento di S. Anna'), 'Convento di Sant\'Anna')
  assert.equal(saints('Campo S Margarita'), 'Campo Santa Margarita')
  assert.equal(saints('Convento di S.Stefano'), 'Convento di Santo Stefano')
  assert.equal(saints('Campo SS. Giovanni e Paolo'), 'Campo Santi Giovanni e Paolo')
  assert.equal(saints('Ponte S. G. Grisostomo'), 'Ponte San Giovanni Grisostomo')
  const name = (layer, text) => labelFor({ id: 'x', layer, name: text })?.name
  assert.deepEqual(name('church', 'Church of San Zulian'), { en: 'Church of San Zulian', it: 'Chiesa di San Zulian' })
  assert.deepEqual(name('church', 'Church of Santi Apostoli'), { en: 'Church of Santi Apostoli', it: 'Chiesa dei Santi Apostoli' })
  assert.deepEqual(name('demolished-church', 'Demolished Church of Santa Marina'),
    { en: 'Church of Santa Marina (demolished)', it: 'Chiesa di Santa Marina (demolita)' })
  assert.deepEqual(name('demolished-church', 'Demolished Convent of the Celestia'),
    { en: 'Convent of the Celestia (demolished)', it: 'Convento della Celestia (demolito)' })
  assert.deepEqual(name('bell-tower', 'Bell Tower of I Frari'), { en: 'Bell tower of the Frari', it: 'Campanile dei Frari' })
  assert.deepEqual(name('demolished-tower', 'Bell Tower of Santa Maria della Carità'),
    { en: 'Bell tower of Santa Maria della Carità (demolished)', it: 'Campanile di Santa Maria della Carità (demolito)' })
  assert.deepEqual(name('Convent', 'Convento della pietà S. M. della Visitazione'),
    { en: 'Convent of the Pietà (Santa Maria della Visitazione)', it: 'Convento della Pietà (Santa Maria della Visitazione)' })
  assert.deepEqual(name('rio-tera', 'Rio Tera dei Savoneri'), { en: 'Canal, now Rio Terà dei Saoneri', it: 'Canale, oggi rio terà dei Saoneri' })
  assert.deepEqual(name('wellheads', 'Campo S Margarita'), { en: 'Wellhead, Campo Santa Margherita', it: 'Vera da pozzo, campo Santa Margherita' })
  assert.deepEqual(name('canals', 'The Grand Canal'), { en: 'Grand Canal', it: 'Canal Grande' })
  assert.deepEqual(peakName('Cima Dodici mt 2.336'), { en: 'Cima Dodici, 2,336 m', it: 'Cima Dodici, 2336 m' })
  assert.deepEqual(peakName('I Feruch - Cima ovest mt 2.120'), { en: 'I Feruch, west summit, 2,120 m', it: 'I Feruch, cima ovest, 2120 m' })
})

test('placeholders, junk and left-out layers get no label', () => {
  for (const [layer, text] of [['bridge', 'Bridge K12'], ['campo', 'Campo K3'], ['wellheads', 'Castello 1'], ['wellheads', 'SC194W'],
    ['wellheads', 'Removed 4'], ['Convent', '?????'], ['mountains', 'Q 1.830'], ['demolished-church', 'NIptune - Ruler of the sea'],
    ['bridge', 'Ponte Privato va al civico 2205'], ['bell-tower', 'Belltower 7'], ['island', 'Island of Biri'], ['squeri', 'Squeri 1']])
    assert.equal(labelFor({ id: 'x', layer, name: text }), null, text)
})

test('CSV fields keep quoted commas, quotes and line breaks', () => {
  const rows = parseCsv('a,b,c\r\n1,"x, ""y""",z\n2,"line\nbreak",\n')
  assert.deepEqual(rows, [{ a: '1', b: 'x, "y"', c: 'z' }, { a: '2', b: 'line\nbreak', c: '' }])
})

test('a tracing with no area still gets a point between its vertices', () => {
  const sliver = [[0, 0], [4, 2], [0, 0]]
  assert.deepEqual(areaCentroid(sliver), [2, 1])
  assert.deepEqual(insidePoint(sliver), [2, 1])
})

test('a label point lies inside its tracing even when the centroid does not', () => {
  const u = [[0, 0], [10, 0], [10, 10], [8, 10], [8, 2], [2, 2], [2, 10], [0, 10], [0, 0]]
  const [x, y] = insidePoint(u)
  assert.ok((x < 2 || x > 8) && y > 0 && y < 10)
})

test('every label sits on the proof with a type and an English and Italian name', () => {
  const types = new Set(['peak', 'canal', 'church', 'bell-tower', 'convent', 'scuola', 'campo', 'bridge', 'filled-canal', 'wellhead', 'flagstaff'])
  assert.ok(file.labels.length > 500)
  assert.equal(new Set(file.labels.map(({ vpc }) => vpc)).size, file.labels.length)
  const dropped = new Set(file.dropped.map(({ vpc }) => vpc))
  for (const { vpc, type, name, at: [x, y] } of file.labels) {
    assert.ok(types.has(type) && name.en.trim() && name.it.trim(), vpc)
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1 && !dropped.has(vpc), vpc)
  }
  assert.ok(file.dropped.every(({ reason }) => reason.length > 20))
})
