import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color } from 'three'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces } from '../src/district-tracings.js'
import { featureCard } from '../src/review-reader.js'
import { roofscapeBuffers, roofscapeMinZoom } from '../src/roofscape.js'

const assets = new URL('../public/', import.meta.url)
const point = [12.3438121915, 45.42948425]
const spireId = 'osm-3978244592-6130e9187370a4aa'
const ids = new Set(['osm-7772233822-b93d68e722cba9d2', spireId])
const { MercatorCoordinate } = maplibregl
const focus = MercatorCoordinate.fromLngLat(point)

function towerFeatures(zoom) {
  const z = Math.min(Math.floor(zoom), 16)
  const world = 2 ** z
  const tile = 'city/tiles/' + [z, Math.floor(focus.x * world), Math.floor(focus.y * world)].join('/') + '.pbf'
  const bytes = Uint8Array.from(readFileSync(new URL(tile, assets)))
  const { buildings } = new VectorTile(new Pbf(bytes)).layers
  return Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
    .filter(feature => ids.has(feature.properties.building_id))
}

function shown(style, zoom, features) {
  const layers = style.layers.filter(layer => layer.type === 'fill-extrusion' && layer.source === 'buildings' &&
    zoom >= (layer.minzoom ?? 0) && zoom < (layer.maxzoom ?? 24))
  return layers.flatMap(layer => {
    const { filter } = featureFilter(layer.filter)
    return features.filter(feature => filter({ zoom }, feature))
  })
}

const section = [[0, 41.7], [41.7, 50.7], [50.7, 55.5]]
const steps = [[55.5, 58.16], [58.16, 60.82], [60.82, 63.48], [63.48, 66.14], [66.14, 68.8]]
const topBottom = features => features.map(({ properties: { base, height } }) => [base, height]).sort((a, b) => a[0] - b[0])
const area = feature => feature.loadGeometry().reduce((total, ring) => total + ring.slice(1).reduce(
  (sum, p, i) => sum + ring[i].x * p.y - p.x * ring[i].y, 0) / 2, 0)
globalThis.location ??= new URL('https://example.com')

test('1997 tower switches from one continuous vector taper to the mesh at z15', () => {
  const style = cityStyle('1997')
  const wall = style.layers.find(layer => layer.id === 'city-buildings')
  const overview = style.layers.find(layer => layer.id === 'city-spire-overview')
  assert.equal(overview.maxzoom, roofscapeMinZoom)
  assert.deepEqual(wall.paint['fill-extrusion-base'], ['coalesce', ['get', 'base'], 0])
  assert.deepEqual(overview.paint['fill-extrusion-height'], ['get', 'height'])
  assert.deepEqual(overview.paint['fill-extrusion-base'], ['get', 'base'])
  for (const zoom of [14.6, 15, 17.5]) {
    const features = shown(style, zoom, towerFeatures(zoom))
    assert.deepEqual(topBottom(features.filter(({ properties }) => properties.tier !== 'belfry-detail')),
      zoom < roofscapeMinZoom ? [...section, ...steps] : [section[0], section[2]])
    // Mazzoleni's 1970 readings support the seat and apex heights at C.
    assert.ok(features.every(({ properties }) => properties.height_grade === 'C' && properties.roof_grade === 'C'))
    assert.ok(features.every(feature => area(feature) > 0))
  }

  // Today carries the 1970 model forward, and it stands from 1846, the first edition after the tower was completed in
  // 1791. In 1500 and c. 1729 the stock outline stands in for the earlier tower.
  for (const era of ['1846', 'c1863', 'c1886', '1913', 'today']) {
    assert.deepEqual(topBottom(shown(cityStyle(era), 14.6, towerFeatures(14.6))), [...section, ...steps], era)
  }
  for (const era of ['1500', 'c1729']) {
    const stock = shown(cityStyle(era), 14.6, towerFeatures(14.6)).filter(({ properties }) => properties.tier === 'wall')
    assert.ok(stock.length && stock.every(({ properties }) => properties.height_source === 'period-city-typology'), era)
  }
  assert.equal(shown(addDistrictTraces(cityStyle('1997', { tracings: true }), 6), 14.6, towerFeatures(14.6)).length, 0)
  assert.equal(shown(cityStyle('1997', { cadastre: true }), 17.5, towerFeatures(17.5)).length, 0)
  assert.deepEqual(topBottom(shown(cityStyle('1997', { grade: 'height' }), 17.5, towerFeatures(17.5))
    .filter(({ properties }) => properties.tier === 'spire-overview')), steps)
})

test('the quantized z12 and z13 spire reaches the apex with shrinking positive-area footprints', () => {
  for (const era of ['1846', '1913', '1997']) {
    for (const [zoom, expectedAreas] of [[12, [6.5, 3]], [13, [31, 16, 12.5, 3]]]) {
      const tiers = shown(cityStyle(era), zoom, towerFeatures(zoom))
        .filter(({ properties }) => properties.tier === 'spire-overview')
        .sort((a, b) => a.properties.base - b.properties.base)
      const spans = steps.slice(0, tiers.length).map(([base, height], i) => [base, i === tiers.length - 1 ? 68.8 : height])
      assert.deepEqual(topBottom(tiers), spans, `${era} z${zoom}`)
      assert.deepEqual(tiers.map(area), expectedAreas, `${era} z${zoom}`)
    }
  }
})

test('the close 1997 belfry has pale supporting piers, open bays and a separate balustrade', () => {
  const belfry = shown(cityStyle('1997'), 17.5, towerFeatures(17.5))
    .filter(({ properties }) => properties.tier === 'belfry-detail')
  const atHeight = z => belfry.filter(({ properties }) => properties.base < z && z < properties.height)
  const [sill] = atHeight(42)
  const piers = atHeight(47)
  const guard = atHeight(51)
  const [rail] = atHeight(52)
  assert.equal(atHeight(42).length, 1)
  assert.equal(piers.length, 12)
  assert.ok(piers.reduce((sum, feature) => sum + area(feature), 0) < area(sill) / 2)
  assert.equal(guard.length, 20)
  assert.equal(rail.loadGeometry().length, 2)
  const stone = new Color(sill.properties.surface_colour)
  assert.ok(stone.r > 0.6 && stone.g > 0.6 && stone.b > 0.5)
})

test('the detailed 1997 roof is one fan from the wall seat to one apex', () => {
  const index = JSON.parse(readFileSync(new URL('roofscape/index.json', assets)))
  const [id, chunkX, chunkY] = index.chunks.find(([id]) => id === '540_-1080')
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const scale = origin.meterInMercatorCoordinateUnits()
  const x = (focus.x - origin.x) / scale - chunkX
  const y = (origin.y - focus.y) / scale - chunkY
  const batches = JSON.parse(gunzipSync(readFileSync(new URL('roofscape/' + id + '.json.gz', assets))))
  for (const edition of [0, 2, 5, 6, 7]) {
    const { positions, colors, ordinaryReviews } = roofscapeBuffers(batches, edition, index.quantization)
    const vertices = []
    for (let i = 0; i < positions.length; i += 9) {
      const triangle = [positions.slice(i, i + 3), positions.slice(i + 3, i + 6), positions.slice(i + 6, i + 9)]
      if (triangle.every(([a, b]) => Math.hypot(a - x, b - y) < 5)) vertices.push(...triangle)
    }
    assert.ok(vertices.length)
    const taper = ordinaryReviews?.find(range => range.id === spireId && range.surface)
    if (edition >= 2) {
      const apex = vertices.filter(point => point[2] > 55.5)
      assert.equal(apex.length * 3, vertices.length)
      assert.equal(new Set(apex.map(point => point.join(','))).size, 1)
      assert.equal(Math.round(apex[0][2] * 10) / 10, 68.8)
      assert.ok(vertices.every(point => point[2] === 55.5 || point[2] === apex[0][2]))
      assert.equal(taper.end - taper.start, apex.length)
      assert.equal(taper.surface.height_source, 'san-giorgio-1970-local-model')
      assert.equal(taper.surface.height_grade + taper.surface.roof_grade, 'CC')
      const [r, g, b] = colors.slice(taper.start * 9, taper.start * 9 + 3)
      assert.ok(g > r && g > b)
      const [overview] = shown(cityStyle('1997'), 14.6, towerFeatures(14.6))
        .filter(({ properties }) => properties.tier === 'spire-overview')
      assert.equal(taper.surface.surface_colour, overview.properties.surface_colour)
      // In 1846–1913 the taper opens the 1791 tower's evidence, dated by its event (scripts/city-geography.py).
      if (edition <= 5) {
        assert.equal(taper.tags?.event_ids, 'san-giorgio-campanile-rebuilt')
        // The campanile's rebuilding is dated C since the source audit of PR #310 (research/data/period-city/events.json).
        assert.equal(taper.tags?.date_grade, 'C')
      }
    } else {
      // In 1500 the stock crown stands in for the earlier tower with an ordinary roof, without the 1997 fan.
      assert.ok(Math.max(...vertices.map(point => point[2])) < 71 + 4.6)
      assert.equal(taper, undefined)
    }
  }
})

test('the 1997 wall card discloses the survey transfer in English and Italian', () => {
  const { properties } = shown(cityStyle('1997'), 17.5, towerFeatures(17.5))[0]
  for (const locale of ['en', 'it']) {
    const card = featureCard('1997', 'ordinary-building', locale, properties)
    const localized = locale === 'en'
      ? ['69–70.5 m', '13.3–13.5 m', '13.3 m rise', 'drawn church grade', 'replacement bronze', 'green cladding', 'balustrade']
      : ['69–70,5 m', '13,3–13,5 m', 'rialzo di 13,3 m', 'piano di campagna disegnato', 'copia in bronzo', 'rivestimento verde', 'balaustra']
    for (const text of ['56–57 m', '54–59 m', '66–73 m', '12–15 m', 'ZMPS', ...localized]) assert.ok(card.includes(text))
  }
  // Today carries the model forward with the same card, which says so. In 1846–1913 the model has its own card.
  const today = featureCard('today', 'ordinary-building', 'en', properties)
  assert.match(today, /ZMPS/)
  assert.match(today, /Today carries the same model forward/)
  const period = featureCard('1913', 'ordinary-building', 'en', properties)
  assert.match(period, /completed on 24 December 1791/)
  assert.doesNotMatch(period, /Today carries the same model forward/)
  assert.doesNotMatch(featureCard('c1729', 'ordinary-building', 'en', properties), /ZMPS/)
})
