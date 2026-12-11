import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Box3, Mesh } from 'three'
import { featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { sanMartinoLean, sanMartinoTower, sanMartinoTowerId, sanMartinoId, santaCaterinaTowerId } from '../src/burano-torcello-sites.js'
import { santaCaterinaTower, siteStates } from '../src/burano-torcello-evidence.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { islandSurfaceRevisions } from '../src/island-evidence.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const input = JSON.parse(readFileSync(new URL('../research/data/islands/burano-torcello.json', import.meta.url), 'utf8'))
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const siteIds = Object.keys(input.sites)
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file =>
    tileFeatures(14, Number(x), Number(file.slice(0, -4))).map(feature => ({ feature, x: Number(x), y: Number(file.slice(0, -4)) }))))
  .filter(({ feature }) => feature.properties.tier === 'wall' && feature.properties.island_area === 'burano-torcello')
  .map(({ feature, x, y }) => ({ ...feature.properties, rings: () => {
    const { geometry } = feature.toGeoJSON(x, y, 14)
    return geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
  } }))
const metres = (/** @type {number[]} */ [a, b], /** @type {number[]} */ [c, d]) => Math.hypot((a - c) * 78100, (b - d) * 111100)

/** A site's model vertices in longitude, latitude and height, placed as src/engraving.js places a landmark. */
function vertices(site, overview = false) {
  const anchor = maplibregl.MercatorCoordinate.fromLngLat(site.coordinate)
  const scale = anchor.meterInMercatorCoordinateUnits()
  const turn = site.bearing * Math.PI / 180
  const points = []
  site.build(overview).traverse(part => {
    if (!(part instanceof Mesh)) return
    const position = part.geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
      const east = x * Math.cos(turn) + y * Math.sin(turn)
      const north = -x * Math.sin(turn) + y * Math.cos(turn)
      const { lng, lat } = new maplibregl.MercatorCoordinate(anchor.x + east * scale, anchor.y - north * scale, 0).toLngLat()
      points.push([lng, lat, z])
    }
  })
  return points
}

/** The block group an island wall belongs to in an edition, or undefined for an outline. A part of about two houses is
 * one unit, named by the part alone. */
const groupOf = (/** @type {any} */ wall, /** @type {string} */ era) => (input.editions[era].blockGroups ?? []).find((/** @type {any} */ group) =>
  String(wall.building_id).match(new RegExp(`^island-block-burano-torcello-${group.id}(-\\d+)?(-u\\d+(-\\d+)?)?$`)))
/** @param {number[]} point @param {{coordinates: number[][][][]}} geometry */
const within = (point, geometry) => geometry.coordinates.some(([shell, ...holes]) =>
  insideRing(point, shell) && !holes.some(hole => insideRing(point, hole)))

test('before 1997 the area draws its dated landmarks and block groups, and holds every ordinary outline, as the register does', () => {
  const failures = []
  for (const wall of walls) {
    for (let slot = wall.first; slot <= Math.min(wall.last, 5); slot++) {
      if (!input.editions[eras[slot]].keep.includes(wall.building_id) && !groupOf(wall, eras[slot])) failures.push(`${wall.building_id}/${eras[slot]}`)
    }
  }
  assert.deepEqual(failures, [])
  // Santa Caterina of Mazzorbo, rebuilt in 1283–1291, stands from 1500; the Cappuccine church of 1533 from c. 1729.
  const standing = id => walls.filter(wall => wall.building_id === id).map(wall => eras[wall.first])
  assert.ok(standing('island-ctrn-cde82aba-f223-4e7f-9ee2-2fdc1f3f5ff8').includes('1500'))
  assert.ok(standing('island-ctrn-1db151eb-2212-4ff3-9bb1-04bd96691831').includes('c1729'))
})

test('Burano’s built land is row units from c. 1729 to 1913, Mazzorbo’s canal row only in c. 1729, and nothing in 1500', () => {
  const units = (/** @type {string} */ era, /** @type {string} */ id) => walls.filter(wall => wall.first <= eras.indexOf(era) &&
    eras.indexOf(era) <= wall.last && groupOf(wall, era)?.id === id)
  assert.deepEqual(walls.filter(wall => wall.first === 0 && String(wall.building_id).startsWith('island-block-')).map(wall => wall.building_id), [])
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913']) {
    const burano = units(era, 'burano-blocks')
    assert.ok(burano.length > 1000, `${era}: ${burano.length}`)
    // Each unit stands on its group's land, with two to four storeys, a typological footprint and the group's height grade.
    const group = input.editions[era].blockGroups.find((/** @type {any} */ item) => item.id === 'burano-blocks')
    assert.deepEqual(burano.filter(wall => !within([wall.building_lon, wall.building_lat], group.geometry)).map(wall => wall.building_id), [], era)
    assert.ok(burano.every(wall => wall.height >= 6.2 - 0.01 && wall.height <= 12.4 + 0.01 && wall.height_source === 'period-city-blocks'), era)
    assert.ok(burano.every(wall => wall.footprint_grade === 'D' && wall.roof_grade === 'C' && wall.height_grade === group.grades.height), era)
    assert.equal(units(era, 'mazzorbo-canal-row').length > 0, era === 'c1729', era)
  }
  // From 1846 the units are unchanged, so each is drawn once across the four editions.
  assert.ok(units('1846', 'burano-blocks').every(wall => wall.first === 2 && wall.last === 5))
  // The row of houses of the view of about 1779 is low and one row deep, on Mazzorbo's south bank of the canal.
  const row = units('c1729', 'mazzorbo-canal-row')
  assert.ok(row.length >= 20 && row.every(wall => wall.height <= 9.3 + 0.01 && wall.building_lon > 12.4060 && wall.building_lon < 12.4103))
})

test('the scene’s site states are the dated input’s landmark states', () => {
  for (const era of eras) assert.deepEqual(siteStates(era), input.editions[era === 'today' ? '1997' : era].landmarks, era)
})

test('1997 draws the islands checked on the 1994–1998 orthophoto, with De Carlo’s housing and without the cleared Mazzorbo site', () => {
  const in1997 = walls.filter(wall => wall.first <= 6 && wall.last >= 6)
  assert.ok(new Set(in1997.map(wall => wall.building_id)).size > 500)
  // De Carlo’s housing on Mazzorbo, built 1986–1995 (first houses summer 1985), stands from 1997 and in no earlier edition.
  const housing = walls.filter(wall => metres([wall.building_lon, wall.building_lat], [12.4106, 45.4869]) < 70)
  assert.ok(housing.length > 10)
  assert.deepEqual(housing.filter(wall => wall.first < 6).map(wall => wall.building_id), [])
  assert.ok(housing.some(wall => wall.first === 6))
  const cleared = walls.filter(wall => wall.building_id === 'island-ctrn-8022a886-1839-44e9-bb18-92ab327fc58d')
  assert.ok(cleared.length && cleared.every(wall => wall.first === 7))
  // The small islands the orthophoto check did not reach stay held.
  assert.deepEqual(in1997.filter(wall => metres([wall.building_lon, wall.building_lat], [12.4336, 45.47764]) < 150).map(wall => wall.building_id), [])
})

test('no island wall stands inside a detailed site’s clearance, so the towers lose their Today blocks', () => {
  const inside = walls.filter(wall => wall.rings().some(ring => ring.slice(0, -1).some(([lng, lat]) => siteIds.some(id => {
    const [outer] = input.sites[id].clearance.coordinates
    // A vertex on the clearance's edge is the wall ending where the model begins.
    return insideRing([lng, lat], outer) && Math.min(...outer.slice(1).map((point, k) => segment([lng, lat], outer[k], point))) > 0.5
  }))))
  assert.deepEqual([...new Set(inside.map(wall => wall.building_id))], [])
  for (const id of ['island-ctrn-d5a7b189-3727-43ee-a03b-a26978603fb8', 'island-osm-way-176657615', 'island-ctrn-d3a7529e-b643-46d6-a72a-922f76bc4d30']) {
    assert.ok(!walls.some(wall => wall.building_id === id), id)
  }
})

/** Metres from a point to a segment. */
function segment(point, a, b) {
  const [px, py] = [(point[0] - a[0]) * 78100, (point[1] - a[1]) * 111100]
  const [bx, by] = [(b[0] - a[0]) * 78100, (b[1] - a[1]) * 111100]
  const length = bx ** 2 + by ** 2
  const t = length ? Math.max(0, Math.min(1, (px * bx + py * by) / length)) : 0
  return Math.hypot(px - t * bx, py - t * by)
}

test('each detailed site’s model stands within the clearance the bake cuts for it', () => {
  for (const era of eras) {
    for (const site of landmarkDefinitions(era).filter(({ id }) => siteIds.includes(id))) {
      const [outer] = input.sites[site.id].clearance.coordinates
      // The leaning tower overhangs above the neighbouring roofs, so its clearance holds it up to 15 m.
      const low = vertices(site).filter(([, , z]) => site.id !== sanMartinoTowerId || z <= 15)
      const out = low.filter(([lng, lat]) => !insideRing([lng, lat], outer) &&
        Math.min(...outer.slice(1).map((point, k) => segment([lng, lat], outer[k], point))) > 0.1)
      assert.deepEqual(out.slice(0, 3), [], `${era} ${site.id}`)
    }
  }
})

test('the sites follow their dated states: Torcello in every edition, San Martino rebuilt from c. 1729', () => {
  for (const era of eras) {
    const ids = landmarkDefinitions(era).map(({ id }) => id)
    for (const id of ['torcello-cathedral', 'torcello-bell-tower', 'santa-fosca', sanMartinoTowerId]) assert.ok(ids.includes(id), `${era} ${id}`)
    assert.equal(ids.includes(sanMartinoId), era !== '1500', era)
    // A detailed site after 900 is graded A, B or C in every attribute, with its sources.
    for (const id of ids.filter(id => siteIds.includes(id))) {
      const record = featureEvidence(era, id)
      for (const [attribute, { grade, sourceIds }] of Object.entries(record.attributes)) {
        assert.match(grade, /^[ABC]$/, `${era} ${id} ${attribute}`)
        assert.ok(sourceIds.length, `${era} ${id} ${attribute}`)
      }
    }
  }
})

test('San Martino’s tower leans south by the surveyed tangent from 1913, stands plumb from c. 1729 and has its predecessor in 1500', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === sanMartinoTowerId)
  const top = era => {
    const points = vertices(tower(era))
    const peak = Math.max(...points.map(([, , z]) => z))
    const foot = maplibregl.MercatorCoordinate.fromLngLat(tower(era).coordinate).toLngLat()
    // The centre of the finial's top.
    const tip = points.filter(([, , z]) => z > peak - 0.2)
    const [lng, lat] = [0, 1].map(k => tip.reduce((sum, point) => sum + point[k], 0) / tip.length)
    return { peak, south: (foot.lat - lat) * 111319.49, west: (foot.lng - lng) * 111319.49 * Math.cos(foot.lat * Math.PI / 180) }
  }
  for (const era of ['1913', '1997', 'today']) {
    const { peak, south, west } = top(era)
    assert.ok(Math.abs(peak - sanMartinoTower.height * Math.cos(Math.atan(sanMartinoLean.south))) < 0.05, `${era} ${peak}`)
    // 0.0643 over the 53 m tower puts the spire about 3.4 m south of the foot and 5 cm west.
    assert.ok(Math.abs(south - sanMartinoTower.height * Math.sin(Math.atan(sanMartinoLean.south))) < 0.1, `${era} ${south}`)
    assert.ok(west > 0 && west < 0.15, `${era} ${west}`)
  }
  for (const era of ['c1729', '1846', 'c1863', 'c1886']) {
    const { south, west } = top(era)
    assert.ok(Math.abs(south) < 0.01 && Math.abs(west) < 0.01, era)
  }
  const finials = era => tower(era).build(false).children.map(({ material }) => material.name)
  assert.ok(!finials('c1729').includes('landmark-bronze') && !finials('c1729').includes('landmark-iron'))
  for (const era of ['1846', 'c1863']) assert.ok(finials(era).includes('landmark-bronze'), era)
  for (const era of ['c1886', '1913', '1997', 'today']) assert.ok(finials(era).includes('landmark-iron'), era)
  const earlier = new Box3().setFromObject(tower('1500').build(false))
  assert.ok(earlier.max.z < 45 && earlier.max.z > 40)
})

test('Santa Caterina’s bell tower stands on its own beside the church wall, with its dated top', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === santaCaterinaTowerId)
  for (const era of eras) assert.ok(tower(era), era)
  const top = era => new Box3().setFromObject(tower(era).build(false)).max.z
  // The woodcut's pyramid top over the cornice, then the domed belfry of the c. 1779 view, whose heights the card states:
  // the church's eaves plus the print's ratios times the tower's side.
  const { side, church: eaves, widths, cornice, cross } = santaCaterinaTower
  assert.ok(Math.abs(cornice - (eaves + widths.cornice * side)) < 0.05 && Math.abs(cross - (eaves + widths.cross * side)) < 0.05)
  assert.ok(top('1500') > cornice && top('1500') < cornice + 1.5)
  assert.equal(top('c1729'), top('1500'))
  for (const era of ['1846', '1913', 'today']) assert.ok(Math.abs(top(era) - cross) < 0.05, era)
  const card = featureEvidence('1846', santaCaterinaTowerId).attributes
  assert.ok(card.height.note.en.includes(`${eaves} + ${widths.cornice} × ${side} = ${cornice} m`) && card.height.note.en.includes(`${cross} m to the cross`))
  assert.match(card.roof.note.en, /carried forward[^.]*\(C\)/)
  assert.doesNotMatch(featureEvidence('c1729', santaCaterinaTowerId).attributes.roof.note.en, /before 1762/i)
  // The church's wall gives way to the tower, so the 1500 tile draws the church at its own height beside it.
  const church = walls.filter(wall => wall.building_id === 'island-ctrn-cde82aba-f223-4e7f-9ee2-2fdc1f3f5ff8' && wall.first === 0)
  assert.ok(church.length)
  const [outer] = input.sites[santaCaterinaTowerId].clearance.coordinates
  for (const wall of church) {
    assert.ok(wall.height < 10)
    assert.ok(!wall.rings().flat().some(point => insideRing(point, outer) &&
      Math.min(...outer.slice(1).map((corner, k) => segment(point, outer[k], corner))) > 0.5))
  }
  assert.equal(featureEvidence('1500', santaCaterinaTowerId).attributes.date.grade, 'B')
  assert.equal(featureEvidence('1846', santaCaterinaTowerId).attributes.height.grade, 'C')
})

test('the sites render in brick, as their records say, and the 1500 Torcello campanile is dated C', () => {
  for (const era of eras) {
    for (const id of ['torcello-cathedral', 'santa-fosca', ...(era === '1500' ? [] : [sanMartinoId])]) {
      assert.match(landmarkMaterialId('wall', era, id), /-brick$/, `${era} ${id}`)
      assert.equal(landmarkMaterialId('roof', era, id), 'clay-roof-tile', `${era} ${id}`)
    }
  }
  const campanile = featureEvidence('1500', 'torcello-bell-tower').attributes.date
  assert.equal(campanile.grade, 'C')
  assert.match(campanile.note.en, /presence in 1500 is B/)
})

test('San Martino’s church of 1500 is a locator with its own record and no footprint', () => {
  assert.ok(!landmarkDefinitions('1500').some(({ id }) => id === sanMartinoId))
  const id = 'burano-torcello-san-martino-before-rebuilding'
  const record = featureEvidence('1500', id)
  assert.equal(record.state, 'present')
  assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade).join(''), 'CNNNNC')
  assert.equal(featureEvidence('c1729', id).state, 'outside-edition')
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const locator = features.find(({ properties }) => properties.id === id)
  assert.deepEqual(locator.properties, { id, kind: 'site-locator', first: 0, last: 0, area: 'burano-torcello' })
})

test('an island surface keeps its own grades in each edition, and flat ground has no height or roof', () => {
  const source = { id: 'plan', title: 'A dated plan', url: 'https://example.org/plan' }
  const entry = (grades) => ({ sources: [source], note: { en: 'Note.', it: 'Nota.' },
    surfaces: [{ id: 'sacca-sessola', kind: 'water', geometry: {}, ...(grades && { grades }) }] })
  const revisions = islandSurfaceRevisions({ 'minor-islands': { editions: {
    '1500': entry(), c1863: entry({ position: 'C', footprint: 'D', height: 'N', roof: 'N', appearance: 'C', date: 'B' }) } } })
  const sessola = revisions['minor-islands-sacca-sessola']
  assert.deepEqual([sessola.first, sessola.last], [0, 3])
  assert.equal(sessola.editions['1500'].grades.height, 'N')
  assert.equal(sessola.editions['1500'].grades.roof, 'N')
  assert.equal(sessola.editions.c1863.grades.footprint, 'D')
  assert.equal(sessola.editions.c1863.grades.date, 'B')
  // The published record reads the edition's own grades.
  const canal = featureEvidence('1846', 'burano-torcello-mazzorbo-canal-before-1927')
  assert.equal(canal.attributes.height.grade, 'N')
  assert.equal(canal.attributes.roof.grade, 'N')
  for (const { properties } of JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8')).features) {
    if (properties.id.startsWith('burano-torcello-')) assert.equal(properties.area, 'burano-torcello', properties.id)
  }
})
