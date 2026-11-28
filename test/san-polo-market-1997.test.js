import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { cityStyle } from '../src/city-style.js'
import { gradeColors } from '../src/grade-colors.js'
import { featureCard } from '../src/review-reader.js'
import { sanPoloMarket1997 as packet } from '../src/san-polo-market-1997.js'

globalThis.location ??= new URL('https://example.com')

const [stalon, wholesale] = Object.keys(packet.markets)
const file = path => readFileSync(new URL('../public/' + path, import.meta.url))

function covers(point, geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  const inside = ring => {
    const [x, y] = point
    let hit = false
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) hit = !hit
    }
    return hit
  }
  return polygons.some(([outer, ...holes]) => inside(outer) && !holes.some(inside))
}

test('fixed row 24 resolves to two separate 1997 market envelopes at overview and close tile zooms', () => {
  const draw = JSON.parse(file('reviews/building-draws.json'))
  const samples = draw.packets.find(row => row.eraId === packet.edition && row.area === packet.area)
  assert.deepEqual(samples.ordinary[packet.drawRow - 1], [packet.stockId, 12.333826, 45.439664])
  for (const [zoom, x, y] of [[14, 8753, 5865], [16, 35013, 23461]]) {
    const layer = new VectorTile(new Pbf(file(`city/tiles/${zoom}/${x}/${y}.pbf`))).layers.buildings
    const features = Array.from({ length: layer.length }, (_, i) => layer.feature(i).toGeoJSON(x, y, zoom))
    const active = features.filter(({ properties: p }) => p.first <= packet.editionIndex && p.last >= packet.editionIndex)
    assert.ok(!active.some(({ properties: p }) => p.building_id === packet.stockId))
    for (const id of [stalon, wholesale]) {
      const market = features.filter(({ properties: p }) => p.building_id === id)
      assert.deepEqual(market.map(({ properties: p }) => p.tier), ['wall', 'roof', 'ridge'])
      // The volumes carry the 1913 records' 12 m height at C.
      assert.ok(market.every(({ properties: p }) => p.first === 6 && p.last === 6 &&
        p.roof_grade === 'C' && p.height_grade === 'C'))
      assert.equal(market[0].properties.height, 12)
      assert.deepEqual(['position', 'footprint', 'appearance', 'date'].map(a => market[0].properties[a + '_grade']),
        ['C', 'C', 'C', 'A'])
    }
    const checks = [
      [packet.markets[stalon].anchor, [stalon]],
      [packet.markets[wholesale].anchor, [wholesale]],
      [[12.333940, 45.439835], []], // open notch
      [[12.333890, 45.439840], []], // the retired rio-side join
      [[12.33441, 45.43975], []], // Campo
      [samples.ordinary[16].slice(1), [samples.ordinary[16][0]]],
      [samples.ordinary[26].slice(1), [samples.ordinary[26][0]]],
    ]
    for (const [point, expected] of checks) {
      const owners = active.filter(({ properties, geometry }) => properties.tier === 'wall' && covers(point, geometry))
      assert.deepEqual(owners.map(({ properties }) => properties.building_id), expected, `${zoom}: ${point}`)
    }
    assert.ok(features.some(({ properties: p }) => p.building_id === packet.stockId && p.first === 7))
  }
})

test('the detailed market roof meshes carry date-specific owners and the two supported axes', () => {
  for (const [id, chunk, expectedAngle, minLength, maxLength] of [
    [stalon, '-540_0', 38, 30, 44],
    [wholesale, '-540_540', 126, 4, 11],
  ]) {
    const batches = JSON.parse(gunzipSync(file(`roofscape/${chunk}.json.gz`)))
    const matches = batches.flatMap(batch => {
      const references = Array.isArray(batch[5]) ? batch[5] : batch[6] ?? []
      return references.filter(ref => ref[0] === id).map(ref => ({ batch, ref }))
    })
    assert.equal(matches.length, 1)
    const [{ batch, ref }] = matches
    const [, faceStart, faceLength, ridgeStart, ridgeLength, , eaves] = ref
    assert.deepEqual(batch.slice(0, 2), [6, 6])
    assert.equal(eaves, 12)
    assert.ok(faceLength >= 18)
    const lines = batch[4].slice(ridgeStart, ridgeStart + ridgeLength)
    const segments = Array.from({ length: lines.length / 6 }, (_, i) => lines.slice(i * 6, i * 6 + 6))
    const length = ([x0, y0, , x1, y1]) => Math.hypot(x1 - x0, y1 - y0) / 16
    const ridge = segments.sort((a, b) => length(b) - length(a))[0]
    const [x0, y0, z0, x1, y1, z1] = ridge
    const azimuth = (Math.atan2(x1 - x0, y1 - y0) * 180 / Math.PI + 360) % 180
    assert.ok(Math.abs(azimuth - expectedAngle) < 1, String(azimuth))
    assert.equal(z0, z1)
    assert.ok(length(ridge) >= minLength && length(ridge) <= maxLength, String(length(ridge)))
    if (id === wholesale) {
      // The eaves fall away beyond both ends of the short ridge.
      const faces = batch[3].slice(faceStart, faceStart + faceLength)
      const alongRidge = (x, y) => (x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)
      const lowPoints = []
      for (let i = 0; i < faces.length; i += 3) {
        if (faces[i + 2] < z0 - 16) lowPoints.push(alongRidge(faces[i], faces[i + 1]))
      }
      assert.ok(Math.min(...lowPoints) < 0)
      assert.ok(Math.max(...lowPoints) > alongRidge(x1, y1))
    }
  }
})

test('both market evidence cards keep the broad roof evidence and unresolved detail distinct', () => {
  for (const locale of ['en', 'it']) {
    for (const id of [stalon, wholesale]) {
      const properties = { building_id: id }
      const card = featureCard('1997', 'ordinary-building', locale, properties)
      assert.ok(card.includes(packet.markets[id].label[locale]))
      assert.ok(card.includes(packet.position[locale]))
      assert.ok(card.includes(packet.limits[locale]))
      assert.ok(card.includes(packet.markets[id].form[locale]))
      // Six graded rows, one per attribute, matching the drawn walls and roof envelopes.
      const grades = [...card.matchAll(/<summary>([A-D]) · /g)].map(([, grade]) => grade).join('')
      // The plain envelopes draw none of the photographed openings, so appearance is C (san-polo-1997 final review).
      assert.equal(grades, 'CCCCCA')
      // Both records that bound the A date range are linked.
      for (const url of ['lediliziamoderna10unse/page/n22', 'lediliziamoderna17unse/page/n14']) assert.ok(card.includes(url), url)
      for (const source of [...packet.aerials, ...packet.markets[id].sources]) assert.ok(card.includes(source.title[locale]))
      for (const era of ['c1886', '1913', 'today']) {
        assert.ok(!featureCard(era, 'ordinary-building', locale, properties).includes(packet.position[locale]))
      }
    }
  }
})

test('the footprint inspector grades the market walls, carried from 1913, and roof envelopes C', () => {
  const style = cityStyle('1997', { grade: 'footprint' })
  for (const [layerId, grade] of [['city-buildings', 'C'], ['city-roofs', 'C']]) {
    const paint = style.layers.find(layer => layer.id === layerId).paint['fill-extrusion-color']
    const expression = createPropertyExpression(paint, latest['paint_fill-extrusion']['fill-extrusion-color'])
    assert.equal(expression.result, 'success')
    for (const id of [stalon, wholesale, 'osm-18041640-238afc8835ea305f']) {
      const expected = id === stalon || id === wholesale ? grade : 'C'
      const feature = { type: 3, properties: { building_id: id } }
      assert.deepEqual(expression.value.evaluate({ zoom: 15 }, feature), Color.parse(gradeColors[expected]))
    }
  }
})
