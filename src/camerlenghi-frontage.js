import maplibregl from 'maplibre-gl'
import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial } from 'three'
import { camerlenghiEaves } from './camerlenghi-1913.js'

const { MercatorCoordinate } = maplibregl

/** @typedef {[number, number]} Pair */
/** @typedef {{a: Pair, b: Pair, start: number, bands: number[], openings: number[][]}} Front */

// Only the plate-visible runs of these exact wall edges are represented.
const fronts = /** @type {Front[]} */ ([
  {
    a: [12.335844039916992, 45.43826644999575],
    b: [12.335967421531677, 45.438434892800274],
    start: 0.395,
    bands: [0.69, 7.08, 12.04, 16.29],
    // Along-wall centre and width fractions, lower and upper heights in metres, arched flag.
    openings: [
      [.448, .054, 12.26, 15.23, 1], [.525, .057, 12.23, 15.24, 1], [.641, .060, 12.24, 15.33, 1],
      [.727, .061, 12.20, 15.29, 1], [.810, .064, 12.09, 15.32, 1], [.931, .063, 12.18, 15.28, 1],
      [.449, .054, 7.28, 10.82, 1], [.526, .057, 7.28, 10.80, 1], [.641, .059, 7.25, 10.96, 1],
      [.727, .060, 7.16, 10.89, 1], [.809, .064, 7.15, 10.89, 1], [.930, .063, 7.04, 10.73, 1],
      [.452, .047, 3.47, 5.41, 0], [.526, .052, 3.45, 5.40, 0], [.642, .054, 3.44, 5.34, 0],
      [.726, .055, 3.46, 5.33, 0], [.808, .058, 3.48, 5.36, 0], [.926, .057, 3.61, 5.41, 0],
      [.527, .050, .98, 3.25, 0], [.639, .052, 1.38, 2.24, 0], [.925, .057, .97, 3.42, 0],
    ],
  },
  {
    a: [12.335945963859558, 45.43844994911589],
    b: [12.33590841293335, 45.43859674798233],
    start: 0.311,
    bands: [0.55, 6.65, 11.75, 16.29],
    openings: [
      [.400, .097, 11.89, 16.08, 1], [.586, .108, 11.81, 15.98, 1],
      [.792, .120, 11.79, 15.94, 1], [.936, .086, 11.76, 15.93, 1],
      [.390, .096, 6.70, 11.10, 1], [.575, .107, 6.58, 11.05, 1], [.760, .118, 6.56, 10.81, 1],
      [.380, .111, 1.03, 5.59, 1], [.617, .127, 1.19, 5.35, 1], [.787, .099, 1.51, 5.18, 1],
    ],
  },
])

const stone = new Color('#c9c1b7')
const moulding = new Color('#d9d0c2')
const returnStone = new Color('#b9b1a6')
const base = new Color('#b2a491')
const aperture = new Color('#635c51')
const shutter = new Color('#837767')

/** @returns {Pair[]} */
function openingOutline(center, halfWidth, low, high, archHeight) {
  if (!archHeight) return [[center - halfWidth, low], [center + halfWidth, low],
    [center + halfWidth, high], [center - halfWidth, high]]
  const points = /** @type {Pair[]} */ ([[center - halfWidth, low], [center + halfWidth, low]])
  for (let i = 0; i <= 8; i++) {
    const angle = Math.PI * i / 8
    points.push([center + Math.cos(angle) * halfWidth, high - archHeight + Math.sin(angle) * archHeight])
  }
  return points
}

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachCamerlenghiFrontage(map, scene, origin, scale) {
  /** @type {number[]} */
  const positions = []
  /** @type {number[]} */
  const colours = []
  const at = coordinate => {
    const p = MercatorCoordinate.fromLngLat(coordinate)
    return [(p.x - origin.x) / scale, (origin.y - p.y) / scale]
  }
  for (const front of fronts) {
    const [x, y] = at(front.a)
    const [bx, by] = at(front.b)
    const dx = bx - x
    const dy = by - y
    const width = Math.hypot(dx, dy)
    /** @param {Pair[]} outline @param {Color} colour */
    function paint(outline, colour, offset) {
      for (let i = 1; i < outline.length - 1; i++) {
        for (const [u, height] of [outline[0], outline[i], outline[i + 1]]) {
          positions.push(x + u * dx + offset * dy / width, y + u * dy - offset * dx / width, height)
          colours.push(colour.r, colour.g, colour.b)
        }
      }
    }
    const band = (low, high, colour, offset) =>
      paint([[front.start, low], [1, low], [1, high], [front.start, high]], colour, offset)
    band(0, camerlenghiEaves, front === fronts[0] ? stone : returnStone, .10)
    band(.05, front.bands[0], base, .13)
    for (const height of front.bands) band(height - .12, height + .10, moulding, .16)
    for (const [center, fraction, low, high, arched] of front.openings) {
      const half = fraction / 2
      const arch = arched ? half * width : 0
      paint(openingOutline(center, half + .11 / width, low - .11, high + .11, arch), moulding, .18)
      paint(openingOutline(center, half, low, high, arch), aperture, .21)
      if (arched) paint(openingOutline(center - half * .44, half * .39, low + .09, high - .19, arch), shutter, .24)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'camerlenghi-1913-frontage'
  const update = () => { frontage.visible = map.getZoom() >= 15 }
  update()
  map.on('zoom', update)
  scene.add(frontage)
  return () => {
    map.off('zoom', update)
    scene.remove(frontage)
    geometry.dispose()
    material.dispose()
  }
}
