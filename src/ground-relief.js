import {
  BackSide, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, KeepStencilOp, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, NotEqualStencilFunc, ReplaceStencilOp, ShapeUtils, Vector2,
} from 'three'
import { bridgeDeckZoom } from './city-ground.js'
import { cityBounds, insideBounds, insideModel } from './lagoon-coverage.js'
import { shadowStep } from './key-light.js'
import { todayBridgeForm } from './today-bridges.js'

// Shadows lie just above the map's ground fills.
const shadowLift = 0.03

/**
 * Triangles covering the ground shadow of a prism from `base` to `top` metres.
 * The shadow is the footprint swept along the sun's ground direction. A prism on the ground
 * hides its own footprint, so the sweep of each edge covers everything a viewer can see.
 * A raised prism, such as a belfry, also casts its underside.
 * @param {number[][][]} rings Outer ring and holes, each as [x, y] points in metres.
 * @param {number} top
 * @param {number[]} out Flat x, y, z positions, three per vertex.
 * @param {number} [base]
 */
export function prismShadow(rings, top, out, base = 0) {
  const [lowX, lowY] = shadowStep.map(step => step * base)
  const [highX, highY] = shadowStep.map(step => step * top)
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if (ax === bx && ay === by) continue
      out.push(ax + lowX, ay + lowY, shadowLift, bx + lowX, by + lowY, shadowLift, bx + highX, by + highY, shadowLift,
        ax + lowX, ay + lowY, shadowLift, bx + highX, by + highY, shadowLift, ax + highX, ay + highY, shadowLift)
    }
  }
  if (!(base > 0)) return
  const open = rings.map(ring => (ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]
    ? ring.slice(0, -1) : ring).map(([x, y]) => new Vector2(x + lowX, y + lowY)))
  const points = open.flat()
  for (const triangle of ShapeUtils.triangulateShape(open[0], open.slice(1))) {
    for (const index of triangle) out.push(points[index].x, points[index].y, shadowLift)
  }
}

/**
 * The parts of a shadow's triangles that lie on ground at `level`, cut into pieces at most `piece`
 * metres across. On the relief a shadow laid flat at its prism's height would float over lower
 * ground, such as the water beyond a quay.
 * @param {number[]} triangles Flat x, y, z positions in metres, three per vertex.
 * @param {(point: number[]) => number} ground The ground's height at an [x, y] point.
 * @param {number} level @param {number} [piece]
 * @returns {number[]}
 */
export function shadowOnGround(triangles, ground, level, piece = 1) {
  /** @type {number[]} */
  const kept = []
  const pending = []
  for (let i = 0; i < triangles.length; i += 9) pending.push(triangles.slice(i, i + 9))
  while (pending.length) {
    const triangle = pending.pop()
    const lengths = [0, 3, 6].map(a => Math.hypot(triangle[(a + 3) % 9] - triangle[a], triangle[(a + 4) % 9] - triangle[a + 1]))
    const longest = lengths.indexOf(Math.max(...lengths))
    if (lengths[longest] > piece) {
      // Halve the longest edge: each half keeps the triangle's winding.
      const [a, b] = [longest * 3, (longest * 3 + 3) % 9]
      const middle = [0, 1, 2].map(k => (triangle[a + k] + triangle[b + k]) / 2)
      const first = triangle.slice()
      const second = triangle.slice()
      first.splice(b, 3, ...middle)
      second.splice(a, 3, ...middle)
      pending.push(first, second)
    } else if ([0, 3, 6].every(a => Math.abs(ground([triangle[a], triangle[a + 1]]) - level) <= 0.25)) {
      kept.push(...triangle)
    }
  }
  return kept
}

/** Flattens a mesh onto the ground along the key light. */
export const planarShadow = new Matrix4().set(
  1, 0, shadowStep[0], 0,
  0, 1, shadowStep[1], 0,
  0, 0, 0, shadowLift,
  0, 0, 0, 1,
)

// Each pixel is darkened once, however many shadows overlap it. engraving.js clears the
// stencil before the scene draws.
export function shadowMaterial() {
  return new MeshBasicMaterial({
    color: '#1c2333', transparent: true, opacity: 0, depthWrite: false, side: DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: NotEqualStencilFunc,
    stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: ReplaceStencilOp,
  })
}
export const shadowOpacity = 0.36

/** Shadows fade in between these zooms, where a shadow grows past a few pixels. */
export function shadowFade(zoom) {
  const t = Math.min(1, Math.max(0, (zoom - 14.8) / 0.7))
  return t * t * (3 - 2 * t)
}

// A quay drops this far from the street to the water. The depth is illustrative: each
// edition's pavement level and mean water level along the quays remain unresolved (height D).
// It is deeper than a typical quay so the drop still reads at city zooms.
export const quayDepth = 2
// Down the face from the street: the Istrian stone kerb, the brick wall and the dark weed of the tide line.
export const quayBands = [
  { top: 0, bottom: 0.3, colour: '#e6dfd0' },
  { top: 0.3, bottom: 1.4, colour: '#8f6d5b' },
  { top: 1.4, bottom: quayDepth, colour: '#3b4836' },
]
const bandColours = quayBands.map(({ colour }) => new Color(colour).toArray())

/**
 * The faces of a quay wall below a shore line with the water on its right. Each face
 * looks out over the water, so the near bank's wall turns its back to the camera.
 * @param {number[][]} line [x, y] points in metres.
 * @param {number[]} positions
 * @param {number[]} colours
 */
export function quayWall(line, positions, colours) {
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    if (ax === bx && ay === by) continue
    for (const [band, { top, bottom }] of quayBands.entries()) {
      positions.push(ax, ay, -bottom, bx, by, -bottom, bx, by, -top, ax, ay, -bottom, bx, by, -top, ax, ay, -top)
      for (let vertex = 0; vertex < 6; vertex++) colours.push(...bandColours[band])
    }
  }
}

/**
 * The shade a quay casts on the water at its foot, where the sun stands behind the bank: the
 * street's edge swept along the key light down to the water.
 * @param {number[][][]} lines A tile's shore lines as [x, y] points in metres, each with the water on its right.
 * @param {number[]} positions
 */
export function quayShadow(lines, positions) {
  const [sx, sy] = shadowStep.map(step => step * quayDepth)
  const z = shadowLift - quayDepth
  const runs = lines.map(line => line.filter((point, i) => i === 0 || point[0] !== line[i - 1][0] || point[1] !== line[i - 1][1]))
    .filter(run => run.length > 1)
  // A closed run carries on into itself. An open run carries on into the one open run that starts
  // where it ends; where several meet, the corner stays unclipped.
  const key = (/** @type {number[]} */ [x, y]) => `${x},${y}`
  const closed = (/** @type {number[][]} */ run) => key(run[0]) === key(run.at(-1))
  /** @type {Map<string, number[] | null>} */
  const before = new Map()
  /** @type {Map<string, number[] | null>} */
  const after = new Map()
  for (const run of runs.filter(run => !closed(run))) {
    before.set(key(run.at(-1)), before.has(key(run.at(-1))) ? null : run.at(-2))
    after.set(key(run[0]), after.has(key(run[0])) ? null : run[1])
  }
  for (const run of runs) {
    // The run, between the points before and after it where it carries on.
    const points = closed(run) ? [run.at(-2), ...run, run[1]] : [before.get(key(run[0])), ...run, after.get(key(run.at(-1)))]
    /** How far a point lies out over the water from the bank that ends at points[i]. */
    const out = (/** @type {number} */ i) => {
      const [ax, ay] = points[i - 1]
      const [bx, by] = points[i]
      return (/** @type {number[]} */ [x, y]) => (x - ax) * (by - ay) + (y - ay) * (ax - bx)
    }
    /** Whether the shore turns towards the water at points[i]. */
    const turnsIn = (/** @type {number} */ i) => Boolean(points[i - 1] && points[i + 1]) && out(i)(points[i + 1]) > 0
    for (let i = 2; i < points.length - 1; i++) {
      const [ax, ay] = points[i - 1]
      const [bx, by] = points[i]
      // Skip a bank whose face turns towards the sun.
      if (out(i)([ax + sx, ay + sy]) <= 0) continue
      let piece = [[ax, ay], [bx, by], [bx + sx, by + sy], [ax + sx, ay + sy]]
      // Where the shore turns towards the water, the shade stops at the bank beyond the corner.
      if (turnsIn(i - 1)) piece = clipPolygon(piece, out(i - 1))
      if (turnsIn(i)) piece = clipPolygon(piece, out(i + 1))
      for (let k = 2; k < piece.length; k++) {
        positions.push(piece[0][0], piece[0][1], z, piece[k - 1][0], piece[k - 1][1], z, piece[k][0], piece[k][1], z)
      }
    }
  }
}

/**
 * Drop a quay wall from every shore line of the edition into the water, with its shade on the water.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachQuayWalls(map, scene, origin, scale) {
  const casters = [{ layer: 'city-water-depth', source: 'shore', sourceLayer: 'shore' }]
  // Below this zoom a wall is under a pixel tall.
  const active = (/** @type {number} */ zoom) => zoom >= 15.5
  /** @param {import('maplibre-gl').GeoJSONFeature[]} features @param {(line: number[][]) => void} draw */
  const eachShore = (features, draw) => {
    // The shoreline tiles fill the model's bounding box, including stretches of marsh
    // outside the individual islands. The flat context cannot hide a 3D quay there.
    for (const { geometry } of features) {
      const lines = geometry.type === 'LineString' ? [geometry.coordinates]
        : geometry.type === 'MultiLineString' ? geometry.coordinates : []
      for (const line of lines) {
        let start = 0
        for (let i = 0; i <= line.length; i++) {
          if (i < line.length && insideModel(line[i])) continue
          if (i - start >= 2) draw(start === 0 && i === line.length ? line : line.slice(start, i))
          start = i + 1
        }
      }
    }
  }
  const removeWalls = attachTiles(map, scene, origin, scale, {
    casters, active, material: new MeshLambertMaterial({ vertexColors: true }), colours: true,
    build(features, toLocal, positions, colours) {
      eachShore(features, line => quayWall(line.map(toLocal), positions, colours))
    },
  })
  // The flat street hides nothing below it, so the near banks' walls, which face away from the
  // camera, stand in for it in depth alone: across a narrow canal they hide the foot of the far wall.
  // They draw before the walls, so the depth is there when the far wall paints.
  const removeNearBanks = attachTiles(map, scene, origin, scale, {
    casters, active, material: new MeshBasicMaterial({ colorWrite: false, side: BackSide }), renderOrder: -1,
    build(features, toLocal, positions) {
      eachShore(features, line => quayWall(line.map(toLocal), positions, []))
    },
  })
  // Shadows have fully faded in by the zoom the walls appear at.
  const shade = Object.assign(shadowMaterial(), { opacity: shadowOpacity })
  // The shade meets a near bank's wall at its foot. Pushed back a little in depth, it stays hidden there.
  Object.assign(shade, { polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 })
  const removeShade = attachTiles(map, scene, origin, scale, {
    casters, active, material: shade, renderOrder: -10,
    build(features, toLocal, positions) {
      /** @type {number[][][]} */
      const lines = []
      eachShore(features, line => lines.push(line.map(toLocal)))
      quayShadow(lines, positions)
    },
  })
  return () => {
    removeShade()
    removeNearBanks()
    removeWalls()
  }
}

// The present-day bridges step up over the water from both quays. Their outlines come from the
// map. The rise, steps, landing and fascia are illustrative: straight flights of even steps up to a level
// landing at the crown, with trachyte treads and an Istrian stone edge and riser to each step.
const bridgeTread = 0.45
const fasciaDepth = 0.6
// At most this rise to a step, and at least this depth to a tread, in metres.
const [stepRise, stepDepth] = [0.15, 0.3]
// The Istrian stone edge along the front of each tread.
const nosing = 0.12
const [deckColour, stepColour, fasciaColour] = ['#bab3a7', '#ebe5d9', '#e4ded2'].map(colour => new Color(colour).toArray())
// Over the water a stone deck stands on an arch that springs from the quay walls just above the tide line.
// Its sides are brick between a stone string course under the treads and a stone ring round the arch.
// The arch's shape and the depths are illustrative.
const springing = -quayBands[1].bottom
const [course, archRing, crownDepth, deckDepth] = [0.2, 0.3, 0.45, 0.3]
// The arch is drawn in this many straight pieces between its springings.
const archSegments = 8
const [brickColour, soffitColour] = ['#8f6d5b', '#6e5446'].map(colour => new Color(colour).toArray())
// A parapet runs along each side of the flights and landing: a stone wall with a coping, or a rail on posts.
// Its top follows a line a metre above the deck. The sizes are illustrative.
const parapetHeight = 1
const [parapetDepth, railDepth, postWidth, postSpacing] = [0.25, 0.08, 0.12, 1.5]
// An iron bridge of the nineteenth century keeps the stone bridge's steps and arch, with its sides, arch and
// rails in the iron of the landmark models. The form is illustrative (research/notes/city/bridges-1729-1997.md).
const ironColour = new Color('#655a4a').toArray()

/** The height of a bridge's crown above its landings, from its length in metres. */
export const bridgeRise = (/** @type {number} */ length) => Math.min(2.4, Math.max(0.8, 0.15 * length))

// The timber bridges of 1500 rise without steps, on a planked deck with a thin fascia. The woodcut shows
// each one flat, gently ramped or arched; the rises are illustrative (research/notes/city/bridges-1500.md).
const [timberDeckColour, timberFasciaColour] = ['#9a7a58', '#6f5640'].map(colour => new Color(colour).toArray())
const timberFascia = 0.3
// Over the water a timber deck stands on pairs of posts, a few metres apart, set in from its sides. The spacing
// and sizes are illustrative.
const [bentSpacing, postSide, postInset] = [3, 0.25, 0.3]

/** The crown of a timber bridge above its landings, from the profile the woodcut shows and its length in metres. */
export function timberRise(/** @type {'flat' | 'ramped' | 'arched'} */ profile, /** @type {number} */ length) {
  return profile === 'flat' ? 0.25 : profile === 'ramped' ? Math.min(1, Math.max(0.4, 0.05 * length)) : bridgeRise(length)
}

/**
 * Keep the part of a polygon where `distance` is at least zero.
 * @param {number[][]} polygon @param {(point: number[]) => number} distance
 */
export function clipPolygon(polygon, distance) {
  const out = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]
    const b = polygon[(i + 1) % polygon.length]
    const da = distance(a)
    const db = distance(b)
    if (da >= 0) out.push(a)
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/**
 * The steps of a stone deck from 0 to `length` metres: a flight up from each end to a level landing at the
 * crown, `rise` metres up. A flight too short for steps that low and deep rises less. Each tread above a
 * lower neighbour has a stone edge on that side.
 * @param {number} length @param {number} rise
 * @returns {{from: number, to: number, z: number, colour: number[]}[]}
 */
function stoneSteps(length, rise) {
  const landing = Math.min(4, Math.max(1, 0.2 * length))
  const flight = (length - landing) / 2
  const risers = Math.max(2, Math.min(Math.ceil(rise / stepRise - 1e-9), Math.floor(flight / stepDepth) + 1))
  const [depth, step] = [flight / (risers - 1), Math.min(stepRise, rise / risers)]
  const up = Array.from({ length: risers - 1 }, (_, i) => ({ from: i * depth, to: (i + 1) * depth, z: (i + 1) * step }))
  const treads = [...up, { from: flight, to: length - flight, z: risers * step },
    ...up.map(({ from, to, z }) => ({ from: length - to, to: length - from, z })).reverse()]
  return treads.flatMap(({ from, to, z }, i) => {
    const [lowBefore, lowAfter] = [(treads[i - 1]?.z ?? 0) < z, (treads[i + 1]?.z ?? 0) < z]
    const [edgeFrom, edgeTo] = [lowBefore ? from + nosing : from, lowAfter ? to - nosing : to]
    return [
      ...(lowBefore ? [{ from, to: edgeFrom, z, colour: stepColour }] : []),
      { from: edgeFrom, to: edgeTo, z, colour: deckColour },
      ...(lowAfter ? [{ from: edgeTo, to, z, colour: stepColour }] : []),
    ]
  })
}

/**
 * A stepped deck over a bridge outline: flights of stone steps that rise to a level landing at the crown
 * along the footpath over it. Where its centre line crosses water, the deck stands on an arch between
 * the shores. Elsewhere a stone fascia below each edge opens the span over the water.
 * The tiles cut a bridge into overlapping parts. The parts share one frame, so their treads meet.
 * A bridge too short to step lies flat. With a timber profile the deck rises smoothly, without risers.
 * @param {number[][][]} parts The outline's parts in metres, each closed or open.
 * @param {number[]} positions
 * @param {number[]} colours
 * @param {'flat' | 'ramped' | 'arched'} [timber]
 * @param {{paths?: number[][][], shores?: number[][][], parapets?: string, iron?: boolean, stone?: boolean, treArchi?: boolean}} [options] `paths`: the map's footpaths
 *   over bridges, and `shores`: the shore lines, with the water on their right, both as lines in metres.
 *   `parapets`: `walls` or `rails` along the sides of a rising deck, and none otherwise.
 *   `iron`: a stepped deck with its sides, arch and parapets in iron. With a flat or ramped `timber` profile, an iron or `stone`
 *   bridge lies as a smooth deck instead: an iron one with iron sides on posts, a stone one a slab without posts.
 *   `treArchi`: two piers, a wider central opening and brick parapets with stone coping.
 * @returns {number} The length spanned.
 */
export function bridgeDeck(parts, positions, colours, timber, { paths = [], shores = [], parapets, iron = false, stone = false, treArchi = false } = {}) {
  const rings = parts.map(ring => ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1]
    ? ring.slice(0, -1) : ring).filter(ring => ring.length >= 3)
  const points = rings.flat()
  if (!points.length) return 0
  // The deck steps along the footpath over it. Without one, it steps along the outline's long axis, from its
  // second moments. Landings that run along the quays can make an outline longest along the canal.
  const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length
  const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length
  let xx = 0
  let xy = 0
  let yy = 0
  for (const [x, y] of points) {
    xx += (x - cx) ** 2
    xy += (x - cx) * (y - cy)
    yy += (y - cy) ** 2
  }
  // The footpath's direction is the length-weighted mean of its segments inside the outline, with each
  // angle doubled so that opposite directions agree.
  let [pc, ps] = [0, 0]
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [[ax, ay], [bx, by]] = [path[i - 1], path[i]]
      if (!rings.some(ring => inside([(ax + bx) / 2, (ay + by) / 2], ring))) continue
      const [length, doubled] = [Math.hypot(bx - ax, by - ay), 2 * Math.atan2(by - ay, bx - ax)]
      pc += length * Math.cos(doubled)
      ps += length * Math.sin(doubled)
    }
  }
  const angle = (pc || ps ? Math.atan2(ps, pc) : Math.atan2(2 * xy, xx - yy)) / 2
  const axis = [Math.cos(angle), Math.sin(angle)]
  const along = (/** @type {number[]} */ [x, y]) => (x - cx) * axis[0] + (y - cy) * axis[1]
  const spans = points.map(along)
  const start = Math.min(...spans)
  const length = Math.max(...spans) - start
  // The longest stepped footbridges in the map's extract span about 50 m. Longer outlines inside
  // the city model are the road and rail approaches and long walkways, which lie flat. A timber
  // bridge the woodcut draws keeps its deck at any length, like the 62 m Ponte San Pietro of 1500.
  const stepped = length >= 3 && (length <= 60 || Boolean(timber))
  const smooth = stepped && Boolean(timber)
  const rise = stepped ? smooth ? timberRise(timber, length) : bridgeRise(length) : 0
  // A smooth deck follows the same curve through every point along the axis, cut into even slices.
  const surface = (/** @type {number[]} */ point) => rise * Math.sin(Math.PI * Math.min(1, Math.max(0, (along(point) - start) / length)))
  // The stretches of a rising deck's centre line over the water, each from a shore whose water lies ahead to one behind.
  /** @type {number[][]} */
  const crossings = []
  for (const shore of stepped ? shores : []) {
    for (let i = 1; i < shore.length; i++) {
      const [[ax, ay], [bx, by]] = [shore[i - 1], shore[i]]
      const [dx, dy, qx, qy] = [bx - ax, by - ay, ax - cx, ay - cy]
      // Positive where the water lies ahead along the axis.
      const facing = axis[0] * dy - axis[1] * dx
      if (Math.abs(facing) < 1e-9) continue
      const [s, t] = [(qx * dy - qy * dx) / facing, (qx * axis[1] - qy * axis[0]) / facing]
      // A shore just past an end of the deck still bounds the water under it.
      if (t >= 0 && t <= 1 && s > start - 0.5 && s < start + length + 0.5) crossings.push([s, facing])
    }
  }
  /** @type {number[][]} */
  const water = []
  let bank
  for (const [s, facing] of crossings.sort(([a], [b]) => a - b)) {
    if (facing > 0) bank = s
    else if (bank !== undefined) {
      const [from, to] = [Math.max(start, bank), Math.min(start + length, s)]
      if (to - from >= 1) water.push([from, to])
      bank = undefined
    }
  }
  // The Ponte dei Tre Archi has a larger middle arch flanked by two smaller ones. The banks come
  // from the shore tiles. The span proportions and pier widths between them are illustrative.
  /** @type {number[][]} */
  const piers = []
  const openings = treArchi ? water.flatMap(([from, to]) => {
    const side = (to - from) * 0.22
    const pier = (to - from) * 0.07
    const left = from + side
    const right = to - side
    piers.push([left, left + pier], [right - pier, right])
    return [[from, left], [left + pier, right - pier], [right, to]]
  }) : water
  const cuts = openings.flatMap(([from, to]) => Array.from({ length: archSegments + 1 }, (_, k) => from + (to - from) * k / archSegments))
  const planks = Math.max(4, Math.round(length / bridgeTread))
  const slices = (smooth ? Array.from({ length: planks }, (_, i) => ({ from: length * i / planks, to: length * (i + 1) / planks, z: 0, colour: stone ? deckColour : timberDeckColour }))
    : stepped ? stoneSteps(length, rise) : [{ from: 0, to: length, z: flatDeck, colour: deckColour }])
    .map(slice => ({ ...slice, from: start + slice.from, to: start + slice.to }))
    // Each slice ends at a shore, so its sides stand either on the street or over the water. Over the water
    // the slices are cut often enough to follow the arch, however long the treads above it.
    .flatMap(slice => {
      const ends = [slice.from, ...cuts.filter(cut => cut > slice.from + 1e-6 && cut < slice.to - 1e-6), slice.to]
      return ends.slice(1).map((to, i) => ({ ...slice, from: ends[i], to }))
    })
  // A line through the feet of the risers runs under every tread. The arch keeps below it.
  const feet = [[start, 0], ...slices.flatMap((slice, i) => slices[i + 1] && slices[i + 1].z !== slice.z
    ? [[slice.to, Math.min(slice.z, slices[i + 1].z)]] : []), [start + length, 0]]
  const under = (/** @type {number} */ s) => {
    const i = feet.findIndex(([at]) => at >= s)
    // Both ends stand on the street, also where rounding puts a point just past one.
    if (i < 1) return 0
    const [[s0, z0], [s1, z1]] = [feet[i - 1], feet[i]]
    return z0 + (z1 - z0) * (s - s0) / (s1 - s0)
  }
  // A stone deck stands on arches and a timber one on posts.
  const arches = smooth ? [] : openings.map(([from, to]) => ({ from, to, crown: under((from + to) / 2) - crownDepth }))
  /** The underside of an arch, half an ellipse from its springing on each shore. */
  const intrados = (arch, /** @type {number} */ s) => Math.min(under(s) - deckDepth,
    springing + (arch.crown - springing) * Math.sqrt(Math.max(0, 1 - (2 * (s - arch.from) / (arch.to - arch.from) - 1) ** 2)))
  const quad = (a, b, za, zb, colour) => {
    positions.push(a[0], a[1], za, b[0], b[1], za, b[0], b[1], zb, a[0], a[1], za, b[0], b[1], zb, a[0], a[1], zb)
    for (let vertex = 0; vertex < 6; vertex++) colours.push(...colour)
  }
  /** A wall below the edge from a to b, from a0 to a1 metres at a and from b0 to b1 at b. */
  const wall = (a, b, a0, a1, b0, b1, colour) => {
    if (a1 - a0 < 1e-6 && b1 - b0 < 1e-6) return
    positions.push(a[0], a[1], a0, b[0], b[1], b0, b[0], b[1], b1, a[0], a[1], a0, b[0], b[1], b1, a[0], a[1], a1)
    for (let vertex = 0; vertex < 6; vertex++) colours.push(...colour)
  }
  slices.forEach((slice, i) => {
    for (const ring of rings) treadPiece(ring, slice, slices[i + 1])
  })
  for (const [from, to] of smooth && !stone ? water : []) {
    const bents = Math.max(1, Math.ceil((to - from) / bentSpacing))
    for (let bent = 0; bent < bents; bent++) posts(from + (to - from) * (bent + 0.5) / bents)
  }
  return length

  /** A pair of posts from the water up to the planking, across the deck at s metres along it. */
  function posts(s) {
    const across = (/** @type {number[]} */ [x, y]) => (y - cy) * axis[0] - (x - cx) * axis[1]
    const cut = rings.flatMap(ring => clipPolygon(clipPolygon(ring, point => along(point) - s + 0.01), point => s + 0.01 - along(point)))
    if (!cut.length) return
    const sides = [Math.min(...cut.map(across)) + postInset, Math.max(...cut.map(across)) - postInset]
    if (sides[1] - sides[0] < postSide) return
    const at = (/** @type {number} */ u, /** @type {number} */ v) => [cx + u * axis[0] - v * axis[1], cy + u * axis[1] + v * axis[0]]
    const half = postSide / 2
    for (const v of sides) {
      const corners = [at(s - half, v - half), at(s + half, v - half), at(s + half, v + half), at(s - half, v + half)]
      const top = Math.min(...corners.map(surface))
      corners.forEach((corner, i) => wall(corner, corners[(i + 1) % 4], -quayDepth, top, -quayDepth, top, iron ? ironColour : timberFasciaColour))
    }
  }

  function treadPiece(ring, { from, to, z, colour }, next) {
    const piece = clipPolygon(clipPolygon(ring, point => along(point) - from), point => to - along(point))
    if (piece.length < 3) return
    if (smooth) return plankPiece(ring, piece, from, to)
    const triangles = ShapeUtils.triangulateShape(piece.map(([x, y]) => new Vector2(x, y)), [])
    for (const [a, b, c] of triangles) {
      for (const index of [a, b, c]) positions.push(piece[index][0], piece[index][1], z)
      for (let vertex = 0; vertex < 3; vertex++) colours.push(...colour)
    }
    if (!stepped) return
    const arch = arches.find(({ from: bank, to: other }) => bank < (from + to) / 2 && (from + to) / 2 < other)
    const pier = piers.find(([left, right]) => left < (from + to) / 2 && (from + to) / 2 < right)
    // The underside of the arch below the tread.
    for (const [a, b, c] of arch ? triangles : []) {
      for (const index of [a, b, c]) positions.push(piece[index][0], piece[index][1], intrados(arch, along(piece[index])))
      for (let vertex = 0; vertex < 3; vertex++) colours.push(...(iron ? ironColour : soffitColour))
    }
    for (let i = 0; i < piece.length; i++) {
      const a = piece[i]
      const b = piece[(i + 1) % piece.length]
      const on = (/** @type {number} */ cut) => Math.abs(along(a) - cut) < 1e-6 && Math.abs(along(b) - cut) < 1e-6
      // Close each pier across the width of the deck below the springing of the adjoining arch.
      if (pier && pier.some(on)) quad(a, b, -quayDepth, springing, brickColour)
      if (!on(from) && !on(to)) {
        if (!continues(ring, a, b)) {
          side(a, b, z, arch, pier)
          parapet(ring, a, b, z, z, from, to)
        }
      // The riser to the next tread stands on the shared cut, and the first and last rise from the street.
      } else if (on(to) && (next?.z ?? 0) !== z) quad(a, b, z, next?.z ?? 0, stepColour)
      else if (on(from) && from === start) quad(a, b, 0, z, stepColour)
    }
  }

  /**
   * The side of a tread below an outer edge. Without a shore it is a fascia. Otherwise it is brick under a
   * stone string course, down to the street, or over the water down to the arch and its stone ring.
   */
  function side(a, b, z, arch, pier) {
    if (!arches.length) return quad(a, b, z, Math.max(0, z - fasciaDepth), iron ? ironColour : fasciaColour)
    const [atA, atB] = [a, b].map(point => {
      const bottom = arch ? intrados(arch, along(point)) : pier ? -quayDepth : 0
      const top = Math.max(bottom, z - course)
      return [bottom, arch ? Math.min(top, bottom + archRing) : bottom, top, z]
    })
    for (const [band, colour] of (iron ? [ironColour, ironColour, ironColour] : [fasciaColour, brickColour, fasciaColour]).entries()) {
      wall(a, b, atA[band], atA[band + 1], atB[band], atB[band + 1], colour)
    }
  }

  /** A slice of a smooth timber deck: the planking on the curve and a fascia below each outer edge. */
  function plankPiece(ring, piece, from, to) {
    for (const [a, b, c] of ShapeUtils.triangulateShape(piece.map(([x, y]) => new Vector2(x, y)), [])) {
      for (const index of [a, b, c]) positions.push(piece[index][0], piece[index][1], surface(piece[index]))
      for (let vertex = 0; vertex < 3; vertex++) colours.push(...(stone ? deckColour : timberDeckColour))
    }
    for (let i = 0; i < piece.length; i++) {
      const a = piece[i]
      const b = piece[(i + 1) % piece.length]
      if ([from, to].some(cut => Math.abs(along(a) - cut) < 1e-6 && Math.abs(along(b) - cut) < 1e-6) || continues(ring, a, b)) continue
      const [ta, tb] = [surface(a), surface(b)]
      const [ba, bb] = [Math.max(0, ta - timberFascia), Math.max(0, tb - timberFascia)]
      positions.push(a[0], a[1], ba, b[0], b[1], bb, b[0], b[1], tb, a[0], a[1], ba, b[0], b[1], tb, a[0], a[1], ta)
      for (let vertex = 0; vertex < 6; vertex++) colours.push(...(iron ? ironColour : stone ? fasciaColour : timberFasciaColour))
      parapet(ring, a, b, ta, tb, from, to)
    }
  }

  /**
   * A parapet on an outer edge of the deck, at za and zb metres at its ends, in the slice from `from` to `to`.
   * It runs along the sides, within 45° of the axis, and leaves the ends open.
   */
  function parapet(ring, a, b, za, zb, from, to) {
    const span = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (!stepped || !span || !['walls', 'rails'].includes(parapets) || Math.abs(along(b) - along(a)) < span * Math.SQRT1_2) return
    const [ta, tb] = [a, b].map(point => (smooth ? surface(point) : under(along(point))) + parapetHeight)
    const colour = treArchi ? brickColour : iron ? ironColour : smooth && !stone ? timberFasciaColour : fasciaColour
    if (parapets === 'rails') {
      wall(a, b, ta - railDepth, ta, tb - railDepth, tb, colour)
      // A post at every multiple of the spacing along the axis, so the parts of the deck share them.
      // Each post stands whole on the edge that holds its centre, and none stands past an end of the deck. An end
      // on a cut takes the cut's own value, so a post on the cut stands on exactly one of the slices that share it.
      const [sa, sb] = [a, b].map(point => [from, to].find(cut => Math.abs(along(point) - cut) < 1e-6) ?? along(point))
      const point = (/** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const [first, last] = [Math.max(Math.min(sa, sb), start + postWidth), Math.min(Math.max(sa, sb), start + length - postWidth)]
      for (let m = Math.ceil(first / postSpacing); m * postSpacing < last; m++) {
        const t = (m * postSpacing - sa) / (sb - sa)
        const [base, top] = [za + (zb - za) * t, ta + (tb - ta) * t]
        const half = postWidth / 2 / span
        wall(point(t - half), point(t + half), base, top, base, top, colour)
      }
      return
    }
    // A wall with its inner face a parapet's depth inside the edge, and a coping across its top.
    const normal = [(a[1] - b[1]) / span * parapetDepth, (b[0] - a[0]) / span * parapetDepth]
    const inward = inside([(a[0] + b[0] + normal[0] * 0.2) / 2, (a[1] + b[1] + normal[1] * 0.2) / 2], ring) ? 1 : -1
    const [ia, ib] = [a, b].map(([x, y]) => [x + inward * normal[0], y + inward * normal[1]])
    const cap = treArchi ? 0.12 : 0
    wall(a, b, za, ta - cap, zb, tb - cap, colour)
    wall(ia, ib, za, ta - cap, zb, tb - cap, colour)
    if (cap) {
      wall(a, b, ta - cap, ta, tb - cap, tb, stepColour)
      wall(ia, ib, ta - cap, ta, tb - cap, tb, stepColour)
    }
    positions.push(a[0], a[1], ta, b[0], b[1], tb, ib[0], ib[1], tb, a[0], a[1], ta, ib[0], ib[1], tb, ia[0], ia[1], ta)
    for (let vertex = 0; vertex < 6; vertex++) colours.push(...stepColour)
  }

  /** Whether another part of the bridge carries on past this edge of a part, where a tile cut it. */
  function continues(ring, a, b) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (rings.length < 2 || !length) return false
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    const step = [(a[1] - b[1]) / length * 0.05, (b[0] - a[0]) / length * 0.05]
    const outside = [[mid[0] + step[0], mid[1] + step[1]], [mid[0] - step[0], mid[1] - step[1]]]
      .find(point => !inside(point, ring))
    return Boolean(outside) && rings.some(other => other !== ring && inside(outside, other))
  }
}
// A bridge too short to step lies just above the street and the water.
const flatDeck = 0.03

/** @param {number[]} point @param {number[][]} ring */
function inside([x, y], ring) {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result
  }
  return result
}

/**
 * Build the present-day bridges as stepped decks, except the crossings drawn as landmarks. With `forms`,
 * build an edition's bridges instead: stone and iron ones stepped and the rest as smooth timber decks.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {number[][]} landmarks The anchors of the bridges modeled as landmarks.
 * @param {Map<unknown, import('./bridges-1500.js').BridgeForm | import('./bridges-period.js').PeriodBridgeForm>} [forms]
 *   The edition's bridges by basemap feature id, or by bridge id for a period outline.
 * @param {{layer?: string, outlines?: string}} [layers] The fill layer that draws the edition's basemap bridges
 *   (the 1500 layer by default with `forms`), and the one that draws its period outlines from the `period-bridges` source.
 */
export function attachBridgeDecks(map, scene, origin, scale, landmarks, forms,
  { layer = forms ? 'city-1500-bridges' : 'city-present-bridges', outlines } = {}) {
  const shadow = shadowMaterial()
  const [west, south, east, north] = cityBounds
  return attachTiles(map, scene, origin, scale, {
    // The bridges rebuild when the shores their arches spring from load.
    casters: [{ layer, source: 'venice', sourceLayer: 'transportation' },
      ...(outlines ? [{ layer: outlines, source: 'period-bridges' }] : []),
      { layer: 'city-water-depth', source: 'shore', sourceLayer: 'shore' }],
    material: new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
    colours: true,
    shadow,
    // A bridge can cross tiles, so all the parts in view build together.
    whole: true,
    active(zoom) {
      shadow.opacity = shadowOpacity * shadowFade(zoom)
      return zoom >= bridgeDeckZoom
    },
    build(features, toLocal, positions, colours) {
      /** @type {Map<unknown, number[][][]>} */
      const bridges = new Map()
      for (const { id, geometry, properties } of features) {
        if (properties.class !== 'bridge' || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue
        // A period outline is keyed by its bridge's id.
        const key = properties.bridge ?? id ?? Symbol('bridge')
        if (!bridges.has(key)) bridges.set(key, [])
        for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
          bridges.get(key).push(polygon[0])
        }
      }
      /** The lines among features, in metres, each with its bounds. */
      const lines = (/** @type {import('maplibre-gl').GeoJSONFeature[]} */ found) => found
        .flatMap(({ geometry }) => geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [])
        .map(line => {
          const local = line.map(toLocal)
          const [xs, ys] = [local.map(([x]) => x), local.map(([, y]) => y)]
          return { local, bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
        })
      // The footpaths over the bridges, from the same tiles, and the shores they cross.
      const paths = lines(map.querySourceFeatures('venice', { sourceLayer: 'transportation', filter: ['==', ['get', 'brunnel'], 'bridge'] })
        .filter(({ properties }) => properties.brunnel === 'bridge'))
      const shores = lines(map.querySourceFeatures('shore', { sourceLayer: 'shore' }))
      const near = 12
      const anchors = landmarks.map(toLocal)
      for (const [key, parts] of bridges) {
        const form = forms?.get(key)
        if (forms && !form) continue
        // Outside the model the lagoon context masks the map's bridges. A bridge that reaches the city rectangle is cut
        // at its edge, and an island bridge stands whole inside its island area.
        const city = parts.some(ring => ring.some(point => insideBounds(point, cityBounds)))
        if (!city && !parts.some(ring => ring.some(point => insideModel(point)))) continue
        const clipped = city ? parts.map(ring => [
          ([lng]) => lng - west, ([lng]) => east - lng, ([, lat]) => lat - south, ([, lat]) => north - lat,
        ].reduce(clipPolygon, ring)).filter(ring => ring.length >= 3) : parts
        if (!clipped.length) continue
        const local = clipped.map(ring => ring.map(toLocal))
        const xs = local.flat().map(([x]) => x)
        const ys = local.flat().map(([, y]) => y)
        if (anchors.some(([x, y]) => x > Math.min(...xs) - near && x < Math.max(...xs) + near &&
          y > Math.min(...ys) - near && y < Math.max(...ys) + near)) continue
        const [minX, minY, maxX, maxY] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
        // With half a metre to spare, for a shore just past an end of the deck.
        const nearby = (/** @type {{local: number[][], bounds: number[]}[]} */ found) => found
          .filter(({ bounds: [w, s, e, n] }) => w <= maxX + 0.5 && e >= minX - 0.5 && s <= maxY + 0.5 && n >= minY - 0.5)
          .map(({ local }) => local)
        // A stone or iron bridge recorded flat or ramped lies as a smooth deck at that profile, like a timber one.
        bridgeDeck(local, positions, colours, form && ((form.material !== 'stone' && form.material !== 'iron') || form.profile !== 'arched') ? form.profile : undefined,
          { paths: nearby(paths), shores: nearby(shores), ...(form ? { parapets: form.parapets, iron: form.material === 'iron',
            stone: form.material === 'stone' } : todayBridgeForm(key)) })
      }
    },
  })
}

/**
 * An extrusion or line layer whose source features become ground meshes.
 * @typedef {{layer: string, source: string, sourceLayer?: string}} Caster
 */

/**
 * Draw the ground shadows of the map's own extrusions in the Three scene, tile by tile.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {Caster[]} casters
 * @param {(ring: number[][]) => number} [ground] The height of the ground under an outer ring, where
 *   the extrusions stand on relief. Each shadow falls on that ground.
 * @param {(lngLat: number[]) => number} [groundAt] The relief's height at a point. Each shadow keeps
 *   only the ground at its prism's height (shadowOnGround).
 */
export function attachGroundShadows(map, scene, origin, scale, casters, ground, groundAt) {
  const material = shadowMaterial()
  const fromLocal = (/** @type {number[]} */ [x, y]) => [(origin.x + x * scale) * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * (origin.y - y * scale)))) * 180 / Math.PI]
  return attachTiles(map, scene, origin, scale, {
    casters, material, renderOrder: -10,
    active(zoom) {
      material.opacity = shadowOpacity * shadowFade(zoom)
      return material.opacity > 0
    },
    build(features, toLocal, positions) {
      for (const { geometry, properties } of features) {
        const top = Number(properties.height)
        const base = Number(properties.base) || 0
        if (!(top > base) || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue
        for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
          /** @type {number[]} */
          const shadow = []
          prismShadow(polygon.map(ring => ring.map(toLocal)), top, shadow, base)
          const lift = ground?.(polygon[0]) ?? 0
          const kept = groundAt ? shadowOnGround(shadow, point => groundAt(fromLocal(point)), lift) : shadow
          for (let i = 0; i < kept.length; i++) positions.push(i % 3 === 2 ? kept[i] + lift : kept[i])
        }
      }
    },
  })
}

/**
 * Keep one mesh per loaded source tile, built from the features a layer draws. With `whole`, one
 * mesh is built from every feature in view and rebuilt when the tiles change.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{casters: Caster[], material: import('three').Material, renderOrder?: number, colours?: boolean,
 *   shadow?: import('three').Material, whole?: boolean,
 *   active: (zoom: number) => boolean,
 *   build: (features: import('maplibre-gl').GeoJSONFeature[], toLocal: (point: number[]) => number[], positions: number[], colours: number[]) => void}} options
 */
export function attachTiles(map, scene, origin, scale, { casters, material, renderOrder = 0, colours = false, shadow, whole = false, active, build }) {
  /** @type {Map<string, Mesh[]>} */
  const tiles = new Map()
  const toLocal = localFrame(origin, scale)
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let frame = 0
  let shown = false

  function remove(key) {
    for (const mesh of tiles.get(key) ?? []) {
      scene.remove(mesh)
      mesh.geometry.dispose()
    }
    tiles.delete(key)
  }

  function add(key, positions, vertexColours) {
    if (!positions.length) return
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    if (colours) {
      geometry.setAttribute('color', new Float32BufferAttribute(vertexColours, 3))
      geometry.computeVertexNormals()
    }
    const mesh = new Mesh(geometry, material)
    mesh.renderOrder = renderOrder
    const meshes = [mesh]
    if (shadow) {
      // The same geometry, flattened onto the ground along the key light. What lies below the street,
      // such as an arch over the water, flattens where it stands instead of throwing a shadow towards the sun.
      const above = new BufferGeometry()
      above.setAttribute('position', new Float32BufferAttribute(positions.map((value, i) => i % 3 === 2 ? Math.max(0, value) : value), 3))
      const flat = new Mesh(above, shadow)
      flat.matrixAutoUpdate = false
      flat.matrix.copy(planarShadow)
      flat.renderOrder = -10
      meshes.push(flat)
    }
    for (const part of meshes) {
      part.raycast = () => {}
      scene.add(part)
    }
    tiles.set(key, meshes)
  }

  function update() {
    frame = 0
    const zoom = map.getZoom()
    shown = active(zoom)
    for (const meshes of tiles.values()) for (const mesh of meshes) mesh.visible = shown
    if (!shown) return
    /** @type {Map<string, import('maplibre-gl').GeoJSONFeature[]>} */
    const inView = new Map()
    for (const { layer, source, sourceLayer } of casters) {
      const style = map.getLayer(layer)
      // A layer drawn only over part of the zoom range casts only there.
      if (!style || !map.getSource(source) || zoom < (style.minzoom ?? 0) || zoom >= (style.maxzoom ?? Infinity)) continue
      const filter = map.getFilter(layer)
      for (const feature of map.querySourceFeatures(source, { ...(sourceLayer ? { sourceLayer } : {}), ...(filter ? { filter } : {}) })) {
        // MapLibre names the canonical tile of each source feature.
        const { tile } = /** @type {{tile?: {z: number, x: number, y: number}}} */ (/** @type {unknown} */ (feature))
        const key = `${layer}/${tile?.z}/${tile?.x}/${tile?.y}`
        if (!inView.has(key)) inView.set(key, [])
        inView.get(key).push(feature)
      }
    }
    if (whole) {
      const key = [...inView.keys()].sort().join(' ')
      if (!tiles.has(key)) {
        for (const old of [...tiles.keys()]) remove(old)
        const positions = []
        const vertexColours = []
        build([...inView.values()].flat(), toLocal, positions, vertexColours)
        add(key, positions, vertexColours)
        // An empty view still records its tiles, so it is not rebuilt.
        if (!tiles.has(key)) tiles.set(key, [])
      }
    } else {
      for (const [key, features] of inView) {
        if (tiles.has(key)) continue
        const positions = []
        const vertexColours = []
        build(features, toLocal, positions, vertexColours)
        add(key, positions, vertexColours)
        if (!tiles.has(key)) tiles.set(key, [])
      }
      for (const key of [...tiles.keys()]) if (!inView.has(key)) remove(key)
    }
    map.triggerRepaint()
  }

  function schedule() {
    if (!frame) frame = setTimeout(update)
  }

  /** The casters whose layers draw at this zoom. */
  const drawn = (/** @type {number} */ zoom) => casters.map(({ layer }) => {
    const style = map.getLayer(layer)
    return Boolean(style) && zoom >= (style.minzoom ?? 0) && zoom < (style.maxzoom ?? Infinity)
  }).join()
  let tiers = ''

  function onZoom() {
    const wasShown = shown
    const zoom = map.getZoom()
    shown = active(zoom)
    // A tier such as the detailed belfry swaps in at its layer's zoom, so its shadow follows at once.
    const next = drawn(zoom)
    if (shown !== wasShown || next !== tiers) schedule()
    tiers = next
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (!casters.some(({ source }) => source === event.sourceId)) return
    // A GeoJSON source replaced its data, so its cached tiles are stale.
    if (event.sourceDataType === 'content') {
      for (const key of [...tiles.keys()]) {
        if (whole || casters.some(({ layer, source }) => source === event.sourceId && key.startsWith(layer + '/'))) remove(key)
      }
    }
    schedule()
  }

  map.on('moveend', schedule)
  map.on('zoom', onZoom)
  map.on('sourcedata', sourceData)
  schedule()
  return () => {
    clearTimeout(frame)
    map.off('moveend', schedule)
    map.off('zoom', onZoom)
    map.off('sourcedata', sourceData)
    for (const key of [...tiles.keys()]) remove(key)
    material.dispose()
    shadow?.dispose()
  }
}

/**
 * Longitude and latitude to the scene's local metres.
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function localFrame(origin, scale) {
  return ([lng, lat]) => {
    const x = (180 + lng) / 360
    const y = (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360
    return [(x - origin.x) / scale, (origin.y - y) / scale]
  }
}
