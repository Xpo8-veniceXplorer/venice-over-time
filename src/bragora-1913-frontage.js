import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

export const bragora1913 = {
  edition: '1913',
  wallId: 'osm-19269730-85198f5bbbd31cdc',
  // The north-to-south west edge in z16/35015/23462. Align the corner and
  // two visible doors with the mapped run (OSM outer way 138801632). Stop
  // before the drainpipe at the plate's right edge. The crop is approximate.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.34690010547638, 45.43482126087099],
    [12.346916198730469, 45.43464057319997],
  ]),
  end: .64,
  height: 5,
}

// Relative tones in Léon's October 1912 autochrome A 4 010 (IF56337).
// Dimensions fit the 5 m proxy and the colours represent broad families.
const plaster = new Color('#966958')
const worn = new Color('#aa9788')
const wash = new Color('#bfaf9d')
const surround = new Color('#c6b7a3')
const reveal = new Color('#312d28')
const shutter = new Color('#53554c')
const door = new Color('#57473a')
const tiles = new Color('#5b453a')
const tileShadow = new Color('#504034')

// Each row lists only readable openings, from north to south. The plate's
// laundry hides part of the middle row and much of the northern ground floor.
const windowRows = [
  { sill: 4.42, head: 4.86, centres: [.043, .153, .211, .318, .378, .456, .609] },
  { sill: 3.29, head: 3.93, centres: [.041, .143, .204, .375, .462, .521, .602] },
  { sill: 2.05, head: 2.72, centres: [.038, .143, .203, .315, .376, .455, .516, .603] },
  { sill: .78, head: 1.26, centres: [.205, .371, .526, .601] },
]

// Local coordinates: fraction along the mapped edge, metres inward, height.
/** @typedef {[number, number, number]} Point */

// Fit a narrow strip over the baked roof (540_-540), split at the join of
// its two west-eaves planes. Keep the rest of the schematic roof in place.
const roofJoin = depth => .280 + .03165 * depth
const roofHeight = (u, depth) => u <= roofJoin(depth)
  ? 5.128 + 3.789 * u + .060 * depth
  : 6.602 - 1.470 * u + .227 * depth

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachBragoraFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== bragora1913.edition) return
  const [a, b] = bragora1913.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const { end, height } = bragora1913
  const positions = []
  const colours = []

  /** @param {Color} colour @param {Point[]} outline */
  function face(colour, ...outline) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, depth, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx - depth * dy / length, y + u * dy + depth * dx / length, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  function wall(left, right, low, high, colour, offset) {
    face(colour, [left, -offset, low], [right, -offset, low],
      [right, -offset, high], [left, -offset, high])
  }

  wall(.005, end, 0, height, plaster, .045)
  wall(.005, end, 0, .53, worn, .055)
  wall(.005, end, 4.94, height, worn, .055)
  face(worn, [.23, -.055, .54], [.296, -.055, .55], [.283, -.055, .74], [.248, -.055, .71])
  face(wash, [.234, -.056, 1.15], [.266, -.056, 1.17], [.278, -.056, 1.37], [.239, -.056, 1.41])
  face(worn, [.288, -.055, 1.16], [.316, -.055, 1.13], [.331, -.055, 1.32], [.306, -.055, 1.43])

  for (const { sill, head, centres } of windowRows) {
    for (const centre of centres) {
      wall(centre - .023, centre + .023, sill - .035, head + .035, surround, .07)
      wall(centre - .020, centre + .020, sill, head, reveal, .085)
      if (sill > 1 && (centre < .22 || centre === .375 || centre === .376 || centre === .456)) {
        wall(centre - .019, centre - .004, sill, head, shutter, .102)
      }
    }
  }
  wall(.133, .158, .16, .39, reveal, .07)
  for (const centre of [.30, .455]) {
    wall(centre - .032, centre + .032, 0, .85, surround, .07)
    wall(centre - .027, centre + .027, 0, .80, door, .085)
  }

  /** @returns {Point} */
  const tile = (u, depth) => [u, depth, roofHeight(u, depth) + .045]
  /** @type {[number, number, Color][]} */
  const courses = [
    [.01, .28, tiles], [.28, .35, tileShadow], [.35, .66, tiles], [.66, .73, tileShadow], [.73, 1.12, tiles],
  ]
  for (const [low, high, colour] of courses) {
    face(colour, tile(.005, low), tile(roofJoin(low), low), tile(roofJoin(high), high), tile(.005, high))
    face(colour, tile(roofJoin(low), low), tile(end, low), tile(end, high), tile(roofJoin(high), high))
  }

  // The three dark fronts stand above the visible tiled strip. Only the
  // central cap shows a clear peak. Their rises are relative to the proxy.
  for (const [left, right, rise, peak] of [[.125, .203, .40, 0], [.321, .403, .54, .12], [.520, .590, .57, 0]]) {
    const front = .30
    const back = 1.05
    const middle = (left + right) / 2
    const top = roofHeight(middle, front) + rise
    const backTop = Math.max(top, roofHeight(middle, back) + .12)
    face(shutter, tile(left, front), tile(right, front), [right, front, top],
      [middle, front, top + peak], [left, front, top])
    face(reveal, [left, front, top], [middle, front, top + peak],
      [middle, back, backTop + peak], [left, back, backTop])
    face(reveal, [middle, front, top + peak], [right, front, top],
      [right, back, backTop], [middle, back, backTop + peak])
    face(tiles, tile(left, back), tile(left, front), [left, front, top], [left, back, backTop])
    face(tiles, tile(right, front), tile(right, back), [right, back, backTop], [right, front, top])
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  const frontage = new Mesh(geometry, material)
  frontage.name = 'bragora-1913-frontage'
  function update() {
    frontage.visible = map.getZoom() >= 16.5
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
