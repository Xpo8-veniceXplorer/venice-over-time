import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

// Square-facing edge [2284, 400] → [2380, 372] in city tile 16/35014/23462.
// A 4 028 (IF56355), October 1912, supports the first two upper bays and
// first low grille here. Shade and placement within the 5 m wall are illustrative.
const west = maplibregl.MercatorCoordinate.fromLngLat([12.340709567070007, 45.43663186996187])
const east = maplibregl.MercatorCoordinate.fromLngLat([12.340838313102722, 45.43665821935343])
const cream = new Color('#cdc5b8')
const lower = ['#a19c92', '#b0aa9d', '#97938a'].map(shade => new Color(shade))
const shadow = new Color('#393834')
const shutters = new Color('#55534b')
const bars = new Color('#827e74')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachQueriniFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== '1913') return
  const x = (west.x - origin.x) / scale
  const y = (origin.y - west.y) / scale
  const dx = (east.x - west.x) / scale
  const dy = (west.y - east.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  /** @param {[number, number, Color][]} corners */
  function quad(corners, offset) {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      const [u, z, colour] = corners[index]
      positions.push(x + u * dx + offset * dy / length, y + u * dy - offset * dx / length, z)
      colours.push(colour.r, colour.g, colour.b)
    }
  }

  /** @param {Color} colour */
  function strip(left, right, bottom, top, colour, offset) {
    quad([[left, bottom, colour], [right, bottom, colour], [right, top, colour], [left, top, colour]], offset)
  }

  strip(.02, .96, .06, 4.94, cream, .04)
  // The plate shows irregular greys in the lower band.
  const columns = [
    [.02, 1.02, 0, 1], [.15, .80, 1, 0], [.29, 1.24, 2, 1], [.43, 1.02, 0, 2],
    [.57, 1.24, 2, 0], [.70, .80, 1, 2], [.85, 1.02, 0, 1], [.96, 1.24, 1, 0],
  ]
  for (let i = 0; i < columns.length - 1; i++) {
    const [a, zA, footA, toneA] = columns[i]
    const [b, zB, footB, toneB] = columns[i + 1]
    quad([[a, .06, lower[footA]], [b, .06, lower[footB]], [b, zB, lower[toneB]], [a, zA, lower[toneA]]], .05)
    quad([[a, zA, lower[toneA]], [b, zB, lower[toneB]], [b, 2.08, lower[0]], [a, 2.08, lower[0]]], .05)
  }

  for (const centre of [.34, .78]) {
    strip(centre - .16, centre + .16, 3.12, 4.44, shutters, .07)
    strip(centre - .085, centre + .085, 3.14, 4.42, shadow, .08)
    strip(centre - .17, centre + .17, 3.09, 3.16, shadow, .10)
  }
  strip(.245, .435, .69, 1.84, shadow, .07)
  for (const u of [.26, .287, .314, .341, .368, .395, .422]) {
    strip(u - .0025, u + .0025, .70, 1.83, bars, .09)
  }
  for (const z of [.94, 1.22, 1.50, 1.78]) strip(.25, .43, z, z + .025, bars, .09)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'querini-1913-frontage'

  function update() {
    frontage.visible = map.getZoom() >= 16
  }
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
