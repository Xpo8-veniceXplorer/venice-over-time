import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibre from 'maplibre-gl'
import Pbf from 'pbf'
import sanMarco from '../data/district-work/san-marco.json' with { type: 'json' }
import earlySanMarco from '../data/district-work/san-marco-1500-water-squares.json' with { type: 'json' }
import { cityStyle } from '../src/city-style.js'
import { earlyStyle } from '../src/early-style.js'
import { cityPavingFor, cityPavingId, cityPavingImage, cityPavingLayerId } from '../src/city-paving.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { gradeColors } from '../src/grade-colors.js'

globalThis.location ??= new URL('https://example.org')

const pavingEras = ['1500', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const earlyEras = ['421', 'c540', 'c700', 'c840', 'c1200', 'c1346']
const patternId = cityPavingLayerId + '-pattern'
const read = path => readFileSync(new URL('../' + path, import.meta.url))
const revisions = JSON.parse(read('public/city/revisions.geojson'))
const square = [12.33817, 45.43418]
const outside1846 = [12.33883, 45.43453]
const molo = [12.34015, 45.43333]
const basin = [12.34025, 45.43293]
const royalGardens = [12.3386, 45.43337]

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
  if (geometry.type === 'Polygon') return insideRing(point, geometry.coordinates[0]) &&
    !geometry.coordinates.slice(1).some(ring => insideRing(point, ring))
  return geometry.type === 'MultiPolygon' && geometry.coordinates.some(rings =>
    insideRing(point, rings[0]) && !rings.slice(1).some(ring => insideRing(point, ring)))
}

function ringsCross(a, b) {
  const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  return a.slice(1).some((q, i) => b.slice(1).some((s, j) => {
    const p = a[i], r = b[j]
    return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0
  }))
}

function tileAt(coordinate, zoom) {
  const point = maplibre.MercatorCoordinate.fromLngLat(coordinate)
  const [x, y] = [point.x * 2 ** zoom, point.y * 2 ** zoom]
  return { x: Math.floor(x), y: Math.floor(y), offset: [x % 1, y % 1] }
}

function tileFeaturesAt(directory, name, zoom, coordinate) {
  const { x, y } = tileAt(coordinate, zoom)
  const tile = new VectorTile(new Pbf(read(`public/${directory}/${zoom}/${x}/${y}.pbf`)))
  const layer = tile.layers[name]
  return Array.from({ length: layer?.length ?? 0 }, (_, index) => layer.feature(index))
    .filter(feature => covers(coordinate, feature.toGeoJSON(x, y, zoom).geometry))
}

test('the normal city style uses dated material and texture at the square, with identical bases and review grades', () => {
  for (const era of evidenceEditionIds) {
    const style = cityStyle(era)
    const ids = style.layers.map(layer => layer.id)
    const paving = style.layers.find(layer => layer.id === cityPavingLayerId)
    const pattern = style.layers.find(layer => layer.id === patternId)
    assert.deepEqual(validateStyleMin(style), [], era)
    if (!pavingEras.includes(era)) {
      assert.equal(paving, undefined)
      assert.equal(pattern, undefined)
      assert.equal(style.sources[cityPavingLayerId], undefined)
      continue
    }
    const record = cityPavingFor(era)
    assert.equal(paving.minzoom, 13)
    assert.equal(pattern.minzoom, 15)
    assert.equal(paving.paint['fill-color'], era === '1500' ? '#a96953' : '#77766c')
    assert.equal(pattern.paint['fill-pattern'], era === '1500' ? 'piazza-brick-paving' : 'piazza-trachyte-paving')
    assert.equal(pattern.source, paving.source)
    const surface = style.sources[paving.source].data
    assert.equal(surface.properties.id, cityPavingId)
    assert.ok(ids.indexOf('city-raised-ground') < ids.indexOf(cityPavingLayerId))
    assert.ok(ids.indexOf(patternId) < ids.indexOf('city-buildings'))
    const image = cityPavingImage(pattern.paint['fill-pattern'])
    assert.equal(image.data.length, image.height * image.width * 4)
    assert.equal(image.width, 32)
    assert.ok(image.data.some((value, offset) => offset % 4 === 0 && value !== image.data[0]))

    const { EXTENT } = maplibre
    const index = new GeoJSONVT({ type: 'FeatureCollection', features: [surface] },
      { extent: EXTENT, maxZoom: 18, tolerance: EXTENT * 0.375 / 512, buffer: EXTENT * 128 / 512 })
    for (const zoom of [14, 16, 18]) {
      const { x, y, offset } = tileAt(square, zoom)
      const tile = index.getTile(zoom, x, y)
      assert.ok(tile.features.some(feature => feature.tags.id === cityPavingId &&
        feature.geometry.some(ring => insideRing(offset.map(value => value * EXTENT), ring))), `${era} at ${zoom}`)
      const outside = tileAt(outside1846, zoom)
      const outsideTile = index.getTile(zoom, outside.x, outside.y)
      assert.ok(!outsideTile?.features.some(feature => feature.tags.id === cityPavingId &&
        feature.geometry.some(ring => insideRing(outside.offset.map(value => value * EXTENT), ring))),
      `${era} paving must miss the signed outside click at zoom ${zoom}`)
    }
    const audit = cityStyle(era, { grade: 'appearance' })
    assert.deepEqual(validateStyleMin(audit), [], era)
    assert.equal(audit.layers.find(layer => layer.id === cityPavingLayerId).paint['fill-color'], gradeColors[record.appearance.grade])
    assert.ok(!audit.layers.some(layer => layer.id === patternId))
  }
  assert.equal(cityPavingImage('unregistered-pattern'), undefined)
  for (const options of [{ cadastre: true }, { tracings: true }]) {
    assert.ok(!Object.hasOwn(cityStyle('1846', options).sources, cityPavingLayerId))
  }
})

test('the shared paving stays inside the 1500, 1846 and Today outlines and clear of nearby walls, yards and water', () => {
  const { geometry } = cityStyle('1500').sources[cityPavingLayerId].data
  const [interior] = geometry.coordinates
  for (const [data, id] of [[earlySanMarco, 'san-marco-piazza-open-1500'],
    [sanMarco, 'san-marco-piazza-1846'], [sanMarco, 'san-marco-piazza-today']]) {
    const reference = data.features.find(feature => feature.properties.id === id)
    assert.ok(interior.every(point => covers(point, reference.geometry)), id)
    assert.ok(!reference.geometry.coordinates.some(ring => ringsCross(interior, ring)), id)
    if (id === 'san-marco-piazza-1846') assert.ok(!covers(outside1846, reference.geometry))
  }
  for (const era of pavingEras) assert.deepEqual(cityStyle(era).sources[cityPavingLayerId].data.geometry, geometry, era)
  assert.ok(covers(square, geometry))
  assert.ok(!covers(outside1846, geometry))
  assert.ok([molo, basin, royalGardens].every(point => !covers(point, geometry)))
  for (const point of [square, ...interior]) {
    assert.equal(tileFeaturesAt('modern', 'water', 14, point).length, 0, String(point))
    assert.ok(!revisions.features.some(feature => feature.properties.kind === 'water' && covers(point, feature.geometry)))
    assert.ok(!tileFeaturesAt('city/tiles', 'buildings', 16, point).some(feature => feature.properties.tier === 'wall'), String(point))
  }
  assert.ok(tileFeaturesAt('modern', 'water', 14, basin).length)
  for (const era of [...evidenceEditionIds, ...earlyEras]) {
    const style = earlyEras.includes(era) ? earlyStyle(era) : cityStyle(era)
    const sourceIds = Object.keys(style.sources)
    assert.equal(sourceIds.includes(cityPavingLayerId), pavingEras.includes(era))
    if (earlyEras.includes(era)) {
      assert.equal(featureEvidence(era, cityPavingId), undefined)
    } else {
      const shoreline = style.layers.find(layer => layer.id === 'city-quays')
      assert.equal(shoreline.paint['line-color'], '#637a6d')
      assert.equal(shoreline.source, era === '1997' ? 'giudecca-water' : 'venice')
    }
  }
})

test('the existing feature inspector shows the selected material, appearance grade and sources in both languages', () => {
  for (const era of pavingEras) {
    const { id } = cityStyle(era).sources[cityPavingLayerId].data.properties
    const evidence = featureEvidence(era, id)
    assert.equal(evidence.attributes.appearance, cityPavingFor(era).appearance)
    assert.ok(evidence.attributes.position.sourceIds.includes('1846'))
    assert.equal(evidence.attributes.footprint.grade, 'C')
    assert.equal(evidence.attributes.roof.grade, 'N')
    for (const locale of ['en', 'it']) {
      const card = featureCard(era, id, locale, { id })
      const material = era === '1500' ? { en: /brick/, it: /laterizio/ } : { en: /trachyte/, it: /trachite/ }
      assert.match(card, material[locale])
      const grade = era === '1500' ? { en: /B · Depicted/, it: /B · Raffigurato/ } : { en: /C · Inferred/, it: /C · Inferito/ }
      assert.match(card, grade[locale])
      assert.match(card, locale === 'en' ? /1846 tracing/ : /tracciato del 1846/)
      assert.ok(card.includes(`href="${evidenceSources['1846'].url}"`))
      for (const source of evidence.attributes.appearance.sourceIds) {
        assert.ok(card.includes(`href="${evidenceSources[source].url}"`), source)
      }
    }
  }
  assert.equal(featureCard('c1729', cityPavingId, 'en', { id: cityPavingId }), '')
})
