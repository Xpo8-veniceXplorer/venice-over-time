import { LatheGeometry, SphereGeometry, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { doganaEvidence } from './dogana-c1729-evidence.js'

// The warehouse wall stands at the 12.4 m that the parcel pipeline estimates for the 1808 roof unit of parcel 5769
// (public/reviews/district-audits/bake-i4-corrections.json). The tower is drawn on a 5 m base and lifted onto it.
export const doganaWarehouseHeight = 12.4
const drawnBase = 5

function belvedere() {
  const g = new LandmarkGeometry()
  // The warehouse wall supplies the base below the terrace. Its roof
  // remains visible around the modeled tower.
  g.box(0, 0, 5, 6.8, 7, 3.1)
  g.box(0, 0, 7.8, 7, 7.2, 0.55, 'trim')
  g.box(0, 0, 8.35, 5.7, 5.6, 6.5)
  g.archedPanel(0, -2.8, 8.45, 1.45, 2.75, 'ink')
  g.box(0, 0, 14.65, 6.3, 6.2, 0.45, 'trim')
  for (const x of [-2.15, -0.72, 0.72, 2.15]) {
    g.box(x, -2.85, 14, 0.47, 0.42, 0.7, 'trim')
  }
  g.box(0, 0, 15.1, 6.8, 6.7, 0.5, 'trim')

  // A four-sided, concave cap rises to the sculptural group's plinth.
  const cap = [[3.15, 0], [2.6, .21], [2.12, .57], [1.7, 1.12], [1.42, 1.68], [1.42, 1.92]]
    .map(([halfWidth, z]) => new Vector2(halfWidth * Math.SQRT2, z))
  g.add(new LatheGeometry(cap, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).translate(0, 0, 15.6), 'stone')
  g.box(0, 0, 17.52, 3.1, 2.96, 0.3, 'trim')

  const sphere = (x, y, z, radius, tone) => g.add(
    new SphereGeometry(radius, 16, 12).translate(x, y, z), tone,
  )
  for (const side of [-1, 1]) {
    const x = side * 0.88
    g.beam([x, -.37, 17.82], [side * 1.16, -.36, 18.58], .33, .35, 'bronze')
    g.beam([side * .58, .42, 17.82], [side * 1.05, .27, 18.58], .33, .35, 'bronze')
    g.beam([side * 1.05, 0, 18.55], [x, 0, 19.29], .52, .40, 'bronze')
    g.beam([x, -.08, 19.12], [side * .83, -.27, 19.83], .25, .25, 'bronze')
    sphere(x, -.08, 19.48, .22, 'bronze')
  }
  sphere(0, 0, 20.47, 1.12, 'gilt')
  g.beam([0, 0, 21.52], [.10, 0, 22.26], .29, .24, 'bronze')
  g.beam([.10, 0, 22.26], [.02, 0, 22.83], .38, .25, 'bronze')
  g.beam([.02, 0, 22.69], [-.58, 0, 23.1], .15, .15, 'bronze')
  sphere(.08, 0, 23.03, .17, 'bronze')
  g.profile([[-.55, 23.08], [-.7, 23.54], [-1.18, 23.17], [-1.26, 22.78], [-.96, 22.63]], 0, .13, 'bronze')
  const model = g.finish('Dogana da Mar belvedere')
  for (const mesh of /** @type {import('three').Mesh[]} */ (model.children)) mesh.geometry.translate(0, 0, doganaWarehouseHeight - drawnBase)
  return model
}

export const doganaC1729 = {
  id: doganaEvidence.id,
  coordinate: /** @type {[number, number]} */ ([12.336856, 45.430914]),
  bearing: -99,
  pickable: true,
  checkExtrusions: true,
  build: belvedere,
}
