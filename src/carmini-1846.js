import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'

export const carminiEdition = '1846'
export const carminiPlaceId = 'santa-maria-dei-carmini'
export const carminiTowerId = 'santa-maria-dei-carmini-campanile'
export const carminiDrawId = 'osm-8180401322-029202a202400220'

function tower(overview) {
  const g = new LandmarkGeometry()
  // Local model levels are schematic. The modern plan guides the shaft width
  // and bearing, and Levi's 1890 plate guides the sequence of the upper parts.
  const half = 3
  const shaftTop = 32
  const belfrySill = 33.1
  const spring = 37.3
  const belfryTop = 40
  g.box(0, 0, 0, 5.75, 5.75, shaftTop, 'brick')
  for (const x of [-2.65, 2.65]) {
    for (const y of [-2.65, 2.65]) g.box(x, y, 0, .7, .7, shaftTop, 'brick')
  }
  g.box(0, 0, shaftTop, 6.55, 6.55, .45, 'trim')
  g.box(0, 0, shaftTop + .45, 6, 6, belfrySill - shaftTop - .45, 'brick')
  g.box(0, 0, belfryTop - .15, 6.65, 6.65, .55, 'trim')

  const steps = overview ? 6 : 14
  const radius = .8
  // The 1890 drawing shows paired round-headed bays on the visible faces.
  // Use the same schematic openings on the other faces.
  const profile = [[-half, belfryTop], [-half, belfrySill]]
  for (const center of [-1.23, 1.23]) {
    profile.push([center - radius, belfrySill])
    for (let i = 0; i <= steps; i++) {
      const angle = Math.PI * (1 - i / steps)
      profile.push([center + radius * Math.cos(angle), spring + radius * Math.sin(angle)])
    }
    profile.push([center + radius, belfrySill])
  }
  profile.push([half, belfrySill], [half, belfryTop])
  const face = new Shape(profile.map(([x, z]) => new Vector2(x, z)))
  for (let side = 0; side < 4; side++) {
    const wall = new ExtrudeGeometry(face, { depth: .6, bevelEnabled: false })
    wall.rotateX(Math.PI / 2).translate(0, half, 0).rotateZ(side * Math.PI / 2)
    g.add(wall, 'brick')
  }
  const model = g.finish('Santa Maria dei Carmini campanile')

  const turret = new LandmarkGeometry()
  const angle = Math.PI / 8
  turret.round(0, 0, 40.4, 2.25, 2.25, 4.3, 'brick', 8, angle)
  turret.round(0, 0, 44.7, 2.43, 2.49, .45, 'trim', 8, angle)
  model.add(turret.finish('Polygonal turret'))

  const roof = new LandmarkGeometry()
  roof.round(0, 0, 45.15, 2.49, .64, 1.18, 'undetermined', 8, angle)
  model.add(roof.finish('Shallow crown'))

  const statue = new LandmarkGeometry()
  statue.round(0, 0, 46.33, .64, .43, .63, 'undetermined', 8, angle)
  statue.round(0, 0, 46.96, .38, .27, 1.25, 'undetermined', 8)
  statue.round(0, 0, 48.21, .18, .2, .34, 'undetermined', 8)
  model.add(statue.finish('Schematic summit figure'))
  return model
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const carminiLandmark = {
  id: carminiTowerId, coordinate: [12.3222072, 45.4330421], bearing: 61, checkExtrusions: true, build: tower,
}
