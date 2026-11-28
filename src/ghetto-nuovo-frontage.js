import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

export const ghettoNuovoFrontage = {
  id: 'ghetto-nuovo-west-apartments',
  wallId: 'osm-22985720-c726e98f86a3f8f3',
  // Campo edge of OSM way 138841474 in city tile 16/35011/23459.
  // From the southern corner towards the memorial, with the campo on the right.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.32640266418457, 45.445401773615],
    [12.326542139053345, 45.445537263578615],
  ]),
  wallHeight: 15,
  start: 0.53,
}

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {maplibregl.MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachGhettoNuovoFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== 'today' && eraId !== '1997') return
  const { id, edge, wallHeight, start } = ghettoNuovoFrontage
  const [a, b] = edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point, wallHeight))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)

  /** @param {number} left @param {number} right @param {number} bottom @param {number} top @param {number} offset */
  function quad(left, right, bottom, top, offset) {
    return [[left, bottom], [right, bottom], [right, top], [left, bottom], [right, top], [left, top]]
      .flatMap(([u, v]) => [
        x + u * dx + offset * dy / length,
        y + u * dy - offset * dx / length,
        v * (a.z + u * (b.z - a.z)) / scale,
      ])
  }

  // This plane limits the evidence pick to the photographed section in both editions.
  const pickGeometry = new BufferGeometry()
  pickGeometry.setAttribute('position', new Float32BufferAttribute(quad(start, 0.99, 0, 0.99, 0.18), 3))
  const pickMaterial = new MeshBasicMaterial({ visible: false })
  const frontage = new Mesh(pickGeometry, pickMaterial)
  frontage.userData.facadeId = id

  if (eraId === 'today') {
    const positions = []
    const colours = []
    // The opening pattern follows R05 and R06. Widths, heights and tones are illustrative.
    const surround = new Color('#d5c9b6')
    const opening = new Color('#485048')
    for (const [bottom, height] of [[0.58, 0.123], [0.79, 0.123]]) {
      for (const centre of [0.57, 0.72, 0.81, 0.945]) {
        const lower = bottom === 0.79 && centre === 0.72 ? bottom - 0.039 : bottom
        positions.push(...quad(centre - 0.032, centre + 0.032, lower - 0.008, bottom + height + 0.008, 0.10),
          ...quad(centre - 0.025, centre + 0.025, lower, bottom + height, 0.14))
        for (let i = 0; i < 6; i++) colours.push(surround.r, surround.g, surround.b)
        for (let i = 0; i < 6; i++) colours.push(opening.r, opening.g, opening.b)
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
    frontage.add(new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true })))
  }

  function update() {
    frontage.visible = map.getZoom() >= 16
  }
  update()
  map.on('zoom', update)
  scene.add(frontage)
  return () => {
    map.off('zoom', update)
    scene.remove(frontage)
    frontage.traverse(part => {
      if (part instanceof Mesh) {
        part.geometry.dispose()
        part.material.dispose()
      }
    })
  }
}
