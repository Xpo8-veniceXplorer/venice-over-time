import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { cityStyle } from '../src/city-style.js'
import { earlyPlaces } from '../src/early-editions.js'
import { earlyLandscapeBounds } from '../src/early-landscape.js'
import { cityModelBounds, lagoonBounds, lagoonReferenceStyle } from '../src/lagoon-coverage.js'
import { modernBounds, modernStyle } from '../src/modern.js'
import { earlyBounds, insideFootprint } from '../src/state.js'

test('only the lagoon modern style expands the OpenFreeMap source', () => {
  globalThis.location ??= new URL('https://example.com')
  const city = modernStyle()
  const lagoon = modernStyle({ lagoon: true })
  const citySource = city.sources.venice
  const source = lagoon.sources.venice
  assert.deepEqual(validateStyleMin(lagoon), [])
  assert.deepEqual(citySource.bounds, [12.275, 45.407, 12.395, 45.462])
  assert.equal(citySource.bounds, modernBounds)
  assert.equal(citySource.minzoom, 11)
  assert.deepEqual(source.bounds, earlyBounds)
  assert.equal(source.minzoom, 9)
  assert.equal(source.maxzoom, 14)
  assert.equal(source.maxzoom, citySource.maxzoom)
  assert.deepEqual(source.tiles, citySource.tiles)
})

test('the lagoon extract covers each source zoom and contains geometry at Altinum and Torcello', () => {
  globalThis.location ??= new URL('https://example.com')
  const source = modernStyle({ lagoon: true }).sources.venice
  const [west, south, east, north] = source.bounds
  const nw = maplibregl.MercatorCoordinate.fromLngLat([west, north])
  const se = maplibregl.MercatorCoordinate.fromLngLat([east, south])
  const comparisonPoints = ['early-altinum', 'early-torcello'].map((id) => {
    const { coordinate } = earlyPlaces.find((place) => place.id === id)
    return maplibregl.MercatorCoordinate.fromLngLat(coordinate)
  })

  for (let z = source.minzoom; z <= source.maxzoom; z++) {
    const world = 2 ** z
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        const url = source.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y)
        const path = new URL(url).pathname
        const bytes = Uint8Array.from(readFileSync(new URL(`../public${path}`, import.meta.url)))
        const { layers } = new VectorTile(new Pbf(bytes))
        assert.ok(Object.keys(layers).length, path)
        if (!comparisonPoints.some((point) => Math.floor(point.x * world) === x &&
          Math.floor(point.y * world) === y)) continue

        for (const name of z === source.maxzoom ? ['water', 'transportation', 'building'] : ['water', 'transportation']) {
          const layer = layers[name]
          assert.ok(layer?.length, `${path} ${name}`)
          assert.ok(layer.feature(0).loadGeometry().some((line) => line.length > 1), `${path} ${name}`)
        }
      }
    }
  }
})

test('the early landscape already covers the widened map bounds', () => {
  assert.deepEqual(earlyLandscapeBounds, lagoonBounds)
})

test('the survey context draws only muted land and water from the local lagoon extract', () => {
  const style = lagoonReferenceStyle()
  assert.deepEqual(validateStyleMin(style), [])
  assert.deepEqual(Object.keys(style.sources), ['lagoon-context'])
  assert.equal(style.sources['lagoon-context'].type, 'geojson')
  assert.deepEqual(style.layers.map(({ id }) => id), ['outside-sheet', 'lagoon-water'])
  assert.equal(style.glyphs, undefined)
})

test('the late city context covers the exterior and leaves the dated city rectangle open', () => {
  globalThis.location ??= new URL('https://example.com')
  const style = cityStyle('1500')
  const layers = style.layers.map(({ id }) => id)
  assert.ok(layers.indexOf('city-streets') < layers.indexOf('lagoon-context'))
  assert.ok(layers.indexOf('lagoon-context') < layers.indexOf('city-buildings'))
  assert.deepEqual(style.sources.buildings.bounds, cityModelBounds)

  const { data } = style.sources['lagoon-context']
  const { features } = JSON.parse(readFileSync(new URL('../public' + data, import.meta.url)))
  assert.deepEqual(features.map(feature => feature.properties.kind), ['land', 'water', 'city-water'])
  const [cover, water] = features.map(feature => feature.geometry)
  const [west, south, east, north] = cityModelBounds
  assert.deepEqual(new Set(cover.coordinates[1].map(String)), new Set([
    [west, south], [west, north], [east, south], [east, north],
  ].map(String)))
  assert.equal(water.type, 'MultiPolygon')
  const inWater = point => water.coordinates.some(([shell, ...holes]) =>
    insideFootprint(point, shell) && !holes.some(hole => insideFootprint(point, hole)))
  assert.ok(!inWater([12.3359, 45.438]))
  assert.ok(inWater([12.413, 45.492]))
})
