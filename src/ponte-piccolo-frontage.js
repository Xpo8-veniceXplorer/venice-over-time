import maplibregl from 'maplibre-gl'
import { BoxGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pontePiccoloFrontage = {
  id: 'giudecca-ponte-piccolo-317-upper',
  edition: 'today',
  wallId: 'osm-20804210-023678542676b5e3',
  // The north edge of the continuous atlas block, z16/35012/23464. Today draws the whole stock outline,
  // so the edge runs on past the lower house to the block's east corner.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.327808141708374, 45.42607983185829],
    [12.32814610004425, 45.42600829864642],
  ]),
  // Register the no. 317 frontage between the brick front of no. 319 and
  // the lower house to its east. The seams are estimates from the photograph.
  span: [.249, .582],
  wallHeight: 11,
}

const plaster = new Color('#c8a78f')
const surround = new Color('#d1c5af')
const windowShadow = new Color('#28302c')
const shutter = new Color('#3f5149')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachPontePiccoloFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== pontePiccoloFrontage.edition) return
  const { edge, span: [west, east], wallHeight } = pontePiccoloFrontage
  const [a, b] = edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const angle = Math.atan2(dy, dx)
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  /** @type {BoxGeometry[]} */
  const parts = []

  // Distances outward are perpendicular to the mapped wall, towards the canal.
  function box(from, to, low, high, back, front, colour) {
    const t = west + ((from + to) / 2) * (east - west)
    const depth = (back + front) / 2
    const geometry = new BoxGeometry((to - from) * (east - west) * length, front - back, high - low)
      .rotateZ(angle)
      .translate(x + t * dx - depth * dy / length, y + t * dy + depth * dx / length, (low + high) / 2)
    const count = geometry.attributes.position.count
    const colours = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colour.toArray(colours, i * 3)
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
    parts.push(geometry)
  }

  // Finish only the upper storey. The dated photograph fixes the five bays
  // and their spacing. Depths and sill levels are illustrative model metres.
  box(0, 1, 7.7, wallHeight, 0, .08, plaster)
  for (const centre of [.10, .23, .36, .52, .86]) {
    box(centre - .051, centre + .051, 8.44, 10.02, .08, .105, surround)
    box(centre - .041, centre + .041, 8.51, 9.95, .105, .122, windowShadow)
    box(centre - .064, centre - .043, 8.51, 9.95, .105, .158, shutter)
    box(centre + .043, centre + .064, 8.51, 9.95, .105, .158, shutter)
    box(centre - .055, centre + .055, 8.39, 8.50, .08, .265, surround)
  }

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .92 })
  const mesh = new Mesh(geometry, material)
  mesh.userData.facadeId = pontePiccoloFrontage.id
  function update() {
    // Use the close view, where the render uses the registered z16 edge.
    mesh.visible = map.getZoom() >= 17
  }
  update()
  scene.add(mesh)
  map.on('zoom', update)
  return () => {
    map.off('zoom', update)
    scene.remove(mesh)
    geometry.dispose()
    material.dispose()
  }
}
