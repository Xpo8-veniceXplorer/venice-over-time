import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { islandAreas } from '../src/island-evidence.js'

const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
const data = read('research/data/period-city/medieval-edges.json')
const areas = read('research/data/production-areas.geojson')

const grades = new Set(['A', 'B', 'C', 'D'])
const states = new Set(['built', 'reclaimed', 'open', 'marsh', 'water'])
const constructions = new Set(['polygon', 'offsets', 'buffer', 'feature', 'productionArea', 'box', 'difference', 'intersection'])
const [west, south, east, north] = data.cityBounds

// The local metre approximation used by scripts/period_city/medieval_edges.py.
const metric = ([lon, lat]) => [(lon - 12.33) * 78100, (lat - 45.43) * 111100]

function ringArea(ring) {
  const points = ring.map(metric)
  return Math.abs(points.slice(1).reduce((sum, [x, y], i) => sum + points[i][0] * y - x * points[i][1], 0)) / 2
}

function insideRing(ring, [x, y]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1]
    const [x2, y2] = ring[i]
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) inside = !inside
  }
  return inside
}

const covers = (geometry, point) => geometry.coordinates.some(([outer, ...holes]) =>
  insideRing(outer, point) && holes.every(hole => !insideRing(hole, point)))

const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))

// Proper crossings only: rings of a valid polygon may touch at a vertex.
function crosses([a, b], [c, d]) {
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0
}

function assertValidPolygon(rings, label, holes = true) {
  const segments = []
  rings.forEach((ring, index) => {
    assert.ok(ring.length >= 4, `${label}: ring ${index} has fewer than four positions`)
    assert.deepEqual(ring[0], ring.at(-1), `${label}: ring ${index} is not closed`)
    for (const [lon, lat] of ring) {
      assert.ok(Number.isFinite(lon) && Number.isFinite(lat), `${label}: non-numeric coordinate`)
      assert.ok(lon >= west && lon <= east && lat >= south && lat <= north, `${label}: ${lon}, ${lat} is outside the city bounds`)
    }
    assert.ok(ringArea(ring) > 0, `${label}: ring ${index} has no area`)
    if (holes && index > 0) assert.ok(insideRing(rings[0], ring.find(point => !rings[0].some(p => p[0] === point[0] && p[1] === point[1])) ?? ring[0]), `${label}: hole ${index} lies outside its shell`)
    for (let i = 1; i < ring.length; i++) segments.push([ring[i - 1], ring[i]].map(metric))
  })
  segments.sort((p, q) => Math.min(p[0][0], p[1][0]) - Math.min(q[0][0], q[1][0]))
  for (let i = 0; i < segments.length; i++) {
    const maxX = Math.max(segments[i][0][0], segments[i][1][0])
    for (let j = i + 1; j < segments.length && Math.min(segments[j][0][0], segments[j][1][0]) <= maxX; j++) {
      assert.ok(!crosses(segments[i], segments[j]), `${label}: rings cross near ${segments[i][0].map(Math.round)}`)
    }
  }
}

function assertGeometry(geometry, label) {
  assert.equal(geometry.type, 'MultiPolygon', label)
  assert.ok(geometry.coordinates.length > 0, `${label}: empty`)
  geometry.coordinates.forEach((rings, index) => assertValidPolygon(rings, `${label} part ${index}`))
  // Members of a MultiPolygon must not overlap: no crossing rings, and no member inside another's shell.
  assertValidPolygon(geometry.coordinates.flat(), `${label} members`, false)
  geometry.coordinates.forEach(([outer], i) => geometry.coordinates.forEach((other, j) => {
    if (i !== j) assert.ok(!covers({ coordinates: [other] }, outer.find(point => !other.flat().some(p => p[0] === point[0] && p[1] === point[1])) ?? outer[0]), `${label}: member ${i} overlaps member ${j}`)
  }))
}

const polygonArea = geometry => geometry.coordinates.reduce((total, [outer, ...holes]) =>
  total + ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0), 0)

function assertSources(sourceIds, label) {
  assert.ok(Array.isArray(sourceIds) && sourceIds.length > 0, `${label}: no sources`)
  for (const id of sourceIds) {
    assert.match(data.sources[id]?.url ?? '', /^https:\/\//, `${label}: source ${id} has no https URL`)
    used.add(id)
  }
}

function assertGrades(values, label) {
  assert.ok(Object.keys(values).length > 0, `${label}: no grades`)
  for (const [attribute, grade] of Object.entries(values)) assert.ok(grades.has(grade), `${label}: ${attribute} grade ${grade}`)
}

const used = new Set()
const zones = new Map(data.zones.map(zone => [zone.id, zone]))
// Before 1500 the islands belong to the lagoon areas, not to the island production areas (research/notes/city/islands-bake.md).
const areaIds = [...new Set(areas.features.map(({ properties }) => properties.areaId))].filter(id => !Object.hasOwn(islandAreas, id)).sort()

test('every production area has an edge for c. 1200 and c. 1346', () => {
  assert.deepEqual([...data.areas].sort(), areaIds)
  assert.deepEqual(data.editions, ['c1200', 'c1346'])
  for (const area of data.areas) {
    for (const edition of data.editions) {
      const edge = data.edges[area]?.[edition]
      const record = data.areaEditions[area]?.[edition]
      assert.ok(edge && record, `${area} ${edition} is missing`)
      assertGeometry(edge.geometry, `${area} ${edition}`)
      assert.ok(record.summary.length > 0)
      assert.ok(record.uncertaintyM > 0)
      assertGrades(record.grades, `${area} ${edition}`)
      assertSources(record.sourceIds, `${area} ${edition}`)
      const measured = polygonArea(edge.geometry)
      assert.ok(Math.abs(measured - edge.areaM2) / edge.areaM2 < 0.01, `${area} ${edition}: ${Math.round(measured)} m² against ${edge.areaM2}`)
      assert.ok(edge.areaM2 <= edge.modernLandM2)
      const painted = Object.values(edge.stateAreasM2).reduce((sum, value) => sum + value, 0)
      assert.ok(Math.abs(painted - edge.modernLandM2) / edge.modernLandM2 < 0.01, `${area} ${edition}: painted states do not cover the land`)
      const kept = (edge.stateAreasM2.built ?? 0) + (edge.stateAreasM2.reclaimed ?? 0)
      assert.ok(Math.abs(kept - edge.areaM2) / edge.areaM2 < 0.03, `${area} ${edition}: built and reclaimed do not match the edge`)
    }
    assert.ok(data.edges[area].c1346.areaM2 >= data.edges[area].c1200.areaM2, `${area} shrinks between c. 1200 and c. 1346`)
  }
})

test('zones are valid, dated, sourced and point to existing records', () => {
  for (const zone of data.zones) {
    const label = `zone ${zone.id}`
    assert.ok(zone.label.en && zone.label.it, label)
    assert.ok(constructions.has(zone.construction.type), label)
    const editions = Object.keys(zone.states)
    assert.ok(editions.length > 0 && editions.every(edition => data.editions.includes(edition)), label)
    assert.ok(Object.values(zone.states).every(state => states.has(state)), label)
    assert.ok(zone.uncertaintyM > 0 && zone.derivation.length > 0 && zone.dates.text.length > 0, label)
    // Ground reclaimed by c. 1346 must say what it was in c. 1200.
    if (zone.states.c1346 === 'reclaimed') assert.ok(['water', 'marsh', 'open'].includes(zone.states.c1200), `${label}: no c. 1200 state for reclaimed ground`)
    assertGrades(zone.grades, label)
    assertSources(zone.sourceIds, label)
    assertGeometry(zone.geometry, label)
    const references = [zone.construction]
    while (references.length) {
      const recipe = references.pop()
      if (recipe.type === 'feature') {
        const packet = read(recipe.path)
        const ids = packet.features?.map(feature => feature.properties.id)
          ?? Object.values(packet.editions).flatMap(edition => edition.features.map(feature => feature.id))
        assert.ok(ids.includes(recipe.id), `${label}: ${recipe.id} is not in ${recipe.path}`)
      }
      if (recipe.type === 'productionArea') {
        assert.ok(areas.features.some(({ properties }) => properties.name === recipe.name), `${label}: ${recipe.name}`)
      }
      references.push(...[recipe.of, recipe.minus].flat().filter(Boolean))
    }
  }
  assert.equal(zones.size, data.zones.length)
})

test('parish cores and located palaces lie inside the built ground of their editions', () => {
  const ids = new Set()
  for (const place of [...data.parishCores, ...data.palaces]) {
    assert.ok(!ids.has(place.id), place.id)
    ids.add(place.id)
    assertSources(place.sourceIds, place.id)
    assertGrades(place.grades, place.id)
    assert.ok(place.editions.length > 0 && place.editions.every(edition => data.editions.includes(edition)), place.id)
    if (!place.coordinate) continue
    for (const edition of place.editions) {
      assert.ok(covers(data.edges[place.area][edition].geometry, place.coordinate), `${place.id} is outside ${place.area} ${edition}`)
    }
  }
  const editionYear = { c1200: 1200, c1346: 1346 }
  for (const core of data.parishCores) {
    const { earliest, latest, text } = core.firstSecureDate
    assert.ok(text.length > 0, core.id)
    // A first secure date is a bounded range, or unresolved with both bounds null.
    assert.ok((earliest === null && latest === null) || (Number.isInteger(earliest) && Number.isInteger(latest) && earliest <= latest && latest <= 1346), core.id)
    for (const edition of core.editions) {
      if (earliest === null || earliest > editionYear[edition]) {
        assert.ok(core.editionBasis?.length > 0, `${core.id}: no dated record reaches ${edition} and no basis is stated`)
      }
    }
  }
  const medieval = read('research/data/early-medieval.json')
  for (const palace of data.palaces.filter(palace => palace.featureId)) {
    assert.ok(medieval.features.some(feature => feature.properties.id === palace.featureId), palace.featureId)
  }
  for (const spine of data.coreRule.spines) {
    assertSources(spine.sourceIds, spine.id)
    assertGrades(spine.grades, spine.id)
  }
  assertSources(data.coreRule.sourceIds, 'coreRule')
  assertSources(data.baseLand.sourceIds, 'baseLand')
  assertGrades(data.baseLand.grades, 'baseLand')
})

test('material shares, events and later land carry evidence', () => {
  const evidence = new Map(data.materialMix.evidence.map(item => [item.id, item]))
  for (const item of evidence.values()) assertSources(item.sourceIds, item.id)
  for (const share of data.materialMix.shares) {
    const label = `${share.edition} ${share.setting}`
    for (const key of ['masonryHousesPct', 'tileRoofsPct', 'strawOrShingleRoofsPct']) {
      const [low, high] = share[key]
      assert.ok(low >= 0 && low <= high && high <= 100, `${label} ${key}`)
    }
    // Tile and straw or shingle shares must be able to add up to the whole roofscape.
    assert.ok(share.tileRoofsPct[0] + share.strawOrShingleRoofsPct[0] <= 100, label)
    assert.ok(share.tileRoofsPct[1] + share.strawOrShingleRoofsPct[1] >= 100, label)
    assert.ok(share.evidenceIds.length > 0 && share.evidenceIds.every(id => evidence.has(id)), label)
  }
  assert.equal(data.materialMix.grade, 'C')
  for (const event of data.events) {
    assertSources(event.sourceIds, event.id)
    assert.ok(grades.has(event.grade) && event.text.length > 0, event.id)
    assert.ok((event.zoneIds ?? []).every(id => zones.has(id)), event.id)
    assert.ok(event.areas.every(area => data.areas.includes(area)), event.id)
  }
  const periodEvents = new Set(read('research/data/period-city/events.json').events.map(event => event.id))
  for (const item of data.laterLand.items) {
    assert.ok(item.zoneIds.every(id => zones.has(id)), item.place)
    assert.ok(item.eventIds.every(id => periodEvents.has(id)), `${item.place}: unknown period event`)
  }
  assertSources(data.laterLand.eventsFile.sourceIds, 'laterLand.eventsFile')
  for (const item of data.openItems) assertSources(item.sourceIds, item.id)
  assert.ok(data.openItems.some(item => item.id === 'dorigo-plates' && item.kind === 'human'))
})

function distanceToEdge(geometry, point) {
  const [x, y] = metric(point)
  let best = Infinity
  for (const ring of geometry.coordinates.flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = metric(ring[i - 1])
      const [bx, by] = metric(ring[i])
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
      best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
    }
  }
  return best
}

// Sample the city every 25 m. The generator simplifies by 3 m, so 5 m is the tolerance at an edge.
const samples = []
for (let lat = south; lat <= north; lat += 25 / 111100) {
  for (let lon = west; lon <= east; lon += 25 / 78100) samples.push([lon, lat])
}
const tolerance = 5

test('built ground in c. 1200 is still built ground in c. 1346', () => {
  for (const area of data.areas) {
    const { c1200, c1346 } = data.edges[area]
    // Exact, from the generator before simplification. The 1 m² tolerance covers rounding zones to about 0.1 m.
    const lost = c1346.lostSinceC1200M2
    assert.ok(typeof lost === 'number' && Number.isFinite(lost) && lost >= 0 && lost < 1, `${area} loses ${lost} m² of c. 1200 built ground by c. 1346`)
    for (const point of samples) {
      if (covers(c1200.geometry, point) && !covers(c1346.geometry, point)) {
        assert.ok(distanceToEdge(c1346.geometry, point) <= tolerance, `${area}: ${point} is lost between c. 1200 and c. 1346`)
      }
    }
  }
})

// Sample a zone's bounding box with at most about 2,000 points, never coarser than needed.
function zoneSamples(geometry) {
  const points = geometry.coordinates.flat(2)
  const lons = points.map(([lon]) => lon)
  const lats = points.map(([, lat]) => lat)
  const width = (Math.max(...lons) - Math.min(...lons)) * 78100
  const height = (Math.max(...lats) - Math.min(...lats)) * 111100
  const step = Math.max(3, Math.sqrt(width * height / 2000))
  const result = []
  for (let lat = Math.min(...lats); lat <= Math.max(...lats); lat += step / 111100) {
    for (let lon = Math.min(...lons); lon <= Math.max(...lons); lon += step / 78100) result.push([lon, lat])
  }
  return result
}

test('repainting the published zones in order leaves removed ground outside the edges', () => {
  for (const edition of data.editions) {
    const active = data.zones.filter(zone => zone.states[edition])
    active.forEach((zone, index) => {
      if (!['water', 'marsh', 'open'].includes(zone.states[edition])) return
      const later = active.slice(index + 1)
      for (const point of zoneSamples(zone.geometry)) {
        if (!covers(zone.geometry, point) || later.some(other => covers(other.geometry, point))) continue
        for (const area of data.areas) {
          const edge = data.edges[area][edition].geometry
          if (covers(edge, point)) {
            assert.ok(distanceToEdge(edge, point) <= tolerance || distanceToEdge(zone.geometry, point) <= tolerance,
              `${area} ${edition}: ${point} is ${zone.states[edition]} in ${zone.id} but inside the edge`)
          }
        }
      }
    })
  }
})

test('the filled rio di Castello is water at both dates', () => {
  const rio = zones.get('bake-rio-de-castelo')
  assert.deepEqual(rio.states, { c1200: 'water', c1346: 'water' })
  for (const edition of data.editions) {
    // Midpoints of the centre line: with flat caps the end points lie on the zone's boundary.
    const line = rio.construction.line
    for (const point of line.slice(1).map(([lon, lat], i) => [(lon + line[i][0]) / 2, (lat + line[i][1]) / 2])) {
      assert.ok(!covers(data.edges.castello[edition].geometry, point), `${edition}: ${point}`)
    }
  }
  assert.ok(data.laterLand.items.some(item => item.eventIds.includes('via-eugenia-fill') && item.zoneIds.includes('bake-rio-de-castelo')))
})

test('every registered source is cited', () => {
  assert.deepEqual(Object.keys(data.sources).filter(id => !used.has(id)), [])
})
