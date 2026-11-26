import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { botera1500Appearance, evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const { wallId } = botera1500Appearance
const layer = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35014/23461.pbf', import.meta.url)))).layers.buildings
const walls = Array.from({ length: layer.length }, (_, i) => layer.feature(i).toGeoJSON(35014, 23461, 16))
const target = walls.find(({ properties: p }) => p.building_id === wallId && p.tier === 'wall' && p.first <= 0 && p.last >= 0)

test('Botera appearance note uses the registered released wall and retains grade D', () => {
  assert.ok(target)
  const ring = target.geometry.coordinates[0]
  const edge = [[12.34228134, 45.43860145], [12.34224379, 45.43849512]]
  assert.ok(ring.some((a, i) => edge.every((point, j) => point.every((v, k) => Math.abs(v - ring[(i + j) % ring.length][k]) < 1e-7))))
  for (const locale of ['en', 'it']) {
    const card = featureCard('1500', 'ordinary-building', locale, target.properties)
    const appearance = card.split(`<dt>${locale === 'it' ? 'Aspetto' : 'Appearance'}</dt>`)[1].split('</dd>')[0]
    assert.match(appearance, /<summary>D ·/)
    assert.match(appearance, /6281\/A/)
    assert.match(appearance, /B:/)
    assert.match(appearance, /C:/)
    assert.match(appearance, /D:/)
    assert.match(appearance, /0 m²/)
    assert.match(appearance, /137\/131#page=30/)
    assert.match(appearance, /37684/)
  }
})

test('Botera note stays out of other editions, shells, roof picks and generic records', () => {
  for (const locale of ['en', 'it']) {
    for (const era of evidenceEditionIds.filter(era => era !== '1500'))
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, target.properties), /6281\/A/)
    for (const properties of [
      {},
      { ...target.properties, building_id: 'osm-19269730-d05e8c06d544d808' },
      { ...target.properties, building_id: 'south-arcade-control' },
      { ...target.properties, tier: 'roof' },
    ]) assert.doesNotMatch(featureCard('1500', 'ordinary-building', locale, properties), /6281\/A/)
    const baseline = featureCard('1500', 'ordinary-building', locale, { ...target.properties, building_id: 'control' })
    const candidate = featureCard('1500', 'ordinary-building', locale, target.properties)
    for (const name of locale === 'it' ? ['Altezza', 'Tetto'] : ['Height', 'Roof']) {
      const attribute = html => html.split(`<dt>${name}</dt>`)[1].split('</dd>')[0]
      assert.equal(attribute(candidate), attribute(baseline))
    }
  }
})
