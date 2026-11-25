import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces } from '../src/district-tracings.js'
import { featureCard } from '../src/review-reader.js'
import { roofscapeBuffers, roofscapeMinZoom } from '../src/roofscape.js'

const assets = new URL('../public/', import.meta.url)
const point = [12.3438121915, 45.42948425]
const ids = new Set(['osm-7772233822-b93d68e722cba9d2', 'osm-3978244592-6130e9187370a4aa'])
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
    assert.deepEqual(topBottom(features), zoom < roofscapeMinZoom ? [...section, ...steps] : section)
    assert.ok(features.every(({ properties }) => properties.height_grade === 'D' && properties.roof_grade === 'C'))
    for (const feature of features) {
      const [ring, ...holes] = feature.loadGeometry()
      const twiceArea = ring.slice(1).reduce((sum, p, i) => sum + ring[i].x * p.y - p.x * ring[i].y, 0)
      assert.ok(twiceArea > 0 && !holes.length)
    }
  }

  for (const edition of ['1913', 'today']) {
    const features = shown(cityStyle(edition), 14.6, towerFeatures(14.6))
    assert.deepEqual(topBottom(features), [[0, 38], [0, 38], [38, 38.95], [38, 38.95]])
  }
  assert.equal(shown(addDistrictTraces(cityStyle('1997', { tracings: true }), 6), 14.6, towerFeatures(14.6)).length, 0)
})

test('the detailed 1997 roof is one fan from the wall seat to one apex', () => {
  const index = JSON.parse(readFileSync(new URL('roofscape/index.json', assets)))
  const [id, chunkX, chunkY] = index.chunks.find(([id]) => id === '540_-1080')
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const scale = origin.meterInMercatorCoordinateUnits()
  const x = (focus.x - origin.x) / scale - chunkX
  const y = (origin.y - focus.y) / scale - chunkY
  const batches = JSON.parse(gunzipSync(readFileSync(new URL('roofscape/' + id + '.json.gz', assets))))
  for (const edition of [5, 6, 7]) {
    const { positions } = roofscapeBuffers(batches, edition, index.quantization)
    const vertices = []
    for (let i = 0; i < positions.length; i += 9) {
      const triangle = [positions.slice(i, i + 3), positions.slice(i + 3, i + 6), positions.slice(i + 6, i + 9)]
      if (triangle.every(([a, b]) => Math.hypot(a - x, b - y) < 5)) vertices.push(...triangle)
    }
    assert.ok(vertices.length)
    if (edition === 6) {
      const apex = vertices.filter(point => point[2] > 55.5)
      assert.equal(apex.length * 3, vertices.length)
      assert.equal(new Set(apex.map(point => point.join(','))).size, 1)
      assert.equal(Math.round(apex[0][2] * 10) / 10, 68.8)
      assert.ok(vertices.every(point => point[2] === 55.5 || point[2] === apex[0][2]))
    } else {
      assert.ok(Math.max(...vertices.map(point => point[2])) < 41)
    }
  }
})

test('the 1997 wall card discloses the survey transfer in English and Italian', () => {
  const { properties } = shown(cityStyle('1997'), 17.5, towerFeatures(17.5))[0]
  for (const locale of ['en', 'it']) {
    const card = featureCard('1997', 'ordinary-building', locale, properties)
    for (const text of ['55–56 m', '68–69 m', '53–58 m', '66–72 m', '12–15 m', 'ZMPS']) assert.ok(card.includes(text))
    assert.ok(card.includes(locale === 'en' ? '13.3 m' : '13,3 m'))
    assert.ok(card.includes(locale === 'en' ? 'replacement bronze' : 'copia in bronzo'))
  }
  assert.doesNotMatch(featureCard('today', 'ordinary-building', 'en', properties), /ZMPS/)
})
