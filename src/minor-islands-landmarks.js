import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import {
  churchEaves, churchRidge, povegliaAnchor, povegliaBearing, povegliaTop, povegliaTowerEditions, povegliaTowerId,
  sanLazzaroAnchor, sanLazzaroBearing, sanLazzaroChurchEditions, sanLazzaroChurchId, sanLazzaroTowerEditions,
  sanLazzaroTowerId, towerTop,
} from './minor-islands-evidence.js'

export { povegliaTowerId, sanLazzaroChurchId, sanLazzaroTowerId } from './minor-islands-evidence.js'

// San Lazzaro's mapped tower outline, 6.46 m along its long sides and 5.04 m across.
const towerWidth = 6.46
const towerDepth = 5.04

/** A semicircular arch ring over an opening, in a face's x and z. */
function archPoints(x, spring, span, thickness, steps = 8) {
  const outer = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * i / steps
    return [x + Math.cos(angle) * (span / 2 + thickness), spring + Math.sin(angle) * (span / 2 + thickness)]
  })
  const inner = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (steps - i) / steps
    return [x + Math.cos(angle) * span / 2, spring + Math.sin(angle) * span / 2]
  })
  return [...outer, ...inner]
}

/**
 * A shaft to the sill, a recessed belfry between corner piers with paired round-headed openings on every face, and a
 * cornice at its top. @param {LandmarkGeometry} g
 */
function shaftAndBelfry(g, width, depth, sill, belfryTop) {
  g.box(0, 0, 0, width, depth, sill, 'undetermined')
  g.box(0, 0, sill, width + 0.3, depth + 0.3, 0.4, 'trim')
  g.box(0, 0, sill + 0.4, width - 1.2, depth - 1.2, belfryTop - sill - 0.4, 'ink')
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    g.box(x * (width / 2 - 0.45), y * (depth / 2 - 0.45), sill + 0.4, 0.9, 0.9, belfryTop - sill - 0.4, 'undetermined')
  }
  if (!g.overview) {
    // Each face has a mid pier and the arched heads of its two openings. A side face is drawn as a front face turned
    // a quarter: the profile's x becomes y, and its extrusion centre y becomes −x.
    for (const [span, across, rotation] of [[width, depth, 0], [depth, width, Math.PI / 2]]) {
      const opening = (span - 1.8 - 0.5) / 2
      const spring = belfryTop - 1.2 - opening / 2
      for (const side of [-1, 1]) {
        const y = side * (across / 2 - 0.3)
        if (rotation) g.box(-y, 0, sill + 0.4, 0.6, 0.5, belfryTop - sill - 0.4, 'undetermined')
        else g.box(0, y, sill + 0.4, 0.5, 0.6, belfryTop - sill - 0.4, 'undetermined')
        for (const x of [-1, 1]) g.profile(archPoints(x * (opening + 0.5) / 2, spring, opening, 0.25), y, 0.6, 'trim', 'trim', rotation)
      }
    }
  }
  g.box(0, 0, belfryTop, width + 0.5, depth + 0.5, 0.6, 'trim')
}

/** Mekhitar's bell tower. Only the top is measured; the levels below it are proportioned. @param {boolean} overview */
function tower(overview) {
  const g = new LandmarkGeometry(overview)
  // The 2008 surface model returns about 20–23 m over the belfry's shoulders and 34.2 m at the finial.
  const sill = 15.6
  const belfryTop = 20.4
  const drum = belfryTop + 0.6
  const capBase = drum + 3
  const capTop = towerTop - 2.8
  shaftAndBelfry(g, towerWidth, towerDepth, sill, belfryTop)
  // The “hint of oriental taste” at the top (1847): an octagonal drum and a bulbous cap with a finial.
  g.round(0, 0, drum, 2.4, 2.4, capBase - drum, 'undetermined', 8, Math.PI / 8)
  const profile = [[2.45, 0], [2.9, 0.18], [3.05, 0.4], [2.85, 0.6], [2.2, 0.76], [1.2, 0.88], [0.45, 0.96], [0, 1]]
  const cap = new LatheGeometry(profile.map(([r, t]) => new Vector2(r, t * (capTop - capBase))), overview ? 8 : 16)
  g.add(cap.rotateX(Math.PI / 2).translate(0, 0, capBase), 'undetermined')
  g.round(0, 0, capTop, 0.35, 0.12, 1.2, 'trim', 8)
  g.box(0, 0, capTop + 1.2, 0.18, 0.18, towerTop - capTop - 1.2, 'iron')
  g.box(0, 0, towerTop - 1.1, 0.9, 0.16, 0.16, 'iron')
  return g.finish('San Lazzaro degli Armeni bell tower')
}

// The church's mapped outline (way 326955044) in metres about the tower's centre, along the nave axis 10° north of
// east: the nave from the west front to the 1899 apse, and a lower range on its north side towards the tower.
const churchBearing = -10
const churchOutline = [[-19.99, -17.37], [-24.6, -17.18], [-25.01, -3.57], [-12.83, -3.52], [-12.96, 0.53], [-4.08, 0.49],
  [-4.1, -3.22], [2.68, -3.29], [2.85, -6.06], [8.21, -5.96], [10.4, -8.22], [10.42, -11.81], [7.81, -13.96], [2.4, -14.28],
  [2.52, -17.39], [-3, -17.26]]

/** The church in 1913: the outline's walls to the measured eaves and a pitched roof to the measured ridge. */
function church() {
  const g = new LandmarkGeometry()
  const shape = new Shape(churchOutline.map(([x, y]) => new Vector2(x, y)))
  g.add(new ExtrudeGeometry(shape, { depth: churchEaves, bevelEnabled: false }), 'undetermined')
  // The nave roof runs along the axis over x −25.0 to 2.5 and y −17.3 to −3.5.
  const ridge = churchRidge - churchEaves
  g.profile([[-17.35, churchEaves], [-3.45, churchEaves], [-10.4, churchEaves + ridge]], 11.25, 27.6, 'roof', 'roof', Math.PI / 2)
  // Lower caps over the apse and the north range.
  g.round(6.6, -10.1, churchEaves, 4, 0.4, ridge * 0.7, 'roof', 8, Math.PI / 8)
  g.profile([[-3.55, churchEaves], [0.55, churchEaves], [-1.5, churchEaves + 1.1]], 8.5, 8.9, 'roof', 'roof', Math.PI / 2)
  return g.finish('San Lazzaro degli Armeni church')
}

// Poveglia's mapped tower outline, 5.74 m by 6.1 m.
const povegliaWidth = 5.74
const povegliaDepth = 6.1

/** San Vitale's bell tower on Poveglia with the pyramid roof of Visentini's plate. @param {boolean} overview */
function povegliaTower(overview) {
  const g = new LandmarkGeometry(overview)
  // The 2008 surface model returns about 26–32 m over the belfry and its roof, and 35.5 m at the tip.
  const sill = 24.5
  const belfryTop = 29
  shaftAndBelfry(g, povegliaWidth, povegliaDepth, sill, belfryTop)
  const spire = povegliaTop - 0.6 - belfryTop - 0.6
  g.round(0, 0, belfryTop + 0.6, Math.hypot(povegliaWidth, povegliaDepth) / 2, 0.15, spire, 'roof', 4, Math.atan2(povegliaDepth, povegliaWidth))
  g.box(0, 0, povegliaTop - 0.6, 0.16, 0.16, 0.6, 'iron')
  return g.finish('Poveglia bell tower')
}

/** The minor islands' modelled landmarks in an edition. @param {string} eraId */
export function minorIslandsLandmarks(eraId) {
  /** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>} */
  const parts = []
  if (sanLazzaroTowerEditions.includes(eraId)) {
    parts.push({ id: sanLazzaroTowerId, coordinate: sanLazzaroAnchor, bearing: sanLazzaroBearing, pickable: true, checkExtrusions: true, build: tower })
  }
  if (sanLazzaroChurchEditions.includes(eraId)) {
    parts.push({ id: sanLazzaroChurchId, coordinate: sanLazzaroAnchor, bearing: churchBearing, pickable: true, checkExtrusions: true, build: church })
  }
  if (povegliaTowerEditions.includes(eraId)) {
    parts.push({ id: povegliaTowerId, coordinate: povegliaAnchor, bearing: povegliaBearing, pickable: true, checkExtrusions: true, build: povegliaTower })
  }
  return parts
}
