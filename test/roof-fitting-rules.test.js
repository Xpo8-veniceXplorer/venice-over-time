import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import rules from '../data/roof-fitting-rules.json' with { type: 'json' }
import { featureCard } from '../src/review-reader.js'
import { carpaccioChimneys, roofFittingEvidence } from '../src/roof-fitting-evidence.js'
import { fittingForm, ordinaryRoofFitting, roofHeightSampler } from '../src/roof-fitting-placement.js'
import { roofscapeBuffers } from '../src/roofscape.js'

const { MercatorCoordinate } = maplibregl

test('fitting forms have dated sources and only occur on or after their first supported year', () => {
  for (const edition of Object.values(rules.editions)) {
    for (const kind of ['chimney', 'altana']) {
      for (const id of edition[kind]) {
        const form = rules.forms[id]
        assert.equal(form.kind, kind)
        assert.ok(form.firstYear <= edition.year)
        assert.equal(form.appearanceGrade, 'C')
        for (const source of [...edition.sourceIds, ...form.sourceIds]) assert.ok(rules.sources[source]?.url)
      }
    }
  }
  for (const era of ['421', 'c540', 'c700', 'c840', 'c1200', 'c1346']) {
    for (let n = 0; n < 100; n++) assert.equal(fittingForm(era, 'gothic-house', 'fixture-' + n), undefined)
  }
  const earliest = Array.from({ length: 100 }, (_, n) => fittingForm('1500', 'gothic-house', 'fixture-' + n))
  assert.ok(earliest.includes('funnel'))
  assert.ok(earliest.includes('timber-deck'))
  assert.ok(!earliest.includes('short-stack'))
})

test('the hash is stable by building ID and approaches each façade type’s prescribed densities', () => {
  const ids = Array.from({ length: 10000 }, (_, i) => 'fixture-' + i)
  for (const [facade, density] of Object.entries(rules.density)) {
    const sampled = ids.map(id => fittingForm('today', facade, id))
    assert.deepEqual(ids.toReversed().map(id => fittingForm('today', facade, id)).reverse(), sampled)
    for (const kind of ['chimney', 'altana']) {
      const actual = sampled.filter(form => rules.forms[form]?.kind === kind).length / ids.length
      assert.ok(Math.abs(actual - density[kind]) < 0.015, facade + ' ' + kind + ' ' + actual)
    }
  }
  assert.equal(fittingForm('today', 'palladian-temple-front', ids[0]), undefined)
})

test('procedural placement is deterministic, respects the active tile and mounts inside the roof', () => {
  const center = maplibregl.LngLat.convert([12.335, 45.435])
  const origin = MercatorCoordinate.fromLngLat(center)
  const scale = origin.meterInMercatorCoordinateUnits()
  const tile = { z: 16, x: Math.floor(origin.x * (2 ** 16)), y: Math.floor(origin.y * (2 ** 16)) }
  const id = Array.from({ length: 100 }, (_, n) => 'fixture-' + n).find(id =>
    fittingForm('1500', 'gothic-house', id) === 'timber-deck')
  assert.ok(id)
  const ring = [[12.33494, 45.43496], [12.33506, 45.43496], [12.33506, 45.43504],
    [12.33494, 45.43504], [12.33494, 45.43496]]
  const wall = { tile, properties: { building_id: id, building_lon: center.lng, building_lat: center.lat,
    height: 12, height_source: 'atlas-modern-massing' }, geometry: { type: 'Polygon', coordinates: [ring] } }
  const place = (wall, roofHeight = (x => 13 + x * 0.1), reserved = new Set()) =>
    ordinaryRoofFitting(wall, '1500', origin, scale, roofHeight, center, 100, reserved)

  const fitting = place(wall)
  assert.ok(fitting)
  assert.deepEqual(place(wall), fitting)
  assert.equal(fitting.form, 'timber-deck')
  assert.ok(fitting.roofZ > 13)
  assert.equal(place({ ...wall, tile: { ...tile, x: tile.x + 1 } }), undefined)
  assert.equal(place(wall, () => undefined), undefined)
  assert.equal(place(wall, () => 13, new Set([id])), undefined)
  const hole = [[12.33499, 45.43499], [12.33501, 45.43499], [12.33501, 45.43501],
    [12.33499, 45.43501], [12.33499, 45.43499]]
  assert.equal(place({ ...wall, geometry: { ...wall.geometry, coordinates: [ring, hole] } }), undefined)
})

test('the five Carpaccio positions sit on 1500 roof chunks and report individual grade B evidence', async () => {
  const assets = new URL('../public/roofscape/', import.meta.url)
  const index = JSON.parse(await readFile(new URL('index.json', assets), 'utf8'))
  const samplers = await Promise.all(index.chunks.filter(([id]) => ['0_0', '-540_0'].includes(id)).map(async ([id, x, y]) => {
    const batches = JSON.parse(gunzipSync(await readFile(new URL(id + '.json.gz', assets))))
    const { positions } = roofscapeBuffers(batches, 0, index.quantization)
    const group = new Group()
    group.position.set(x, y, 0)
    const mesh = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)))
    group.add(mesh)
    return roofHeightSampler(mesh)
  }))
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const scale = origin.meterInMercatorCoordinateUnits()
  assert.equal(new Set(carpaccioChimneys.map(record => record.recordId)).size, 5)
  for (const record of carpaccioChimneys) {
    const anchor = MercatorCoordinate.fromLngLat(record.coordinate)
    const roofZ = Math.max(...samplers.map(s => s((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale) ?? -Infinity))
    assert.ok(Number.isFinite(roofZ), record.recordId)
    const evidence = roofFittingEvidence('1500', { ...record, roofZ })
    assert.equal(evidence.grades.appearance, 'B')
    assert.equal(evidence.grades.position, 'C')
    assert.ok(evidence.sourceIds.includes('carpaccio'))
    for (const locale of ['en', 'it']) {
      const card = featureCard('1500', 'roof-fitting', locale, { roofFitting: evidence })
      assert.ok(card.includes('data-roof-fitting-record'))
      assert.ok(card.includes(rules.sources.carpaccio.url))
      assert.ok(card.includes(evidence.label[locale]))
    }
  }
})
