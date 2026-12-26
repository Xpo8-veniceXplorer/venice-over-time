import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import {
  donatoAnchor, donatoBearing, donatoBody, donatoBrickColour, donatoChoir, donatoId, donatoLevels, donatoPlinth,
} from './murano-donato.js'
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
// The apse of c. 1160 to c. 1346, in metres above the ground: Rahtgens 1903, figs. 5a-7a, drawn in 1862 before the
// restoration. Fig. 7a (p. 19), the section, is read at its scale bar. The editions from 1500 keep the levels above.
const early = {
  plinth: 0.21, lowerShaft: [0.5, 2.18], lowerSpring: 2.43,
  stringCourse: 4.62, inlay: 4.32,
  galleryFloor: 5.65, upperShaft: [5.9, 7.4], upperSpring: 7.7,
  cornice: 9.65, eaves: 10.1, wallFront: 3.4,
}
/** The roof leans on the high choir wall, behind the chapel fronts, at a pitch of about 26°. */
const earlyApex = [0, donatoChoir.east, 13.3]

function apseSolid(model, points, base, height, tone = brick) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
  model.add(new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).translate(0, 0, base), tone)
}

function arcadeWall(face, width, spring, top, span, rise, depth, y = 0) {
  const edge = width / 2
  const arch = Array.from({ length: 13 }, (_, step) => {
    const angle = Math.PI * (12 - step) / 12
    return [Math.cos(angle) * span / 2, spring + Math.sin(angle) * rise]
  })
  face.profile([[-edge, spring], ...arch, [edge, spring], [edge, top], [-edge, top]], y, depth, brick)
  face.arch(0, y + depth / 2, spring, span, rise, 0.13, 0.12, redBrick, 12)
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

  if (!model.overview) inlay(face, width, index, 3.82, 0.32)
  placeBay(model, face, start, end)
}

function inlay(face, width, index, base, y) {
  // Ruskin counted six triangles in the end bays and seven elsewhere.
  const count = index === 0 || index === 6 ? 6 : 7
  const tile = (width - 0.10) / count
  for (let i = 0; i < count; i++) {
    const x = tile * (i - (count - 1) / 2)
    face.profile([[x - tile * 0.39, base], [x + tile * 0.39, base], [x, base + 0.27]], y, 0.04, marble)
  }
}

function placeBay(model, face, start, end) {
  const angle = Math.atan2(end[1] - start[1], end[0] - start[0])
  const x = (start[0] + end[0]) / 2
  const y = (start[1] + end[1]) / 2
  for (const [tone, parts] of face.parts) {
    // Keep the two arcades together at city scale. The inlay is close-view only.
    const batch = model.parts.get(tone) ?? []
    for (const part of parts) batch.push(part.rotateZ(angle).translate(x, y, 0))
    model.parts.set(tone, batch)
  }
}

/** Triangles from one tip to each side of a ring. A ring in reverse order faces down. */
function cone(model, ring, tip, tone) {
  const triangles = ring.slice(1).flatMap((point, i) => [...tip, ...point, ...ring[i]])
  const cover = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(triangles, 3))
  cover.setAttribute('uv', new Float32BufferAttribute(new Float32Array(triangles.length / 3 * 2), 2))
  cover.computeVertexNormals()
  model.add(cover, tone)
}

/** One bay of the early apse. Local y is 0 on the plinth's outer face and negative towards the church. */
function earlyApseBay(model, start, end, index, recess) {
  const width = Math.hypot(end[0] - start[0], end[1] - start[1])
  const face = new LandmarkGeometry(false)
  const span = width - 0.65
  const pierWidth = (width - span) / 2
  const front = -0.07
  const back = -recess - 0.05
  const [lowerFoot, lowerHead] = early.lowerShaft
  const [upperFoot, upperHead] = early.upperShaft
  for (const side of [-1, 1]) {
    const x = side * (span / 2 + 0.1)
    // The lower piers run back to the wall, so each niche is closed at its sides. The gallery stays open behind its shafts.
    face.box(side * (width - pierWidth) / 2, (back - 0.3) / 2, early.plinth, pierWidth, -0.3 - back, early.lowerSpring - early.plinth, brick)
    face.box(x, -0.22, early.plinth, 0.3, 0.3, lowerFoot - early.plinth, marble)
    face.round(x, -0.22, lowerFoot, 0.13, 0.097, lowerHead - lowerFoot, marble, 10)
    face.box(x, -0.22, lowerHead, 0.3, 0.3, early.lowerSpring - lowerHead, marble)
    face.box(x, -0.2, early.galleryFloor, 0.26, 0.26, upperFoot - early.galleryFloor, marble)
    face.round(x, -0.2, upperFoot, 0.115, 0.09, upperHead - upperFoot, marble, 10)
    face.box(x, -0.2, upperHead, 0.26, 0.26, early.upperSpring - upperHead, marble)
  }
  const lowerDepth = front - back
  arcadeWall(face, width, early.lowerSpring, early.galleryFloor - 0.19, span, span / 2, lowerDepth, front - lowerDepth / 2)
  arcadeWall(face, width, early.upperSpring, early.cornice - 0.18, span, span / 2, 0.4, front - 0.2)
  if (!model.overview) inlay(face, width, index, early.inlay, front + 0.01)
  placeBay(model, face, start, end)
}

function earlyDonatoApse(model, wallTone, roofTone) {
  const scaled = ratio => donatoPlinth.map(([x, y]) => [x * ratio, y * ratio])
  const recess = donatoPlinth[3][1] - early.wallFront
  // One wall stands behind both arcades, parallel to the seven plinth faces. Its ends run into the east wall.
  const wall = donatoPlinth.map(([x, y], i) => {
    const turn = (3.5 - i) * Math.PI / 8
    const offset = recess / Math.cos(Math.PI / 16)
    return [x + Math.sin(turn) * offset, y - Math.cos(turn) * offset]
  })
  apseSolid(model, donatoPlinth, 0, early.plinth)
  apseSolid(model, wall, 0, early.cornice)
  for (let i = 0; i < donatoPlinth.length - 1; i++) earlyApseBay(model, donatoPlinth[i], donatoPlinth[i + 1], i, recess)
  apseSolid(model, scaled(1.02), early.stringCourse, 0.13, redBrick)
  apseSolid(model, scaled(1.02), early.galleryFloor - 0.19, 0.19, redBrick)
  apseSolid(model, scaled(1.03), early.cornice - 0.18, 0.18, redBrick)
  // The raised course carries the roof above the cornice.
  apseSolid(model, donatoPlinth, early.cornice, early.eaves - early.cornice)
  // Plain brick fills the bay between the chapels, from their wall heads to the apse eaves. It is inferred, like the body.
  const { half, east } = donatoChoir
  model.box(0, east / 2, donatoLevels.aisleEaves, half * 2, -east, early.eaves - donatoLevels.aisleEaves, wallTone)
  // The skirt follows the apse to the chapel fronts and then the sides of that bay back to the choir wall.
  const eaves = scaled(1.045)
  // Ruskin's faces end 9 cm behind the fronts on one side, so the last one stops where it meets them.
  const [[x1, y1], [x2, y2]] = eaves.slice(-2)
  eaves[eaves.length - 1] = [x1 + (x2 - x1) * y1 / (y1 - y2), 0]
  const edge = [[-half, east], [-half, 0], ...eaves, [half, 0], [half, east]].map(point => [...point, early.eaves])
  cone(model, edge, earlyApex, roofTone)
  // The underside closes the overhang.
  cone(model, edge.toReversed(), [0, east, early.eaves], roofTone)
}

function buildDonato(overview, nave, roof) {
  const model = new LandmarkGeometry(overview)
  donatoBody(model, nave, roof)
  earlyDonatoApse(model, nave, roof)
  return model.finish('Santi Maria e Donato', donatoFinishes)
}

/** The apse of the editions from 1500 (murano-donato-editions.js), on the plinth Ruskin measured. */
export function donatoApse(model) {
  const inset = (ratio, setback) => donatoPlinth.map(([x, y]) => [x * ratio, y * ratio - setback])
  apseSolid(model, donatoPlinth, 0, 0.27)
  apseSolid(model, inset(0.96, 0.48), 0, galleryFloor)
  apseSolid(model, inset(0.78, 0.50), galleryFloor, cornice - galleryFloor)
  apseSolid(model, donatoPlinth, galleryFloor - 0.18, 0.18)
  for (let i = 0; i < donatoPlinth.length - 1; i++) apseBay(model, donatoPlinth[i], donatoPlinth[i + 1], i)

  const roofEdge = donatoPlinth.map(([x, y]) => [x * 1.045, y * 1.045, cornice - 0.03])
  cone(model, roofEdge, [0, -0.12, 10.3], roof)
}

/** @param {ReturnType<typeof import('./early-sites.js').earlySiteFeatures>['features']} features */
export function earlyDonatoLandmarks(eraId, features) {
  if (!features.some(({ properties }) => properties.id === donatoId)) return []
  return [{
    id: donatoId, coordinate: donatoAnchor, bearing: donatoBearing, pickable: true, checkExtrusions: true,
    build: overview => buildDonato(overview, 'donato-nave',
      eraId === 'c1160' ? 'donato-flanged-roof' : roof),
  }]
}
