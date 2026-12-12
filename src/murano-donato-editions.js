// Santi Maria e Donato and its bell tower from 1500 to Today, the detailed site of the Murano island area
// (docs/islands-3d-plan.md, research/notes/city/islands-murano.md). The c. 1200 and c. 1346 apse model stays in
// early-donato.js; these editions reuse its measured apse and add the church Forcellini surveyed in 1862 and Rahtgens
// after the restoration of 1858–1873, with the annexes each survey records.
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { donatoApse, donatoFinishes } from './early-donato.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { donatoAnchor, donatoBearing } from './murano-donato.js'
import { muranoCampanileId, muranoDonatoId, muranoDonatoStates, muranoLighthouseEras, muranoLighthouseId } from './murano-evidence.js'

export { muranoCampanileId, muranoDonatoId, muranoDonatoStates, muranoLighthouseId }
/** @type {[number, number]} */
export const campanileCoordinate = [12.3569369, 45.4572362]
// The edges of the surveyed tower outline run 19.1° south of east, turned against the church (Rahtgens 1903, p. 92).
export const campanileBearing = 19.14
export const campanileHeight = 45
/** @type {[number, number]} */
export const lighthouseCoordinate = [12.3545967, 45.4527992]
export const lighthouseHeight = 35

const brick = 'donato-brick'
const recess = 'donato-recess'
const marble = 'donato-marble'
const roof = 'donato-roof'
const ink = 'donato-ink'
const annex = 'donato-annex'
const finishes = { ...donatoFinishes, 'donato-recess': '#8b7152', 'donato-ink': '#3d342b', 'donato-annex': '#b19b7e' }

// Levels in metres above the ground, read at 1:250 on Rahtgens' west elevation (fig. 4) and on Forcellini's of 1862
// (fig. 4a), which agree: aisle eaves, clerestory wall head where the aisle roofs meet it, nave eaves and gable apex.
const aisleEaves = 7.1
const aisleRidge = 10
const naveEaves = 14.3
const naveApex = 17.1
const transeptEaves = 14.2
const transeptApex = 17
// Plan in the frame of the c. 1346 model: x across the church, positive to the south; y along it, the apse plinth at 0.
// The width is the 2010 survey outline's and fig. 4's 24.1 m; the transept spans y −17.8 to −8.9 as on fig. 3a.
const half = 12.05
const naveHalf = 6.1
const west = -37.6
/** @type {[number, number]} */
const transept = [-17.8, -8.9]

function hip(model, x, y, z, width, depth, rise, tone) {
  // A hipped roof on a rectangle, its short ridge along y.
  const r = Math.max(0, (depth - width) / 2)
  /** @param {number} px @param {number} py */
  const at = (px, py) => [px, py, z]
  const [a, b, c, d] = [at(x - width / 2, y - depth / 2), at(x + width / 2, y - depth / 2), at(x + width / 2, y + depth / 2), at(x - width / 2, y + depth / 2)]
  const top = [[x, y - r, z + rise], [x, y + r, z + rise]]
  const triangles = [
    [a, b, top[0]], [b, c, top[1]], [b, top[1], top[0]],
    [c, d, top[1]], [d, a, top[0]], [d, top[0], top[1]],
  ].flat(2)
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(triangles, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(triangles.length / 3 * 2), 2))
  geometry.computeVertexNormals()
  model.add(geometry, tone)
}

/** A dark arched opening on a wall facing ±x, spanning along y. */
function sideOpening(model, wallX, y, base, width, height, outward) {
  const r = width / 2
  const spring = base + height - r
  const points = [[y - r, base], [y + r, base]]
  for (let i = 0; i <= 8; i++) points.push([y + r * Math.cos(Math.PI * i / 8), spring + r * Math.sin(Math.PI * i / 8)])
  model.profile(points, -(wallX + outward * 0.06), 0.14, ink, ink, Math.PI / 2)
}

function church(state, year, overview) {
  const g = new LandmarkGeometry(overview)
  /** @type {[number, number][]} */
  const parts = [[west, transept[0]], [transept[1], 0]]
  const nave = parts[0]
  /** @param {[number, number]} range */
  const span = ([a, b]) => [(a + b) / 2, b - a]
  g.box(0, (west + 0) / 2, 0, half * 2, -west, aisleEaves, brick)
  for (const part of parts) {
    const [centre, length] = span(part)
    g.box(0, centre, aisleEaves, naveHalf * 2, length, naveEaves - aisleEaves, brick)
    g.gable(0, centre, naveEaves, naveHalf * 2 + 0.6, length, naveApex - naveEaves, roof)
    for (const side of [-1, 1]) {
      g.profile([[side * naveHalf, aisleEaves], [side * (half + 0.3), aisleEaves], [side * naveHalf, aisleRidge]], centre, length, roof)
    }
  }
  const [crossing, width] = span(transept)
  g.box(0, crossing, 0, half * 2, width, transeptEaves, brick)
  // The transept ridge runs across the church, as the level top of its south arm shows on fig. 4.
  g.profile([[crossing - width / 2 - 0.3, transeptEaves], [crossing + width / 2 + 0.3, transeptEaves], [crossing, transeptApex]],
    0, half * 2 + 0.6, roof, roof, Math.PI / 2)
  donatoApse(g)

  if (!overview) {
    // The aisle and clerestory windows of the restoration (Rahtgens, p. 22), two to a bay. Before 1858 the clerestory
    // had the large lunettes of the eighteenth century, and earlier still openings no source places; no measured
    // drawing positions either, so those editions draw the side walls plain.
    if (state === 'restored') {
      for (const side of [-1, 1]) {
        for (let y = west + 3.3; y < nave[1] - 1; y += 3.3) {
          sideOpening(g, side * half, y, 2.6, 1.1, 3.2, side)
          sideOpening(g, side * naveHalf, y, 10.6, 1, 2.6, side)
        }
      }
    }
    // The west front: the portal and the triple light under the gable, on both west elevations (figs. 4 and 4a).
    g.archedPanel(0, west - 0.12, 0, 2.4, 4.2, ink)
    for (const x of [-1.1, 0, 1.1]) g.archedPanel(x, west - 0.12, 13.2, 0.7, 2, ink)
    for (const x of [-3.9, 3.9]) g.archedPanel(x, west - 0.08, 1.2, 1.6, 11.2, recess)
  }

  if (state === 'pre-restoration') {
    // Forcellini's plan and transept section of 1862 (figs. 3a and 8a): the sacristy and baptistery range of the
    // sixteenth or seventeenth century along the south side of the choir and transept, a lean-to 5.3 m deep from
    // 9.5 m at the church to 7.2 m at its eaves.
    g.box(half + 2.65, -9.05, 0, 5.3, 18.3, 7.2, annex)
    g.profile([[half, 7.2], [half + 5.6, 7.2], [half, 9.5]], -9.05, 18.3, roof)
    if (year >= 1838) {
      // The Cappella Filomena, added to the south aisle in 1838 (Rahtgens, p. 12): 8.1 m to the eaves under a hipped
      // roof rising to 9.7 m on the west elevation of 1862 (fig. 4a).
      g.box(half + 2.1, -21.65, 0, 4.2, 6.1, 8.1, annex)
      hip(g, half + 2.1, -21.65, 8.1, 4.6, 6.5, 1.6, roof)
    }
  }
  return g.finish('Santi Maria e Donato', finishes)
}

/** The details of one face of the tower, built facing +y and turned into place. */
function towerFace(model, length, edge, angle, levels) {
  const face = new LandmarkGeometry(model.overview)
  const { storeys, belfry, belfryTop } = levels
  const bay = (length - 1.6) / 2
  for (const [base, top] of storeys) {
    // Lesenes at the corners and the middle, with a blind arch over each of the two bays (Rahtgens, p. 93).
    for (const x of [-(length / 2 - 0.4), 0, length / 2 - 0.4]) face.box(x, edge - 0.12, base, 0.8, 0.24, top - base, brick)
    for (const x of [-(bay / 2 + 0.4), bay / 2 + 0.4]) face.arch(x, edge - 0.12, top - bay / 2 - 0.5, bay, bay / 2, 0.5, 0.24, brick, 8)
    face.box(0, edge - 0.05, top - 0.35, length + 0.3, 0.4, 0.35, marble)
  }
  // The belfry: three arched openings to a face on short columns (fig. 99).
  const opening = (length - 2.4) / 3
  for (const x of [-opening, 0, opening]) face.archedPanel(x, edge - 0.3, belfry + 0.5, opening - 0.5, belfryTop - belfry - 1, ink)
  for (const x of [-opening / 2, opening / 2]) face.round(x, edge - 0.3, belfry + 0.5, 0.22, 0.2, belfryTop - belfry - 2.2, marble, 8)
  for (const [tone, parts] of face.parts) {
    const batch = model.parts.get(tone) ?? []
    for (const part of parts) batch.push(part.rotateZ(angle))
    model.parts.set(tone, batch)
  }
}

function campanile(state, overview) {
  const g = new LandmarkGeometry(overview)
  const [width, depth] = [8.49, 8.08]
  // Two marble steps, then a shaft whose lowest storey widens slightly to the foot (Rahtgens, p. 93). Only the 45 m
  // total is measured; the storey, belfry and cube levels are scaled from the type and the 8.07 m belfry plan (fig. 99).
  g.box(0, 0, 0, width + 0.8, depth + 0.8, 0.35, marble)
  g.box(0, 0, 0.35, width + 0.4, depth + 0.4, 0.35, marble)
  const levels = { storeys: [[0.7, 12], [12, 21.6], [21.6, 31.2]], belfry: 31.2, belfryTop: 35.4 }
  g.box(0, 0, 0.7, width + 0.1, depth + 0.1, 1.3, brick)
  g.box(0, 0, 2, width - 0.4, depth - 0.4, levels.belfry - 2, recess)
  g.box(0, 0, levels.belfry, width - 0.4, depth - 0.4, levels.belfryTop - levels.belfry, brick)
  for (const [face, length, edge] of [[0, width, depth / 2], [Math.PI, width, depth / 2], [Math.PI / 2, depth, width / 2], [-Math.PI / 2, depth, width / 2]]) {
    towerFace(g, length, edge, face, levels)
  }
  g.box(0, 0, levels.belfryTop, width + 0.3, depth + 0.3, 0.45, marble)
  const terrace = levels.belfryTop + 0.45
  if (state === 'medieval') {
    // The woodcut of about 1500 draws a balustrade over the belfry, a narrower drum set back behind it and a tall spire,
    // before the cube (Rahtgens, p. 94, who sketches it and reads the top as octagonal or conical). Scaled from his
    // sketch at the belfry's 8.1 m width: a 1.9 m balustrade flush with the shaft, its rails on sixteen balusters to a
    // face; the drum 6.2 m across its flats and 1.8 m above the rail; the spire 9.2 m.
    const rail = terrace + 1.9
    const [ex, ey] = [width / 2 - 0.12, depth / 2 - 0.12]
    const stone = []
    for (const [z, height] of [[terrace, 0.2], [rail - 0.25, 0.25]]) {
      stone.push([0, ey, z, width, 0.24, height], [0, -ey, z, width, 0.24, height],
        [ex, 0, z, 0.24, depth - 0.48, height], [-ex, 0, z, 0.24, depth - 0.48, height])
    }
    const [base, tall] = [terrace + 0.2, 1.45]
    for (const x of [-1, 1]) for (const y of [-1, 1]) stone.push([x * (width / 2 - 0.15), y * (depth / 2 - 0.15), base, 0.3, 0.3, tall])
    for (let i = 0; i < 16; i++) {
      const t = (i + 0.5) / 16 - 0.5
      stone.push([t * (width - 0.6), ey, base, 0.18, 0.18, tall], [t * (width - 0.6), -ey, base, 0.18, 0.18, tall],
        [ex, t * (depth - 0.6), base, 0.18, 0.18, tall], [-ex, t * (depth - 0.6), base, 0.18, 0.18, tall])
    }
    g.boxes(stone, marble)
    const octagon = Math.PI / 8
    const reach = 3.1 / Math.cos(octagon)
    const drumTop = rail + 1.8
    g.round(0, 0, terrace, reach, reach, drumTop - terrace, brick, 8, octagon)
    g.round(0, 0, drumTop, reach, 0.1, 9.2, roof, 8, octagon)
  } else {
    // The cube over the belfry, probably of the 1536 repair, and the plain pyramid roof renewed in 1837 (pp. 92–95): a
    // four-sided pyramid on the larger side's square.
    const square = Math.PI / 4
    const radius = width / Math.SQRT2
    const eaves = 39.6
    g.box(0, 0, terrace, width - 0.5, depth - 0.5, eaves - terrace, brick)
    g.box(0, 0, eaves - 0.35, width - 0.1, depth - 0.1, 0.35, marble)
    g.round(0, 0, eaves, radius + 0.2, 0.12, campanileHeight - eaves, roof, 4, square)
  }
  return g.finish('Campanile of Santi Maria e Donato', finishes)
}

function lighthouse(overview) {
  // The Istrian-stone tower of 1934–1936 on its 5.8 m surveyed outline, 35 m high, with the black bands near its top and
  // the glass lantern the encyclopedia describes. The intermediate levels are scaled from that description.
  const g = new LandmarkGeometry(overview)
  g.round(0, 0, 0, 3.1, 3.1, 0.8, marble, 24)
  g.round(0, 0, 0.8, 2.9, 2.35, 27.2, 'donato-stone', 24)
  for (const [base, height] of [[21.5, 1.6], [24.6, 1.6]]) g.round(0, 0, base, 2.47, 2.42, height, ink, 24)
  g.round(0, 0, 28, 2.95, 2.95, 0.55, marble, 24)
  g.round(0, 0, 28.55, 1.6, 1.6, 3.6, 'donato-glass', 16)
  g.round(0, 0, 32.15, 1.75, 0.25, 2.85, roof, 16)
  return g.finish('Murano lighthouse', { ...finishes, 'donato-stone': '#e3dccb', 'donato-glass': '#a9b7b8' })
}

/** The landmark models of Murano in an edition from 1500 to Today: Santi Maria e Donato, its bell tower and, from 1997, the
 * stone lighthouse. None before 1500. */
export function muranoDonatoLandmarks(eraId) {
  const state = muranoDonatoStates[/** @type {keyof typeof muranoDonatoStates} */ (eraId)]
  if (!state) return []
  const year = { 1500: 1500, c1600: 1600, c1729: 1729, 1846: 1846, c1863: 1863, c1886: 1886, 1913: 1913, 1997: 1997, today: 2026 }[eraId] ?? 0
  return [
    { id: muranoDonatoId, coordinate: donatoAnchor, bearing: donatoBearing, pickable: true, checkExtrusions: true,
      build: (/** @type {boolean} */ overview) => church(state, year, overview) },
    { id: muranoCampanileId, coordinate: campanileCoordinate, bearing: campanileBearing, pickable: true, checkExtrusions: true,
      build: (/** @type {boolean} */ overview) => campanile(state, overview) },
    ...(muranoLighthouseEras.includes(eraId) ? [{ id: muranoLighthouseId, coordinate: lighthouseCoordinate, bearing: 0, pickable: true,
      checkExtrusions: true, build: lighthouse }] : []),
  ]
}
