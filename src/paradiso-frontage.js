import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, ShapeUtils, Vector2 } from 'three'
import { paradisoHouse } from './paradiso-house.js'

// House Book 1, p. 5L, shows three narrow openings and a wider fourth to their right.
const windows = [[.28, .106], [.41, .106], [.54, .106], [.70, .139]]
const ogee = [
  [-1, 0], [1, 0], [1, .49], [.96, .64], [.83, .76], [.58, .83],
  [.27, .89], [0, 1], [-.27, .89], [-.58, .83], [-.83, .76], [-.96, .64], [-1, .49],
]
const faces = ShapeUtils.triangulateShape(ogee.map(([u, z]) => new Vector2(u, z)), [])
const sill = 8.2
const windowHeight = 2.25
const frame = new Color('#c9c1b2')
const aperture = new Color('#4d4841')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachParadisoFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== paradisoHouse.edition) return
  const [a, b] = paradisoHouse.edge.map(coordinate => maplibregl.MercatorCoordinate.fromLngLat(coordinate))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []
  for (const [centre, width] of windows) {
    // These thin surfaces sit on the proxy wall. Their heights and widths are illustrative.
    for (const [border, offset, colour] of /** @type {[number, number, Color][]} */ ([[.10, .09, frame], [0, .13, aperture]])) {
      for (const face of faces) {
        for (const index of face) {
          const [u, z] = ogee[index]
          const along = centre + u * (width / 2 + border / length)
          positions.push(x + along * dx + offset * dy / length, y + along * dy - offset * dx / length,
            sill - border + z * (windowHeight + 2 * border))
          colours.push(colour.r, colour.g, colour.b)
        }
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const frontage = new Mesh(geometry, material)
  frontage.name = paradisoHouse.id

  function update() {
    const fade = Math.min(1, Math.max(0, (map.getZoom() - 16.75) / .9))
    frontage.visible = fade > 0
    material.opacity = fade * fade * (3 - 2 * fade)
  }
  update()
  scene.add(frontage)
  map.on('zoom', update)
  return () => {
    map.off('zoom', update)
    scene.remove(frontage)
    geometry.dispose()
    material.dispose()
  }
}
