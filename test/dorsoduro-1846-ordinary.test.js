import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { featureCard } from '../src/review-reader.js'
import { gradeColors } from '../src/review-style.js'
import { keptClass } from './support/bake-overrides.js'
import retirements from '../research/data/domestic-facade-retirements.json' with { type: 'json' }
import { editionSlot } from '../src/evidence-editions.js'

globalThis.location ??= new URL('https://example.org')
const edition = '1846'
const editionIndex = editionSlot(edition)
const downloadPath = '/reviews/ordinary/dorsoduro-1846.json'
const download = readFileSync(new URL('../public' + downloadPath, import.meta.url), 'utf8')
const report = JSON.parse(download)
const draw = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
  .packets.find(packet => packet.area === 'dorsoduro' && packet.eraId === edition)
const disputeDraws = [2, 9, 13, 15, 17, 28]

function tileParts(drawNumber, zoom = 16, edition = editionIndex) {
  const [id, lon, lat] = draw.ordinary[drawNumber - 1]
  const world = maplibregl.MercatorCoordinate.fromLngLat([lon, lat])
  const [x, y] = [world.x, world.y].map(n => Math.floor(n * 2 ** zoom))
  const path = new URL(`../public/city/tiles/${zoom}/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties).filter(properties =>
    properties.building_id === id && properties.first <= edition && properties.last >= edition)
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
    const sample = report.records[id]
    const disputed = disputeDraws.includes(i + 1)
    assert.deepEqual(record.attributes, report.profiles[sample.profile], id)
    assert.equal(evidenceAttributes.map(attr => record.attributes[attr].grade).join(''),
      disputed ? 'DDDDDD' : 'CDDDDD', id)
    assert.equal(record.state, disputed ? 'absent' : 'proxy', id)
    assert.equal(sample.disposition?.draw, disputed ? i + 1 : undefined, id)
  }
})

test('normal cards and grade colors agree for the released wall, roof and ridge tiers', () => {
  // The 1808 parcels replace draw 1's stock wall, so the draw file keeps it as a frozen sample.
  const [frozenId] = draw.ordinary[0]
  assert.deepEqual(tileParts(1), [])
  assert.equal(draw.frozen.successors[frozenId], 'epfl1808-16009')
  for (const drawNumber of [5]) {
    // Draw 5's wall is kept for its listed façade and takes the height and grades of the 1808 parcel beneath it,
    // which replace the district review of its placeholder massing (bake-i2-corrections.json).
    const expected = 'CCCCCC'
    const parts = tileParts(drawNumber)
    assert.ok(parts.some(properties => properties.tier === 'wall'))
    assert.ok(parts.some(properties => properties.tier === 'roof'))
    for (const properties of parts) {
      assert.equal(properties.evidence_id, parts[0].evidence_id)
      for (const locale of ['en', 'it']) {
        const card = featureCard(edition, 'ordinary-building', locale, properties)
        assert.equal(gradesIn(card), expected)
        assert.ok(!card.includes(downloadPath))
      }
      for (const [i, attribute] of evidenceAttributes.entries()) {
        assert.deepEqual(gradeColour(edition, attribute, properties), Color.parse(gradeColors[expected[i]]))
      }
    }
  }
  assert.ok(tileParts(5).some(properties => properties.tier === 'ridge'))
})

test('matched wall edges keep the grade-C domestic comparison and roof cards show only contextual clay tiles', () => {
  // Draw 5 keeps its exposed 11920 edge. The 1808 parcels now cover the other matched edges.
  for (const [drawNumber, parcels] of [[5, ['11920']]]) {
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
      // The roof tiers follow the wall's pipeline record, not the review's contextual palette.
      for (const roof of parts.filter(properties => properties.tier !== 'wall')) {
        const card = featureCard(edition, 'ordinary-building', locale, roof)
        assert.ok(!card.includes(report.contextualPalette.roof.note[locale]))
        assert.doesNotMatch(card, /(?:19th-century domestic frontage|Fronte residenziale ottocentesco)/)
      }
    }
  }
  assert.deepEqual(Object.values(report.contextualPalette).map(row => [row.value, row.grade]),
    [['lime-plaster', 'C'], ['istrian-stone', 'C'], ['clay-roof-tile', 'C']])
})

test('a wall kept only for retired parcel edges gives way to its 1808 parcel, and its draw is frozen', () => {
  for (const [drawNumber, parcel] of [[10, '14822'], [19, '12813']]) {
    const [id] = draw.ordinary[drawNumber - 1]
    // The 1808 parcels cover the wall's only listed edge, so the bake retires the wall (research/notes/city/period-city.md).
    assert.ok(retirements.retired.some(row => row.wall === id && row.parcel === parcel && row.editions.includes(edition)))
    assert.deepEqual(tileParts(drawNumber), [])
    assert.equal(keptClass(editionIndex, id), undefined)
    assert.match(draw.frozen.successors[id], /^epfl1808-/)
    assert.deepEqual(report.records[id], { profile: 'block' })
  }
})

test('attributable 1846 site and courtyard evidence and other editions keep their roof grades', () => {
  const salute = 'santa-maria-della-salute'
  const gambara = 'osm-19269730-c4878cc25064f2d5'
  assert.equal(gradesIn(featureCard(edition, salute, 'en', { id: salute })), 'CCCCCC')
  assert.equal(gradesIn(featureCard(edition, 'ordinary-building', 'en', { building_id: gambara })), 'CCDDDD')
  const roof = tileParts(5).find(properties => properties.tier === 'roof')
  assert.equal(featureEvidence('c1863', roof.building_id), undefined)
  // The kept wall's roof carries the parcel pipeline record in every edition it stands.
  assert.equal(gradesIn(featureCard('c1863', 'ordinary-building', 'en', roof)), 'CCCCCC')
  assert.deepEqual(gradeColour('c1863', 'roof', roof), Color.parse(gradeColors.C))
  // An unreviewed roof of placeholder massing keeps the generic record's grades.
  const generic = { ...roof, evidence_id: undefined, building_id: 'unreviewed-wall', height_grade: 'D' }
  assert.equal(gradesIn(featureCard(edition, 'ordinary-building', 'en', generic)), 'CCDCDD')
  assert.deepEqual(gradeColour(edition, 'roof', generic), Color.parse(gradeColors.C))
})


test('all six modern proxies clear the 1846 wall, roof and ridge tiles at every zoom', () => {
  for (const drawNumber of disputeDraws) {
    for (const zoom of [12, 13, 14, 15, 16]) {
      assert.deepEqual(tileParts(drawNumber, zoom), [], `draw ${drawNumber} at z${zoom}`)
      // In c. 1729 and from c. 1863 the proxies return unless the block roof units or the 1808 parcels
      // replace them (research/data/period-city/bake-overrides.json).
      const [id] = draw.ordinary[drawNumber - 1]
      for (const edition of [editionIndex - 1, editionIndex + 1]) {
        const tiers = tileParts(drawNumber, zoom, edition).map(({ tier }) => tier)
        const kept = Boolean(keptClass(edition, id))
        assert.equal(tiers.includes('wall') && tiers.includes('roof'), kept, `draw ${drawNumber} at z${zoom} in edition ${edition}`)
        if (!kept) assert.deepEqual(tiers, [], `draw ${drawNumber} at z${zoom} in edition ${edition}`)
      }
    }
  }
})

test('the six absence cards and the two plan symbols cite the sheets and use the frozen IDs', () => {
  const { features } = cityStyle(edition).sources['dorsoduro-1846-plan'].data
  assert.equal(cityStyle('c1729').sources['dorsoduro-1846-plan'], undefined)
  assert.equal(cityStyle('c1863').sources['dorsoduro-1846-plan'], undefined)
  const result = []
  for (const drawNumber of disputeDraws) {
    const [id] = draw.ordinary[drawNumber - 1]
    const { disposition } = report.records[id]
    for (const locale of ['en', 'it']) {
      const card = featureCard(edition, id, locale)
      assert.ok(card.includes(disposition.note[locale]))
      assert.ok(card.includes(id) && card.includes(downloadPath))
      assert.ok(card.includes(report.sources[disposition.sourceIds[0]].url))
      assert.doesNotMatch(card, /class="attribute-grades"/)
      assert.doesNotMatch(featureCard('c1863', 'ordinary-building', locale, { building_id: id }), /ASVE_MA_00327[689]|ASVE_MA_003283/)
    }
    assert.equal(disposition.volume, 'omitted')
    for (const { geometry } of features.filter(feature => feature.properties.id === id)) {
      result.push([drawNumber, geometry.type, geometry.coordinates])
    }
  }
  assert.deepEqual(result, [
    [9, 'LineString', report.records[draw.ordinary[8][0]].disposition.shoreline],
    [28, 'Point', report.records[draw.ordinary[27][0]].disposition.locator],
  ])
})
