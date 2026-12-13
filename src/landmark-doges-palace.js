import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'

// The Doge's Palace from 1500, in local metres from the corner of the Molo and the Piazzetta (dogesPalaceAnchor in
// src/san-marco-models.js). x runs east along the basin front and y north along the Piazzetta front.

// The wing outlines of OpenStreetMap ways 430896949, 431003726 and 431003719 as the city tiles draw them, with the
// basin and Piazzetta fronts squared onto the frame's axes (they stray by up to 0.42 m), so the arcades, the lattice
// and the windows lie on the wall's face.
const basinWing = [[0, 0], [73.62, 0], [73.82, 20.24], [57.24, 20.2], [52.99, 26.65], [17.7, 26.74], [0, 11.8]]
const piazzettaWing = [[0, 11.8], [17.7, 26.74], [18.73, 77.45], [0, 77.47]]
const canalWing = [[57.24, 20.2], [75.26, 20.7], [78.44, 101.75], [53.86, 102.69], [52.99, 26.65]]
// The open arcade and loggia run along the basin and Piazzetta fronts in a strip 5.3 m deep.
const strip = 5.3
const basinBehind = [[strip, strip], [73.7, strip], [73.82, 20.24], [57.24, 20.2], [52.99, 26.65], [17.7, 26.74], [strip, 16.33]]
const piazzettaBehind = [[strip, 16.33], [17.7, 26.74], [18.73, 77.45], [strip, 77.46]]

// CTRN measures the eaves at 26.29 m on the Gothic wings and 25.95 m on the canal wing. CTRN's arcaded strips start
// at 6.25 m, the portico's soffit. The loggia and wall levels are proportioned to those heights.
const eaves = 26.29
const canalEaves = 25.95
const level = { spring: 4.1, soffit: 6.25, floor: 7.6, loggiaSpring: 10.35, upper: 13.5 }
const basinLength = 73.62
const piazzettaLength = 77.47

/** @param {LandmarkGeometry} g @param {number[][]} ring @param {number} base @param {number} top @param {string} tone */
function mass(g, ring, base, top, tone) {
  const shape = new Shape(ring.map(([x, y]) => new Vector2(x, y)))
  g.add(new ExtrudeGeometry(shape, { depth: top - base, bevelEnabled: false }).translate(0, 0, base), tone)
}

/**
 * A front in its own coordinates: u along the face, w into the building (the face is w = 0) and z up.
 * @param {LandmarkGeometry} g @param {boolean} alongY The Piazzetta front runs along y; the basin front along x.
 */
function front(g, alongY) {
  const at = (u, w) => alongY ? [w, u] : [u, w]
  return {
    g,
    box(u, w, z, du, dw, height, tone) {
      const [x, y] = at(u, w)
      if (alongY) g.box(x, y, z, dw, du, height, tone)
      else g.box(x, y, z, du, dw, height, tone)
    },
    profile(points, w, depth, tone) {
      if (alongY) g.profile(points, -w, depth, tone, tone, Math.PI / 2)
      else g.profile(points, w, depth, tone)
    },
    // A beam's width lies in the face and its thickness stands out of it.
    beam(a, b, width, thickness, tone) {
      g.beam([...at(a[0], a[1]), a[2]], [...at(b[0], b[1]), b[2]], alongY ? thickness : width, alongY ? width : thickness, tone)
    },
    round(u, w, z, bottom, top, height, tone, sides = 12) {
      const [x, y] = at(u, w)
      g.round(x, y, z, bottom, top, height, tone, sides)
    },
  }
}

/** A two-centred pointed arch from its left springing to its right springing. */
function pointed(centre, spring, half, rise, steps) {
  const radius = (half ** 2 + rise ** 2) / (2 * half)
  const points = []
  for (let i = 0; i <= steps; i++) {
    const offset = (i / steps * 2 - 1) * half
    const distance = radius - half + Math.abs(offset)
    points.push([centre + offset, spring + Math.sqrt(Math.max(0, radius ** 2 - distance ** 2))])
  }
  return points
}

/** Spandrels above a run of pointed arches, from `spring` to `top`, as one wall face per bay. */
function spandrels(f, length, bays, column, spring, rise, top, w, depth, steps) {
  const pitch = length / bays
  for (let bay = 0; bay < bays; bay++) {
    const centre = (bay + 0.5) * pitch
    const half = (pitch - column) / 2
    f.profile([[centre - pitch / 2, top], [centre - pitch / 2, spring], ...pointed(centre, spring, half, rise, steps),
      [centre + pitch / 2, spring], [centre + pitch / 2, top]], w, depth, 'trim')
  }
}

/** The ground arcade and the first-floor loggia of a Gothic front. */
function arcades(f, length, bays, overview, firstColumn = 0) {
  const steps = overview ? 4 : 10
  const pitch = length / bays
  // Portico: squat columns, capitals and pointed arches carrying a solid band to the loggia floor.
  for (let i = firstColumn; i <= bays; i++) {
    const u = i * pitch
    f.round(u, 0.5, 0, 0.55, 0.5, level.spring - 0.5, 'trim')
    f.box(u, 0.5, level.spring - 0.5, 1.3, 1.3, 0.5, 'trim')
  }
  spandrels(f, length, bays, 1.1, level.spring, 1.95, level.floor, 0.4, 0.8, steps)
  f.box(length / 2, (strip + 0.8) / 2, level.soffit, length, strip - 0.8, level.floor - level.soffit, 'trim')
  // Loggia: twice as many slender columns, a balustrade, pointed arches and the band of roundels above them.
  const loggia = bays * 2
  const fine = length / loggia
  for (let i = firstColumn; i <= loggia; i++) {
    const u = i * fine
    f.round(u, 0.35, level.floor, 0.24, 0.22, level.loggiaSpring - level.floor - 0.25, 'trim', 8)
    f.box(u, 0.35, level.loggiaSpring - 0.25, 0.6, 0.6, 0.25, 'trim')
  }
  f.box(length / 2, 0.35, level.floor, length, 0.22, 0.95, 'trim')
  spandrels(f, length, loggia, 0.45, level.loggiaSpring, 1.05, level.upper, 0.35, 0.5, steps)
  if (!overview) {
    // The quatrefoil roundels over the loggia columns read as dark openings in the tracery.
    for (let i = 1; i < loggia; i++) {
      const roundel = Array.from({ length: 10 }, (_, k) => {
        const angle = k * Math.PI / 5
        return [i * fine + 0.5 * Math.cos(angle), 12.4 + 0.5 * Math.sin(angle)]
      })
      f.profile(roundel, 0.05, 0.12, 'ink')
    }
  }
  f.box(length / 2, -0.05, level.upper - 0.2, length + 0.3, 0.5, 0.35, 'trim')
}

/** The white diamond lattice of the upper wall, laid over the pink face. */
function lattice(f, length, overview) {
  if (overview) return
  const bottom = level.upper + 0.15
  const top = eaves - 0.35
  const spacing = 1.8
  for (const slope of [1, -1]) {
    for (let start = -(top - bottom); start < length; start += spacing) {
      // A line u = start + slope (z - bottom) (or its mirror), clipped to the wall.
      let z0 = bottom
      let z1 = top
      const uAt = z => slope > 0 ? start + (z - bottom) : start + (top - bottom) - (z - bottom)
      const zAt = u => slope > 0 ? bottom + (u - start) : bottom + (start + (top - bottom) - u)
      if (uAt(z0) < 0) z0 = zAt(0)
      if (uAt(z0) > length) z0 = zAt(length)
      if (uAt(z1) > length) z1 = zAt(length)
      if (uAt(z1) < 0) z1 = zAt(0)
      if (z1 - z0 < 0.3) continue
      f.beam([uAt(z0), -0.03, z0], [uAt(z1), -0.03, z1], 0.14, 0.05, 'trim')
    }
  }
}

/** A tall pointed window with a white frame. */
function window(f, u, sill, width, height, steps) {
  const half = width / 2
  const spring = sill + height - half * 1.4
  const opening = [[u - half, sill], [u + half, sill], ...pointed(u, spring, half, half * 1.4, steps).reverse()]
  f.profile(opening, -0.1, 0.16, 'ink')
  const frame = [[u - half - 0.3, sill - 0.3], [u + half + 0.3, sill - 0.3],
    ...pointed(u, spring, half + 0.3, half * 1.4 + 0.45, steps).reverse()]
  f.profile(frame, -0.07, 0.1, 'trim')
  f.box(u, -0.3, sill - 0.35, width + 1, 0.6, 0.2, 'trim')
}

/** The traceried balcony window, raised above the loggia and crowned by a figure. */
function balcony(f, u, steps) {
  f.box(u, -0.6, level.upper + 0.9, 5.2, 1.4, 0.35, 'trim')
  f.box(u, -1.2, level.upper + 1.25, 5.2, 0.2, 1.0, 'trim')
  window(f, u, level.upper + 1.3, 2.6, 7.2, steps)
  for (const side of [-1, 1]) {
    f.box(u + side * 2.45, -0.45, level.upper, 0.55, 0.9, eaves + 1.8 - level.upper, 'trim')
    f.round(u + side * 2.45, -0.45, eaves + 1.8, 0.38, 0.02, 1.8, 'trim', 6)
  }
  f.profile([[u - 2.2, level.upper + 8.6], [u + 2.2, level.upper + 8.6], [u, eaves + 1.0]], -0.3, 0.4, 'trim')
  f.box(u, -0.3, eaves + 0.9, 0.7, 0.6, 1.9, 'trim')
}

/** White merlons along the eaves, as one comb so the overview keeps them. */
function cresting(f, length) {
  const base = eaves
  const points = [[0, base], [length, base]]
  const pitch = length / Math.round(length / 1.25)
  for (let u = length - pitch / 2; u > 0; u -= pitch) {
    points.push([u + 0.4, base + 0.3], [u + 0.4, base + 0.95], [u, base + 1.5], [u - 0.4, base + 0.95], [u - 0.4, base + 0.3])
  }
  f.profile(points, -0.05, 0.45, 'trim')
  f.box(length / 2, 0.1, base - 0.3, length + 0.4, 0.8, 0.3, 'trim')
}

/** The Gothic front on the basin or the Piazzetta. */
function gothicFront(f, length, bays, windows, overview, firstColumn) {
  const steps = overview ? 4 : 10
  arcades(f, length, bays, overview, firstColumn)
  lattice(f, length, overview)
  for (const [u, sill] of windows) window(f, u, sill, 2.4, 6.2, steps)
  balcony(f, length / 2, steps)
  cresting(f, length)
  for (const u of [0, length]) {
    f.box(u, 0.4, eaves, 1.0, 1.0, 2.4, 'trim')
    f.round(u, 0.4, eaves + 2.4, 0.6, 0.02, 2.4, 'trim', 6)
  }
}

/** The Renaissance front on the Rio di Palazzo: Istrian stone, a rusticated base and storeys of windows. */
function canalFront(g, overview) {
  const [x0, y0] = canalWing[1]
  const [x1, y1] = canalWing[2]
  const length = Math.hypot(x1 - x0, y1 - y0)
  const along = [(x1 - x0) / length, (y1 - y0) / length]
  const out = [along[1], -along[0]]
  const at = (u, w, z) => [x0 + along[0] * u + out[0] * w, y0 + along[1] * u + out[1] * w, z]
  g.beam(at(0, 0.2, 5.6), at(length, 0.2, 5.6), 0.5, 0.5, 'trim')
  for (const z of [10.4, 15.2, 20.0]) g.beam(at(0, 0.1, z), at(length, 0.1, z), 0.25, 0.3, 'trim')
  g.beam(at(0, 0.3, canalEaves - 0.3), at(length, 0.3, canalEaves - 0.3), 0.6, 0.7, 'trim')
  if (overview) return
  // The face runs within 2.3° of north, so the window panels are set square to the y axis.
  const count = Math.floor(length / 3.6)
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) * length / count
    const [x, y] = at(u, 0.05, 0)
    for (const sill of [6.6, 11.4, 16.2, 21.0]) g.box(x, y, sill, 0.12, 1.25, 2.5, 'ink')
  }
}

/** The Porta della Carta, between the Piazzetta wing and the Basilica, recessed behind the Piazzetta front. */
function portaDellaCarta(g, steps) {
  const f = front(g, true)
  // The gate's face stands 6.1 m behind the Piazzetta front, between y = 77.6 and 85.0.
  const w = 5.2
  const u = 81.3
  for (const side of [-1, 1]) {
    f.box(u + side * 3.1, w - 0.6, 0, 1.2, 1.2, 15.2, 'trim')
    f.round(u + side * 3.1, w - 0.6, 15.2, 0.75, 0.02, 3.2, 'trim', 6)
  }
  f.box(u, w + 1.15, 0, 5.0, 3.3, 14.0, 'trim')
  f.profile([[u - 1.7, 0], [u + 1.7, 0], ...pointed(u, 5.6, 1.7, 2.0, steps).reverse()], w - 0.55, 0.12, 'ink')
  f.profile([[u - 1.6, 8.6], [u + 1.6, 8.6], ...pointed(u, 11.6, 1.6, 1.9, steps).reverse()], w - 0.55, 0.12, 'ink')
  f.profile([[u - 2.6, 14.0], [u + 2.6, 14.0], [u, 17.6]], w - 0.2, 0.5, 'trim')
  f.box(u, w - 0.2, 17.5, 0.7, 0.6, 1.8, 'trim')
}

/** The Ponte dei Sospiri, an enclosed bridge from the canal wing to the New Prisons across the Rio di Palazzo. */
function bridgeOfSighs(g, steps, today) {
  // OpenFreeMap 1388032252 is centred at (80.44, 41.71) in this frame. The squared ends
  // reach into the two façades, which stand at x ≈ 76.1 and 85.4 m along the passage.
  const y = today ? 41.7 : 24.5
  const west = 75.5
  const east = 85.5
  const span = east - west
  const centre = (west + east) / 2
  const underside = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps)
    return [centre + Math.cos(angle) * span / 2, 5.4 + Math.sin(angle) * 1.6]
  })
  g.profile([[west, 11.2], [centre, 11.9], [east, 11.2], ...underside.reverse()], y, 4.2, 'trim')
  for (const side of [-1, 1]) {
    for (const x of [centre - 2.2, centre + 2.2]) g.box(x, y + side * 2.12, 8.3, 1.0, 0.06, 1.5, 'ink')
  }
  g.box(centre, y, 11.6, 1.4, 4.4, 0.8, 'trim')
}

/**
 * @param {number} year The edition's year.
 * @param {boolean} overview
 */
export function dogesPalace(year, overview = false) {
  const g = new LandmarkGeometry(overview)
  const steps = overview ? 4 : 10
  // Behind the open strip the walls rise to the loggia's ceiling; above it the wings stand on their full outlines.
  mass(g, basinBehind, 0, level.upper, 'trim')
  mass(g, piazzettaBehind, 0, level.upper, 'trim')
  mass(g, basinWing, level.upper, eaves, 'wall')
  mass(g, piazzettaWing, level.upper, eaves, 'wall')
  mass(g, canalWing, 0, canalEaves, 'trim')
  // Window positions and the two lower windows towards the canal follow the basin front's views. They are schematic.
  const basin = front(g, false)
  gothicFront(basin, basinLength, 17, [[6.6, 15.9], [15.4, 15.9], [27.2, 15.9], [46.4, 15.9], [58.4, 14.6], [67.2, 14.6]],
    overview, 0)
  const piazzetta = front(g, true)
  gothicFront(piazzetta, piazzettaLength, 18, [[7.2, 15.9], [16.6, 15.9], [28.4, 15.9], [49.0, 15.9], [60.8, 15.9],
    [70.2, 15.9]], overview, 1)
  // In 1500 the canal wing was a building site after the 1483 fire. Its finished mass stands in, without the front.
  if (year > 1510) canalFront(g, overview)
  portaDellaCarta(g, steps)
  if (year >= 1603) bridgeOfSighs(g, steps, year === 2026)
  return g.finish(year >= 1603 ? 'Doge’s Palace with the Ponte dei Sospiri' : 'Doge’s Palace')
}
