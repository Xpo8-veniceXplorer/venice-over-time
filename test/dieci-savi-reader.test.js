import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { createExpression } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { mandatoryAuditIds } from '../scripts/evidence-audit.mjs'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { appearanceFor, ordinaryWallColour } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { isRialtoFacadeWall, rialtoFacadeEditions } from '../src/rialto-ordinary-finishes.js'
import { escape } from '../src/template.js'
import { wallAt } from './support/tile-walls.js'
import { editionSlot } from '../src/evidence-editions.js'

const id = 'osm-20223010-54bfc881731a438c'
const { buildings } = new VectorTile(new Pbf(readFileSync(
  new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url),
))).layers
const exact = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).properties)
  .filter(properties => properties.building_id === id)
const fitting = /<details data-roof-fitting-evidence>[\s\S]*?<\/dl><\/details>/

test('the exact Today wall displays localized, independently graded chimney evidence', () => {
  const wall = exact.find(({ tier, first }) => tier === 'wall' && first === 7)
  const record = featureEvidence('today', id)
  assert.equal(record.area, 'san-polo')
  // The kept 15 m massing agrees with the OSM storey estimate (4 × 3.71 m), so the tile and record grade it C.
  assert.equal(wall.height, 15)
  assert.equal(wall.height_method, 'osm-levels')
  assert.equal(record.attributes.height.grade, wall.height_grade)
  assert.equal(record.attributes.roof.grade, wall.roof_grade)
  assert.equal(record.attributes.appearance.grade, 'C')
  for (const [locale, checks] of [
    ['en', [
      [/B · Depicted/, /square shaft, flared square head/, /reddish buff/, /2024/],
      [/C · Inferred/, /12\.3355716° E, 45\.4382119° N/, /1\.15 m wide, 0\.96 m deep and 2\.6 m high/, /46° clockwise from north/],
      [/D · Placeholder/, /15\.833 local m/, /0_0/],
    ]],
    ['it', [
      [/B · Raffigurato/, /fusto quadrato, testa quadrata svasata/, /ocra rossastra/, /2024/],
      [/C · Inferito/, /12,3355716° E, 45,4382119° N/, /1,15 m di larghezza, 0,96 m di profondità e 2,6 m di altezza/, /46° in senso orario da nord/],
      [/D · Segnaposto/, /15,833 m locali/, /0_0/],
    ]],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, wall)
    const section = card.match(fitting)?.[0]
    assert.ok(section, locale)
    assert.match(card, /<h3>Palazzo dei Dieci Savi<\/h3>/)
    assert.doesNotMatch(card, /data-appearance-evidence/)
    const rows = Array.from(section.matchAll(/<dt>([\s\S]*?)<\/dd>/g), match => match[1])
    assert.equal(rows.length, checks.length)
    checks.forEach((patterns, index) => {
      for (const pattern of patterns) assert.match(rows[index], pattern, locale)
    })
    for (const source of ['dieci-savi-arendt-2024', 'dieci-savi-kallerna-2024']) {
      assert.ok(rows[0].includes(`href="${escape(evidenceSources[source].url)}"`), source)
    }
    assert.ok(rows[1].includes(`href="${escape(evidenceSources['dieci-savi-agea-2012'].url)}"`))
    assert.doesNotMatch(rows[2], /href=/)
  }
})

test('the exact civic wall skips the domestic trial while its chimney and mandatory audit are Today-only', () => {
  const anchor = exact.find(({ tier }) => tier === 'wall')
  for (const [edition, eraId] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
    const stock = exact.find(({ tier, first, last }) => tier === 'wall' && first <= edition && edition <= last)
    // In 1846–1913 the 1808 parcel at the wall anchor replaces the stock wall and carries no chimney record.
    const wall = stock ?? (edition >= 2 && edition <= 5
      ? wallAt([anchor.building_lon, anchor.building_lat], edition)?.properties : undefined)
    assert.ok(wall, eraId)
    assert.equal(wall.roof_grade, 'C', eraId)
    assert.equal(mandatoryAuditIds(eraId, 'san-polo').includes(id), eraId === 'today')
    assert.equal(mandatoryAuditIds(eraId, 'san-marco').includes(id), false)
    if (!stock) {
      assert.equal(wall.height_source, 'epfl-1808-parcels', eraId)
      for (const locale of ['en', 'it']) assert.doesNotMatch(featureCard(eraId, 'ordinary-building', locale, wall), fitting, eraId)
      continue
    }
    if (eraId !== 'today') {
      assert.equal(featureEvidence(eraId, id), undefined, eraId)
      for (const locale of ['en', 'it']) {
        const card = featureCard(eraId, 'ordinary-building', locale, wall)
        assert.doesNotMatch(card, fitting, eraId)
        assert.equal(card.includes('data-appearance-evidence'), eraId === '1500' || eraId === 'c1729', eraId)
      }
    }
    if (!Object.hasOwn(rialtoFacadeEditions, eraId)) continue
    const sameSourcePrefix = { ...wall, building_id: 'osm-20223010-test-house-c' }
    const fallback = appearanceFor(eraId).colour.value
    assert.equal(isRialtoFacadeWall(wall, edition), false, eraId)
    assert.equal(isRialtoFacadeWall(sameSourcePrefix, edition), true, eraId)
    assert.equal(appearanceFor(eraId, id, wall).colour.illustrative, undefined, eraId)
    assert.equal(appearanceFor(eraId, sameSourcePrefix.building_id, sameSourcePrefix).colour.illustrative, true, eraId)
    const paint = createExpression(ordinaryWallColour(eraId, fallback))
    assert.equal(paint.result, 'success')
    assert.equal(paint.value.evaluate({}, { properties: wall }), fallback, eraId)
    assert.notEqual(paint.value.evaluate({}, { properties: sameSourcePrefix }), fallback, eraId)
  }
})
