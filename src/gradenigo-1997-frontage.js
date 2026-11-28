import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { gradenigo1997 } from './gradenigo-1997-evidence.js'

const trim = new Color('#d9cdb6')
const shade = new Color('#4b4238')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachGradenigoFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== gradenigo1997.edition) return
  const [a, b] = gradenigo1997.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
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
  function rectangle(left, right, bottom, top, colour, offset) {
    paint([[left, bottom], [right, bottom], [right, top], [left, top]], colour, offset)
  }

  /** @param {Color} colour */
  function arch(centre, halfWidth, bottom, spring, rise, colour, offset) {
    const crown = Array.from({ length: 9 }, (_, i) => {
      const angle = i * Math.PI / 8
      return [centre + halfWidth * Math.cos(angle), spring + rise * Math.sin(angle)]
    })
    paint([[centre - halfWidth, bottom], [centre + halfWidth, bottom], ...crown], colour, offset)
  }

  // Fit the pictured bays above the garden wall to the 15 m proxy. Leave the
  // lower openings behind the gate and the recessed range outside this face.
  for (const centre of [.70, .87]) {
    arch(centre, .075, 6.85, 8.75, 1.02, trim, .06)
    arch(centre, .064, 6.98, 8.75, .87, shade, .09)
    rectangle(centre - .078, centre + .078, 6.80, 6.98, trim, .17)
    rectangle(centre - .078, centre + .078, 7.52, 7.66, trim, .17)
    for (const shift of [-.048, -.024, 0, .024, .048]) {
      rectangle(centre + shift - .005, centre + shift + .005, 6.98, 7.52, trim, .16)
    }

    for (const [bottom, top] of [[10.46, 12.08], [13.07, 14.27]]) {
      rectangle(centre - .047, centre + .047, bottom, top, trim, .06)
      rectangle(centre - .040, centre + .040, bottom + .12, top - .12, shade, .09)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'gradenigo-1997-frontage'
  mesh.userData.gradenigoFrontage = true

  function update() {
    mesh.visible = map.getZoom() >= 16
  }
  update()
  map.on('zoom', update)
  scene.add(mesh)
  return () => {
    map.off('zoom', update)
    scene.remove(mesh)
    geometry.dispose()
    material.dispose()
  }
}
