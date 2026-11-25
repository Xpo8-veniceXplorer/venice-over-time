import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import { barbarigoFrontage } from './barbarigo-1913-evidence.js'

// Relative tones in A 4 020 S. The rendered shades and dimensions of
// individual details are illustrative within the atlas wall.
const wall = new Color('#998d80')
const trim = new Color('#c8beae')
const shadow = new Color('#776d61')
const opening = new Color('#453d36')
const panel = new Color('#635142')
const grille = new Color('#867b6c')

/** @typedef {[number, number]} Point */

/** @returns {Point[]} */
function curve(centre, halfWidth, z, rise, full = false) {
  const points = /** @type {Point[]} */ ([])
  const steps = full ? 16 : 8
  const count = full ? steps : steps + 1
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * (full ? 2 : 1) * i / steps
    points.push([centre + halfWidth * Math.cos(angle), z + rise * Math.sin(angle)])
  }
  return points
}

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachBarbarigoFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== barbarigoFrontage.edition) return
  const [a, b] = barbarigoFrontage.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const start = barbarigoFrontage.mainStart
  const [left, right] = barbarigoFrontage.clip
  const positions = []
  const colours = []

  /** @param {Point[]} outline @param {Color} colour @param {number} offset */
  function paint(outline, colour, offset) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z] of [outline[0], outline[i], outline[i + 1]]) {
        const along = start + (1 - start) * u
        positions.push(x + along * dx + offset * dy / length, y + along * dy - offset * dx / length, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  function strip(left, right, low, high, colour, offset) {
    paint([[left, low], [right, low], [right, high], [left, high]], colour, offset)
  }

  function window(centre, halfWidth, low, high) {
    strip(centre - halfWidth - .006, centre + halfWidth + .006, low - .08, high + .08, trim, .08)
    strip(centre - halfWidth, centre + halfWidth, low, high, opening, .11)
  }

  function arch(centre, halfWidth, low, high, curvedRise) {
    const spring = high - curvedRise
    const border = halfWidth + .008
    paint([[centre - border, low], [centre + border, low],
      ...curve(centre, border, spring, curvedRise + .12)], trim, .08)
    paint([[centre - halfWidth, low], [centre + halfWidth, low],
      ...curve(centre, halfWidth, spring, curvedRise)], opening, .11)
  }

  strip(left, right, .07, barbarigoFrontage.top, wall, .04)
  strip(left, right, .07, .39, shadow, .06)
  strip(left, right, .28, .51, trim, .07)

  // The oblique plate shows the central arch and grille pairs, the oval
  // openings and rectangular bays further out, and the inland side door.
  arch(.50, .048, .09, 3.46, .63)
  strip(.460, .487, .15, 2.78, panel, .13)
  strip(.487, .539, 2.34, 2.78, panel, .13)
  for (const centre of [.402, .595]) {
    window(centre, .026, .73, 2.72)
    window(centre, .026, 2.91, 3.91)
    for (const [low, high, rows] of [[.79, 2.67, 4], [2.96, 3.86, 2]]) {
      const step = (high - low) / rows
      for (const column of [centre - .011, centre + .011]) {
        for (let row = 0; row < rows; row++) {
          const middle = low + (row + .5) * step
          paint([[column, middle - step / 2], [column + .011, middle],
            [column, middle + step / 2], [column - .011, middle]], grille, .13)
          paint([[column, middle - step * .41], [column + .009, middle],
            [column, middle + step * .41], [column - .009, middle]], opening, .15)
        }
      }
    }
  }
  for (const centre of [.277, .724]) {
    paint(curve(centre, .030, .88, .44, true), trim, .08)
    paint(curve(centre, .023, .88, .32, true), opening, .11)
    window(centre, .026, 1.52, 2.20)
    window(centre, .027, 2.69, 3.79)
  }
  arch(.895, .042, .09, 2.31, .57)

  // Rail, slab and underside brackets of the balcony above the portal.
  strip(.366, .629, 4.08, 4.34, shadow, .10)
  strip(.366, .629, 4.27, 4.42, trim, .14)
  strip(.366, .629, 4.42, 4.79, shadow, .10)
  strip(.366, .629, 4.73, 4.84, trim, .14)
  for (const centre of [.374, .436, .498, .560, .622]) {
    paint([[centre - .006, 4.04], [centre + .006, 4.04],
      [centre + .010, 4.30], [centre - .010, 4.30]], trim, .14)
    strip(centre - .005, centre + .005, 4.42, 4.75, trim, .14)
  }
  for (let i = 1; i < 12; i++) {
    const centre = .374 + i * .02067
    if (i % 3) strip(centre - .002, centre + .002, 4.43, 4.73, trim, .13)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'barbarigo-1913-frontage'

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
