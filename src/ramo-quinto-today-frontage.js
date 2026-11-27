import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

const tile = { x: 35009, y: 23463 }
const grid = (x, y) => /** @type {[number, number]} */ ([tile.x * 4096 + x, tile.y * 4096 + y])

export const ramoQuintoTodayFrontage = {
  id: 'ramo-quinto-today-east-face',
  edition: 'today',
  editionIndex: 7,
  wallId: 'osm-20804300-53dc9ee65759e2ef',
  tileKey: `${tile.x}/${tile.y}`,
  // East edge of wall 121, from the plaque end in the north to the south.
  start: grid(2384, 920),
  end: grid(2392, 1132),
  height: 15,
}

/** @param {string} eraId @param {Record<string, unknown>} properties */
export function isRamoQuintoTodayWall(eraId, { building_id, tier, base, height, first, last }) {
  const frontage = ramoQuintoTodayFrontage
  return eraId === frontage.edition && building_id === frontage.wallId && tier === 'wall' && base === 0 &&
    height === frontage.height && first === frontage.editionIndex && last === frontage.editionIndex
}

const wall = new Color('#af604a')
const trim = new Color('#d7c9ac')
const opening = new Color('#282722')
const shutter = new Color('#39433e')

/** @param {number} originX @param {number} originY @param {number} metresPerUnit @param {number} fade */
export function ramoQuintoTodayMesh(originX, originY, metresPerUnit, fade) {
  const { start, end, height } = ramoQuintoTodayFrontage
  const x = (start[0] - originX) * metresPerUnit
  const y = (originY - start[1]) * metresPerUnit
  const dx = (end[0] - start[0]) * metresPerUnit
  const dy = (start[1] - end[1]) * metresPerUnit
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  /** @param {number} left @param {number} right @param {number} bottom @param {number} top
   * @param {Color} colour @param {number} offset
   */
  function rectangle(left, right, bottom, top, colour, offset) {
    for (const [u, v] of [[left, bottom], [left, top], [right, top],
      [left, bottom], [right, top], [right, bottom]]) {
      positions.push(x + u * dx - offset * dy / length, y + u * dy + offset * dx / length, v * height)
      colours.push(colour.r, colour.g, colour.b)
    }
  }

  // Positions are proportions of the proxy face, read from the photograph.
  rectangle(0, 1, 0, 1, wall, .06)
  rectangle(0, 1, 0, .065, trim, .09)
  rectangle(0, 1, .979, .995, trim, .10)

  // Horizontal centres follow the perspective-corrected plate, from north to south.
  const upperRows = [
    { bottom: .378, top: .524, centres: [.118, .267, .377, .510, .660, .784, .895] },
    { bottom: .605, top: .739, centres: [.124, .265, .374, .506, .637, .764, .889] },
    { bottom: .8, top: .947, centres: [.127, .267, .373, .507, .630, .750, .872] },
  ]
  for (const [level, { bottom, top, centres }] of upperRows.entries()) {
    for (const u of centres) {
      rectangle(u - .037, u + .037, bottom, top, shutter, .10)
      rectangle(u - .021, u + .021, bottom, top, opening, .12)
      rectangle(u - .046, u + .046, bottom - .016, bottom, trim, .16)
      if (level < 2) rectangle(u - .046, u + .046, top, top + .018, trim, .16)
    }
  }
  // The lower openings sit above a plain pale plinth.
  for (const u of [.127, .262, .383, .534, .669, .773, .913]) {
    rectangle(u - .032, u + .032, .131, .283, shutter, .10)
    rectangle(u - .019, u + .019, .131, .283, opening, .12)
    rectangle(u - .039, u + .039, .122, .131, trim, .16)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: fade })
  const mesh = new Mesh(geometry, material)
  mesh.name = ramoQuintoTodayFrontage.id
  mesh.userData.facadeId = ramoQuintoTodayFrontage.id
  return mesh
}
