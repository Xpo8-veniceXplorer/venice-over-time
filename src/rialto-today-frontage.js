import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

const tile = { x: 35013, y: 23461 }
const grid = (x, y) => /** @type {[number, number]} */ ([tile.x * 4096 + x, tile.y * 4096 + y])

export const rialtoTodayFrontage = {
  id: 'rialto-today-bridge-facing-house',
  edition: 'today',
  editionIndex: 7,
  wallId: 'ctrn-2847779-7af0516f14ca3c0f',
  tileKey: `${tile.x}/${tile.y}`,
  // Short northwest edge of CTRN 2847779, beside the east landing.
  start: grid(2923, 3231),
  end: grid(3029, 3188),
  height: 20.62,
}

export const rialtoTodaySources = [
  {
    title: { en: 'Rialto from the north · 5 April 2024', it: 'Rialto da nord · 5 aprile 2024' },
    url: 'https://commons.wikimedia.org/wiki/File:Pont_du_Rialto_vu_depuis_le_grand_canal.jpg',
    rights: { en: 'Alex Sirac · CC BY 4.0', it: 'Alex Sirac · CC BY 4.0' },
  },
  {
    title: { en: 'Rialto from the southwest · 11 December 2024', it: 'Rialto da sud-ovest · 11 dicembre 2024' },
    url: 'https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Venice_1.jpg',
    rights: { en: 'kallerna · CC BY-SA 4.0', it: 'kallerna · CC BY-SA 4.0' },
  },
  {
    title: { en: 'Residential footprint 450089509', it: 'Sagoma residenziale 450089509' },
    url: 'https://www.openstreetmap.org/way/450089509',
    rights: { en: 'OpenStreetMap contributors · ODbL', it: 'Contributori OpenStreetMap · ODbL' },
  },
]

/** @param {string} eraId @param {Record<string, unknown>} properties */
export function isRialtoTodayWall(eraId, { building_id, tier, base, height, first, last }) {
  const frontage = rialtoTodayFrontage
  return eraId === frontage.edition && building_id === frontage.wallId && tier === 'wall' && base === 0 &&
    height === frontage.height && first === frontage.editionIndex && last === frontage.editionIndex
}

// Relative tones and positions fitted to the surveyed proxy. The photographic
// face shows two attic lights above two shuttered arches with pale guards.
const wall = new Color('#d6c6a9')
const trim = new Color('#e0d6c0')
const shadow = new Color('#4c473d')
const shutter = new Color('#6d7355')

/** @param {number} originX @param {number} originY @param {number} metresPerUnit @param {number} fade */
export function rialtoTodayMesh(originX, originY, metresPerUnit, fade) {
  const { start, end, height } = rialtoTodayFrontage
  const x = (start[0] - originX) * metresPerUnit
  const y = (originY - start[1]) * metresPerUnit
  const dx = (end[0] - start[0]) * metresPerUnit
  const dy = (start[1] - end[1]) * metresPerUnit
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  /** @param {number[][]} outline @param {Color} colour @param {number} offset */
  function paint(outline, colour, offset) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, belowEaves] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx - offset * dy / length, y + u * dy + offset * dx / length, height - belowEaves)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {number} left @param {number} right @param {number} top @param {number} bottom
   * @param {Color} colour @param {number} offset
   */
  function rectangle(left, right, top, bottom, colour, offset) {
    paint([[left, bottom], [left, top], [right, top], [right, bottom]], colour, offset)
  }

  // Keep the proxy wall continuous beneath the photographed detail. The
  // coping in the April view is a foreground occlusion, not a wall boundary.
  rectangle(.005, .995, .05, height - .05, wall, .06)
  rectangle(.015, .985, .20, .90, trim, .10)

  // The April image registers from right to left along the tile edge.
  // Drops are below the proxy eaves; the common tiers fit both visible bays.
  for (const centre of [.257, .713]) {
    rectangle(centre - .107, centre + .107, 1.21, 2.93, shutter, .10)
    rectangle(centre - .027, centre + .027, 1.28, 2.86, shadow, .13)
    const left = centre - .062
    const right = centre + .062
    paint([[left, 8.88], [left, 6.28], [centre - .045, 5.53], [centre, 5.22],
      [centre + .045, 5.53], [right, 6.28], [right, 8.88]], shadow, .10)
    rectangle(centre - .109, centre - .052, 6.45, 8.81, shutter, .14)
    rectangle(centre + .052, centre + .109, 6.45, 8.81, shutter, .14)
    rectangle(centre - .080, centre + .080, 9.02, 9.19, trim, .18)
    for (const offset of [-.063, -.021, .021, .063]) {
      rectangle(centre + offset - .009, centre + offset + .009, 9.19, 10.76, trim, .18)
    }
    rectangle(centre - .085, centre + .085, 10.76, 10.95, trim, .18)
  }

  // Trace only the lower crown and the short sides visible above the coping.
  // The diagonal cutoff follows the photographed occlusion across this bay.
  paint([[.662, 12.63], [.662, 12.52], [.678, 12.02], [.697, 11.73],
    [.716, 11.64], [.737, 11.77], [.757, 12.12], [.770, 12.63], [.770, 13.28]], shadow, .10)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: fade })
  const mesh = new Mesh(geometry, material)
  mesh.name = rialtoTodayFrontage.id
  mesh.userData.facadeId = rialtoTodayFrontage.id
  return mesh
}
