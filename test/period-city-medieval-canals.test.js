import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { gunzipSync } from 'node:zlib'
import santaCroce from '../research/data/district-work/santa-croce.json' with { type: 'json' }
import edges from '../research/data/period-city/medieval-edges.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }
import eventWays from '../research/data/period-city/event-ways.json' with { type: 'json' }
import summary from '../research/data/period-city/medieval-blocks-summary.json' with { type: 'json' }
import { editions } from '../src/catalog.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { installSceneDoubles } from './support/scene-entry.js'

const years = { c1200: 1200, c1346: 1346 }
const eras = Object.keys(years)
const waters = /** @type {const} */ (['low', 'working', 'high'])
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
const gzip = name => readFileSync(new URL(`../research/data/period-city/${name}.geojson.gz`, import.meta.url))
const canals = Object.fromEntries(eras.map(era => [era, JSON.parse(gunzipSync(gzip('canals-' + era)))]))
const blocks = Object.fromEntries(eras.map(era => [era, JSON.parse(gunzipSync(gzip('blocks-' + era)))]))
const byEvent = Object.fromEntries(events.events.map(event => [event.id, event]))

// The local metre approximation used by scripts/period_city/medieval_edges.py.
const metric = ([lng, lat]) => [(lng - 12.33) * 78100, (lat - 45.43) * 111100]
const lonlat = ([x, y]) => [12.33 + x / 78100, 45.43 + y / 111100]
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates]
  : geometry.type === 'MultiPolygon' ? geometry.coordinates : []

function inRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

/** Polygons in metres with bounding boxes. */
function shapes(geometry) {
  return polygonsOf(geometry).map(rings => {
    const metres = rings.map(ring => ring.map(metric))
    const xs = metres[0].map(([x]) => x), ys = metres[0].map(([, y]) => y)
    return { rings: metres, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  })
}

const inside = (point, { rings, box }) => point[0] >= box[0] && point[0] <= box[2] && point[1] >= box[1] && point[1] <= box[3] &&
  inRing(point, rings[0]) && !rings.slice(1).some(ring => inRing(point, ring))
const edgeDistance = (point, { rings }) => Math.min(...rings.flatMap(ring => ring.slice(1).map((end, i) => segmentDistance(point, ring[i], end))))

/** How far a point lies inside the polygons, in metres; 0 outside. */
function depth(point, polygons) {
  let deepest = 0
  for (const polygon of polygons) if (inside(point, polygon)) deepest = Math.max(deepest, edgeDistance(point, polygon))
  return deepest
}

/** Polygons filed by 50 m cell, for point lookups. */
function cellIndex(polygons) {
  const cells = new Map()
  for (const polygon of polygons) {
    const [west, south, east, north] = polygon.box
    for (let x = Math.floor(west / 50); x <= Math.floor(east / 50); x++) for (let y = Math.floor(south / 50); y <= Math.floor(north / 50); y++) {
      const key = x + ',' + y
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(polygon)
    }
  }
  return point => cells.get(Math.floor(point[0] / 50) + ',' + Math.floor(point[1] / 50)) ?? []
}

/** Points on a grid of `step` metres inside the polygons. */
function gridPoints(polygons, step) {
  const points = []
  for (const polygon of polygons) {
    const [west, south, east, north] = polygon.box
    for (let x = Math.ceil(west / step) * step; x <= east; x += step) {
      for (let y = Math.ceil(south / step) * step; y <= north; y += step) if (inside([x, y], polygon)) points.push([x, y])
    }
  }
  return points
}

const edgeShapes = era => edges.areas.flatMap(area => shapes(edges.edges[area][era].geometry))
const reachShapes = era => canals[era].features.flatMap(({ geometry }) => shapes(geometry))

test('the canal networks are deterministic gzips of graded and sourced reaches', () => {
  for (const era of eras) {
    assert.deepEqual([...gzip('canals-' + era).subarray(4, 8)], [0, 0, 0, 0], `${era}: zero gzip modification time`)
    const { features, profiles, sources, events: register, summary: counts } = canals[era]
    const ids = features.map(({ properties }) => properties.id)
    assert.deepEqual(ids, ids.toSorted(), era)
    assert.equal(new Set(ids).size, ids.length, era)
    assert.equal(counts.reaches, features.length, era)
    assert.ok(features.length > 200, `${era}: ${features.length} reaches`)
    for (const { properties: reach } of features) {
      assert.equal(reach.kind, 'canal')
      assert.ok(reach.id.startsWith(era + '-canal-'), reach.id)
      assert.deepEqual(Object.keys(reach.grades).sort(), attributes.toSorted(), reach.id)
      assert.deepEqual([reach.grades.position, reach.grades.footprint, reach.grades.height, reach.grades.roof, reach.grades.appearance],
        ['C', 'C', 'N', 'N', 'C'], reach.id)
      // The date grade comes from the reach's dated fill, or is C.
      assert.equal(reach.grades.date, reach.event ? byEvent[reach.event].dateGrade : 'C', reach.id)
      if (reach.event) assert.equal(register[reach.event].dateGrade, byEvent[reach.event].dateGrade)
      const profile = profiles[reach.reach]
      assert.ok(profile, reach.id)
      for (const attribute of attributes) assert.ok(profile.reasoning[attribute].en && profile.reasoning[attribute].it, `${reach.reach} ${attribute}`)
      for (const key of profile.sources) assert.match(sources[key].url, /^https:\/\//, key)
      for (const way of reach.osm ?? []) {
        const key = way === 'way/172200633' ? 'osm-maddalena' : 'osm-' + way.replace('/', '-')
        assert.match(sources[key].url, /^https:\/\/www\.openstreetmap\.org\//, key)
      }
    }
  }
})

test('canal reaches lie inside the built ground of their edition', () => {
  for (const era of eras) {
    const edge = edgeShapes(era)
    // The pipeline widens the simplified edge by 3 m, as for the block groups.
    const near = point => depth(point, edge) > 0 || edge.some(polygon => edgeDistance(point, polygon) < 3.5)
    for (const { geometry, properties } of canals[era].features) {
      for (const rings of polygonsOf(geometry)) for (const vertex of rings[0].map(metric)) {
        assert.ok(near(vertex), `${era} / ${properties.id}: outside the edge of built ground`)
      }
    }
  }
})

/** The ring segments of the polygons, filed by 5 m cell. */
function segmentIndex(polygons) {
  const cells = new Map()
  for (const polygon of polygons) for (const ring of polygon.rings) for (let i = 1; i < ring.length; i++) {
    const segment = { a: ring[i - 1], b: ring[i], polygon }
    for (let x = Math.floor(Math.min(segment.a[0], segment.b[0]) / 5); x <= Math.floor(Math.max(segment.a[0], segment.b[0]) / 5); x++) {
      for (let y = Math.floor(Math.min(segment.a[1], segment.b[1]) / 5); y <= Math.floor(Math.max(segment.a[1], segment.b[1]) / 5); y++) {
        const key = x + ',' + y
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(segment)
      }
    }
  }
  return (a, b) => {
    const found = new Set()
    for (let x = Math.floor(Math.min(a[0], b[0]) / 5); x <= Math.floor(Math.max(a[0], b[0]) / 5); x++) {
      for (let y = Math.floor(Math.min(a[1], b[1]) / 5); y <= Math.floor(Math.max(a[1], b[1]) / 5); y++) {
        for (const segment of cells.get(x + ',' + y) ?? []) found.add(segment)
      }
    }
    return found
  }
}

const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0

/** The deepest point of a segment, sampled every 10 cm, inside a polygon. */
function segmentDepth(a, b, polygon) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1))
  let deepest = 0
  for (let k = 0; k <= steps; k++) deepest = Math.max(deepest, depth([a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps], [polygon]))
  return deepest
}

test('no block group, house or open plot overlaps a canal in the published files', () => {
  // Two polygons overlap only if a corner of one lies inside the other or their edges cross. Crossing edges
  // are sampled every 10 cm. The 5 cm tolerance covers the 1e-7 degree rounding of the exports.
  const tolerance = 0.05
  for (const era of eras) {
    const reaches = reachShapes(era)
    // Houses, plots, groups, and the church, campanile and palace parts.
    const parts = [...blocks[era].features, ...(blocks[era].landmarks?.features ?? [])]
      .flatMap(({ geometry, properties }) => shapes(geometry).map(polygon => ({ ...polygon, id: properties.id })))
    const nearReaches = cellIndex(reaches)
    const nearParts = cellIndex(parts)
    for (const part of parts) for (const vertex of part.rings.flat()) {
      assert.ok(depth(vertex, nearReaches(vertex)) < tolerance, `${era} / ${part.id}: a corner in a canal at ${lonlat(vertex)}`)
    }
    for (const reach of reaches) for (const vertex of reach.rings.flat()) {
      for (const part of nearParts(vertex)) {
        assert.ok(depth(vertex, [part]) < tolerance, `${era} / ${part.id}: a canal corner inside at ${lonlat(vertex)}`)
      }
    }
    const reachSegments = segmentIndex(reaches)
    let crossings = 0
    for (const part of parts) for (const ring of part.rings) for (let i = 1; i < ring.length; i++) {
      for (const segment of reachSegments(ring[i - 1], ring[i])) {
        if (!crosses(ring[i - 1], ring[i], segment.a, segment.b)) continue
        crossings++
        assert.ok(segmentDepth(ring[i - 1], ring[i], segment.polygon) < tolerance, `${era} / ${part.id}: an edge across a canal`)
        assert.ok(segmentDepth(segment.a, segment.b, part) < tolerance, `${era} / ${part.id}: a canal edge across it`)
      }
    }
    assert.ok(crossings < 20, `${era}: ${crossings} rounding crossings`)
  }
})

test('each fill reach lies on its own course and no two reaches share water', () => {
  const streets = new Map(Object.entries(eventWays.ways).map(([id, way]) => ['way/' + id, way.geometry]))
  for (const era of eras) {
    const reaches = canals[era].features.flatMap(({ geometry, properties }) => shapes(geometry).map(polygon => ({ ...polygon, id: properties.id })))
    const nearReaches = cellIndex(reaches)
    for (const point of gridPoints(reaches, 2)) {
      const owners = new Set(nearReaches(point).filter(reach => inside(point, reach) && edgeDistance(point, reach) > 0.5).map(({ id }) => id))
      assert.ok(owners.size <= 1, `${era}: ${[...owners]} share water at ${lonlat(point)}`)
    }
    // A fill after 1808 traced only by its present street takes water that street crosses.
    for (const { geometry, properties } of canals[era].features) {
      const event = byEvent[properties.event]
      if (!event || properties.epfl.length || event.earliest <= 1808) continue
      const lines = (properties.osm ?? []).map(way => streets.get(way)).filter(line => line?.type === 'LineString')
      if (!lines.length) continue
      const polygons = shapes(geometry)
      const meets = lines.some(({ coordinates }) => coordinates.map(metric).some((point, index, line) => index > 0 &&
        Array.from({ length: 11 }, (_, k) => [line[index - 1][0] + (point[0] - line[index - 1][0]) * k / 10,
          line[index - 1][1] + (point[1] - line[index - 1][1]) * k / 10]).some(sample => depth(sample, polygons) > 0)))
      assert.ok(meets, `${era} / ${properties.id}: off its street`)
    }
  }
})

test('canal reaches leave the detailed sites, dated waterways and open precincts clear', () => {
  const openGround = ['medieval-rialto-market-open', 'medieval-arsenale-yard-ground-early', 'medieval-arsenale-yard-ground-late',
    'medieval-olivolo-precinct', 'medieval-zanipolo-site', 'medieval-giudecca-west-convent-ground', 'medieval-san-giorgio-monastic-ground']
  for (const era of eras) {
    const sites = earlySiteFeatures(era).features.filter(({ properties }) =>
      ['building', 'block', 'water', 'marsh', 'surface'].includes(properties.kind) || openGround.includes(properties.id))
      .flatMap(({ geometry, properties }) => shapes(geometry).map(polygon => ({ ...polygon, id: properties.id })))
    const nearSites = cellIndex(sites)
    // Reaches keep 0.2 m of simplification.
    for (const reach of reachShapes(era)) for (const point of gridPoints([reach], 1)) {
      for (const site of nearSites(point)) {
        assert.ok(!inside(point, site) || edgeDistance(point, site) < 0.5, `${era}: a canal over ${site.id} at ${lonlat(point)}`)
      }
    }
  }
})

test('the Rio de la Maddalena is open in both editions and the Rio Batario in neither', () => {
  // The pinned street on the filled Maddalena course, as in scripts/period_city/medieval_blocks.py.
  const maddalena = [[12.329975, 45.4437123], [12.3302435, 45.4435862], [12.3305991, 45.4435058], [12.3309476, 45.4434286],
    [12.3312626, 45.4433438]].map(metric)
  // Rio Batario transects of di Lenardo et al. (2025), fig. 1, as in test/city-paving.test.js.
  const metresPerDegree = Math.PI * 6371008.8 / 180
  const [lon, lat] = [12.33905, 45.43404]
  const metresPerLongitude = metresPerDegree * Math.cos(lat * Math.PI / 180)
  const location = ([x, y]) => [lon + (x - 799) / (1.5 * metresPerLongitude), lat + (1183 - y) / (1.5 * metresPerDegree)]
  const transects = [[726, 1105], [738, 1145], [746, 1170]].map(([x, y]) => [location([x - 30, y]), location([x + 30, y])].map(metric))
  for (const era of eras) {
    const reach = canals[era].features.find(({ properties }) => properties.event === 'rio-de-la-maddalena-fill')
    assert.ok(reach, `${era}: the Maddalena reach`)
    const polygons = shapes(reach.geometry)
    for (const point of maddalena) assert.ok(depth(point, polygons) > 1, `${era}: the Maddalena course is water`)
    // A later fill pinned only as a street takes the 1808 water under that street.
    const gesu = canals[era].features.find(({ properties }) => properties.event === 'rio-de-gesu-e-maria-fill')
    assert.ok(gesu && gesu.properties.area_m2 > 100, `${era}: Gesù e Maria`)
    assert.deepEqual(canals[era].excluded.map(({ id, earliest, latest }) => [id, earliest, latest]), [['rio-batario', 1172, 1178]])
    const reaches = reachShapes(era)
    for (const [start, end] of transects) {
      for (let step = 0; step <= 60; step++) {
        const point = [start[0] + (end[0] - start[0]) * step / 60, start[1] + (end[1] - start[1]) * step / 60]
        assert.equal(depth(point, reaches), 0, `${era}: a canal on the Batario transect`)
      }
    }
  }
})

test('canals filled before the edition and canals cut later are absent', () => {
  const novo = santaCroce.features.find(({ properties }) => properties.id === 'santa-croce-rio-novo-west-today')
  const novoShapes = shapes(novo.geometry)
  const novoPoints = gridPoints(novoShapes, 1)
  // Cut in 1932–33, so neither medieval edition draws it.
  assert.ok(byEvent['rio-novo-cut'].earliest > 1900)
  for (const era of eras) {
    const reaches = canals[era].features
    for (const { properties } of reaches) {
      if (properties.event) assert.ok(byEvent[properties.event].earliest > years[era], `${era} / ${properties.id}`)
    }
    // Fills whose course the register neither names nor pins are listed, not silently dropped.
    // Drio la Chiesa's street meets no 1808 water but the Cristo's, which the register names for that fill.
    assert.deepEqual(canals[era].unresolvedEvents, ['rio-de-l-isola-sabbioni-fill', 'rio-de-le-convertite-fill',
      'rio-de-sant-agnese-north-fill', 'rio-dei-ballini-fill', 'rio-dei-catecumeni-fill', 'rio-dei-do-ponti-drio-la-chiesa-fill'], era)
    assert.ok(reaches.every(({ properties }) => !canals[era].unresolvedEvents.includes(properties.event)), era)
    const filledBefore = new Set(events.events.filter(event => event.kind === 'canal-fill' && event.latest < years[era]).map(({ id }) => id))
    assert.ok(reaches.every(({ properties }) => !filledBefore.has(properties.event)), era)
    // The western Rio Novo meets an older canal of the 1808 survey at its east end. Only there is it water.
    const older = reaches.filter(({ properties }) => properties.reach === 'cadastre').flatMap(({ geometry }) => shapes(geometry))
    const wet = novoPoints.filter(point => reachShapes(era).some(polygon => inside(point, polygon)))
    assert.ok(wet.length < 0.1 * novoPoints.length, `${era}: ${wet.length} of ${novoPoints.length}`)
    assert.ok(wet.every(point => older.some(polygon => inside(point, polygon))), era)
  }
})

test('inside the dated edges the terrain is dry at low and working water, except under the dated waterways', () => {
  for (const era of eras) {
    const edge = edgeShapes(era)
    const dated = earlySiteFeatures(era).features.filter(({ properties }) => ['water', 'marsh'].includes(properties.kind))
      .flatMap(({ geometry }) => shapes(geometry))
    // Leave out the 3 m simplification of the edges and a margin round the dated waterways.
    const points = gridPoints(edge, 25).filter(point => edge.every(polygon => edgeDistance(point, polygon) > 4) &&
      !dated.some(polygon => inside(point, polygon) || edgeDistance(point, polygon) < 2))
    assert.ok(points.length > 3000, `${era}: ${points.length} points`)
    // The built ground leaves the dated waterways and marshes of the edition to their own terrain.
    const builtGround = earlyLandscape(era).features.filter(({ properties }) => properties.zone.startsWith('built-ground-'))
      .flatMap(({ geometry }) => shapes(geometry))
    for (const point of gridPoints(dated, 2).filter(point => dated.every(polygon => !inside(point, polygon) || edgeDistance(point, polygon) > 0.5))) {
      assert.ok(builtGround.every(polygon => !inside(point, polygon) || edgeDistance(point, polygon) < 0.2), `${era}: built ground at ${lonlat(point)}`)
    }
    for (const water of waters) {
      const terrain = earlyLandscape(era, water).features.map(feature => ({ feature, polygons: shapes(feature.geometry) }))
      for (const point of points) {
        const cell = terrain.find(({ polygons }) => polygons.some(polygon => inside(point, polygon)))
        const allowed = water === 'high' ? ['land', 'marsh'] : ['land']
        assert.ok(allowed.includes(cell.feature.properties.classification),
          `${era} / ${water}: ${cell.feature.id} is ${cell.feature.properties.classification} at ${lonlat(point)}`)
      }
    }
  }
})

test('no house or open plot of the block groups reaches into wet terrain at low or working water', () => {
  for (const era of eras) {
    const units = blocks[era].features.filter(({ properties }) => ['roof-unit', 'open-plot'].includes(properties.kind))
    for (const water of /** @type {const} */ (['low', 'working'])) {
      const wet = cellIndex(earlyLandscape(era, water).features.filter(({ properties }) => properties.classification !== 'land')
        .flatMap(({ geometry }) => shapes(geometry)))
      for (const { properties, geometry } of units) {
        for (const corner of shapes(geometry).flatMap(({ rings }) => rings[0])) {
          // Allow 1 m for the rounding where a footprint meets the shore.
          assert.ok(depth(corner, wet(corner)) <= 1, `${era} / ${water}: ${properties.id} at ${lonlat(corner)}`)
        }
      }
    }
  }
})

test('the houses in the old Olivolo channel are restored on built ground', () => {
  // The regional Olivolo tidal channel of research/data/early-lagoon/landforms.py, 215 m wide.
  const channel = [[12.347, 45.450], [12.346, 45.443], [12.350, 45.436], [12.359, 45.43], [12.376, 45.44]].map(metric)
  const inChannel = point => channel.slice(1).some((end, index) => segmentDistance(point, channel[index], end) < 107.5)
  for (const [era, restored] of [['c1200', 150], ['c1346', 350]]) {
    const ground = earlyLandscape(era).features.filter(({ properties }) => properties.zone === 'built-ground-castello')
      .flatMap(({ geometry }) => shapes(geometry))
    assert.ok(ground.length, era)
    const houses = blocks[era].features.filter(({ properties }) => properties.kind === 'roof-unit').filter(({ geometry }) => {
      const centre = shapes(geometry)[0].rings[0].slice(1).reduce(([x, y], [px, py], _, ring) => [x + px / ring.length, y + py / ring.length], [0, 0])
      return inChannel(centre) && ground.some(polygon => inside(centre, polygon))
    })
    assert.ok(houses.length >= restored, `${era}: ${houses.length} houses on the built ground of the old channel`)
    // The channel now cuts only the edge's tolerance band and the dated Olivolo channel, under 1 ha,
    // where it cut 9.8 ha (c. 1200) and 24 ha (c. 1346) of built ground before.
    const cut = Object.entries(summary[era].removedM2).filter(([id]) => id.startsWith(era + '-olivolo-channel'))
    assert.ok(cut.reduce((sum, [, area]) => sum + area, 0) < 10000, `${era}: ${JSON.stringify(cut)}`)
  }
})

test('every house of the block groups is drawn at all three water levels', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const waitFor = async predicate => {
    for (let i = 0; i < 500 && !predicate(); i++) await setTimeout(10)
    assert.ok(predicate())
  }
  for (const era of eras) {
    const houses = blocks[era].features.filter(({ properties }) => properties.kind === 'roof-unit').map(({ properties }) => properties.id)
    for (const water of waters) {
      const loads = app.maps.at(-1)?.styleLoads ?? 0
      await app.open(`/?era=${era}&view=3d&cam=12.3528,45.4355,15.6,50,88&water=${water}`)
      await waitFor(() => app.maps.at(-1)?.styleLoads > loads)
      const map = app.maps.at(-1)
      await waitFor(() => map.getSource('early-blocks').data.features.length > 0)
      const drawn = map.getSource('early-blocks').data.features
      assert.deepEqual(drawn.filter(({ properties }) => properties.kind === 'roof-unit').map(({ properties }) => properties.id).sort(),
        houses.toSorted(), `${era} / ${water}`)
      assert.equal(drawn.filter(({ properties }) => properties.kind === 'canal').length, canals[era].features.length, `${era} / ${water}`)
    }
  }
})

test('a canal reach card gives six grades, the reasoning, the dated fill and the sources in English and Italian', () => {
  for (const era of eras) {
    const loaded = prepareEarlyBlocks(blocks[era], canals[era])
    const cadastre = canals[era].features.find(({ properties }) => properties.reach === 'cadastre').properties
    const maddalena = canals[era].features.find(({ properties }) => properties.event === 'rio-de-la-maddalena-fill').properties
    for (const locale of ['en', 'it']) {
      const edition = editions(locale).find(({ id }) => id === era)
      for (const reach of [cadastre, maddalena]) {
        const card = earlyBlockCard(reach.id, edition, locale)
        const profile = canals[era].profiles[reach.reach]
        assert.ok(card.includes(`${era} / ${reach.id}`))
        assert.ok(card.includes(locale === 'en' ? 'Canal reach' : 'Tratto di rio'), `${era} / ${locale}`)
        assert.equal((card.match(/<dd><b>C<\/b>/g) ?? []).length, 4, `${era} / ${locale} / ${reach.id}: four C grades`)
        assert.ok(card.includes(profile.reasoning.position[locale]))
        for (const key of profile.sources) assert.ok(card.includes(`href="${loaded.sources[key].url}"`), key)
      }
      const card = earlyBlockCard(maddalena.id, edition, locale)
      // The register's two dates conflict, so the card says so and links the accounts.
      assert.ok(card.includes(locale === 'en' ? 'between 1398 and 1720, the earliest and latest years its sources give. Date grade C.'
        : 'tra il 1398 e il 1720, il primo e l’ultimo anno indicati dalle sue fonti. Grado della data C.'), locale)
      assert.match(card, locale === 'en' ? /gives 1398 and the Wikipedia list gives 1720\. The two dates conflict/
        : /indica il 1398 e l’elenco di Wikipedia il 1720\. Le due date sono in contrasto/)
      for (const url of ['https://www.conoscerevenezia.it/?p=5053', 'https://it.wikipedia.org/wiki/Rio_ter%C3%A0', 'https://it.wikipedia.org/wiki/Strada_Nova']) {
        assert.ok(card.includes(`href="${url}"`), url)
      }
      assert.ok(card.includes('href="https://www.openstreetmap.org/way/172200633/history/12"'))
      assert.ok(earlyBlockCard(cadastre.id, edition, locale).includes('href="https://doi.org/10.5281/zenodo.16761169"'))
    }
  }
})
