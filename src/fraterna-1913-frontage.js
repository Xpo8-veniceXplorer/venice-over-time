import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

export const fraternaFrontage = {
  id: 'castello-fraterna-1913-west-fragment',
  edition: '1913',
  editionIndex: 5,
  wallId: 'osm-20223010-4d073c9cbcd833a1',
  tileKey: '35015/23462',
  proxyHeight: 15,
  // Tile 16/35015/23462, north to south from [1516, 1224] to [1524, 1324].
  edge: [[12.345172762870789, 45.43585643950098], [12.345183491706848, 45.43576233313746]],
}

/** @param {Record<string, unknown>} properties */
export function isFraternaWall(properties) {
  const { wallId, editionIndex, proxyHeight } = fraternaFrontage
  return properties.building_id === wallId && properties.tier === 'wall' &&
    properties.first === editionIndex && properties.last === editionIndex &&
    properties.base === 0 && properties.height === proxyHeight
}

/** @param {maplibregl.MercatorCoordinate} origin @param {number} scale */
export function fraternaFrontageMesh(origin, scale) {
  const [a, b] = fraternaFrontage.edge.map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []
  // Fit the photographed crop to the proxy. Fractions, heights and tints are illustrative.
  const north = .015
  const crop = .59
  const wall = new Color('#aaa3a4')
  const ground = new Color('#cabba2')
  const opening = new Color('#3c3836')
  const surround = new Color('#bdb4aa')
  const blue = new Color('#596b88')
  const green = new Color('#4f564a')

  /** @param {number[][]} outline @param {Color} colour */
  function face(outline, depth, colour) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx + depth * dy / length, y + u * dy - depth * dx / length, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  function strip(left, right, bottom, top, depth, colour) {
    const end = Math.min(right, crop)
    if (left < end) face([[left, bottom], [end, bottom], [end, top], [left, top]], depth, colour)
  }

  /** @param {Color} colour */
  function arch(centre, halfWidth, bottom, spring, rise, depth, colour) {
    const end = Math.min(centre + halfWidth, crop)
    const startAngle = end === crop ? Math.acos((end - centre) / halfWidth) : 0
    const outline = [[centre - halfWidth, bottom], [end, bottom]]
    for (let i = 0; i <= 12; i++) {
      const angle = startAngle + (Math.PI - startAngle) * i / 12
      outline.push([centre + halfWidth * Math.cos(angle), spring + rise * Math.sin(angle)])
    }
    face(outline, depth, colour)
  }

  strip(north, crop, 3.1, 10.25, .035, wall)
  strip(north, crop, .06, 3.1, .035, ground)
  for (const centre of [.14, .42, .60]) {
    arch(centre, .055, 3.52, 5.08, .60, .05, surround)
    arch(centre, .043, 3.61, 5.06, .48, .065, opening)
    strip(centre - .071, centre - .043, 3.61, 5.05, .065, blue)
    strip(centre + .043, centre + .071, 3.61, 5.05, .065, blue)
    strip(centre - .055, centre + .055, 7.12, 9.04, .05, surround)
    strip(centre - .043, centre + .043, 7.21, 8.95, .065, opening)
    strip(centre - .071, centre - .043, 7.21, 8.95, .065, green)
    strip(centre + .043, centre + .071, 7.21, 8.95, .065, green)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .95 }))
  mesh.userData.facadeId = fraternaFrontage.id
  return mesh
}
