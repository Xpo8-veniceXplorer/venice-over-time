import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three'
import { balbiId } from './balbi-evidence.js'

const { MercatorCoordinate } = maplibregl

/** @typedef {[number, number, number]} Point */

/** @type {[[number, number], [number, number]]} */
export const balbiFront = [[12.326998114585876, 45.43484761110798], [12.327277064323425, 45.43498312641833]]

// Seven bays arranged as a pair, a triple arcade, and a pair. Approximate
// dimensions and sRGB render values for the observed material families.
const bays = [.105, .271, .408, .500, .592, .729, .895]
const wall = new Color('#c9b994')
const stone = new Color('#ded0ae')
const base = new Color('#b4a58b')
const returnWall = new Color('#b0a18b')
const opening = new Color('#504a3e')
const roof = new Color('#a3654b')
const eaves = 22

function balbiGeometry() {
  const a = MercatorCoordinate.fromLngLat(balbiFront[0])
  const b = MercatorCoordinate.fromLngLat(balbiFront[1])
  const scale = a.meterInMercatorCoordinateUnits()
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const width = Math.hypot(dx, dy)
  const depth = 16.7
  // Follow the dated tile's short Rio-side chamfer and converging plot edges.
  // Depth is schematic. The rear closes within the mapped footprint.
  const rioChamfer = .022
  const chamferDepth = .106
  const rioRear = .46
  const rialtoRear = .93
  /** @type {number[]} */
  const positions = []
  /** @type {number[]} */
  const colours = []

  /** @param {Point[]} outline @param {Color} colour */
  function surface(outline, colour) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, v, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(u * dx - v * dy / width, u * dy + v * dx / width, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {number} y @param {Color} colour */
  function band(left, right, low, high, y, colour) {
    surface([[left, y, low], [right, y, low], [right, y, high], [left, y, high]], colour)
  }

  /**
   * @param {number} archHeight Rise of the curved head in metres, or zero for a flat lintel.
   * @param {Color} colour
   */
  function panel(u, span, low, high, archHeight, y, colour) {
    const r = span / (2 * width)
    if (!archHeight) {
      band(u - r, u + r, low, high, y, colour)
      return
    }
    /** @type {Point[]} */
    const shape = [[u - r, y, low], [u + r, y, low]]
    for (let i = 0; i <= 8; i++) {
      const angle = i * Math.PI / 8
      shape.push([u + r * Math.cos(angle), y, high - archHeight + archHeight * Math.sin(angle)])
    }
    surface(shape, colour)
  }

  function framed(u, span, low, high, arch) {
    panel(u, span + .29, low - .17, high + .17, arch, -.27, stone)
    panel(u, span, low, high, arch, -.29, opening)
  }

  function atticLight(u, radius, rise, y, colour) {
    /** @type {Point[]} */
    const outline = [[u, y, 21.06]]
    for (let i = 0; i <= 12; i++) {
      const angle = i * Math.PI / 6
      outline.push([u + Math.cos(angle) * radius / width, y, 21.06 + Math.sin(angle) * rise])
    }
    surface(outline, colour)
  }

  // The existing 5 m proxy shares this front edge. Set the authored surface
  // slightly toward the canal to avoid coincident faces at its base.
  band(0, 1, 0, 8.9, -.1, base)
  band(0, 1, 8.9, eaves, -.1, wall)
  surface([[rioRear, depth, 0], [rioChamfer, chamferDepth, 0],
    [rioChamfer, chamferDepth, eaves], [rioRear, depth, eaves]], returnWall)
  surface([[rioChamfer, chamferDepth, 0], [0, -.1, 0],
    [0, -.1, eaves], [rioChamfer, chamferDepth, eaves]], returnWall)
  surface([[1, -.1, 0], [rialtoRear, depth, 0], [rialtoRear, depth, eaves], [1, -.1, eaves]], returnWall)
  surface([[rialtoRear, depth, 0], [rioRear, depth, 0], [rioRear, depth, eaves], [rialtoRear, depth, eaves]], returnWall)
  for (const z of [8.9, 14.35, 20.35, 21.8]) band(-.008, 1.008, z - .12, z + .16, -.42, stone)
  for (const [low, high] of [[9.35, 13.62], [14.89, 19.22]]) {
    for (const [index, u] of bays.entries()) {
      const central = index >= 2 && index <= 4
      framed(u, central ? 1.67 : 1.34, low, high, central ? .84 : 0)
      if (central) continue
      if (low > 10) {
        surface([[u - .035, -.31, high + .20], [u + .035, -.31, high + .20],
          [u, -.31, high + .60]], stone)
      } else {
        panel(u, 1.85, high + .10, high + .60, .45, -.31, stone)
      }
    }
  }
  for (const u of [.105, .271, .408, .592, .729, .895]) {
    framed(u, 1.04, 5.58, 7.72, 0)
    atticLight(u, .65, .34, -.27, stone)
    atticLight(u, .50, .23, -.29, opening)
  }
  framed(.5, 2.38, .42, 4.70, 1.19)
  framed(.895, 1.39, .42, 3.87, .68)

  // Continuous hipped roof silhouette. The ridge is an approximation from
  // pictorial views, and the two obelisks rise from the canal-side slope.
  /** @type {Point} */
  const sw = [0, -.45, eaves]
  /** @type {Point} */
  const se = [1, -.45, eaves]
  /** @type {Point} */
  const nw = [rioRear, depth, eaves]
  /** @type {Point} */
  const ne = [rialtoRear, depth, eaves]
  /** @type {Point} */
  const westRidge = [.44, depth * .51, 26.05]
  /** @type {Point} */
  const eastRidge = [.77, depth * .51, 26.05]
  surface([sw, se, eastRidge, westRidge], roof)
  surface([se, ne, eastRidge], roof)
  surface([ne, nw, westRidge, eastRidge], roof)
  surface([westRidge, nw, [rioChamfer, chamferDepth, eaves], sw], roof)

  for (const u of [.18, .82]) {
    const y = 1.3
    const h = .72 / width
    /** @type {Point[]} */
    const foot = [[u - h, y - .72, 22.16], [u + h, y - .72, 22.16],
      [u + h, y + .72, 22.16], [u - h, y + .72, 22.16]]
    /** @type {Point[]} */
    const collar = foot.map(([x, y]) => [x, y, 23.84])
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      surface([foot[i], foot[next], collar[next], collar[i]], stone)
      surface([collar[i], collar[next], [u, y, 29.55]], stone)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  return geometry
}

/** @param {string} eraId */
export function balbiFrontageFor(eraId) {
  if (eraId !== 'c1729') return
  return {
    id: balbiId,
    coordinate: balbiFront[0],
    bearing: 0,
    pickable: true,
    build() {
      const frontage = new Group()
      const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1 })
      frontage.add(new Mesh(balbiGeometry(), material))
      return frontage
    },
  }
}
