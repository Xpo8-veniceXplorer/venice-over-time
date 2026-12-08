// The kept-wall corrections of the I4 city bake: kept walls stand at their pipeline estimate
// (public/reviews/district-audits/bake-i4-corrections.json, research/notes/city/period-city.md#the-last-re-bake).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import { camerlenghiEaves, camerlenghiId } from '../src/camerlenghi-1913.js'

const root = new URL('../public/city/tiles/16/', import.meta.url)
const features = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties)
}))
const walls = (id, edition) => features.filter(p =>
  p.building_id === id && p.tier === 'wall' && p.first <= edition && edition <= p.last)
const grades = p => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => p[a + '_grade'] ?? '·').join('')

test('the San Marco kept walls stand at their pipeline estimates, graded C', () => {
  for (const [id, source, heights] of [
    // San Gallo hold: the 1500 roof unit, then the 1808 parcel estimate.
    ['osm-18041640-e2969aa41c8d605a', 'period-city-kept', [[0, 12.4], [1, 15.5], [2, 15.5], [3, 15.5], [4, 15.5], [5, 15.5]]],
    // San Luca frontage: the 1500 and c. 1729 roof units.
    ['osm-19269990-0a66cfcfbd881ba0', 'period-city-kept', [[0, 6.2], [1, 9.3]]],
    // Ala Napoleonica relief wall: its CTRN eaves, as in 1846 and c. 1863.
    ['osm-1388006700-77e889127e35a22c', 'period-city-persisted', [[2, 19.01], [3, 19.01], [4, 19.01], [5, 19.01]]],
  ]) {
    heights.forEach(([edition, height]) => {
      const parts = walls(id, edition)
      assert.ok(parts.length, `${id} ${edition}`)
      for (const wall of parts) {
        assert.equal(wall.height, height, `${id} ${edition}`)
        assert.equal(wall.height_source, source, `${id} ${edition}`)
        assert.equal(wall.height_grade, 'C', `${id} ${edition}`)
        assert.ok(evidence.records[wall.evidence_id], `${id} ${edition}`)
      }
    })
  }
})

test('no 1500–1913 wall keeps a placeholder height while its record gives a pipeline estimate', () => {
  for (const wall of features.filter(p => p.tier === 'wall' && p.first <= 5)) {
    const note = evidence.records[wall.evidence_id]?.note.en ?? ''
    assert.ok(!/^m\d+$/.test(wall.evidence_id ?? ''), wall.building_id)
    assert.ok(!(wall.height_grade === 'D' && /pipeline estimate/.test(note)), wall.building_id)
  }
  for (const record of Object.values(evidence.records)) {
    assert.ok(!record.note.it.includes('facciata schedata o pilota e la sua facciata'), record.note.it)
  }
})

test('the Santa Croce 1913 audit draws keep their audit massing and grades on the tiles', () => {
  const draws = audit.ordinary.filter(row => 'title' in row)
  assert.equal(draws.length, 4)
  for (const row of draws) {
    // A wall that crosses a tile edge has one feature in each tile.
    const parts = walls(row.id, 5)
    assert.equal(parts.length, row.releasedModel.tileFeatures.length, row.id)
    assert.equal(Object.values(row.grades).join(''), 'DDDDDD', row.id)
    for (const wall of parts) {
      assert.equal(wall.height, row.releasedModel.wallMeters, row.id)
      assert.equal(grades(wall), 'DDDDDD', row.id)
      assert.equal(wall.evidence_id, undefined, row.id)
    }
  }
})

test('the 1913 Camerlenghi wall stands at the surveyed eaves its frontage is fitted to', () => {
  const parts = walls(camerlenghiId, 5)
  assert.ok(parts.length)
  for (const wall of parts) {
    assert.deepEqual([wall.height, wall.height_source, wall.height_method, wall.height_grade],
      [camerlenghiEaves, 'period-city-persisted', 'arpav-ctrn-edifici', 'C'])
  }
})

test('the two modern garden ponds draw no water before Today', async () => {
  const { modernPondIds } = await import('../src/giudecca-water.js')
  const modern = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/modern/14/8753/5866.pbf', import.meta.url))))).layers.water
  const ponds = Array.from({ length: modern.length }, (_, i) => modern.feature(i))
    .filter(feature => modernPondIds.includes(Number(feature.properties.id)))
  assert.equal(ponds.length, 2)
  // A point inside each pond, from its first ring's vertex average.
  const points = ponds.map(feature => {
    const [ring] = feature.loadGeometry()
    return { x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length, y: ring.reduce((sum, p) => sum + p.y, 0) / ring.length }
  })
  const inside = (point, ring) => ring.reduce((odd, a, i) => {
    const b = ring[(i + 1) % ring.length]
    return (a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x ? !odd : odd
  }, false)
  // The 1997 dated water keeps no OSM IDs, so it must leave the ponds out itself.
  const dated = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/city/giudecca-1997-water/14/8753/5866.pbf', import.meta.url))))).layers.water
  for (const point of points) {
    const hits = Array.from({ length: dated.length }, (_, i) => dated.feature(i).loadGeometry())
      .filter(rings => rings.filter(ring => inside(point, ring)).length % 2 === 1)
    assert.equal(hits.length, 0)
  }
})
