import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { donatoAnchor, donatoBearing, donatoBrickColour, donatoId, donatoPlinth, naveLength, naveWidth } from './murano-donato.js'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }

export const donatoFinishes = {
  'donato-brick': donatoBrickColour,
  'donato-nave': donatoBrickColour,
  'donato-red-brick': '#904e3c',
  'donato-marble': '#dacbb4',
  'donato-roof': '#857267',
  // c. 1160 roofs the church of 1141 in reused Roman flanged tiles (period-materials.js).
  'donato-flanged-roof': appearance.materials['roman-flanged-roof-tile'].baseColor,
}
const brick = 'donato-brick'
const redBrick = 'donato-red-brick'
const marble = 'donato-marble'
const roof = 'donato-roof'
const galleryFloor = 5
const cornice = 8.9

function apseSolid(model, points, base, height) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
  model.add(new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).translate(0, 0, base), brick)
}

function arcadeWall(face, width, spring, top, span, rise, depth) {
  const edge = width / 2
  const arch = Array.from({ length: 13 }, (_, step) => {
    const angle = Math.PI * (12 - step) / 12
    return [Math.cos(angle) * span / 2, spring + Math.sin(angle) * rise]
  })
  face.profile([[-edge, spring], ...arch, [edge, spring], [edge, top], [-edge, top]], 0, depth, brick)
  face.arch(0, depth / 2, spring, span, rise, 0.13, 0.12, redBrick, 12)
}

function apseBay(model, start, end, index) {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const width = Math.hypot(dx, dy)
  const face = new LandmarkGeometry(false)
  const span = width - 0.65
  const pierWidth = (width - span) / 2
  const shaftX = span / 2 + 0.1

  // The lower arcade frames solid recessed niches. The higher arcade stands
  // forward of the apse wall and leaves the area between its shafts open.
  for (const x of [-shaftX, shaftX]) {
    face.box(Math.sign(x) * (width - pierWidth) / 2, 0, 0.26, pierWidth, 0.58, 1.87, brick)
    face.round(x, 0.34, 0.30, 0.13, 0.097, 1.68, marble, 10)
    face.box(x, 0.34, 1.98, 0.31, 0.30, 0.15, marble)
    face.round(x, 0.27, galleryFloor, 0.115, 0.09, 1.81, marble, 10)
    face.box(x, 0.27, 6.81, 0.27, 0.27, 0.17, marble)
  }
  arcadeWall(face, width, 2.13, galleryFloor, span, span / 2, 0.62)
  arcadeWall(face, width, 6.98, cornice, span, span / 2, 0.48)
  face.box(0, 0.06, 4.12, width, 0.66, 0.13, redBrick)
  face.box(0, 0.03, 4.81, width, 0.72, 0.19, redBrick)
  face.box(0, 0.09, 8.72, width, 0.64, 0.18, redBrick)

  if (!model.overview) {
    // Ruskin counted six triangles in the end bays and seven elsewhere.
    const count = index === 0 || index === 6 ? 6 : 7
    const tile = (width - 0.10) / count
    for (let i = 0; i < count; i++) {
      const x = tile * (i - (count - 1) / 2)
      face.profile([[x - tile * 0.39, 3.82], [x + tile * 0.39, 3.82], [x, 4.09]], 0.32, 0.04, marble)
    }
  }
  const angle = Math.atan2(dy, dx)
  const x = (start[0] + end[0]) / 2
  const y = (start[1] + end[1]) / 2
  for (const [tone, parts] of face.parts) {
    // Keep the two arcades together at city scale. The inlay is close-view only.
    const batch = model.parts.get(tone) ?? []
    for (const part of parts) batch.push(part.rotateZ(angle).translate(x, y, 0))
    model.parts.set(tone, batch)
  }
}

function buildDonato(overview, nave, roof) {
  const model = new LandmarkGeometry(overview)
  // Ruskin's plan identifies a nave and aisles. Their exterior elevations are
  // schematic masses behind the documented eastern termination.
  const centre = -naveLength / 2
  model.box(0, centre, 0, naveWidth, naveLength, 6.6, nave)
  model.box(0, centre, 6.6, 11, naveLength, 4.5, nave)
  model.gable(0, centre, 11.1, 11, naveLength, 3, roof)
  model.profile([[-11.5, 6.6], [-5.5, 6.6], [-5.5, 8.25]], centre, naveLength, roof)
  model.profile([[5.5, 6.6], [11.5, 6.6], [5.5, 8.25]], centre, naveLength, roof)
  donatoApse(model, roof)
  return model.finish('Santi Maria e Donato', donatoFinishes)
}

/** The apse Ruskin measured, on its plinth at the canal end. The later editions draw it too (murano-donato-editions.js). */
export function donatoApse(model, roofTone = roof) {
  const inset = (ratio, setback) => donatoPlinth.map(([x, y]) => [x * ratio, y * ratio - setback])
  apseSolid(model, donatoPlinth, 0, 0.27)
  apseSolid(model, inset(0.96, 0.48), 0, galleryFloor)
  apseSolid(model, inset(0.78, 0.50), galleryFloor, cornice - galleryFloor)
  apseSolid(model, donatoPlinth, galleryFloor - 0.18, 0.18)
  for (let i = 0; i < donatoPlinth.length - 1; i++) apseBay(model, donatoPlinth[i], donatoPlinth[i + 1], i)

  const roofEdge = donatoPlinth.map(([x, y]) => [x * 1.045, y * 1.045, cornice - 0.03])
  const triangles = roofEdge.slice(1).flatMap((point, i) => [0, -0.12, 10.3, ...point, ...roofEdge[i]])
  const cover = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(triangles, 3))
  cover.setAttribute('uv', new Float32BufferAttribute(new Float32Array(triangles.length / 3 * 2), 2))
  cover.computeVertexNormals()
  model.add(cover, roofTone)
}

/** @param {ReturnType<typeof import('./early-sites.js').earlySiteFeatures>['features']} features */
export function earlyDonatoLandmarks(eraId, features) {
  if (!features.some(({ properties }) => properties.id === donatoId)) return []
  return [{
    id: donatoId, coordinate: donatoAnchor, bearing: donatoBearing, pickable: true, checkExtrusions: true,
    build: overview => buildDonato(overview, ['c1160', 'c1200'].includes(eraId) ? 'donato-nave' : brick,
      eraId === 'c1160' ? 'donato-flanged-roof' : roof),
  }]
}
