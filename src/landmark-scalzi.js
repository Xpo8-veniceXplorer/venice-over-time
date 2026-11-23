import { LandmarkGeometry } from './landmark-geometry.js'

export const scalziId = 'ponte-degli-scalzi'

/** @type {[number, number]} */
const stoneCenter = [12.322730, 45.441146]
/** @type {[number, number]} */
const ironCenter = [12.322565, 45.441077]

// OSM v14 locates Miozzi's axis. The 1934 photograph of both spans places
// Neville's bridge on the station side. The roughly 15 m offset is inferred.
/** @param {number} year */
export function scalziDefinition(year) {
  if (year < 1858) return undefined
  const iron = year < 1934
  return {
    id: scalziId,
    coordinate: iron ? ironCenter : stoneCenter,
    bearing: 59,
    build: iron ? ironScalzi : stoneScalzi,
  }
}

function ironScalzi(overview = false) {
  const g = new LandmarkGeometry(overview)
  const west = -23.5
  const east = 25.5
  const deck = 4.45
  const width = 4.2
  g.box((west + east) / 2, 0, 4, east - west, width, deck - 4, 'iron')
  for (const y of [-2.02, 2.02]) {
    g.beam([west, y, deck + 1.85], [east, y, deck + 1.85], 0.16, 0.16, 'iron')
    const panels = overview ? 8 : 28
    for (let i = 0; i < panels; i++) {
      const a = west + (east - west) * i / panels
      const b = west + (east - west) * (i + 1) / panels
      g.beam([a, y, deck], [b, y, deck + 1.85], 0.11, 0.1, 'iron')
      g.beam([a, y, deck + 1.85], [b, y, deck], 0.11, 0.1, 'iron')
    }
  }

  for (const x of [west, east]) {
    g.box(x, 0, -0.2, 2.4, width + 0.4, deck + 0.2)
    for (const y of [-1.95, 1.95]) {
      g.box(x, y, deck, 0.65, 0.65, 1.92)
      if (!overview) {
        g.round(x, y, deck + 1.92, 0.16, 0.28, 0.48, 'iron', 6)
        g.round(x, y, deck + 2.4, 0.31, 0.05, 0.24, 'iron', 6)
      }
    }

    // The photographs show open stair framing. The inward turn follows the
    // neighboring banks approximately, with inferred stair and pier dimensions.
    const steps = overview ? 4 : 18
    const run = 7.8
    const turn = Math.sign(x) * 2.5
    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1)
      const top = deck - progress * (deck - 0.3)
      g.box(x + turn * progress, -2.1 - run * (i + 0.5) / steps,
        top - 0.25, 3.8, run / steps, 0.25, 'iron')
    }
    const start = [x, -2, deck - 0.2]
    const end = [x + turn, -9.9, 0.2]
    for (const side of [-1, 1]) {
      const inset = side * 1.74
      g.beam([start[0] + inset, start[1], start[2]], [end[0] + inset, end[1], end[2]], 0.28, 0.28, 'iron')
      g.beam([start[0] + inset, start[1], start[2] + 1.15], [end[0] + inset, end[1], end[2] + 1.15], 0.12, 0.12, 'iron')
      if (!overview) for (const p of [0.2, 0.4, 0.6, 0.8, 0.98]) {
        const y = start[1] - p * run
        const z = start[2] + p * (end[2] - start[2])
        g.box(x + inset + p * turn, y, z, 0.12, 0.12, 1.12, 'iron')
      }
    }
  }
  return g.finish('Neville’s 1858 iron Ponte degli Scalzi')
}

// Distances from the center to the ends of each mapped flight, and the
// mapped riser counts, rounded from the OSM stair centerline.
const northFlights = [
  [4.3, 6.04, 4], [6.94, 8.47, 4], [9.31, 10.9, 4], [11.89, 13.57, 4],
  [14.38, 15.93, 4], [16.79, 18.39, 4], [19.33, 20.91, 4], [21.83, 23.73, 5],
]
const southFlights = [
  [7.38, 9.02, 4], [9.74, 11.26, 4], [12.17, 13.64, 4], [14.48, 15.91, 4],
  [16.79, 18.27, 4], [19.07, 20.65, 4], [21.48, 22.85, 4], [24.52, 25.68, 5],
  [26.37, 28, 7],
]

function stoneApproach(flights, end, crown, paving, overview) {
  const treads = [[0, crown]]
  const slope = [[0, crown]]
  const rise = (crown - paving) / flights.reduce((sum, [, , count]) => sum + count, 0)
  let z = crown
  for (const [top, bottom, count] of flights) {
    slope.push([top, z])
    if (!overview) {
      for (let step = 0; step < count; step++) {
        const x = top + (bottom - top) * (step + 0.5) / count
        treads.push([x, z], [x, z - rise])
        z -= rise
      }
    } else {
      z -= rise * count
    }
    slope.push([bottom, z])
  }
  if (end > slope.at(-1)[0]) slope.push([end, z])
  if (end > treads.at(-1)[0]) treads.push([end, z])
  return { deck: overview ? slope : treads, slope }
}

function stoneScalzi(overview = false) {
  const g = new LandmarkGeometry(overview)
  const crown = 7.05
  const width = 7.35
  const north = stoneApproach(northFlights, 27.95, crown, 0.62, overview)
  const south = stoneApproach(southFlights, 28, crown, 0.32, overview)
  const join = (a, b) => [...a.slice(1).reverse().map(([x, z]) => [-x, z]), ...b]
  const deck = join(north.deck, south.deck)
  const rail = join(north.slope, south.slope)

  // Palaoro, fig. 3.45c, gives a 40 m span. The circular soffit and
  // 6.2 m crown above the scene waterline are fitted visually.
  const half = 20
  const spring = -0.12
  const rise = 6.32
  const radius = (half ** 2 + rise ** 2) / (2 * rise)
  const segments = overview ? 16 : 40
  const arch = Array.from({ length: segments + 1 }, (_, i) => {
    const x = half * (2 * i / segments - 1)
    return [x + 0.6, spring + rise + Math.sqrt(radius ** 2 - x ** 2) - radius]
  })
  g.profile([[deck[0][0], -0.32], [arch[0][0], -0.32], ...arch,
    [arch.at(-1)[0], -0.32], [deck.at(-1)[0], -0.32], ...deck.toReversed()], -0.18, width)
  for (const y of [-3.72, 3.36]) {
    g.profile([...arch, ...arch.toReversed().map(([x, z]) => [x, z + 0.25])], y, 0.26, 'trim')
    for (const [low, high] of overview ? [[0, 0.98]] : [[0.04, 0.24], [0.86, 1.02]]) {
      g.profile([...rail.map(([x, z]) => [x, z + low]),
        ...rail.toReversed().map(([x, z]) => [x, z + high])], y, 0.32, 'trim')
    }
    if (!overview) {
      for (let i = 0; i < rail.length - 1; i++) {
        const [a, z] = rail[i]
        const [b, next] = rail[i + 1]
        const count = Math.max(1, Math.round((b - a) / 0.54))
        for (let j = 0; j < count; j++) {
          const t = (j + 0.5) / count
          const x = a + t * (b - a)
          const base = z + t * (next - z)
          g.round(x, y, base + 0.12, 0.15, 0.12, 0.32, 'trim', 6)
          g.round(x, y, base + 0.44, 0.12, 0.08, 0.45, 'trim', 6)
        }
      }
    }
  }

  // Each approach widens at the quay. Short lateral flights reproduce the
  // flared ends of the mapped outline and the return steps seen in photographs.
  for (const [x, paving] of [[-26.35, 0.62], [26.35, 0.32]]) {
    for (const side of [-1, 1]) {
      if (overview) {
        g.box(x, side * 5.04 - 0.18, -0.2, 3.45, 2.68, paving + 0.55)
      } else {
        for (let step = 0; step < 4; step++) {
          g.box(x - Math.sign(x) * step * 0.19, side * (4.05 + step * 0.66) - 0.18,
            -0.2, 3.45 - step * 0.32, 0.69, paving + 0.89 - step * 0.21)
        }
      }
    }
  }
  return g.finish('Miozzi’s 1934 stone Ponte degli Scalzi')
}
