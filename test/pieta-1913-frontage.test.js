import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { Box3, Raycaster, Vector3 } from 'three'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { pieta1913Frontage, pietaFrontageFor } from '../src/pieta-1913-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { editionSlot } from '../src/evidence-editions.js'

const { edition, edge, id, wallId, sources } = pieta1913Frontage
const [x, y, z] = [35015, 23462, 16]
const tile = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url))))
const layer = tile.layers.buildings
const index = editionSlot(edition)
const active = Array.from({ length: layer.length }, (_, i) => layer.feature(i))
  .filter(({ properties: p }) => p.first <= index && p.last >= index)
const wall = active.find(({ properties: p }) => p.tier === 'wall' && p.building_id === wallId)

test('the arched front fits the dated east-bank wall below the roof', () => {
  const [ring] = wall.toGeoJSON(x, y, z).geometry.coordinates
  assert.ok(ring.slice(1).some((point, i) => JSON.stringify([ring[i], point]) === JSON.stringify(edge)))
  const model = pietaFrontageFor(edition)
  assert.ok(model.pickable && model.checkExtrusions)
  assert.ok(model.bearing > -80 && model.bearing < -70)
  assert.equal(model.build(true).children.length, 0)

  const detail = model.build(false)
  detail.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(detail)
  const width = bounds.max.x - bounds.min.x
  assert.ok(width > 15.5 && width < 16)
  assert.ok(bounds.max.z < wall.properties.height)
  assert.ok(bounds.min.y > -.08 && bounds.max.y < .4)

  const sight = (fraction, height) => new Raycaster(
    new Vector3(bounds.min.x + width * fraction, 2, height), new Vector3(0, -1, 0),
  ).intersectObject(detail)[0]?.object.material.name
  assert.equal(sight(.10, 3.9), 'landmark-blind')
  assert.equal(sight(.75, 3.9), 'landmark-shutter')
  assert.equal(sight(.75, 2.1), 'landmark-shutter')
  assert.equal(sight(.75, 5), undefined)
  assert.equal(sight(1.01, 2.1), undefined)

  for (const date of evidenceEditionIds.filter(date => date !== edition)) {
    assert.equal(pietaFrontageFor(date), undefined)
    assert.ok(!featureCard(date, id, 'en').includes(sources[0].url))
  }
})

test('both evidence cards attach the photograph to the selected frontage', () => {
  // The 1808 parcel that replaced the neighbouring stock wall osm-19269730-f6512d7715b4c8e9 from 1846.
  const neighbor = active.find(({ properties: p }) => p.tier === 'wall' && p.building_id === 'epfl1808-9317')
  const roof = active.find(({ properties: p }) => p.tier === 'roof' && p.building_id === wallId)
  for (const [locale, month, grade] of [['en', 'October', 'Inferred'], ['it', 'ottobre', 'Inferito']]) {
    const card = featureCard(edition, id, locale)
    for (const value of [id, wallId, 'A 4 015 (IF56342)', month, '16 m', '5 m', `C · ${grade}`, 'CC0']) {
      assert.ok(card.includes(value), value)
    }
    for (const { url } of sources) assert.ok(card.includes(`href="${url}"`))
    assert.ok(!card.includes('undefined'))
    for (const { properties } of [wall, roof, neighbor]) {
      assert.ok(!featureCard(edition, 'ordinary-building', locale, properties).includes(sources[0].url))
    }
  }
})
