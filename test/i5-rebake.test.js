// The I5 city bake: parts that tag their own roof stand at their eaves with that roof above, and the Giudecca pools
// stand in 1997 (public/reviews/district-audits/bake-i5-corrections.json, docs/period-city.md#the-i5-bake).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../data/period-city/tile-evidence.json' with { type: 'json' }
import tagged from '../data/period-city/tagged-roofs.json' with { type: 'json' }
import summary from '../data/period-city/modern-summary.json' with { type: 'json' }
import { modernPondIds, modernPoolIds, omittedWaterIds } from '../src/giudecca-water.js'

const root = new URL('../public/city/tiles/16/', import.meta.url)
const features = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties)
}))
const tiers = (id, edition, tier) => features.filter(p =>
  p.building_id === id && p.tier === tier && p.first <= edition && edition <= p.last)

test('the four San Marco parts stand at their eaves with their tagged roof, and at the church type in 1500', () => {
  // [id, way, [first edition, last edition, eaves, roof form, rise]]; no form means the generic roof, null no roof.
  for (const [id, way, runs] of [
    ['osm-1388025550-c18bd917c55a731f', 813403257, [[0, 0, 9], [1, 7, 19.73, 'gable', 6]]],
    ['osm-21069800-8400ab0c3f7a4b62', 813418691, [[0, 0, 9], [1, 7, 15.5, 'gable', 4.5]]],
    ['osm-4500894290-2f718d4352430e7a', 813451653, [[2, 5, 28, 'lean-to', 3.4], [6, 6, 28, null], [7, 7, 28, 'lean-to', 3.4]]],
    ['osm-20658890-97f298feafa50591', 810808846, [[1, 7, 20.53, 'gable', 1]]],
  ]) {
    for (const [first, last, eaves, form, rise] of runs) {
      for (let edition = first; edition <= last; edition++) {
        const parts = tiers(id, edition, 'wall')
        assert.ok(parts.length, `${id} ${edition}`)
        for (const wall of parts) {
          assert.equal(wall.height, eaves, `${id} ${edition}`)
          assert.equal(wall.height_grade, 'C', `${id} ${edition}`)
          assert.equal(wall.roof_form, form ?? undefined, `${id} ${edition}`)
          assert.equal(wall.roof_rise, rise, `${id} ${edition}`)
          assert.equal(wall.roofless, form === null ? true : undefined, `${id} ${edition}`)
          const record = evidence.records[wall.evidence_id]
          // Each record but the 1500 church type cites the way version that tags the roof.
          if (edition > 0) assert.ok(record.sources.height.includes(`osm-way-${way}-v${tagged.parts[id].version}`), `${id} ${edition}`)
          // Before 1997 the card calls the eaves an estimate for the edition, or gives the earlier church's.
          if (edition === 0) assert.match(record.note.en, /takes 9 m, the nave eaves of the atlas type/)
          else if (edition < 6) assert.match(record.note.en, /an estimate for this edition, graded C/)
        }
        // The overview ridge reaches the top of the tagged roof, at least 0.1 m above its cap's base at the eaves + 0.95 m;
        // the roofless 1997 range has no caps at all.
        const top = Math.round(Math.max(eaves + 1.05, eaves + rise) * 100) / 100
        if (form) for (const ridge of tiers(id, edition, 'ridge')) assert.equal(ridge.height, top, `${id} ${edition}`)
        if (form === null) assert.deepEqual([...tiers(id, edition, 'roof'), ...tiers(id, edition, 'ridge')], [])
      }
    }
  }
})

test('every part that tags its own roof stands below its tag in Today, unless the rule keeps the tag', () => {
  for (const [id, decision] of Object.entries(summary.taggedRoofs.today)) {
    const { tags } = tagged.parts[id]
    const [wall] = tiers(id, 7, 'wall')
    assert.ok(wall, id)
    if (decision.startsWith('kept')) {
      assert.equal(wall.height, Number(tags.height), id)
      continue
    }
    assert.ok(wall.height < Number(tags.height), id)
    assert.equal(wall.roof_rise, Number(tags['roof:height']), id)
    if (decision === 'tagged height less roof:height') assert.equal(wall.height, Number(tags.height) - Number(tags['roof:height']), id)
  }
  // San Moisè, San Fantin, La Fenice's range and the Calle Larga part, and 11 more.
  assert.equal(Object.values(summary.taggedRoofs.today).filter(decision => !decision.startsWith('kept')).length, 15)
})

test('the Giudecca swimming pools stand in 1997 and leave the earlier editions', () => {
  assert.deepEqual(omittedWaterIds('today'), [])
  assert.deepEqual(omittedWaterIds('1997'), modernPondIds)
  for (const id of ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']) {
    assert.deepEqual(omittedWaterIds(id), [...modernPondIds, ...modernPoolIds])
  }
  assert.deepEqual(modernPoolIds, [138995740, 138988145])
})
