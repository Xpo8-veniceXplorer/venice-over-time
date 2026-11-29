import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { mosto1913 } from './mosto-1913.js'

export { mosto1913 }

// Relative tones from the shaded frontage in A 4 012 (IF56339). The 1927
// view corroborates the grouping of the openings on either side of the bands.
const upperWall = new Color('#a39788')
const lowerWall = new Color('#88796a')
const band = new Color('#c2b5a2')
const shadow = new Color('#443c35')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachMostoFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== mosto1913.edition) return
  const [a, b] = mosto1913.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []
  const rise = mosto1913.wallHeight / 5

  /** @param {number[][]} outline @param {Color} colour */
  function paint(outline, colour, offset) {
    for (let index = 1; index < outline.length - 1; index++) {
      for (const [u, z] of [outline[0], outline[index], outline[index + 1]]) {
        positions.push(x + u * dx + offset * dy / length, y + u * dy - offset * dx / length, z * rise)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  function strip(left, right, low, high, colour, offset) {
    paint([[left, low], [right, low], [right, high], [left, high]], colour, offset)
  }

  // Keep the treatment inside the visible wall strip, above the obscured base. It is drawn for a 5 m wall and
  // scaled to the wall's height.
  strip(.035, .97, .76, 2.38, lowerWall, .08)
  strip(.035, .97, 2.38, 4.82, upperWall, .08)
  for (const [low, high] of [[2.33, 2.47], [3.60, 3.77], [4.70, 4.82]]) {
    strip(.035, .97, low, high, band, .11)
  }

  for (const [centre, halfWidth] of [[.13, .036], [.37, .031], [.455, .031], [.54, .031],
    [.625, .031], [.71, .031], [.795, .031], [.92, .032]]) {
    paint([[centre - halfWidth, .88], [centre + halfWidth, .88], [centre + halfWidth, 1.71],
      [centre + halfWidth * .72, 2.04], [centre, 2.18], [centre - halfWidth * .72, 2.04],
      [centre - halfWidth, 1.71]], shadow, .12)
  }
  for (const { low, high, centres } of [
    { low: 2.60, high: 3.45, centres: [.13, .32, .43, .54, .65, .76, .92] },
    { low: 3.91, high: 4.57, centres: [.13, .29, .42, .61, .74, .92] },
  ]) {
    for (const centre of centres) strip(centre - .032, centre + .032, low, high, shadow, .12)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'mosto-1913-frontage'
  frontage.userData.mostoFrontage = true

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
