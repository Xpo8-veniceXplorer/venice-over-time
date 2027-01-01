import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import approved from '../research/data/giudecca-1997.json' with { type: 'json' }
import { areaReview } from '../src/area-review.js'
import { coverageFor, evidenceGrade, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { giudeccaWaterURL } from '../src/giudecca-water.js'
import listed from '../research/data/giudecca-1997-sources.json' with { type: 'json' }
import { ctrnId, giudeccaSources, osmId } from '../src/giudecca-1997-sources.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.com')

test('all approved Giudecca forms keep exact geometry, one edition, and bilingual evidence', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/giudecca-1997.geojson', import.meta.url)))
  assert.equal(features.length, 119)
  assert.equal(new Set(features.map(item => item.properties.id)).size, 119)
  assert.deepEqual(features.map(item => item.properties.id), approved.features.map(item => item.id))
  for (const [index, { id, geometry, properties: p }] of approved.features.entries()) {
    const baked = features[index]
    assert.deepEqual(baked.geometry, geometry, id)
    assert.deepEqual(baked.properties, {
      id, first: 6, last: 6, kind: 'giudecca-' + p.kind,
      ...Object.fromEntries(Object.entries(p.grades).map(([attr, grade]) => ['grade_' + attr, grade])),
      ...(p.heightM != null ? { height: p.heightM, base: 0 } : {}),
    })
    if (p.kind !== 'building') {
      assert.equal(p.heightM, null, id)
      assert.equal(p.roof, null, id)
    } else {
      assert.ok(p.heightM > 4 && p.heightM < 25, id)
      assert.equal(p.roof, 'flat-cap', id)
      assert.equal(p.grades.height, 'C', id)
      assert.equal(p.grades.roof, 'C', id)
    }
    const record = featureEvidence('1997', id)
    assert.equal(record.note.en, p.observation, id)
    assert.ok(record.note.it, id)
    assert.equal(featureEvidence('1913', id), undefined, id)
    assert.equal(featureEvidence('today', id), undefined, id)
    assert.deepEqual(Object.fromEntries(Object.entries(record.attributes).map(([attr, { grade }]) => [attr, grade])), p.grades, id)
    if (p.heightM != null) {
      // The height card names its CTRN records, or the estimate it falls back to, in both languages.
      // The first record listed gives the height; the card lists every record with its eaves.
      if (p.heightSource !== 'block') assert.equal(p.heightRecords?.[0][1] ?? p.heightM, p.heightM, id)
      if (p.heightSource !== 'levels') assert.ok(p.heightRecords?.length, id)
      for (const [record, eaves] of p.heightRecords ?? []) {
        assert.ok(record && record.length > 0, id)
        assert.ok(featureEvidence('1997', id).attributes.height.note.en.includes(`${record} (${eaves} m)`), id)
        assert.ok(featureEvidence('1997', id).attributes.height.sourceIds.includes('giudecca-ctrn-' + record), id)
      }
      assert.ok(['own', 'wall', 'centred', 'levels', 'block', 'church', 'group'].includes(p.heightSource), id)
      assert.ok(record.attributes.height.note.it.includes(String(p.heightM).replace('.', ',') + ' m'), id)
      assert.ok(record.attributes.height.sourceIds.length > 0, id)
      assert.match(record.attributes.roof.note.en, /flat cap at the eaves/)
    }
    for (const sourceId of record.sourceIds) {
      assert.match(evidenceSources[sourceId].url, /^https:\/\//, id)
    }
    for (const locale of ['en', 'it']) {
      const card = featureCard('1997', id, locale)
      assert.ok(card.includes(id), id)
      assert.match(card, p.geometrySources.includes('ctrn') ? /CC BY 3\.0/ : /ODbL 1\.0/, id)
      if (p.kind !== 'building') assert.ok(card.includes(locale === 'it' ? 'N · Non applicabile' : 'N · Not applicable'), id)
    }
  }
  assert.equal(evidenceGrade('1997', 'giudecca-rio-morto'), 'C')
  const review = areaReview('giudecca', '1997')
  // The row's status follows its recorded independent review, whatever the registry currently says.
  assert.ok(['passed', 'corrections-required'].includes(review.review.independent.status))
  assert.equal(review.status, review.review.independent.status === 'passed' ? 'reviewed' : 'open')
  assert.notEqual(areaReview('giudecca', 'today').review.independent.record, review.review.independent.record)
  const coverage = coverageFor('1997', 'giudecca')
  assert.ok(approved.features.every(({ id }) => coverage.featureIds.includes(id)))
  for (const { id } of approved.features) {
    for (const source of featureEvidence('1997', id).sourceIds) assert.ok(coverage.sourceIds.includes(source), source)
  }
  for (const locale of ['en', 'it']) {
    assert.ok(coverage.gaps.some(note => note[locale].includes('66') && note[locale].includes('376')))
  }
})

test('the startup source registry lists every OSM way and CTRN record the 1997 forms cite', () => {
  const ways = new Map(approved.features.flatMap(({ properties: p }) => (p.osm ?? []).map(way => [osmId(way), way])))
  const surveys = new Set(approved.features.flatMap(({ properties: p }) =>
    [...(p.ctrnId ? [String(p.ctrnId)] : []), ...(p.heightRecords ?? []).map(([id]) => id)]))
  assert.deepEqual(new Set(listed.osm.map(osmId)), new Set(ways.keys()))
  assert.deepEqual(new Set(listed.ctrn), surveys)
  for (const [id, way] of ways) assert.equal(giudeccaSources[id].url, way.url, id)
  for (const id of surveys) assert.equal(giudeccaSources[ctrnId(id)].url, 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici', id)
})

test('the normal scene and grade modes use dated Giudecca base tiles, flat surfaces and extruded buildings', () => {
  for (const grade of ['', 'position', 'footprint', 'height', 'roof', 'appearance', 'date']) {
    const style = cityStyle('1997', { grade })
    assert.deepEqual(validateStyleMin(style), [], grade)
    const layers = style.layers.filter(layer => layer.source === 'giudecca-surfaces')
    assert.deepEqual(layers.map(layer => [layer.id, layer.type]), [
      ['city-giudecca-land', 'fill'], ['city-giudecca-water', 'fill'], ['city-giudecca-square', 'fill'],
      ['city-giudecca-building', 'fill'], ['city-giudecca-building-walls', 'fill-extrusion'],
      ['city-giudecca-building-roofs', 'fill-extrusion'],
    ], grade)
    const ids = style.layers.map(layer => layer.id)
    assert.equal(ids.indexOf('city-giudecca-building-walls'), ids.indexOf('city-buildings') + 1)
    assert.equal(style.layers.find(layer => layer.id === 'city-water').source, 'giudecca-water')
  }
  for (const [era, options] of [['1913', {}], ['today', {}], ['1997', { tracings: true }], ['1997', { cadastre: true }]]) {
    const style = cityStyle(era, options)
    assert.equal(style.sources['giudecca-water'], undefined)
    assert.equal(style.sources['giudecca-surfaces'], undefined)
    assert.equal(style.layers.find(layer => layer.id === 'city-water').source, 'venice')
  }
  // The city folder has its own address, apart from the modern tiles that the corrected ones replace.
  const prefix = 'giudecca-water://https://example.com/releases/v1997'
  const saved = { location: globalThis.location, document: globalThis.document }
  globalThis.location = { origin: 'https://example.com' }
  globalThis.document = { documentElement: { dataset: { release: '/releases/v1997', folders: '{"city":"c1997"}' } } }
  try {
    const corrected = giudeccaWaterURL(prefix + '/modern/14/8753/5866.pbf')
    assert.equal(corrected, 'https://example.com/releases/c1997/city/giudecca-1997-water/14/8753/5866.pbf')
    assert.ok(existsSync(new URL('../public' + new URL(corrected).pathname.replace('/releases/c1997', ''), import.meta.url)))
  } finally { Object.assign(globalThis, saved) }
  assert.equal(giudeccaWaterURL(prefix + '/modern/14/8753/5863.pbf'),
    'https://example.com/releases/v1997/modern/14/8753/5863.pbf')
})
