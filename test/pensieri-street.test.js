import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibre from 'maplibre-gl'
import Pbf from 'pbf'
import { evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')

const id = 'santa-croce-rio-tera-dei-pensieri-fill-1846'
const streetLayer = 'city-filled-streets'
const proxy = 'osm-20804300-8ce3c9e69bebc9af'
const west = [12.3173344, 45.4359723]
const seam = [12.3183235, 45.4361536]
const east = [12.3192346, 45.436346]
const eastEdge = [12.3199038, 45.4365445]
const retainedWall = [12.3198643, 45.4367485]
const read = path => readFileSync(new URL('../' + path, import.meta.url))
const revisions = JSON.parse(read('public/city/revisions.geojson'))

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
  }
  return inside
}

function covers(point, geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.some(([outer, ...holes]) => insideRing(point, outer) && !holes.some(hole => insideRing(point, hole)))
}

function tileAt(coordinate, zoom) {
  const point = maplibre.MercatorCoordinate.fromLngLat(coordinate)
  const [x, y] = [point.x * 2 ** zoom, point.y * 2 ** zoom]
  return { x: Math.floor(x), y: Math.floor(y), offset: [x % 1, y % 1] }
}

function featuresAt(directory, name, zoom, coordinate) {
  const { x, y } = tileAt(coordinate, zoom)
  const tile = new VectorTile(new Pbf(read(`public/${directory}/${zoom}/${x}/${y}.pbf`)))
  const layer = tile.layers[name]
  return Array.from({ length: layer?.length ?? 0 }, (_, index) => layer.feature(index))
    .filter(feature => covers(coordinate, feature.toGeoJSON(x, y, zoom).geometry))
}

test('the revision bakes the joined Pensieri extent from the 1846 source without rounding or a separate seam', () => {
  const source = JSON.parse(read('research/data/district-work/santa-croce-pensieri-1846.geojson'))
  // The 1808 water of the rio, filled in 1845–46, is a separate surface in 1500 and c. 1729.
  assert.deepEqual(revisions.features.filter(feature => feature.properties.id.includes('pensieri') &&
    feature.properties.kind !== 'water'), [source])
  assert.deepEqual(source.properties, { id, kind: 'street-fill', first: 2, last: 2 })
  assert.equal(source.geometry.type, 'Polygon')
  const [ring] = source.geometry.coordinates
  assert.equal(source.geometry.coordinates.length, 1)
  const [lng, lat] = ring[0]
  const doubleArea = ring.slice(1).reduce((area, [x, y], index) =>
    area + (ring[index][0] - lng) * (y - lat) - (ring[index][1] - lat) * (x - lng), 0)
  // Local metre approximation. The audited EPSG:32633 area is 3,464.69 m².
  assert.ok(Math.abs(Math.abs(doubleArea / 2) * 78220 * 111141 - 3464.69) < 3)
  for (const point of [west, seam, east, eastEdge]) assert.ok(covers(point, source.geometry), String(point))
})

test('the ordinary style renders the continuous fill in 1846 only, below the wall layer and above water', () => {
  const { EXTENT } = maplibre
  const index = new GeoJSONVT(revisions, { extent: EXTENT, maxZoom: 18,
    tolerance: EXTENT * 0.375 / 512, buffer: EXTENT * 128 / 512 })
  for (const edition of evidenceEditionIds) {
    const style = cityStyle(edition)
    const ids = style.layers.map(layer => layer.id)
    const layer = style.layers.find(layer => layer.id === streetLayer)
    if (edition !== '1846') {
      assert.equal(layer, undefined)
      continue
    }
    assert.equal(style.sources[layer.source].data, 'https://example.org/city/revisions.geojson')
    assert.ok(ids.indexOf('city-historic-ground') < ids.indexOf(streetLayer))
    assert.ok(ids.indexOf('city-quays') < ids.indexOf(streetLayer))
    assert.ok(ids.indexOf(streetLayer) < ids.indexOf('city-buildings'))
    const showsStreet = featureFilter(layer.filter).filter
    for (const zoom of [14, 16, 18]) for (const point of [west, seam, east, eastEdge]) {
      const { x, y, offset } = tileAt(point, zoom)
      const matches = index.getTile(zoom, x, y).features.filter(f =>
        f.tags.id === id && showsStreet({ zoom }, { type: f.type, properties: f.tags }) &&
        f.geometry.some(ring => insideRing(offset.map(value => value * EXTENT), ring)))
      assert.equal(matches.length, edition === '1846' ? 1 : 0, `${edition} ${zoom} ${point}`)
    }
  }
  assert.deepEqual(validateStyleMin(cityStyle('1846')), [])
  for (const inspection of ['cadastre', 'tracings']) {
    assert.ok(!cityStyle('1846', { [inspection]: true }).layers.some(layer => layer.id === streetLayer))
  }
})

test('both adjacent waters survive and the proxy wall clears the 1846 street edge only', () => {
  for (const point of [west, seam, east, eastEdge]) {
    assert.deepEqual(featuresAt('modern', 'water', 14, point), [], String(point))
    assert.ok(!revisions.features.some(({ geometry, properties }) =>
      properties.kind === 'water' && properties.first <= 2 && properties.last >= 2 && covers(point, geometry)))
  }
  for (const [point, featureId] of [
    [[12.3161504, 45.4358224], 1729891892], [[12.3201090, 45.4365675], 355355962],
  ]) assert.ok(featuresAt('modern', 'water', 14, point).some(feature => feature.id === featureId))

  const wallEditions = point => featuresAt('city/tiles', 'buildings', 16, point)
    .map(feature => feature.properties)
    .filter(props => props.tier === 'wall' && props.building_id === proxy)
    .flatMap(({ first, last }) => Array.from({ length: last - first + 1 }, (_, n) => first + n))
  // In 1500 and c. 1729 the rio is still open water.
  assert.deepEqual(wallEditions(eastEdge), [3, 4, 5, 6, 7])
  assert.ok(wallEditions(retainedWall).includes(2))
})

test('both visitor cards distinguish the documented street from the approximate extent and attributed date', () => {
  for (const edition of evidenceEditionIds) {
    assert.equal(featureEvidence(edition, id).state, edition === '1846' ? 'present' : 'outside-edition')
  }
  const record = featureEvidence('1846', id)
  assert.deepEqual(Object.fromEntries(Object.entries(record.attributes).map(([key, { grade }]) => [key, grade])),
    { position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'B', date: 'B' })
  assert.deepEqual(Object.fromEntries(Object.entries(record.attributes).map(([key, { sourceIds }]) => [key, sourceIds])), {
    position: ['pensieri-1808', 'combatti-pensieri-1846'],
    footprint: ['pensieri-1808'],
    height: [],
    roof: [],
    appearance: ['combatti-pensieri-1846'],
    date: ['combatti-pensieri-1846', 'pensieri-fill-history'],
  })
  for (const [locale, limits, date] of [
    ['en', /Paving, street level and the exact limits of the old mouth remain uncertain/, /Conoscere Venezia reports that it was filled in 1845/],
    ['it', /Pavimentazione, quota stradale e limiti esatti dell’antica foce restano incerti/, /Conoscere Venezia indica il 1845 come anno dell’interramento/],
  ]) {
    const card = featureCard('1846', id, locale, { id })
    assert.match(card, limits)
    assert.match(card, date)
    assert.match(card, /href="https:\/\/gallica\.bnf\.fr\/ark:\/12148\/btv1b53075148q\/f2"/)
    assert.match(card, /href="https:\/\/doi\.org\/10\.5281\/zenodo\.16761169"/)
    assert.match(card, /href="https:\/\/www\.conoscerevenezia\.it\/\?p=38423"/)
    assert.match(card, /Isabella di Lenardo, Cédric Viaccoz, Paul Guhennec, Carlo Musso .* Frédéric Kaplan .* CC BY 4\.0/)
  }
})
