import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { insideFootprint, waterLevels } from '../src/state.js'

// The Dossa or Dolce channel between Sant'Ariano (west) and La Cura (east), south to north. The line approximates today's
// course. research/notes/early/pre1000/northern-lagoon.md grades the channel's presence C and its path D.
const zone = 'dossa-channel'
const reach = [[12.43834, 45.5016], [12.43927, 45.50274], [12.44025, 45.50394], [12.44048, 45.50683], [12.43985, 45.50776], [12.43863, 45.50907]]
const islands = [
  { zone: 'costanziaco', cores: [[12.43675, 45.50299], [12.4375, 45.503056]], side: -1 },
  { zone: 'costanziaco-la-cura', cores: [[12.442, 45.5069]], side: 1 },
]
// Beyond the reach, from its south end: the southern bend of the Dolce in the 2002 survey to the Sile inflow, then the
// Sile's mouth, and last the open flats to the Torcello channel. The Sant'Antonio canal, which seems at least partly
// artificial (Favero and Serandrei Barbero 1983, p. 96), leaves the Dolce farther west and is not needed.
const bend = [reach[0], [12.4379, 45.5008], [12.43788, 45.49977], [12.43934, 45.4985], [12.43943, 45.4979], [12.43839, 45.49756], [12.43593, 45.49853], [12.4335, 45.49871], [12.43276, 45.49891]]
const mouth = [bend.at(-1), [12.436, 45.491]]
const flats = [mouth.at(-1), [12.4385, 45.4894], [12.4415, 45.4894]]
const segments = reach.slice(1).map((end, i) => [reach[i], end])

const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : type === 'Polygon' ? [coordinates] : []
const holds = ([ring, ...holes], point) => insideFootprint(point, ring) && !holes.some(hole => insideFootprint(point, hole))
const cellsAt = (features, point) => features.filter(({ geometry }) => polygonsOf(geometry).some(polygon => holds(polygon, point)))

/** The longitude of the centreline at a latitude, or undefined beyond the reach. */
function centreAt(latitude) {
  const segment = segments.find(([a, b]) => latitude >= a[1] && latitude <= b[1])
  if (!segment) return undefined
  const [a, b] = segment
  return a[0] + (b[0] - a[0]) * (latitude - a[1]) / (b[1] - a[1])
}

/** Points this many metres either side of the middle of each segment. */
function besideReach(metres) {
  const north = Math.PI * 6371008.8 / 180
  const east = north * Math.cos(reach[0][1] * Math.PI / 180)
  return segments.flatMap(([a, b]) => {
    const [dx, dy] = [(b[0] - a[0]) * east, (b[1] - a[1]) * north]
    const length = Math.hypot(dx, dy)
    return [-metres, metres].map(offset => [(a[0] + b[0]) / 2 + offset * dy / length / east, (a[1] + b[1]) / 2 - offset * dx / length / north])
  })
}

/** Points at most about 5 m apart along a line, its ends included. */
const along = line => line.slice(1).flatMap((end, i) => {
  const [a, b] = [line[i], end]
  const steps = Math.ceil(Math.hypot((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 111195 / 5)
  return Array.from({ length: steps + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps])
})

const turn = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
const cross = ([a, b], [c, d]) => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b)
const linesOf = coordinates => typeof coordinates[0] === 'number' ? []
  : typeof coordinates[0][0] === 'number' ? [coordinates] : coordinates.flatMap(linesOf)
const crossesReach = ({ geometry }) => linesOf(geometry.coordinates)
  .some(line => line.slice(1).some((end, i) => segments.some(segment => cross([line[i], end], segment))))

/** Everything an edition draws on the terrain: detailed sites, the ordinary settlement and the medieval blocks. */
function drawnFeatures(era) {
  const settlement = new URL(`../research/data/early-settlement-${era}.geojson`, import.meta.url)
  const blocks = new URL(`../research/data/period-city/blocks-${era}.geojson.gz`, import.meta.url)
  return [
    ...earlySiteFeatures(era).features,
    ...existsSync(settlement) ? JSON.parse(readFileSync(settlement, 'utf8')).features : [],
    ...existsSync(blocks) ? JSON.parse(gunzipSync(readFileSync(blocks)).toString()).features : [],
  ]
}

for (const era of earlyEditionIds) {
  test(`${era}: one narrow Dossa channel runs open past both islands at every water level`, () => {
    for (const level of waterLevels) {
      const { features } = earlyLandscape(era, level)
      for (const point of reach) {
        const cells = cellsAt(features, point).map(({ properties }) => [properties.zone, properties.classification])
        assert.deepEqual(cells, [[zone, 'channel']], `${level} ${point}`)
      }
      // One polygon holds the whole reach, so no ground closes it between the probes.
      const channel = features.filter(({ properties }) => properties.zone === zone).flatMap(({ geometry }) => polygonsOf(geometry))
      assert.ok(channel.some(polygon => reach.every(point => holds(polygon, point))), `${level} unbroken`)
      // Today's channel is about 50 m wide. The early one must not spread to twice that.
      for (const point of besideReach(50)) assert.ok(!channel.some(polygon => holds(polygon, point)), `${level} too wide at ${point}`)
    }
  })

  test(`${era}: Sant’Ariano and La Cura keep their cores, each on its own side of the channel`, () => {
    for (const level of waterLevels) {
      const { features } = earlyLandscape(era, level)
      for (const island of islands) {
        for (const core of island.cores) {
          const cells = cellsAt(features, core)
          assert.deepEqual(cells.map(({ properties }) => properties.zone), [island.zone], `${level} ${core}`)
          assert.notEqual(cells[0].properties.classification, 'channel', `${level} ${core}`)
        }
        // Cutting the channel must leave no sliver of an island on the far bank.
        const strays = features.filter(({ properties }) => properties.zone === island.zone)
          .flatMap(({ geometry }) => polygonsOf(geometry).flat(2))
          .filter(([longitude, latitude]) => {
            const centre = centreAt(latitude)
            return centre !== undefined && (longitude - centre) * island.side <= 0
          })
        assert.deepEqual(strays, [], `${level} ${island.zone}`)
      }
    }
  })

  test(`${era}: the channel record states a schematic course and nothing drawn bridges it`, () => {
    const records = earlyLandscape(era).features.filter(({ properties }) => properties.zone === zone)
    assert.ok(records.length)
    for (const { properties } of records) {
      const { grades, label, note, sourceIds } = properties
      for (const key of ['position', 'footprint', 'height']) assert.equal(grades[key], 'D', key)
      assert.ok(['C', 'D'].includes(grades.date), 'date')
      assert.equal(properties.basis, 'schematic')
      assert.ok(sourceIds.includes('bathymetry2002'))
      for (const id of sourceIds) assert.ok(earlyLandscapeSources[id]?.url, id)
      assert.match(note.en, /2002/)
      assert.match(note.en, /\bpil(?:e|es|ing)\b/i)
      assert.match(note.it, /2002/)
      assert.match(note.it, /\bpal(?:o|i|ificat[ae])\b/i)
      // The cores do not show that this was the old bed of the Sile.
      for (const text of Object.values(label)) assert.doesNotMatch(text, /\bSile\b/)
    }
    const crossings = drawnFeatures(era).filter(({ properties }) => !['boat', 'ship'].includes(properties.kind)).filter(crossesReach)
    assert.deepEqual(crossings.map(({ properties }) => properties.id), [])
  })
}

// The 1500 comparison terrain cuts the same channel.
for (const era of [...earlyEditionIds, '1500']) {
  test(`${era}: the Dossa channel runs on past the reach to the open lagoon at working water`, () => {
    const { features } = earlyLandscape(era, 'working')
    for (const [line, open] of [[bend, ['channel']], [mouth, ['channel']], [flats, ['channel', 'mudflat']]]) {
      for (const point of along(line)) {
        const cells = cellsAt(features, point).map(({ properties }) => [properties.zone, properties.classification])
        assert.equal(cells.length, 1, `${point}`)
        assert.ok(open.includes(cells[0][1]), `${point} ${cells[0]}`)
      }
    }
  })
}
