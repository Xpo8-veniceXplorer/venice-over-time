import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { evidenceAttributes, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { featureCard } from '../src/review-reader.js'
import { gradeColors } from '../src/review-style.js'

globalThis.location ??= new URL('https://example.org')
const edition = '1846'
const editionIndex = evidenceEditionIds.indexOf(edition)
const downloadPath = '/reviews/ordinary/dorsoduro-1846.json'
const download = readFileSync(new URL('../public' + downloadPath, import.meta.url), 'utf8')
const report = JSON.parse(download)
const draw = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
  .packets.find(packet => packet.area === 'dorsoduro' && packet.eraId === edition)
const disputeDraws = [2, 9, 13, 15, 17, 28]

function tileParts(drawNumber) {
  const [id, lon, lat] = draw.ordinary[drawNumber - 1]
  const world = maplibregl.MercatorCoordinate.fromLngLat([lon, lat])
  const [x, y] = [world.x, world.y].map(n => Math.floor(n * 2 ** 16))
  const path = new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties).filter(properties =>
    properties.building_id === id && properties.first <= editionIndex && properties.last >= editionIndex)
}

function gradesIn(card) {
  const attributes = card.match(/<dl class="attribute-grades">([\s\S]*?)<\/dl>/)?.[1]
  return [...attributes.matchAll(/<summary>([A-D]) ·/g)].map(([, grade]) => grade).join('')
}

function gradeColour(era, attribute, properties) {
  const layerId = { wall: 'city-buildings', roof: 'city-roofs', ridge: 'city-ridges' }[properties.tier]
  const layer = cityStyle(era, { grade: attribute }).layers.find(layer => layer.id === layerId)
  const expression = createPropertyExpression(layer.paint['fill-extrusion-color'],
    latest['paint_fill-extrusion']['fill-extrusion-color'])
  assert.equal(expression.result, 'success')
  return expression.value.evaluate({ zoom: 16 }, { type: 3, properties })
}

test('Dorsoduro 1846 download matches the frozen ordinary draw and the reader grades', () => {
  const replay = fileURLToPath(new URL('../scripts/dorsoduro-1846-ordinary.mjs', import.meta.url))
  assert.equal(execFileSync(process.execPath, [replay], { encoding: 'utf8' }), download)
  assert.equal(report.population, 584)
  assert.equal(report.inventoryComplete, false)
  assert.deepEqual(Object.keys(report.records), draw.ordinary.map(([id]) => id))
  for (const [i, [id]] of draw.ordinary.entries()) {
    const record = featureEvidence(edition, id)
    assert.deepEqual(record.attributes, report.profiles[report.records[id].profile], id)
    assert.equal(evidenceAttributes.map(attr => record.attributes[attr].grade).join(''),
      disputeDraws.includes(i + 1) ? 'DDDDDD' : 'CDDDDD', id)
  }
})

test('normal cards and grade colors agree for the released wall, roof and ridge tiers', () => {
  for (const drawNumber of [1, 2, 5, 9]) {
    const expected = disputeDraws.includes(drawNumber) ? 'DDDDDD' : 'CDDDDD'
    const parts = tileParts(drawNumber)
    assert.ok(parts.some(properties => properties.tier === 'wall'))
    assert.ok(parts.some(properties => properties.tier === 'roof'))
    for (const properties of parts) {
      for (const locale of ['en', 'it']) {
        const card = featureCard(edition, 'ordinary-building', locale, properties)
        assert.equal(gradesIn(card), expected)
        assert.ok(card.includes(downloadPath))
      }
      for (const [i, attribute] of evidenceAttributes.entries()) {
        assert.deepEqual(gradeColour(edition, attribute, properties), Color.parse(gradeColors[expected[i]]))
      }
    }
  }
  assert.ok(tileParts(5).some(properties => properties.tier === 'ridge'))
})

test('matched wall edges keep the grade-C domestic comparison and roof cards show only contextual clay tiles', () => {
  for (const [drawNumber, parcels] of [[5, ['11920', '11920']], [10, ['14822']], [19, ['12813']]]) {
    const parts = tileParts(drawNumber)
    const wall = parts.find(properties => properties.tier === 'wall')
    const { facade, parcelEdges } = domesticFacadeFor(edition, wall)
    assert.deepEqual(parcelEdges.map(([, parcel]) => parcel), parcels)
    assert.equal(facade.grade, 'C')
    assert.deepEqual(report.records[wall.building_id], { profile: 'block', facade, parcelEdges })
    for (const locale of ['en', 'it']) {
      const wallCard = featureCard(edition, 'ordinary-building', locale, { ...wall, facade_id: wall.building_id })
      const unmatchedWall = featureCard(edition, 'ordinary-building', locale, wall)
      assert.doesNotMatch(unmatchedWall, /(?:19th-century domestic frontage|Fronte residenziale ottocentesco)/)
      assert.match(wallCard, /(?:19th-century domestic frontage|Fronte residenziale ottocentesco) · C ·/)
      assert.ok(wallCard.includes(parcels[0]))
      for (const roof of parts.filter(properties => properties.tier !== 'wall')) {
        const card = featureCard(edition, 'ordinary-building', locale, roof)
        assert.match(card, /(?:Clay roof tiles|Coppi in cotto) · C ·/)
        assert.ok(card.includes(report.contextualPalette.roof.note[locale]))
        assert.doesNotMatch(card, /(?:19th-century domestic frontage|Fronte residenziale ottocentesco)/)
      }
    }
  }
  assert.deepEqual(Object.values(report.contextualPalette).map(row => [row.value, row.grade]),
    [['lime-plaster', 'C'], ['istrian-stone', 'C'], ['clay-roof-tile', 'C']])
})

test('attributable 1846 site and courtyard evidence and other editions keep their roof grades', () => {
  const salute = 'santa-maria-della-salute'
  const gambara = 'osm-19269730-c4878cc25064f2d5'
  assert.equal(gradesIn(featureCard(edition, salute, 'en', { id: salute })), 'CCCCCC')
  assert.equal(gradesIn(featureCard(edition, 'ordinary-building', 'en', { building_id: gambara })), 'CCDDDD')
  const roof = tileParts(5).find(properties => properties.tier === 'roof')
  assert.equal(featureEvidence('c1863', roof.building_id), undefined)
  assert.equal(gradesIn(featureCard('c1863', 'ordinary-building', 'en', roof)), 'CCDCDD')
  assert.deepEqual(gradeColour('c1863', 'roof', roof), Color.parse(gradeColors.C))
  const generic = { ...roof, building_id: 'unreviewed-wall' }
  assert.equal(gradesIn(featureCard(edition, 'ordinary-building', 'en', generic)), 'CCDCDD')
  assert.deepEqual(gradeColour(edition, 'roof', generic), Color.parse(gradeColors.C))
})
