import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { benvenuti1913 } from './benvenuti-1913.js'

// Relative tones in A 4 012. The comparison photograph corroborates the opening pattern.
const wall = new Color('#a89d8e')
const portico = new Color('#c6bbab')
const pier = new Color('#ddd4c3')
const shadow = new Color('#504941')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachBenvenutiFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== benvenuti1913.edition) return
  const [a, b] = benvenuti1913.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  /** @param {number[][]} outline @param {Color} colour */
  function paint(outline, colour, offset) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx + offset * dy / length, y + u * dy - offset * dx / length, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  const rectangle = (left, right, low, high, colour, offset) =>
    paint([[left, low], [right, low], [right, high], [left, high]], colour, offset)

  rectangle(.12, .88, .35, 14.05, wall, .08)
  rectangle(.12, .88, .35, 4.55, portico, .12)
  rectangle(.20, .80, .35, 3.98, shadow, .16)
  // The piers divide the shadow into three bays.
  for (const centre of [.20, .40, .60, .80]) {
    rectangle(centre - .017, centre + .017, .35, 3.98, pier, .20)
  }

  for (const centre of [.27, .36, .46, .55, .65, .74]) {
    const halfWidth = .022
    const left = centre - halfWidth
    const right = centre + halfWidth
    rectangle(left, right, 11.9, 13.65, shadow, .12)
    paint([[left, 8.1], [right, 8.1], [right, 10.2], [centre + halfWidth * .7, 10.55],
      [centre, 10.68], [centre - halfWidth * .7, 10.55], [left, 10.2]], shadow, .12)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'benvenuti-1913-frontage'
  frontage.userData.benvenutiFrontage = true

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
