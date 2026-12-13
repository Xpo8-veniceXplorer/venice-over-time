import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { Color } from 'three'
import { bridge1500Files, bridge1500Forms, bridge1500Holds, bridges1500 } from '../src/bridges-1500.js'
import { cityStyle } from '../src/city-style.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { bridgeDeck, bridgeRise, timberRise } from '../src/ground-relief.js'

globalThis.location ??= new URL('https://example.org')

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const folder = 'research/data/period-city/bridges-1500/'
const areas = ['cannaregio', 'castello', 'dorsoduro', 'giudecca', 'san-marco', 'san-polo', 'santa-croce']
const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const bilingual = value => typeof value?.en === 'string' && value.en.length > 20 && typeof value?.it === 'string' && value.it.length > 20
/** Metres between two points near Venice. */
const metres = ([ax, ay], [bx, by]) => Math.hypot((ax - bx) * 78100, (ay - by) * 111200)

/** The basemap's bridge outlines with this feature id, from the z14 tiles around a point. */
function basemapParts(id, [lng, lat]) {
  const n = 2 ** 14
  const x = Math.floor((lng + 180) / 360 * n)
  const y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)
  const parts = []
  for (const tx of [x - 1, x, x + 1]) {
    for (const ty of [y - 1, y, y + 1]) {
      let tile
      try {
        tile = new VectorTile(new Pbf(readFileSync(new URL(`../public/modern/14/${tx}/${ty}.pbf`, import.meta.url))))
      } catch {
        continue
      }
      const layer = tile.layers.transportation
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const feature = layer.feature(i)
        if (id === undefined ? feature.properties.class === 'bridge' : feature.id === id) parts.push({ feature, geometry: feature.toGeoJSON(tx, ty, 14).geometry })
      }
    }
  }
  return parts
}

test('one file per area merges into one list of bridges and holds', () => {
  assert.deepEqual(readdirSync(new URL('../' + folder, import.meta.url)).sort(), areas.map(area => area + '.json'))
  assert.deepEqual(bridge1500Files.map(({ area }) => area), areas)
  for (const area of areas) assert.deepEqual(JSON.parse(read(folder + area + '.json')), bridge1500Files[areas.indexOf(area)])
  assert.equal(bridges1500.length, bridge1500Files.reduce((sum, { bridges }) => sum + bridges.length, 0))
  assert.equal(bridge1500Holds.length, bridge1500Files.reduce((sum, { holds }) => sum + holds.length, 0))
  assert.ok(bridges1500.length > 0)
  const ids = [...bridges1500, ...bridge1500Holds].map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length, 'ids are unique across the areas')
  const vpc = [...bridges1500, ...bridge1500Holds].map(({ vpc }) => vpc).filter(Boolean)
  assert.equal(new Set(vpc).size, vpc.length, 'each VPC item is recorded once')
  const features = bridges1500.flatMap(({ features }) => features)
  assert.equal(new Set(features).size, features.length, 'no outline is drawn twice')
  assert.deepEqual([...bridge1500Forms.keys()].sort(), features.sort())
})

test('every drawn bridge records what the print shows and grades each attribute', () => {
  for (const bridge of bridges1500) {
    const name = bridge.id
    assert.match(bridge.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, name)
    assert.ok(bridge.name.length > 3, name)
    assert.ok(bridge.features.length > 0 && bridge.features.every(Number.isInteger), name)
    assert.ok(bridge.pixel[0] > 0 && bridge.pixel[0] < 3400 && bridge.pixel[1] > 0 && bridge.pixel[1] < 1637, `${name}: a proof pixel`)
    assert.ok(['timber', 'stone', 'unclear'].includes(bridge.print.material), name)
    assert.ok(['flat', 'ramped', 'arched'].includes(bridge.print.profile), name)
    assert.ok(['rails', 'walls', 'none', 'unclear'].includes(bridge.print.parapets), name)
    assert.ok(['high', 'medium'].includes(bridge.confidence), name)
    assert.ok(bilingual(bridge.reading), `${name}: reading`)
    assert.deepEqual(Object.keys(bridge.grades), ['position', 'footprint', 'height', 'roof', 'material', 'colour', 'date'], name)
    for (const [attribute, { grade, reason }] of Object.entries(bridge.grades)) {
      assert.ok([...'ABCD', ...attribute === 'roof' ? ['N'] : []].includes(grade), `${name} ${attribute}`)
      assert.ok(bilingual(reason), `${name} ${attribute}: reasoning`)
    }
    // An unread material is inferred, never depicted, and the black-and-white woodcut grades no colour.
    if (bridge.print.material === 'unclear') assert.equal(bridge.grades.material.grade, 'C', name)
    assert.equal(bridge.grades.colour.grade, 'C', name)
  }
})

test('every hold says why the map leaves it out, in both languages', () => {
  const reasons = ['landmark', 'duplicate', 'vpc-misidentified', 'not-a-bridge', 'not-confirmed', 'ambiguous', 'no-present-outline']
  for (const hold of bridge1500Holds) {
    assert.ok(reasons.includes(hold.reason), `${hold.id}: ${hold.reason}`)
    assert.ok(bilingual(hold.note), `${hold.id}: note`)
    assert.ok(hold.pixel[0] > 0 && hold.pixel[0] < 3400 && hold.pixel[1] > 0 && hold.pixel[1] < 1637, hold.id)
    assert.ok(['vpc', 'read'].includes(hold.pixelSource), hold.id)
    assert.ok((hold.candidates ?? []).every(Number.isInteger), hold.id)
  }
  // Rialto stays the timber landmark.
  assert.equal(bridge1500Holds.find(({ vpc }) => vpc === '108')?.reason, 'landmark')
})

test('each recorded outline is a basemap bridge at the recorded position', () => {
  for (const bridge of bridges1500) {
    for (const id of bridge.features) {
      const parts = basemapParts(id, bridge.lonLat)
      assert.ok(parts.length > 0, `${bridge.id}: feature ${id} is in the basemap`)
      assert.ok(parts.every(({ feature }) => feature.properties.class === 'bridge'), bridge.id)
      const points = parts.flatMap(({ geometry }) => geometry.coordinates.flat(geometry.type === 'Polygon' ? 1 : 2))
      const xs = points.map(([x]) => x)
      const ys = points.map(([, y]) => y)
      const centre = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
      assert.ok(metres(centre, bridge.lonLat) < 5, `${bridge.id}: ${metres(centre, bridge.lonLat).toFixed(1)} m from its outline`)
    }
  }
})

test('only 1500 draws the recorded bridges, and its filter keeps exactly them', () => {
  for (const era of editions) {
    const style = cityStyle(era)
    assert.deepEqual(validateStyleMin(style), [], era)
    const ids = style.layers.map(({ id }) => id)
    assert.equal(ids.includes('city-1500-bridges'), era === '1500', era)
    assert.equal(ids.includes('city-present-bridges'), era === 'today', era)
  }
  const layer = /** @type {any} */ (cityStyle('1500').layers.find(({ id }) => id === 'city-1500-bridges'))
  const ids = cityStyle('1500').layers.map(({ id }) => id)
  assert.ok(ids.indexOf('city-kerbs') < ids.indexOf('city-1500-bridges') && ids.indexOf('city-1500-bridges') < ids.indexOf('city-buildings'))
  const filter = featureFilter(layer.filter)
  const accepts = feature => filter.filter({ zoom: 16 }, { type: 3, id: feature.id, properties: feature.properties, geometry: [] })
  for (const bridge of bridges1500) {
    for (const id of bridge.features) {
      const [{ feature }] = basemapParts(id, bridge.lonLat)
      assert.ok(accepts(feature), `${bridge.id}: kept`)
    }
    // Every other present-day bridge around it stays out.
    const others = basemapParts(undefined, bridge.lonLat).filter(({ feature }) => !bridge1500Forms.has(feature.id))
    assert.ok(others.length > 0, bridge.id)
    for (const { feature } of others) assert.equal(accepts(feature), false, `${feature.id} near ${bridge.id}`)
  }
})

test('Today leaves the Ponte dei Sospiri and both Arsenale gate bridges to their landmark models', () => {
  const today = /** @type {any} */ (cityStyle('today').layers.find(({ id }) => id === 'city-present-bridges'))
  const filter = featureFilter(today.filter)
  const accepts = feature => filter.filter({ zoom: 16 }, { type: 3, id: feature.id, properties: feature.properties, geometry: [] })
  for (const id of [1388032252, 5558388762, 5558394832]) {
    const parts = basemapParts(id, [12.346, 45.434])
    assert.ok(parts.length, `missing outline ${id}`)
    for (const { feature } of parts) assert.equal(accepts(feature), false, `duplicate crossing ${id}`)
  }
  assert.ok(accepts(basemapParts(5561190222, [12.33472, 45.442844])[0].feature), 'Ponte Chiodo')
  assert.ok(accepts({ properties: { class: 'pier' } }), 'a pier without a feature id')
  assert.equal(accepts({ properties: { class: 'path' } }), false)
})

/** Points, lines and rings of a GeoJSON geometry. */
const shapes = geometry => geometry.type === 'Polygon' ? [{ ring: geometry.coordinates[0] }]
  : geometry.type === 'MultiPolygon' ? geometry.coordinates.map(polygon => ({ ring: polygon[0] }))
    : geometry.type === 'LineString' ? [{ line: geometry.coordinates }]
      : geometry.type === 'MultiLineString' ? geometry.coordinates.map(line => ({ line })) : []

function insideRing([x, y], ring) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result
  }
  return result
}

/** Metres from a point to a line or ring, or zero inside the ring. */
function distance(point, { ring, line }) {
  if (ring && insideRing(point, ring)) return 0
  const path = (ring ?? line).map(([x, y]) => [(x - point[0]) * 78100, (y - point[1]) * 111200])
  let best = Infinity
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]
    const [bx, by] = path[i]
    const t = Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
    best = Math.min(best, Math.hypot(ax + (bx - ax) * t, ay + (by - ay) * t))
  }
  return best
}

test('no 1500 bridge sits on a canal cut after 1500', () => {
  const { events } = JSON.parse(read('research/data/period-city/events.json'))
  const { ways } = JSON.parse(read('research/data/period-city/event-ways.json'))
  const repo = new Map()
  const repoFeatures = file => {
    if (!repo.has(file)) repo.set(file, JSON.parse(read(file)).features ?? [])
    return repo.get(file)
  }
  const cuts = events.filter(({ kind, earliest }) => kind === 'canal-cut' && earliest > 1500)
  assert.ok(cuts.some(({ id }) => id === 'rio-novo-cut'))
  for (const cut of cuts) {
    const geometries = cut.geometryRef.flatMap(ref => ref.type === 'polygon' ? [{ type: 'Polygon', coordinates: [ref.coordinates] }]
      : ref.type === 'osm' ? (ref.ways ?? []).map(way => ways[way]?.geometry).filter(Boolean)
        : ref.type === 'repo' ? repoFeatures(ref.file).filter(({ properties }) => ref.ids.includes(properties?.id)).map(({ geometry }) => geometry) : [])
    assert.ok(geometries.length > 0, `${cut.id}: geometry`)
    for (const bridge of bridges1500) {
      for (const shape of geometries.flatMap(shapes)) assert.ok(distance(bridge.lonLat, shape) > 15, `${bridge.id} on ${cut.id}`)
    }
  }
  // Nor on ground that the 1500 map draws over today's water.
  const land = JSON.parse(read('public/city/revisions.geojson')).features.filter(({ properties }) =>
    properties.kind !== 'water' && properties.first <= 0 && properties.last >= 0)
  for (const bridge of bridges1500) {
    for (const shape of land.flatMap(({ geometry }) => shapes(geometry))) {
      if (shape.ring) assert.equal(insideRing(bridge.lonLat, shape.ring), false, bridge.id)
    }
  }
})

test('the crossings drawn as landmarks stay out of the ordinary bridges', () => {
  const anchors = landmarkDefinitions('1500').filter(({ id }) => id.startsWith('ponte-')).map(({ coordinate }) => coordinate)
  assert.ok(anchors.length >= 3)
  // The basemap bridges the deck builder leaves to a landmark: those whose bounds come within 12 m of its anchor.
  const near = 12
  const leftToLandmark = (anchor, geometry) => {
    const points = shapes(geometry).flatMap(({ ring, line }) => ring ?? line)
      .map(([x, y]) => [(x - anchor[0]) * 78100, (y - anchor[1]) * 111200])
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    return Math.min(...xs) - near < 0 && Math.max(...xs) + near > 0 && Math.min(...ys) - near < 0 && Math.max(...ys) + near > 0
  }
  const landmarkIds = new Set(anchors.flatMap(anchor => basemapParts(undefined, anchor)
    .filter(({ geometry }) => leftToLandmark(anchor, geometry)).map(({ feature }) => feature.id)))
  for (const id of bridge1500Forms.keys()) assert.equal(landmarkIds.has(id), false, `${id} is a landmark crossing`)
})

test('a long timber bridge on piles keeps its timber deck', () => {
  // The 1500 Ponte San Pietro outline spans about 62 m, past the 60 m that stepped stone decks allow.
  const positions = []
  const colours = []
  assert.equal(bridgeDeck([[[0, 0], [62, 0], [62, 4], [0, 4]]], positions, colours, 'ramped'), 62)
  const heights = positions.filter((_, i) => i % 3 === 2)
  assert.ok(Math.abs(Math.max(...heights) - timberRise('ramped', 62)) < 0.05, `crown ${Math.max(...heights)}`)
  assert.deepEqual(colours.slice(0, 3), new Color('#9a7a58').toArray())
})

test('timber decks rise smoothly and low over the water', () => {
  const ring = [[0, 0], [12, 0], [12, 3], [0, 3]]
  for (const profile of /** @type {const} */ (['flat', 'ramped', 'arched'])) {
    const positions = []
    const colours = []
    assert.equal(bridgeDeck([ring], positions, colours, profile), 12)
    const rise = timberRise(profile, 12)
    const heights = []
    for (let i = 0; i < positions.length; i += 3) {
      const [x, z] = [positions[i], positions[i + 2]]
      const surface = rise * Math.sin(Math.PI * x / 12)
      // Every vertex lies on the deck curve or on the fascia below it: no risers.
      assert.ok(Math.abs(z - surface) < 1e-6 || Math.abs(z - Math.max(0, surface - 0.3)) < 1e-6, `${profile} at ${x}: ${z}`)
      heights.push(z)
    }
    assert.ok(Math.abs(Math.max(...heights) - rise) < 0.05, profile)
    // Planked in timber, not the stone of the stepped decks.
    assert.deepEqual(colours.slice(0, 3), new Color('#9a7a58').toArray(), profile)
  }
  assert.equal(timberRise('flat', 30), 0.25)
  assert.ok(timberRise('ramped', 12) >= 0.4 && timberRise('ramped', 40) <= 1)
  assert.equal(timberRise('arched', 12), bridgeRise(12))
  // Without a profile the deck keeps its stone steps.
  const stepped = []
  bridgeDeck([ring], stepped, [])
  const at = new Map()
  for (let i = 0; i < stepped.length; i += 3) {
    const key = `${stepped[i].toFixed(6)},${stepped[i + 1].toFixed(6)}`
    at.set(key, new Set([...(at.get(key) ?? []), stepped[i + 2].toFixed(6)]))
  }
  assert.ok([...at.values()].some(zs => zs.size > 2), 'risers')
})
