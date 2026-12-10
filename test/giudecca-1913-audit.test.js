import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import audit from '../public/reviews/district-audits/giudecca-1913.json' with { type: 'json' }
import draws from '../public/reviews/building-draws.json' with { type: 'json' }
import { giudecca1913Disposition, giudecca1913Target } from '../src/giudecca-1913-audit.js'

const packet = draws.packets.find(p => p.area === 'giudecca' && p.eraId === '1913')

test('the Giudecca 1913 audit preserves the frozen draw and scopes every evidence record', () => {
  assert.equal(draws.run, audit.draw.run)
  assert.equal(packet.population, 371)
  assert.equal(audit.draw.population, packet.population)
  assert.equal(audit.draw.inventoryComplete, false)
  assert.equal(audit.historicalScore.status, 'pending')
  assert.equal(audit.ordinary.length, 30)
  assert.equal(audit.mandatory.length, 11)
  assert.deepEqual(audit.ordinary.map(({ id, anchor }) => [id, ...anchor]), packet.ordinary)
  assert.deepEqual(audit.mandatory.map(({ id }) => id), packet.mandatory)
  assert.equal(new Set([...audit.ordinary, ...audit.mandatory].map(row => row.id)).size, 41)
  const grades = {}
  for (const row of [...audit.ordinary, ...audit.mandatory]) {
    assert.ok(row.note.en && row.note.it && row.note.en !== row.note.it, row.id)
    assert.ok(row.sourceIds.length && row.sourceIds.every(id => audit.sources[id]?.url), row.id)
    assert.equal(Object.keys(row.grades).length, 6)
    for (const grade of Object.values(row.grades)) grades[grade] = (grades[grade] ?? 0) + 1
  }
  assert.deepEqual(audit.historicalScore.grades, grades)
  assert.equal(audit.historicalScore.expectedAttributes, 246)
  assert.equal(audit.historicalScore.recordedAttributes, 246)
  assert.equal(audit.ordinary.filter(row => row.grades.roof === 'C').length, 6)
  assert.ok(audit.ordinary.every(row =>
    ['footprint', 'height', 'appearance', 'date'].every(key => row.grades[key] === 'D')))
})

function tilePoint([lon, lat]) {
  return {
    x: ((lon + 180) / 360 * 65536 - 35012) * 4096,
    y: ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 32768 - 23465) * 4096,
  }
}

function signedClearance(point, rings) {
  let inside = false
  let distance = Infinity
  for (const ring of rings) {
    for (let index = 1; index < ring.length; index++) {
      const a = ring[index - 1], b = ring[index]
      const dx = b.x - a.x, dy = b.y - a.y
      const x = point.x - a.x, y = point.y - a.y
      const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy)))
      distance = Math.min(distance, Math.hypot(x - t * dx, y - t * dy))
      if ((a.y > point.y) !== (b.y > point.y) && x < dx * y / dy) inside = !inside
    }
  }
  return distance * 0.10478 * (inside ? 1 : -1)
}

test('Giudecca draw 9 uses an interior view target on its exact active wall', () => {
  const { id, anchor, viewerTarget } = audit.ordinary[8]
  assert.deepEqual(anchor, [12.332069, 45.424969])
  const target = giudecca1913Target('1913', id)
  assert.deepEqual(target.center, viewerTarget.anchor)
  assert.deepEqual(audit.ordinary.filter(row => row.viewerTarget).map(row => row.id), [id])
  assert.deepEqual(packet.ordinary.filter(([wall]) => giudecca1913Target('1913', wall)).map(([wall]) => wall), [id])
  assert.equal(giudecca1913Target('c1886', id), undefined)
  assert.equal(giudecca1913Target('1997', id), undefined)

  const path = new URL('../public/city/tiles/16/35012/23465.pbf', import.meta.url)
  const layer = new VectorTile(new Pbf(readFileSync(path))).layers.buildings
  const released = Array.from({ length: layer.length }, (_, i) => layer.feature(i))
  const walls = released.filter(({ properties: p }) =>
    p.building_id === id && p.tier === 'wall' && p.first <= 5 && p.last >= 5)
  assert.equal(walls.length, 1)
  const rings = walls[0].loadGeometry()
  // The audit measured the fragment that the Redentore's 34 m circle left. The I10 bake clears the model's plan instead
  // (bake-i10-corrections.json), so the whole building stands, reaching into the next tile, and both points lie inside it.
  assert.equal(viewerTarget.savedAnchorOutsideMeters, 18.57)
  assert.ok(rings.flat().some(({ x }) => x > 4096))
  assert.equal(+signedClearance(tilePoint(anchor), rings).toFixed(2), 4.01)
  assert.equal(+signedClearance(tilePoint(target.center), rings).toFixed(2), 2)
})

test('Giudecca eastern shore model omissions preserve the fixed sample and unresolved attributes', () => {
  const { editionSlot, grades, sites } = audit.easternShore
  const selected = [1, 3, 10, 18, 22, 24, 26]
  const targets = selected.map(draw => packet.ordinary[draw - 1][0])
  assert.deepEqual(Object.keys(sites), targets)
  assert.equal(editionSlot, 5)
  assert.deepEqual(grades, ['C', 'D', 'D', 'D', 'D', 'D', 'D', 'D'])
  assert.equal(sites[targets[6]].model, 'provisionally-withheld')
  assert.ok(targets.slice(0, 6).every(id => sites[id].model === 'omitted'))
  assert.equal(sites[targets[3]].ringWaterwardMeters[0][0], 83)
  assert.deepEqual(sites[targets[4]].roofObservation.pixelCrop, [[4320, 3320], [4388, 3390]])
  assert.equal(audit.ordinary[21].grades.roof, 'D')
  for (const [i, id] of targets.entries()) {
    const site = giudecca1913Disposition('1913', id)
    assert.equal(site.draw, selected[i])
    assert.ok(site.sourceIds.every(source => audit.sources[source]?.url))
    assert.equal(giudecca1913Disposition('c1886', id), undefined)
    assert.equal(giudecca1913Disposition('1997', id), undefined)
  }
  for (const [x, y] of [[35013, 23465], [35014, 23464], [35014, 23465]]) {
    const path = new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(readFileSync(path))).layers.buildings
    for (let i = 0; i < layer.length; i++) {
      const { properties: p } = layer.feature(i)
      assert.ok(!targets.includes(p.building_id) || p.first > 5 || p.last < 5, p.building_id)
    }
  }
})

test('the western Giudecca findings omit only draw 23 and preserve the dated observations', () => {
  const { editionSlot, sites } = audit.westernIndustry
  const draws = [23, 25, 29, 30, 4, 5, 19]
  const ids = draws.map(draw => packet.ordinary[draw - 1][0])
  assert.deepEqual(Object.keys(sites), ids)
  assert.equal(editionSlot, 5)
  assert.equal(sites[ids[0]].model, 'omitted')
  assert.deepEqual(sites[ids[0]].housing.constructionYears, [1984, 1986])
  assert.equal(sites[ids[0]].roofObservation.scope, 'roof-group')
  assert.deepEqual(sites[ids[1]].roofObservation.apparentLengthMeters, [45, 47])
  assert.equal(sites[ids[2]].roofObservation.scope, 'roof-group')
  for (const [index, id] of ids.entries()) {
    const site = giudecca1913Disposition('1913', id)
    assert.equal(site.draw, draws[index])
    assert.ok(site.sourceIds.every(source => audit.sources[source]?.url))
    assert.equal(giudecca1913Disposition('c1886', id), undefined)
    assert.equal(giudecca1913Disposition('1997', id), undefined)
    assert.equal(audit.ordinary[site.draw - 1].grades.footprint, 'D')
    assert.equal(audit.ordinary[site.draw - 1].grades.height, 'D')
    if (index > 0) assert.equal(site.model, 'held')
  }
  const path = new URL('../public/city/tiles/16/35010/23464.pbf', import.meta.url)
  const layer = new VectorTile(new Pbf(readFileSync(path))).layers.buildings
  const features = Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
  const active = (edition, id) => features.filter(p => p.building_id === id && p.first <= edition && p.last >= edition)
  for (const edition of [6, 7]) {
    assert.deepEqual(new Set(active(edition, ids[0]).map(p => p.tier)), new Set(['ridge', 'roof', 'wall']))
  }
  // The housing of 1984–86 stands on open ground in the c. 1886 plan, so the period mask retires it there too.
  for (const edition of [4, editionSlot]) assert.equal(active(edition, ids[0]).length, 0)
  assert.ok(active(editionSlot, ids[1]).some(p => p.tier === 'wall'))
})
