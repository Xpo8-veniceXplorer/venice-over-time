import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { Color, createExpression, featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibre from 'maplibre-gl'
import Pbf from 'pbf'
import sanMarco from '../research/data/district-work/san-marco.json' with { type: 'json' }
import earlySanMarco from '../research/data/district-work/san-marco-1500-water-squares.json' with { type: 'json' }
import { cityStyle } from '../src/city-style.js'
import { earlyPiazzaId, earlyPiazzaPattern } from '../src/early-piazza.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlyStyle } from '../src/early-style.js'
import { cityPavingFor, cityPavingId, cityPavingImage, cityPavingLayerId } from '../src/city-paving.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { escape } from '../src/template.js'
import { editionSlot } from '../src/evidence-editions.js'
import { gradeColors } from '../src/grade-colors.js'
import { waterLevels } from '../src/state.js'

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
  for (const era of pavingEras.filter(id => id !== 'today')) assert.deepEqual(cityStyle(era).sources[cityPavingLayerId].data.geometry, geometry, era)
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

test('Today has two patterned zones inside the modern square with a clear centre', () => {
  const style = cityStyle('today')
  const surface = style.sources[cityPavingLayerId].data.geometry
  const outline = sanMarco.features.find(feature => feature.properties.id === 'san-marco-piazza-today').geometry
  const ring = surface.coordinates[0]
  assert.ok(ring.every(point => covers(point, outline)))
  assert.ok(!outline.coordinates.some(boundary => ringsCross(ring, boundary)))
  for (const point of ring) {
    assert.equal(tileFeaturesAt('modern', 'water', 14, point).length, 0)
    const today = editionSlot('today')
    assert.ok(!tileFeaturesAt('city/tiles', 'buildings', 16, point).some(({ properties: p }) =>
      p.tier === 'wall' && p.first <= today && today <= p.last))
  }
  const bandsId = cityPavingLayerId + '-bands'
  const layer = style.layers.find(layer => layer.id === bandsId)
  assert.equal(style.layers.indexOf(layer), style.layers.findIndex(layer => layer.id === patternId) + 1)
  const lines = style.sources[layer.source].data.geometry.coordinates
  assert.ok(lines.length > 4)
  // The first two points are the north edge, the next two the south edge.
  const side = ([x, y]) => (x - ring[0][0]) * (ring[1][1] - ring[0][1]) - (y - ring[0][1]) * (ring[1][0] - ring[0][0])
  const centre = (side(ring[2]) + side(ring[3])) / 4
  for (const line of lines) {
    assert.ok(line.every(point => covers(point, surface)))
    assert.ok(line.every(point => side(point) < centre) || line.every(point => side(point) > centre))
  }
  assert.ok(lines.some(line => side(line[0]) < centre) && lines.some(line => side(line[0]) > centre))
  assert.ok(!cityStyle('today', { grade: 'appearance' }).sources[bandsId])
  for (const era of evidenceEditionIds.filter(era => era !== 'today')) assert.ok(!cityStyle(era).sources[bandsId])
})

test('the existing feature inspector shows the selected material, appearance grade and sources in both languages', () => {
  for (const era of pavingEras) {
    const { id } = cityStyle(era).sources[cityPavingLayerId].data.properties
    const evidence = featureEvidence(era, id)
    assert.equal(evidence.attributes.appearance, cityPavingFor(era).appearance)
    const positionSource = era === 'today' ? 'piazza-agea-2012' : '1846'
    assert.ok(evidence.attributes.position.sourceIds.includes(positionSource))
    assert.equal(evidence.attributes.footprint.grade, 'C')
    assert.equal(evidence.attributes.roof.grade, 'N')
    for (const locale of ['en', 'it']) {
      const card = featureCard(era, id, locale, { id })
      const material = era === '1500' ? { en: /brick/, it: /laterizio/ } : { en: /trachyte/, it: /trachite/ }
      assert.match(card, material[locale])
      const grade = era === '1500' ? { en: /B · Depicted/, it: /B · Raffigurato/ } : { en: /C · Inferred/, it: /C · Inferito/ }
      assert.match(card, grade[locale])
      if (era === 'today') assert.match(card, locale === 'en' ? /central strip/ : /fascia centrale/)
      else assert.match(card, locale === 'en' ? /1846 tracing/ : /tracciato del 1846/)
      assert.ok(card.includes(`href="${escape(evidenceSources[positionSource].url)}"`))
      for (const source of evidence.attributes.appearance.sourceIds) {
        assert.ok(card.includes(`href="${escape(evidenceSources[source].url)}"`), source)
      }
    }
  }
  assert.equal(featureCard('c1729', cityPavingId, 'en', { id: cityPavingId }), '')
})

test('the medieval paving is a pickable c. 1346 ground surface in both normal views', () => {
  const center = [12.33904, 45.43434]
  for (const era of earlyEras) {
    const style = earlyStyle(era)
    assert.equal(style.layers.some(layer => layer.id === earlyPiazzaPattern), era === 'c1346', era)
    assert.equal(style.sources['early-sites'].data.features.some(f => f.properties.id === earlyPiazzaId), era === 'c1346', era)
  }
  for (const flat of [false, true]) {
    const style = earlyStyle('c1346', { flat })
    const layer = id => style.layers.find(layer => layer.id === id)
    const surface = style.sources['early-sites'].data.features.find(f => f.properties.id === earlyPiazzaId)
    const feature = { type: 3, properties: surface.properties }
    const zoom = { zoom: 16 }
    assert.ok(featureFilter(layer('early-site').filter).filter(zoom, feature))
    assert.ok(featureFilter(layer(earlyPiazzaPattern).filter).filter(zoom, feature))
    assert.equal(layer(earlyPiazzaPattern).paint['fill-pattern'], earlyPiazzaPattern)
    assert.equal(layer(earlyPiazzaPattern).minzoom, 16)
    const paint = createExpression(layer('early-site').paint['fill-color']).value
    assert.deepEqual(Color.parse(paint.evaluate(zoom, feature)), Color.parse('#a96953'))
    if (!flat) {
      const volume = layer('early-site-volume')
      assert.ok(!featureFilter(volume.filter).filter(zoom, feature))
      assert.ok(style.layers.indexOf(layer(earlyPiazzaPattern)) < style.layers.indexOf(volume))
    }
    const index = new GeoJSONVT({ type: 'FeatureCollection', features: [surface] },
      { extent: maplibre.EXTENT, maxZoom: 18, tolerance: maplibre.EXTENT * 0.375 / 512 })
    for (const level of [14, 16, 18]) {
      for (const [coordinate, expected] of [[center, true], [[12.33850, 45.43427], false], [molo, false]]) {
        const { x, y, offset } = tileAt(coordinate, level)
        const tile = index.getTile(level, x, y)
        assert.equal(tile?.features.some(f => f.tags.id === earlyPiazzaId &&
          f.geometry.some(ring => insideRing(offset.map(value => value * maplibre.EXTENT), ring))) ?? false, expected)
      }
    }
  }
  const audit = earlyStyle('c1346', { grade: 'footprint' })
  assert.ok(!audit.layers.some(layer => layer.id === earlyPiazzaPattern))
  const reference = earlyStyle('c1346', { terrainReference: true })
  assert.ok(!reference.layers.some(layer => layer.id === earlyPiazzaPattern))
  assert.equal(reference.sources['early-sites'], undefined)
  for (const [locale, material, pattern, position, swatch] of [
    ['en', 'Paving material', 'Laying pattern', 'Position', 'Colour'],
    ['it', 'Materiale della pavimentazione', 'Schema di posa', 'Posizione', 'Colore'],
  ]) {
    const card = earlyFeatureCard(earlyPiazzaId, 'c1346', 'dorigo', locale)
    for (const [label, grade] of [[material, 'C'], [pattern, 'C'], [position, 'C'], [swatch, 'C']])
      assert.match(card, new RegExp(`<dt>${label}</dt><dd>(?:<b>)?${grade}`))
    assert.match(card, /https:\/\/doi.org\/10.3390\/heritage8020075/)
    assert.match(card, /https:\/\/en.wikipedia.org\/wiki\/Piazza_San_Marco#Pavement/)
  }
})

test('the medieval sample lies inside the open area of fig. 1 and stays clear of the Batario controls, buildings and water', () => {
  // Fig. 1, PDF page 4 at 160 dpi. Campanile centre and 100 m scale bar match the Batario study.
  const metresPerDegree = Math.PI * 6371008.8 / 180
  const [lon, lat] = [12.33905, 45.43404]
  const metresPerLongitude = metresPerDegree * Math.cos(lat * Math.PI / 180)
  const location = ([x, y]) => [lon + (x - 799) / (1.5 * metresPerLongitude), lat + (1183 - y) / (1.5 * metresPerDegree)]
  const openArea = [[765, 1113], [818, 1084], [826, 1152], [780, 1164], [765, 1113]].map(location)
  const transects = [[726, 1105], [738, 1145], [746, 1170]].map(([x, y]) =>
    [location([x - 30, y]), location([x + 30, y])])

  const { sources } = earlyStyle('c1346')
  const { geometry } = sources['early-sites'].data.features.find(f => f.properties.id === earlyPiazzaId)
  const [interior] = geometry.coordinates
  assert.ok(interior.every(point => insideRing(point, openArea)))
  assert.ok(!ringsCross(interior, openArea))
  const avoids = rings => rings.every(ring => !ringsCross(interior, ring) &&
    ring.every(point => !insideRing(point, interior)))
  assert.ok(avoids(transects))
  for (const water of waterLevels) {
    const { sources } = earlyStyle('c1346', { water })
    const terrain = sources['early-landscape'].data.features
    const land = terrain.find(f => f.id === 'c1346-rivoalto-south-1')
    assert.equal(land.properties.classification, 'land', water)
    assert.ok(interior.every(point => covers(point, land.geometry)), water)
    assert.ok(!land.geometry.coordinates.some(ring => ringsCross(interior, ring)), water)
    assert.ok(avoids(land.geometry.coordinates.slice(1)), water)
    assert.ok(terrain.some(f => f.properties.zone === 'san-marco-basin' &&
      f.properties.classification === 'channel' && covers([12.3405, 45.43325], f.geometry)), water)
    const sites = sources['early-sites'].data.features.filter(({ properties: p }) => p.kind === 'water' || p.height > 0)
    for (const site of sites) {
      const polygons = site.geometry.type === 'Polygon' ? [site.geometry.coordinates] : site.geometry.coordinates
      assert.ok(avoids(polygons.flat()), site.properties.id)
      assert.ok(interior.every(point => !covers(point, site.geometry)), site.properties.id)
    }
  }
})
