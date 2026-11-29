import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { dolfin1913 } from './rialto-right-bank-1913.js'

// Relative tones from A 4 012. The 1927 view corroborates the opening pattern.
const wall = new Color('#95877a')
const corner = new Color('#c9c0ad')
const opening = new Color('#524a42')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachDolfinFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== dolfin1913.edition) return
  const [a, b] = dolfin1913.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []
  const rise = dolfin1913.wallHeight / 5

  /** @param {number[][]} outline @param {Color} colour */
  function paint(outline, colour, offset) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx + offset * dy / length, y + u * dy - offset * dx / length, z * rise)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  // Fit just the two photographed arched rows to a 5 m wall, scaled to the wall's height, inside the
  // matched face and clear of the joined fabric at the bend.
  paint([[.03, .55], [.92, .55], [.92, 4.55], [.03, 4.55]], wall, .08)
  paint([[.03, .55], [.085, .55], [.085, 4.55], [.03, 4.55]], corner, .12)
  for (const [low, high] of [[.95, 2.15], [2.60, 4.14]]) {
    for (const [centre, halfWidth] of [[.23, .033], [.49, .021], [.66, .021], [.81, .021]]) {
      const left = centre - halfWidth
      const right = centre + halfWidth
      const shoulder = high - .39
      paint([[left, low], [right, low], [right, shoulder], [centre + halfWidth * .72, high - .18],
        [centre, high], [centre - halfWidth * .72, high - .18], [left, shoulder]], opening, .12)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'dolfin-1913-frontage'
  frontage.userData.dolfinFrontage = true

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
