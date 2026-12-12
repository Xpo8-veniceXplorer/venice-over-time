import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { Box3, Raycaster, Vector3 } from 'three'
import { evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlySiteRecord } from '../src/early-sites.js'
import { fondacoTurchiEdge, fondacoTurchiEdition, fondacoTurchiId, fondacoTurchiLandmark } from '../src/fondaco-turchi-c1863.js'
import { featureCard } from '../src/review-reader.js'
import { editionSlot } from '../src/evidence-editions.js'

const editionIndex = editionSlot(fondacoTurchiEdition)
const wallId = 'osm-19269730-ce80a21211d73f72'

test('the lower arcade follows the canal edge of the shipped courtyard wall', () => {
  const [z, x, y] = [16, 35012, 23460]
  const path = new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)
  const { buildings } = new VectorTile(new Pbf(readFileSync(path))).layers
  const walls = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
  const wall = walls.find(({ properties: p }) =>
    p.building_id === wallId && p.first <= editionIndex && p.last >= editionIndex && p.tier === 'wall')
  const [outer, court] = wall.toGeoJSON(x, y, z).geometry.coordinates
  assert.ok(court.length > 4)
  assert.deepEqual(outer.slice(3, 5), fondacoTurchiEdge)

  for (const overview of [false, true]) {
    const model = fondacoTurchiLandmark.build(overview)
    const bounds = new Box3().setFromObject(model)
    assert.ok(bounds.max.z <= wall.properties.height)
    assert.ok(bounds.min.y > 0 && bounds.max.y < .75)
    const fromCanal = (x) => new Raycaster(new Vector3(x, 4, 1.9), new Vector3(0, -1, 0))
      .intersectObject(model)[0]?.object.material.name
    const width = bounds.max.x - bounds.min.x
    const centralPitch = width * .655 / 10
    for (let i = 0; i < 10; i++) assert.equal(fromCanal((i - 4.5) * centralPitch), 'landmark-ink')
    const wingWidth = width * .345 / 2
    for (const side of [-1, 1]) {
      const center = side * (width - wingWidth) / 2
      for (const bay of [-1, 0, 1]) {
        assert.equal(fromCanal(center + bay * (wingWidth - 1.35) / 3), 'landmark-brick')
      }
    }
  }
})

test('the c. 1863 face has bilingual appearance evidence and no later carryover', () => {
  const evidence = featureEvidence(fondacoTurchiEdition, fondacoTurchiId)
  assert.equal(evidence.attributes.appearance.grade, 'B')
  assert.equal(evidence.attributes.height.grade, 'D')
  assert.equal(evidence.attributes.roof.grade, 'D')
  for (const edition of evidenceEditionIds) {
    const active = edition === fondacoTurchiEdition
    assert.equal(landmarkDefinitions(edition).some(({ id }) => id === fondacoTurchiId), active)
    assert.equal(Boolean(featureEvidence(edition, fondacoTurchiId)), active)
  }

  for (const locale of ['en', 'it']) {
    const card = featureCard(fondacoTurchiEdition, fondacoTurchiId, locale)
    assert.match(card, /Tavola I/)
    assert.match(card, /DFxHAAAAYAAJ&amp;pg=PA56/)
    assert.match(card, /RP-F-F01093-CW/)
    assert.match(card, /<summary>B · /)
    assert.ok(card.includes(evidence.attributes.appearance.note[locale]))
    const stock = featureCard(fondacoTurchiEdition, 'ordinary-building', locale, { building_id: wallId, tier: 'wall' })
    assert.doesNotMatch(stock, /DFxHAAAAYAAJ|RP-F-F01093-CW/)
  }
})

test('the medieval interpretation retains its separately sourced end towers', () => {
  assert.equal(featureEvidence('c1346', fondacoTurchiId), undefined)
  const { properties: towers } = earlySiteRecord('medieval-ca-palmieri-towers', 'c1346')
  assert.equal(towers.grades.appearance, 'C')
  assert.ok(towers.sourceIds.includes('med-dorigo'))
  assert.equal(earlySiteRecord('medieval-ca-palmieri-towers', 'c1200'), undefined)
})
