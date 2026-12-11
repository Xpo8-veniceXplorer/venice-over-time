import assert from 'node:assert/strict'
import { test } from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'

// Ammerman's map of the early archipelago as measured in research/notes/early/pre1000/island-geography.md
// (section 4): soil and marsh in hectares for each band of longitude north of 45.4292° N. The band south of it,
// the later Giudecca and the Zattere edge, stays tidal flat under the drawn Dorsoduro flats before 900.
const south = 45.4292
const bands = {
  west: { from: 12.2, to: 12.325, soil: 9.4, marsh: 19.6 },
  bend: { from: 12.325, to: 12.335, soil: 27.0, marsh: 25.4 },
  left: { from: 12.335, to: 12.345, soil: 23.0, marsh: 14.0 },
  east: { from: 12.345, to: 12.4, soil: 12.2, marsh: 24.7 },
}
// The Rialto group: the archipelago's firm ground (the drawn islands and Olivolo), its marsh, the San Marco ground
// (San Geminiano and San Moisè from c. 700, the ducal seat from c. 840) and the ground of the early churches.
const group = new Set(['rivoalto-north', 'rivoalto-south', 'olivolo', 'rivoalto-marsh-islands', 'san-marco-settlement-ground',
  'early-church-ground'])
const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(45.445 * Math.PI / 180)

const polygonsOf = ({ type, coordinates }) => type === 'MultiPolygon' ? coordinates : [coordinates]

/** A ring clipped to a box (Sutherland–Hodgman); the box is convex, so the area of the clip is exact. */
function clip(ring, [west, southEdge, east, north]) {
  let points = ring.slice(0, -1)
  for (const [axis, limit, keep] of [[0, west, 1], [0, east, -1], [1, southEdge, 1], [1, north, -1]]) {
    const inside = point => (point[axis] - limit) * keep >= 0
    const out = []
    for (const [i, point] of points.entries()) {
      const previous = points.at(i - 1)
      const cross = () => {
        const t = (limit - previous[axis]) / (point[axis] - previous[axis])
        return [previous[0] + t * (point[0] - previous[0]), previous[1] + t * (point[1] - previous[1])]
      }
      if (inside(point)) {
        if (!inside(previous)) out.push(cross())
        out.push(point)
      } else if (inside(previous)) out.push(cross())
    }
    points = out
  }
  return points
}

const ringArea = points => Math.abs(points.reduce((sum, [x1, y1], i) => {
  const [x2, y2] = points[(i + 1) % points.length]
  return sum + x1 * y2 - x2 * y1
}, 0)) / 2 * metresPerLongitude * metresPerDegree

const hectares = (geometry, box) => polygonsOf(geometry).reduce((sum, [outer, ...holes]) =>
  sum + ringArea(clip(outer, box)) - holes.reduce((cut, hole) => cut + ringArea(clip(hole, box)), 0), 0) / 10_000

function groundByBand(era) {
  const ground = Object.fromEntries(Object.keys(bands).map(band => [band, { land: 0, marsh: 0 }]))
  for (const { geometry, properties: { zone, classification } } of earlyLandscape(era, 'working').features) {
    if (!group.has(zone)) continue
    assert.ok(['land', 'marsh'].includes(classification), `${era} ${zone} ${classification}`)
    for (const [band, { from, to }] of Object.entries(bands)) {
      ground[band][classification] += hectares(geometry, [from, south, to, 45.47])
    }
  }
  return ground
}

test('the Rialto group has the firm ground and marsh measured on Ammerman’s map, band by band, in c. 700 and c. 840', () => {
  for (const era of ['c700', 'c840']) {
    const ground = groundByBand(era)
    const total = kind => Object.values(ground).reduce((sum, band) => sum + band[kind], 0)
    // 78 ha of firm ground and 89 ha of marsh, each ±15%.
    assert.ok(total('land') >= 66 && total('land') <= 90, `${era} firm ground ${total('land').toFixed(1)} ha`)
    assert.ok(total('marsh') >= 76 && total('marsh') <= 102, `${era} marsh ${total('marsh').toFixed(1)} ha`)
    for (const [band, { soil, marsh }] of Object.entries(bands)) {
      const { land, marsh: drawn } = ground[band]
      assert.ok(Math.abs(land - soil) <= 0.15 * soil, `${era} ${band} firm ground ${land.toFixed(1)} ha against ${soil}`)
      assert.ok(Math.abs(drawn - marsh) <= 0.15 * marsh, `${era} ${band} marsh ${drawn.toFixed(1)} ha against ${marsh}`)
    }
    // The c. 1200-derived proxy drew 74 ha in the west; the research removes about 45 ha of it.
    assert.ok(ground.west.land + ground.west.marsh <= 74 - 40, `${era} west ${(ground.west.land + ground.west.marsh).toFixed(1)} ha`)
  }
})

// The measuring points of the note's widths table (section 5), on the canal's centre line.
const measuringPoints = [
  ['San Marcuola', [12.328582, 45.442259], 60, 100],
  ['San Stae', [12.330935, 45.441743], 60, 100],
  ['Ca’ d’Oro', [12.333591, 45.440539], 60, 100],
  ['Rialto bridge', [12.335909, 45.43805], 60, 100],
  ['Sant’Angelo', [12.332037, 45.436278], 130, 150],
  ['Ca’ Foscari bend', [12.327295, 45.434359], 130, 150],
  ['Accademia', [12.328962, 45.431723], 130, 150],
]

/** Whether a point lies in a geometry, by the even-odd rule over all its rings. */
function includesPoint(geometry, [x, y]) {
  let result = false
  for (const ring of polygonsOf(geometry).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) result = !result
    }
  }
  return result
}

/** The shortest chord through the water at a point, in metres: the canal's width there. */
function chord(geometry, [lon, lat]) {
  const at = (bearing, distance) => [lon + Math.cos(bearing) * distance / metresPerLongitude, lat + Math.sin(bearing) * distance / metresPerDegree]
  // The distance to the bank along a bearing: 2 m steps, then halving to a centimetre.
  const reach = bearing => {
    let inside = 0
    while (includesPoint(geometry, at(bearing, inside + 2))) inside += 2
    let outside = inside + 2
    while (outside - inside > 0.01) {
      const middle = (inside + outside) / 2
      if (includesPoint(geometry, at(bearing, middle))) inside = middle
      else outside = middle
    }
    return inside
  }
  let shortest = Infinity
  for (let degree = 0; degree < 180; degree += 2) {
    const bearing = degree * Math.PI / 180
    shortest = Math.min(shortest, reach(bearing) + reach(bearing + Math.PI))
  }
  return shortest
}

test('the Grand Canal before 900 is 60–100 m wide north of Rialto and 130–150 m wide to the south', () => {
  for (const era of ['421', 'c540', 'c700', 'c840']) {
    const canal = earlyLandscape(era).features.find(({ properties }) => properties.zone === 'rivoalto-channel')
    assert.equal(canal.properties.classification, 'channel')
    for (const [name, point, least, most] of measuringPoints) {
      assert.ok(includesPoint(canal.geometry, point), `${era} ${name}`)
      const width = chord(canal.geometry, point)
      assert.ok(width >= least && width <= most, `${era} ${name} ${width.toFixed(1)} m`)
    }
  }
})
