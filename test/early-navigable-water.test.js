import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, editions, navigableWater, outputPath, reachedFromSea, underWayDepthM } from '../scripts/early-settlement.mjs'
import { bounds, corners, localPolygons, polygonContains, region, toLngLat, toLocal } from '../src/early-settlement-placement.js'

const channel = ['channel', 'channel', 'channel']
const flat = ['mudflat', 'mudflat', 'mudflat']
/** A terrain cell over a rectangle of local metres. */
const cell = (zone, [x0, y0, x1, y1], classes = channel, surfaceM = -2) => ({ zone, classes, surfaceM,
  geometry: { type: 'Polygon', coordinates: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(toLngLat)] } })
const sea = cell('adriatic', [0, 0, 100, 100])
const zones = cells => reachedFromSea(cells, () => true).map(item => item.cell.zone)

test('water joins the sea across a shared edge or a narrow mouth, not across a strip of ground, however narrow', () => {
  assert.deepEqual(zones([cell('shared', [100, 0, 200, 100]), sea]), ['shared', 'adriatic'])
  // A few centimetres are the rounding of the coordinates; a strip of 0.7 m is ground.
  assert.deepEqual(zones([sea, cell('rounding', [100.05, 0, 200, 100])]), ['adriatic', 'rounding'])
  assert.deepEqual(zones([sea, cell('behind-strip', [100.7, 0, 200, 100])]), ['adriatic'])
  assert.deepEqual(zones([sea, cell('creek', [100, 50, 140, 52]), cell('pool', [140, 40, 160, 60])]), ['adriatic', 'creek', 'pool'])
  assert.deepEqual(zones([sea, cell('marsh-pool', [102, 0, 200, 100])]), ['adriatic'])
  assert.deepEqual(zones([sea, cell('fragment', [190, 0, 217, 27])]), ['adriatic'])
})

test('a boat under way crosses shallow flats but is drawn only over 0.1 m, and a ship needs a channel all the way', () => {
  const cells = [sea, cell('shallow', [100, 0, 200, 100], flat, -0.96), cell('deep-creek', [200, 0, 260, 20]),
    cell('at-limit', [0, 100, 100, 200], flat, -1.04), cell('under-limit', [0, 200, 100, 300], flat, -1.03),
    cell('rio', [-100, 0, 0, 100]), cell('apart', [400, 0, 427, 27]), cell('test-salt-pans', [0, 300, 100, 400]), cell('pan-side', [100, 300, 200, 400]),
    cell('test-mill-lake', [-100, 100, 0, 200]), cell('dries', [0, -100, 100, 0], ['marsh', 'mudflat', 'mudflat'], -0.8)]
  const { ships, underWay } = navigableWater(cells, { low: -0.94 }, new Set(['rio']))
  const holds = (polygons, x, y) => polygons.some(polygon => polygonContains([x, y], polygon))
  const places = { sea: [50, 50], shallow: [150, 50], creek: [230, 10], atLimit: [50, 150], underLimit: [50, 250], rio: [-50, 50], apart: [410, 10], pans: [50, 350], beyondPans: [150, 350], millLake: [-50, 150], dries: [50, -50] }
  const open = polygons => Object.keys(places).filter(key => holds(polygons, ...places[key]))
  assert.equal(underWayDepthM, 0.1)
  assert.deepEqual(open(underWay), ['sea', 'creek', 'atLimit', 'rio'])
  assert.deepEqual(open(ships), ['sea'])
})

const local = Object.fromEntries(editions.map(edition => {
  const { data, terrain } = editionInputs(edition)
  const { features, levels } = terrain.editions[edition]
  return [edition, navigableWater(features, levels, new Set(data.waterAndYards.ships.excludeZones))]
}))

// Channel cells that no hull can reach from the sea: a fragment by Torcello, and a pond of 7,356 m² at Rialto that a strip
// of made ground 0.7 m wide closes.
const closedWaters = [
  { name: 'the fragment by Torcello', at: [12.41839, 45.49891], in: editions },
  { name: 'the Rialto pond', at: [12.33409, 45.43931], in: ['c1000', 'c1050', 'c1100', 'c1120', 'c1160'], strip: [12.3343141, 45.4397513] },
]

for (const { name, at, in: drawnIn, strip } of closedWaters) {
  test(`${name} takes no ship or boat under way`, () => {
    for (const edition of drawnIn) {
      const cells = editionInputs(edition).terrain.editions[edition].features
      const classAt = place => cells.find(({ geometry }) => localPolygons(geometry).some(polygon => polygonContains(toLocal(place), polygon)))?.classes[1]
      // The water is still drawn; only the ships and boats leave it.
      assert.equal(classAt(at), 'channel', edition)
      if (strip) assert.equal(classAt(strip), 'land', `${edition} strip`)
      for (const kind of ['ships', 'underWay']) assert.ok(!local[edition][kind].some(polygon => polygonContains(toLocal(at), polygon)), `${edition} ${kind}`)
    }
  })
}

test('every ship and boat under way in the outputs lies wholly on water open to it', () => {
  for (const edition of editions) {
    const output = JSON.parse(readFileSync(new URL('../' + outputPath(edition), import.meta.url), 'utf8'))
    const hulls = output.features.filter(({ properties: p }) => p.kind === 'ship' || p.item === 'boat-under-way')
      .map(({ properties, geometry }) => ({ properties, ring: geometry.coordinates[0].map(toLocal) }))
    const wrong = []
    for (const [kind, polygons] of Object.entries(local[edition])) {
      const own = hulls.filter(({ properties }) => (properties.kind === 'ship') === (kind === 'ships'))
      const boxes = own.map(({ ring }) => bounds(ring))
      const water = region(polygons.filter(([outer]) => {
        const [w, s, e, n] = bounds(outer)
        return boxes.some(box => w <= box[2] && box[0] <= e && s <= box[3] && box[1] <= n)
      }))
      for (const { properties, ring } of own) {
        // The rectangle the hull outline was cut from, 2 cm in, for the rounding of the output.
        const [bow, , , stern] = ring
        const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
        const quad = corners({ centre: [(bow[0] + stern[0]) / 2, (bow[1] + stern[1]) / 2],
          u: [(bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length], halfLength: length / 2, halfWidth: properties.beam / 2 }, -0.02)
        if (!water.containsQuad(quad)) wrong.push(properties.id)
      }
    }
    assert.deepEqual(wrong, [], edition)
  }
})
