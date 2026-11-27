import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'
import { evidenceCard } from './evidence-cards/index.js'

const { MercatorCoordinate } = maplibregl
const id = 'sant-elena-calle-bainsizza-1'

export const santElenaFrontage = {
  id,
  edition: 'today',
  wallId: 'osm-1388002970-7713250e7ddb8329',
  tileKey: '35018/23464',
  // The Calle Bainsizza edge starts at the corner with Viale IV Novembre.
  edge: [[12.36037015914917, 45.427005990522304], [12.360767126083374, 45.42706246312008]],
  proxyHeight: 11,
  sources: evidenceCard(id).sources,
}

/** @param {maplibregl.MercatorCoordinate} origin @param {number} scale @param {number} fade */
export function santElenaFrontageMesh(origin, scale, fade) {
  const [a, b] = santElenaFrontage.edge.map(([lng, lat]) => MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const east = dx / length
  const north = dy / length
  const positions = []
  const colours = []

  // Metres along the wall from the corner, heights above atlas zero, and
  // shallow offsets toward the street. The photograph supplies no scale.
  /** @param {number} from @param {number} to @param {number} low @param {number} high
   * @param {number} offset @param {string} tone */
  function strip(from, to, low, high, offset, tone) {
    const colour = new Color(tone)
    for (const [u, z] of [[from, low], [to, low], [to, high], [from, low], [to, high], [from, high]]) {
      positions.push(x + u * east + offset * north, y + u * north - offset * east, z)
      colours.push(colour.r, colour.g, colour.b)
    }
  }

  strip(.06, 4.45, 2.78, 3.30, .04, '#c6c0b4') // Fascia above the ground level.
  strip(.06, 4.45, 3.26, 3.40, .12, '#e0d8c6') // Projecting course.
  strip(.06, 4.45, 3.23, 3.28, .13, '#a49b8a') // Shadow below the course.
  strip(2.16, 3.18, 4.05, 5.62, .045, '#424140') // Opening. The head height is illustrative.
  strip(1.76, 2.16, 4.07, 5.60, .08, '#35414a')
  strip(3.18, 3.58, 4.07, 5.60, .08, '#35414a')
  strip(1.90, 2.02, 3.86, 4.05, .09, '#bcb5a8')
  strip(3.32, 3.44, 3.86, 4.05, .09, '#bcb5a8')
  strip(1.72, 3.62, 4.01, 4.12, .17, '#e0d8c6')

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, opacity: fade })
  const mesh = new Mesh(geometry, material)
  mesh.userData.facadeId = santElenaFrontage.id
  return mesh
}
