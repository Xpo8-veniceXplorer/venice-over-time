import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

/** @typedef {[number, number]} Point */

// Directed wall edges in the z16/35011/23461 tile. A 4 011 and A 4 029
// show the portico front, opposite near returns and the canal side of the drum.
const portico = /** @type {Point[]} */ ([[772, 496], [868, 416], [912, 468], [816, 548]])
const drum = /** @type {Point[]} */ ([[832, 580], [856, 524], [904, 496], [932, 492],
  [988, 512], [1008, 536], [1020, 564]])
const worldExtent = 4096 * 2 ** 16
// The portico wall stands at its CTRN eaves, 18.8 m (public/reviews/district-audits/bake-i4-corrections.json). Its face
// is drawn for a 15 m wall and scaled to it, and the drum band starts the same distance higher, above the portico roof.
export const sanSimeonPorticoHeight = 18.8
const porticoRise = sanSimeonPorticoHeight / 15

// Illustrative shades of the relative tones in the plates.
const dressedStone = new Color('#bbb5a7')
const course = new Color('#a29c90')
const moulding = new Color('#cec7b7')
const grey = ['#8f8d87', '#96938c', '#99968e', '#8d8a84'].map(hex => new Color(hex))

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachSanSimeonFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== '1913') return
  const positions = []
  const colours = []
  const metresPerUnit = 1 / (worldExtent * scale)
  const originX = origin.x * worldExtent - 35011 * 4096
  const originY = origin.y * worldExtent - 23461 * 4096

  /** @param {Point} a @param {Point} b */
  function face([ax, ay], [bx, by], rise = 1) {
    const x = (ax - originX) * metresPerUnit
    const y = (originY - ay) * metresPerUnit
    const dx = (bx - ax) * metresPerUnit
    const dy = (ay - by) * metresPerUnit
    const length = Math.hypot(dx, dy)

    /** @param {Point[]} outline @param {Color} colour @param {Color} [endColour] */
    function paint(outline, colour, endColour = colour) {
      for (let i = 1; i < outline.length - 1; i++) {
        for (const [u, z] of [outline[0], outline[i + 1], outline[i]]) {
          // A small outward offset clears the vector wall's depth surface.
          positions.push(x + u * dx - .06 * dy / length, y + u * dy + .06 * dx / length, z * rise)
          const tone = colour === endColour ? colour : colour.clone().lerp(endColour, u)
          colours.push(tone.r, tone.g, tone.b)
        }
      }
    }
    return {
      paint,
      /** @param {Color} colour @param {Color} [endColour] */
      band(left, right, low, high, colour, endColour) {
        paint([[left, low], [right, low], [right, high], [left, high]], colour, endColour)
      },
    }
  }

  const front = face(portico[0], portico[1], porticoRise)
  // Use the wall plane for the stair and trim tones. The open bays and
  // the sculpture in the pediment have no separate surfaces here.
  front.band(0, .05, .08, 2.85, dressedStone)
  front.band(.95, 1, .08, 2.85, dressedStone)
  let sill = .08
  for (let step = 1; step <= 9; step++) {
    const riser = step * .28
    front.band(.05, .95, sill, riser, dressedStone)
    front.band(.05, .95, riser, riser + .06, course)
    sill = riser + .06
  }
  front.band(.05, .95, sill, 2.85, dressedStone)
  front.band(0, 1, 10.9, 11.2, dressedStone)
  front.band(0, 1, 11.2, 11.45, moulding)
  front.paint([[0, 11.45], [.5, 14.45], [.5, 14.75], [0, 11.74]], moulding)
  front.paint([[.5, 14.45], [1, 11.45], [1, 11.74], [.5, 14.75]], moulding)
  for (const [a, b, left, right] of [[1, 2, 0, .5], [3, 0, .5, 1]]) {
    const nearReturn = face(portico[a], portico[b], porticoRise)
    nearReturn.band(left, right, .08, 2.85, dressedStone)
    nearReturn.band(left, right, 10.9, 11.45, moulding)
  }

  for (let i = 1; i < drum.length; i++) {
    const canalFace = face(drum[i - 1], drum[i])
    // Start above the portico's roof. The lower parts
    // visible on either side of it are only partially registered.
    canalFace.band(0, 1, 17.5 + sanSimeonPorticoHeight - 15, 29.3, grey[(i - 1) % grey.length], grey[i % grey.length])
    canalFace.band(0, 1, 29.3, 29.9, moulding)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'san-simeon-1913-frontage'
  function update() { mesh.visible = map.getZoom() >= 16 }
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
