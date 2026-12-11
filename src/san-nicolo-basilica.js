import { ConeGeometry, ExtrudeGeometry, Shape, Vector2 } from 'three'
import { sanNicoloAisles, sanNicoloApse, sanNicoloLength } from './early-san-nicolo.js'

/**
 * The Romanesque basilica's walls and roofs in its local frame. It stands in c. 1200 and c. 1346 and, unchanged in plan
 * until the church of 1627–1628, in 1500 (src/lido-san-nicolo.js).
 * @param {import('./landmark-geometry.js').LandmarkGeometry} geometry
 */
export function sanNicoloBasilica(geometry) {
  for (const { centre, radius } of sanNicoloAisles) {
    const outline = [[centre - radius, 0], [centre + radius, 0], ...sanNicoloApse(centre, radius)]
    const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
    const walls = new ExtrudeGeometry(shape, { depth: centre === 0 ? 9 : 6.75, bevelEnabled: false })
    if (centre === 0) {
      geometry.add(walls, 'wall')
      geometry.gable(0, sanNicoloLength / 2, 9, radius * 2, sanNicoloLength, 2, 'wall', 'roof')
      const apseCap = new ConeGeometry(radius, 2, 16, 1, false, Math.PI / 2, Math.PI)
      geometry.add(apseCap.rotateX(Math.PI / 2).translate(0, sanNicoloLength, 10), 'roof')
    } else {
      const vertices = walls.getAttribute('position')
      for (let i = 0; i < vertices.count; i++) {
        if (vertices.getZ(i) > 0) vertices.setZ(i, 6.75 + (7 - Math.abs(vertices.getX(i))) * 0.25)
      }
      walls.computeVertexNormals()
      geometry.add(walls, 'wall', 'roof')
    }
  }
}
