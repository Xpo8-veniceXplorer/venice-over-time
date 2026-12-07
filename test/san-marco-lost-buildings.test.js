import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
const FILE = 'research/data/period-city/san-marco-lost-buildings.json'
const lost = read(FILE)
const { editionYears, events } = read('research/data/period-city/events.json')
const byEvent = new Map(events.map(event => [event.id, event]))
const sanMarco = read('research/data/production-areas.geojson').features.find(({ properties }) => properties.areaId === 'san-marco')
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
const roofForms = new Set(['gable', 'hip', 'lean-to', 'pyramid'])
// The Piazza, the Piazzetta, the Molo and the Terranova island, with a margin of about 20 m.
const piazzaArea = { west: 12.3366, east: 12.3399, south: 45.4325, north: 45.4343 }
const https = /^https:\/\/\S+$/
const signed = text => typeof text === 'string' && text.trim().length > 0

// Local metres about the Piazza, accurate to well under 1% over these distances.
const metres = ([lon, lat]) => [(lon - 12.338) * 111320 * Math.cos(45.4335 * Math.PI / 180), (lat - 45.4335) * 110574]
const area = ring => Math.abs(ring.slice(1).reduce((sum, [x, y], i) => sum + ring[i][0] * y - x * ring[i][1], 0)) / 2

function inside([x, y], ring) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function distanceToRing([x, y], ring) {
  let best = Infinity
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i]
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
  }
  return best
}

const slotsOf = ({ first, last }) => Array.from({ length: last - first + 1 }, (_, index) => first + index)
const refsTo = (event, role) => event.geometryRef.filter(ref => ref.type === 'repo' && ref.file === FILE && ref.role === role)
  .flatMap(ref => ref.ids)

test('the lost buildings record is well formed and every grade has a bilingual reason and a source', () => {
  assert.equal(lost.schema, 'san-marco-lost-buildings/1')
  assert.equal(lost.type, 'FeatureCollection')
  assert.equal(lost.area, 'san-marco')
  const ids = lost.features.map(({ properties }) => properties.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const [key, source] of Object.entries(lost.sources))
    assert.ok(signed(source.title) && https.test(source.url) && signed(source.rights), key)
  for (const [key, reason] of Object.entries(lost.reasons)) assert.ok(signed(reason.en) && signed(reason.it), key)
  for (const { type, geometry, properties: p } of lost.features) {
    assert.equal(type, 'Feature')
    assert.equal(geometry.type, 'Polygon', p.id)
    assert.match(p.id, /^san-marco-[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(signed(p.label?.en) && signed(p.label?.it) && signed(p.note?.en) && signed(p.note?.it), `${p.id}: bilingual text`)
    assert.equal(p.kind, 'block')
    assert.ok(Number.isFinite(p.height) && p.height > 0, `${p.id}: height`)
    assert.ok(Number.isFinite(p.ridgeHeight) && p.ridgeHeight >= p.height, `${p.id}: ridge`)
    assert.ok(roofForms.has(p.roof?.form), `${p.id}: roof ${p.roof?.form}`)
    assert.deepEqual(Object.keys(p.grades).sort(), [...attributes].sort(), p.id)
    assert.deepEqual(Object.keys(p.gradeReasons).sort(), [...attributes].sort(), p.id)
    for (const attribute of attributes) {
      // Evidence supports at least C for every attribute; D would hide a source the record already cites.
      assert.match(p.grades[attribute], /^[ABC]$/, `${p.id}: ${attribute}`)
      assert.ok(lost.reasons[p.gradeReasons[attribute]], `${p.id}: reason ${p.gradeReasons[attribute]}`)
    }
    assert.ok(p.sourceIds.length > 0 && p.sourceIds.every(id => lost.sources[id]), `${p.id}: sources`)
  }
})

test('footprints are closed rings inside the Piazza area and the San Marco production area', () => {
  const boundary = sanMarco.geometry.type === 'Polygon' ? [sanMarco.geometry.coordinates] : sanMarco.geometry.coordinates
  for (const { geometry, properties: p } of lost.features) {
    const [ring] = geometry.coordinates
    assert.ok(ring.length >= 4, p.id)
    assert.deepEqual(ring.at(-1), ring[0], `${p.id}: closed`)
    for (const [lon, lat] of ring) {
      assert.ok(lon > piazzaArea.west && lon < piazzaArea.east && lat > piazzaArea.south && lat < piazzaArea.north, `${p.id}: ${lon}, ${lat}`)
      assert.ok(boundary.some(([outer]) => inside([lon, lat], outer)), `${p.id}: outside san-marco at ${lon}, ${lat}`)
    }
    // A slit or pinch shows up as two vertices that nearly touch without being neighbours.
    const points = ring.slice(0, -1).map(metres)
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 2; j < points.length; j++) {
        if (i === 0 && j === points.length - 1) continue
        assert.ok(Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]) > 0.5, `${p.id}: vertices ${i} and ${j} nearly touch`)
      }
    }
    const measured = area(ring.map(metres))
    assert.ok(measured > 20, `${p.id}: ${measured} m²`)
    assert.ok(Math.abs(measured - p.area) / p.area < 0.01, `${p.id}: area ${measured} against ${p.area}`)
  }
})

test('roof ridges follow a wall of the footprint, and the church gables face the Piazza', () => {
  const bearing = ([ax, ay], [bx, by]) => ((Math.atan2(bx - ax, by - ay) * 180 / Math.PI) % 180 + 180) % 180
  const apart = (a, b) => Math.min(Math.abs(a - b), 180 - Math.abs(a - b))
  for (const { geometry, properties: p } of lost.features) {
    const { roof } = p
    if (roof.form === 'pyramid') {
      assert.equal(roof.ridgeDeg, undefined, p.id)
      continue
    }
    assert.ok(Number.isFinite(roof.ridgeDeg) && roof.ridgeDeg >= 0 && roof.ridgeDeg < 180, `${p.id}: ridgeDeg`)
    const ring = geometry.coordinates[0].map(metres)
    const edges = ring.slice(1).map((point, index) => bearing(ring[index], point))
    assert.ok(edges.some(edge => apart(edge, roof.ridgeDeg) < 10), `${p.id}: ridge ${roof.ridgeDeg} follows no wall`)
    if (roof.gableFaces === 'east') assert.ok(apart(roof.ridgeDeg, 90) < 30, `${p.id}: an east gable needs an east–west ridge`)
    if (roof.form === 'lean-to') assert.ok(['north', 'east', 'south', 'west'].includes(roof.highSide), `${p.id}: highSide`)
    if (roof.ridges !== undefined) assert.ok(roof.form === 'hip' && Number.isInteger(roof.ridges) && roof.ridges > 1, `${p.id}: ridges`)
  }
})

test('buildings of the same edition do not overlap', () => {
  const rings = lost.features.map(({ geometry, properties }) => ({ properties, ring: geometry.coordinates[0].map(metres) }))
  for (const [index, a] of rings.entries()) {
    for (const b of rings.slice(index + 1)) {
      if (Math.max(a.properties.first, b.properties.first) > Math.min(a.properties.last, b.properties.last)) continue
      for (const [one, other] of [[a, b], [b, a]]) {
        for (const point of one.ring)
          assert.ok(!inside(point, other.ring) || distanceToRing(point, other.ring) < 0.2, `${one.properties.id} enters ${other.properties.id}`)
      }
    }
  }
})

test('edition slots follow the events that date each building and none outlives its removal', () => {
  for (const { properties: p } of lost.features) {
    assert.ok(Number.isInteger(p.first) && Number.isInteger(p.last) && p.first >= 0 && p.last <= 1 && p.first <= p.last, p.id)
    const removed = byEvent.get(p.removedBy)
    assert.ok(removed, `${p.id}: removedBy ${p.removedBy}`)
    for (const slot of slotsOf(p)) {
      assert.ok(removed.effect.before.includes(slot), `${p.id}: slot ${slot} is after ${removed.id}`)
      assert.ok(editionYears[slot] <= removed.latest, `${p.id}: ${editionYears[slot]} after ${removed.id}`)
    }
    assert.ok(removed.effect.after.includes(p.last + 1), `${p.id}: still standing after ${removed.id}`)
    assert.ok(refsTo(removed, 'before').includes(p.id), `${removed.id} does not name ${p.id}`)
    if (p.builtBy) {
      const built = byEvent.get(p.builtBy)
      assert.ok(built, `${p.id}: builtBy ${p.builtBy}`)
      assert.ok(built.effect.after.includes(p.first) && editionYears[p.first] >= built.earliest, `${p.id}: before ${built.id}`)
      if (p.first > 0) assert.ok(built.effect.before.includes(p.first - 1), `${p.id}: ${built.id} slot ${p.first - 1}`)
      assert.ok(refsTo(built, 'after').includes(p.id), `${built.id} does not name ${p.id}`)
    } else {
      assert.equal(p.first, 0, `${p.id}: a building first drawn after 1500 needs its construction event`)
    }
  }
  const ids = new Set(lost.features.map(({ properties }) => properties.id))
  for (const event of events) {
    for (const id of [...refsTo(event, 'before'), ...refsTo(event, 'after')]) assert.ok(ids.has(id), `${event.id}: ${id}`)
  }
})

test('the theatre halls of the 1808 register are dated so the bake can remove them before they were built', () => {
  // Every hall that the register names as a theatre, with the parts of each the event must mask.
  const halls = {
    'teatro-san-benedetto-built': [['way/7386', 9185]],
    'teatro-sant-angelo-built': [['way/8007', 10033], ['way/8008', 10044], ['way/8210', 10055]],
    'teatro-san-moise-built': [['way/5622', 14557]],
    'teatro-san-samuele-built': [['way/6902', 11623]],
    'teatro-san-luca-built': [['way/12377', 4173]],
    'teatro-san-giovanni-grisostomo-built': [['way/13121', 7773]],
    'teatro-san-cassiano-rebuilt': [['way/15690', 420]],
  }
  const key = ([id, geometryId]) => `${id}:${geometryId}`
  for (const [id, parts] of Object.entries(halls)) {
    const event = byEvent.get(id)
    assert.equal(event?.kind, 'construction', id)
    const named = event.geometryRef.filter(ref => ref.type === 'epfl-1808' && ref.role === 'after')
      .flatMap(ref => ref.features.map(feature => key([feature.id, feature.geometryId])))
    assert.deepEqual(named.sort(), parts.map(key).sort(), id)
    for (const [slot, year] of editionYears.entries()) {
      if (year < event.earliest) assert.ok(event.effect.before.includes(slot), `${id}: slot ${slot}`)
    }
    assert.ok(event.effect.before.includes(0), `${id} stands in 1500`)
  }
  const all = Object.values(halls).flat().map(key)
  const dated = events.flatMap(event => event.geometryRef.filter(ref => ref.type === 'epfl-1808' && ref.role === 'after')
    .flatMap(ref => ref.features.map(feature => key([feature.id, feature.geometryId]))))
  for (const part of all) assert.equal(dated.filter(item => item === part).length, 1, part)
  // San Benedetto opened in 1755 and San Cassiano was lengthened to its 1808 outline in 1763.
  assert.deepEqual(byEvent.get('teatro-san-benedetto-built').effect.before, [0, 1])
  assert.deepEqual(byEvent.get('teatro-san-cassiano-rebuilt').effect.before, [0, 1])
})
