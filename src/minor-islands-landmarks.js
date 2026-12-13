import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import {
  churchEaves, churchRidge, povegliaAnchor, povegliaBearing, povegliaTop, povegliaTowerEditions, povegliaTowerId,
  sanLazzaroAnchor, sanLazzaroBearing, sanLazzaroChurchEditions, sanLazzaroChurchId, sanLazzaroTowerEditions,
  sanLazzaroCloisterEditions, sanLazzaroCloisterId, sanLazzaroTowerId, towerTop,
} from './minor-islands-evidence.js'

export { povegliaTowerId, sanLazzaroChurchId, sanLazzaroTowerId } from './minor-islands-evidence.js'

/** The solid head over a round-headed opening, from its semicircle to the stage top, in a face's x and z. */
function openingHead(x, spring, span, top) {
  const arc = Array.from({ length: 9 }, (_, i) => {
    const angle = Math.PI * (1 - i / 8)
    return [x + Math.cos(angle) * span / 2, spring + Math.sin(angle) * span / 2]
  })
  return [[x + span / 2, top], [x - span / 2, top], ...arc]
}

/**
 * A belfry stage between corner piers on a square shaft of side `width`, with `count` round-headed openings on every
 * face, recessed in shadow. A side face is drawn as a front face turned a quarter: the profile's x becomes y and its
 * extrusion centre y becomes −x. @param {LandmarkGeometry} g
 */
function belfry(g, width, sill, top, count, tone) {
  const pier = 0.8
  const inner = 0.45
  const opening = (width - 2 * pier - (count - 1) * inner) / count
  const spring = top - 0.5 - opening / 2
  g.box(0, 0, sill, width - 1.1, width - 1.1, top - sill, 'ink')
  for (const x of [-1, 1]) for (const y of [-1, 1]) g.box(x * (width - pier) / 2, y * (width - pier) / 2, sill, pier, pier, top - sill, tone)
  if (g.overview) return
  for (const rotation of [0, Math.PI / 2]) {
    for (const side of [-1, 1]) {
      const y = side * (width / 2 - 0.3)
      for (let index = 0; index < count; index++) {
        const x = -width / 2 + pier + opening / 2 + index * (opening + inner)
        // The piers between openings, and the arch over each.
        if (index) {
          const between = x - opening / 2 - inner / 2
          if (rotation) g.box(-y, between, sill, 0.6, inner, top - sill, tone)
          else g.box(between, y, sill, inner, 0.6, top - sill, tone)
        }
        g.profile(openingHead(x, spring, opening, top), y, 0.6, tone, tone, rotation)
      }
    }
  }
}

/**
 * Mekhitar's bell tower. Today it is drawn as the photographs of 2013–2021 show it: a brick shaft, a pale stone belfry
 * with three round-headed openings a face, a square attic and a fluted metal onion with a lantern, a second bulb and a
 * cross. Earlier editions keep only the silhouette the 1847 account supports, a square shaft, an attic and an onion cap,
 * in neutral tones. The shaft is square on the outline's 5.04 m side. Only the top is measured; the levels are
 * proportioned from the photographs. @param {boolean} overview @param {boolean} photographed
 */
function tower(overview, photographed) {
  const g = new LandmarkGeometry(overview)
  const width = 5.04
  const sill = 20.1
  const belfryTop = 24
  const attic = 24.6
  const capBase = 26.9
  const onionTop = 31
  const bulbTop = 32.6
  const profile = [[2.05, 0], [2.4, 0.2], [2.5, 0.42], [2.25, 0.66], [1.5, 0.84], [0.7, 0.95], [0.45, 1]]
  const bulb = [[0.45, 0], [0.75, 0.3], [0.7, 0.6], [0.3, 0.85], [0.1, 1]]
  const cap = (/** @type {string} */ tone) => {
    const onion = new LatheGeometry(profile.map(([r, t]) => new Vector2(r, t * (onionTop - capBase))), overview ? 8 : 16)
    g.add(onion.rotateX(Math.PI / 2).translate(0, 0, capBase), tone)
    const lantern = new LatheGeometry(bulb.map(([r, t]) => new Vector2(r, t * (bulbTop - onionTop))), overview ? 6 : 12)
    g.add(lantern.rotateX(Math.PI / 2).translate(0, 0, onionTop), tone)
    g.box(0, 0, bulbTop, 0.14, 0.14, towerTop - bulbTop, tone)
  }
  if (!photographed) {
    g.box(0, 0, 0, width, width, attic, 'undetermined')
    g.box(0, 0, attic, width - 0.4, width - 0.4, capBase - attic, 'undetermined')
    cap('undetermined')
    return g.finish('San Lazzaro degli Armeni bell tower')
  }
  g.box(0, 0, 0, width, width, sill, 'brick')
  if (!overview) for (const x of [-1, 1]) for (const y of [-1, 1]) g.box(x * (width / 2 - 0.25), y * (width / 2 - 0.25), 0, 0.5, 0.5, sill, 'trim')
  g.box(0, 0, sill - 0.5, width + 0.4, width + 0.4, 0.5, 'trim')
  belfry(g, width, sill, belfryTop, 3, 'trim')
  g.box(0, 0, belfryTop, width + 0.6, width + 0.6, 0.6, 'trim')
  g.box(0, 0, attic, width - 0.4, width - 0.4, capBase - attic - 0.3, 'brick')
  g.box(0, 0, capBase - 0.3, width - 0.1, width - 0.1, 0.3, 'trim')
  cap('lead')
  g.box(0, 0, towerTop - 1, 0.9, 0.14, 0.14, 'iron')
  return g.finish('San Lazzaro degli Armeni bell tower')
}

// The church's mapped outline (way 326955044) in metres about the tower's centre, along the nave axis 10° north of
// east: the nave from the west front to the 1899 apse, and a lower range on its north side towards the tower.
const churchBearing = -10
const churchOutline = [[-19.99, -17.37], [-24.6, -17.18], [-25.01, -3.57], [-12.83, -3.52], [-12.96, 0.53], [-4.08, 0.49],
  [-4.1, -3.22], [2.68, -3.29], [2.85, -6.06], [8.21, -5.96], [10.4, -8.22], [10.42, -11.81], [7.81, -13.96], [2.4, -14.28],
  [2.52, -17.39], [-3, -17.26]]

/**
 * The church from the outline's walls to the measured eaves and ridge. Today it takes the rendered walls, pedimented
 * gable and pantile roof of the 2021 photograph, without the front's relief and windows; earlier editions keep the
 * walls and pitched roof in neutral tones. @param {boolean} photographed
 */
function church(photographed) {
  const g = new LandmarkGeometry()
  const [wall, roof] = photographed ? ['facade', 'roof'] : ['undetermined', 'undetermined']
  const shape = new Shape(churchOutline.map(([x, y]) => new Vector2(x, y)))
  g.add(new ExtrudeGeometry(shape, { depth: churchEaves, bevelEnabled: false }), wall)
  // The nave roof runs along the axis over x −25.0 to 2.5 and y −17.3 to −3.5; its west end is the pediment.
  const ridge = churchRidge - churchEaves
  g.profile([[-17.35, churchEaves], [-3.45, churchEaves], [-10.4, churchEaves + ridge]], 11.25, 27.6, roof, roof, Math.PI / 2)
  if (photographed) g.box(-25.2, -10.4, churchEaves - 0.4, 0.5, 14.2, 0.4, wall)
  // Lower caps over the apse and the north range.
  g.round(6.6, -10.1, churchEaves, 4, 0.4, ridge * 0.7, roof, 8, Math.PI / 8)
  g.profile([[-3.55, churchEaves], [0.55, churchEaves], [-1.5, churchEaves + 1.1]], 8.5, 8.9, roof, roof, Math.PI / 2)
  return g.finish('San Lazzaro degli Armeni church')
}

// The regional survey’s central courtyard, with the arms reduced to their common depth. The roof hips
// meet along the four diagonals. The ridge rise takes the church nave’s 2.5 m rise over a 6.95 m run.
function cloister() {
  const g = new LandmarkGeometry()
  const x = 14, y = 12.25, depth = 8.75, eaves = 7.83
  for (const side of [-1, 1]) {
    g.box(0, side * (y + depth / 2), 0, 2 * (x + depth), depth, eaves, 'undetermined')
    g.box(side * (x + depth / 2), 0, 0, depth, 2 * y, eaves, 'undetermined')
  }
  const corners = (offset, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (x + offset), b * (y + offset), z])
  const ridge = corners(depth / 2, eaves + (churchRidge - churchEaves) * depth / 13.9)
  const faces = []
  for (const [outer, inner] of [[corners(depth, eaves), ridge], [ridge, corners(0, eaves)]]) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      faces.push(outer[i], outer[j], inner[j], outer[i], inner[j], inner[i])
    }
  }
  const roof = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(faces.flat(), 3))
  roof.setAttribute('uv', new Float32BufferAttribute(new Float32Array(faces.length * 2), 2))
  roof.computeVertexNormals()
  g.add(roof, 'undetermined')
  return g.finish('San Lazzaro degli Armeni cloister')
}

/**
 * San Vitale's bell tower on Poveglia. Today it is drawn as the 2024 photograph shows it: a brick shaft, a pale belfry
 * with one large round-headed opening a face, a brick ring and a tall octagonal brick spire with a cross. Earlier editions
 * keep only the silhouette of Visentini's plate, a square shaft under a pyramid spire, in neutral tones. The shaft is
 * square on the outline's 5.9 m mean side. @param {boolean} overview @param {boolean} photographed
 */
function povegliaTower(overview, photographed) {
  const g = new LandmarkGeometry(overview)
  const width = 5.9
  const sill = 16
  const belfryTop = 22.5
  const ring = 25
  const spireTop = povegliaTop - 1.5
  if (!photographed) {
    g.box(0, 0, 0, width, width, belfryTop, 'undetermined')
    g.round(0, 0, belfryTop, width / 2 - 0.3, width / 2 - 0.4, ring - belfryTop, 'undetermined', 8, Math.PI / 8)
    g.round(0, 0, ring, width / 2 - 0.4, 0.15, povegliaTop - ring, 'undetermined', 8, Math.PI / 8)
    return g.finish('Poveglia bell tower')
  }
  g.box(0, 0, 0, width, width, sill, 'brick')
  g.box(0, 0, sill - 0.5, width + 0.4, width + 0.4, 0.5, 'trim')
  belfry(g, width, sill, belfryTop, 1, 'trim')
  g.box(0, 0, belfryTop, width + 0.5, width + 0.5, 0.6, 'trim')
  g.round(0, 0, belfryTop + 0.6, width / 2 - 0.3, width / 2 - 0.4, ring - belfryTop - 0.6, 'brick', 8, Math.PI / 8)
  g.round(0, 0, ring, width / 2 - 0.4, 0.15, spireTop - ring, 'brick', 8, Math.PI / 8)
  g.box(0, 0, spireTop, 0.14, 0.14, povegliaTop - spireTop, 'iron')
  g.box(0, 0, povegliaTop - 0.9, 0.8, 0.14, 0.14, 'iron')
  return g.finish('Poveglia bell tower')
}

/** The minor islands' modelled landmarks in an edition. @param {string} eraId */
export function minorIslandsLandmarks(eraId) {
  /** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>} */
  const parts = []
  // Dated photographs of 2013–2024 show today's materials and openings; no source shows them in an earlier edition.
  const photographed = eraId === 'today'
  if (sanLazzaroTowerEditions.includes(eraId)) {
    parts.push({ id: sanLazzaroTowerId, coordinate: sanLazzaroAnchor, bearing: sanLazzaroBearing, pickable: true, checkExtrusions: true,
      build: overview => tower(overview, photographed) })
  }
  if (sanLazzaroChurchEditions.includes(eraId)) {
    parts.push({ id: sanLazzaroChurchId, coordinate: sanLazzaroAnchor, bearing: churchBearing, pickable: true, checkExtrusions: true,
      build: () => church(photographed) })
  }
  if (sanLazzaroCloisterEditions.includes(eraId)) {
    parts.push({ id: sanLazzaroCloisterId, coordinate: [12.36127, 45.412287], bearing: -29, pickable: true, checkExtrusions: true,
      build: cloister })
  }
  if (povegliaTowerEditions.includes(eraId)) {
    parts.push({ id: povegliaTowerId, coordinate: povegliaAnchor, bearing: povegliaBearing, pickable: true, checkExtrusions: true,
      build: overview => povegliaTower(overview, photographed) })
  }
  return parts
}
