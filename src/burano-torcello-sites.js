// The models of the Burano–Torcello detailed sites from 1500 to Today (docs/islands-3d-plan.md, detailed sites 3 and 4):
// the Torcello cathedral, its bell tower and Santa Fosca carried forward from the c. 1346 models, and San Martino of
// Burano with its leaning bell tower. Their states and evidence are in src/burano-torcello-evidence.js; the area's dated
// input gives the plan that clears the island walls beneath each model (research/data/islands/burano-torcello.json, sites).
import maplibregl from 'maplibre-gl'
import { Matrix4, Vector3 } from 'three'
import north from '../research/data/early-north.json' with { type: 'json' }
import { apexTriangles, roofPitch } from './early-block-roofs.js'
import { addRoof, basilica, centralDrum, localParts, longAxis, walls } from './early-roof-meshes.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { sanMartinoId, sanMartinoLean, sanMartinoTower, sanMartinoTowerId, santaCaterinaTower, santaCaterinaTowerId, santaFoscaId,
  siteStates, torcelloBellTowerId, torcelloCathedralId } from './burano-torcello-evidence.js'

export { sanMartinoId, sanMartinoLean, sanMartinoTower, sanMartinoTowerId, santaCaterinaTowerId }
// The c. 1346 models' covering: curved tiles at the atlas pitch of 22°.
const pitch = roofPitch['clay-roof-tile']
// The tower outline (OpenStreetMap way 176657615 joined with the regional survey footprint it overlaps): its centre and
// the bearing of its faces.
const towerCentre = /** @type {[number, number]} */ ([12.418494, 45.484018])
const towerBearing = 62.2
// The regional survey footprint of the church (Edifici del Veneto, OpenStreetMap way 176657474 matches it).
const sanMartinoOutline = {
  type: 'Polygon',
  coordinates: [[
    [12.419126, 45.48422], [12.419104, 45.484282], [12.419081, 45.484341], [12.418891, 45.484305], [12.41889, 45.484307],
    [12.418767, 45.484283], [12.418767, 45.484282], [12.418522, 45.484236], [12.418524, 45.484231], [12.418466, 45.484218],
    [12.418482, 45.484176], [12.418506, 45.484113], [12.418496, 45.484111], [12.418517, 45.484063], [12.418524, 45.48405],
    [12.418533, 45.484053], [12.418561, 45.484015], [12.4186, 45.484029], [12.418676, 45.484048], [12.418716, 45.484055],
    [12.418782, 45.483959], [12.41881, 45.483969], [12.41879, 45.483997], [12.418796, 45.484], [12.418802, 45.484002],
    [12.418924, 45.484047], [12.41889, 45.484086], [12.418966, 45.484101], [12.419157, 45.484134], [12.419135, 45.484198],
    [12.419126, 45.48422],
  ]],
}

const early = Object.fromEntries(north.features.map(feature => [feature.properties.id, feature]))
/** The c. 1346 model each Torcello site carries forward, and its eaves. */
const torcello = {
  [torcelloCathedralId]: early['torcello-cathedral-orseolo'],
  [torcelloBellTowerId]: early['torcello-campanile'],
  [santaFoscaId]: early['torcello-santa-fosca'],
}


/** A plan's centre and its rings in metres east and north of it. @param {any} geometry */
function plan(geometry) {
  const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
  const points = rings.flat().map((/** @type {[number, number]} */ point) => maplibregl.MercatorCoordinate.fromLngLat(point))
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  const centre = new maplibregl.MercatorCoordinate((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 0)
  return {
    coordinate: /** @type {[number, number]} */ (centre.toLngLat().toArray()),
    parts: localParts(geometry, centre, centre.meterInMercatorCoordinateUnits()),
  }
}

/** Round-arched openings on the four faces of a square shaft, as shadow panels. */
function openings(g, half, base, height, width, offsets) {
  const r = width / 2
  for (const x of offsets) {
    const points = [[x - r, base], [x + r, base]]
    for (let i = 0; i <= 10; i++) {
      const angle = Math.PI * i / 10
      points.push([x + r * Math.cos(angle), base + height - r + r * Math.sin(angle)])
    }
    // Each panel stands 0.1 m proud of its face; the turned pair covers the two other faces.
    for (const [y, rotation] of [[half + 0.1, 0], [-half - 0.1, 0], [half + 0.1, Math.PI / 2], [-half - 0.1, Math.PI / 2]]) {
      g.profile(points, y, 0.24, 'ink', 'ink', rotation)
    }
  }
}

/** A four-sided pavilion roof over a square of the given side, its faces at the pitch. */
function pavilion(g, side, eaves) {
  const h = side / 2
  const square = /** @type {[number, number][]} */ ([[-h, -h], [h, -h], [h, h], [-h, h]])
  const { roof } = apexTriangles([square], eaves, [0, 0], h * Math.tan(pitch * Math.PI / 180))
  addRoof(g, { roof, gables: [] })
}

/** Torcello: the three c. 1346 models on their outlines, unchanged in form from 1500 to Today. */
function torcelloSite(id) {
  const feature = torcello[id]
  const { coordinate, parts } = plan(feature.geometry)
  const eaves = feature.properties.height
  if (id === torcelloBellTowerId) {
    // The tower is square: build it on its own axes so the bell chamber's four-light openings sit on the faces.
    const ring = parts[0]
    const { angle, length, width } = longAxis(ring)
    const side = (length + width) / 2
    const centre = ring.reduce((sum, point) => sum.add(point), ring[0].clone().multiplyScalar(0)).divideScalar(ring.length)
    const lngLat = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const scale = lngLat.meterInMercatorCoordinateUnits()
    const anchor = new maplibregl.MercatorCoordinate(lngLat.x + centre.x * scale, lngLat.y - centre.y * scale, 0).toLngLat().toArray()
    return {
      id, coordinate: /** @type {[number, number]} */ (anchor), bearing: 90 - angle * 180 / Math.PI, pickable: true,
      build(/** @type {boolean} */ overview) {
        const g = new LandmarkGeometry(overview)
        g.box(0, 0, 0, side, side, eaves, 'brick')
        // The regional record describes a bell chamber with four-light openings on each side.
        openings(g, side / 2, eaves - 8, 5.2, 0.9, [-2.1, -0.7, 0.7, 2.1])
        pavilion(g, side, eaves)
        return g.finish('Torcello cathedral bell tower')
      },
    }
  }
  return {
    id, coordinate, bearing: 0, pickable: true,
    build(/** @type {boolean} */ overview) {
      const g = new LandmarkGeometry(overview)
      for (const ring of parts) {
        if (id === torcelloCathedralId) basilica(g, ring, eaves, pitch)
        else {
          walls(g, ring, eaves)
          centralDrum(g, ring, eaves, pitch)
        }
      }
      return g.finish(id === torcelloCathedralId ? 'Santa Maria Assunta, Torcello' : 'Santa Fosca, Torcello')
    },
  }
}

/** San Martino: nave and aisles on the surveyed footprint of the church rebuilt in the 16th century. */
const sanMartinoEaves = 14
function sanMartinoChurch() {
  const { coordinate, parts } = plan(sanMartinoOutline)
  return {
    id: sanMartinoId, coordinate, bearing: 0, pickable: true,
    build(/** @type {boolean} */ overview) {
      const g = new LandmarkGeometry(overview)
      for (const ring of parts) basilica(g, ring, sanMartinoEaves, pitch)
      return g.finish('San Martino, Burano')
    },
  }
}

/**
 * San Martino's bell tower in local metres on its own axes. `state` is one of the input's states: the earlier tower of
 * 1500, or the standing tower upright or leaning, with the angel, the cross or no finial on its spire.
 * @param {string} state @param {boolean} overview
 */
export function sanMartinoTowerModel(state, overview = false) {
  const g = new LandmarkGeometry(overview)
  const { base } = sanMartinoTower
  if (state === 'earlier-tower') {
    // The woodcut draws a tower at Burano on the horizon. Its form follows the atlas's medieval lagoon tower, the
    // Torcello model: a plain brick shaft, a bell chamber and a tiled pavilion roof, at that model's proportion of
    // height to side (55 m on 8.5 m) on the standing tower's 6.2 m base.
    const eaves = 40
    g.box(0, 0, -1, base, base, eaves + 1, 'brick')
    openings(g, base / 2, eaves - 6, 4, 0.9, [-1.3, 0, 1.3])
    pavilion(g, base, eaves)
    return g.finish('Earlier bell tower of San Martino')
  }
  // The 2023 report: a rusticated base about 3 m high, a shaft with pilasters, a bell chamber with two round-arched
  // openings on each side under Istrian stone pediments and a brick spire, 53 m in all on a base of about 6.20 m.
  const plinth = 3
  const shaft = 34
  const chamber = shaft + 0.6
  const cornice = chamber + 7
  g.box(0, 0, -1, base + 0.4, base + 0.4, plinth + 1, 'stone')
  g.box(0, 0, plinth, base, base, shaft - plinth, 'brick')
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    g.box(x * (base / 2 - 0.3), y * (base / 2 + 0.06), plinth, 0.6, 0.12, shaft - plinth, 'brick')
    g.box(x * (base / 2 + 0.06), y * (base / 2 - 0.3), plinth, 0.12, 0.6, shaft - plinth, 'brick')
  }
  g.box(0, 0, shaft, base + 0.5, base + 0.5, 0.6, 'trim')
  g.box(0, 0, chamber, base, base, cornice - chamber, 'brick')
  openings(g, base / 2, chamber + 0.8, 4.6, 1.5, [-1.35, 1.35])
  g.box(0, 0, cornice, base + 0.5, base + 0.5, 0.5, 'trim')
  // Two crossed gables give each face of the bell chamber its pediment.
  const top = cornice + 0.5
  for (const rotation of [0, Math.PI / 2]) {
    g.profile([[-base / 2, top], [base / 2, top], [0, top + 1.6]], 0, base, 'trim', 'trim', rotation)
  }
  const finial = state.endsWith('-cross') || state.endsWith('-angel') ? 2 : 0
  const tip = sanMartinoTower.height - finial
  g.round(0, 0, top, base * 0.5, 0.15, tip - top, 'brick', 8, Math.PI / 8)
  if (state.endsWith('-cross')) {
    g.box(0, 0, tip, 0.14, 0.14, finial, 'iron')
    g.box(0, 0, tip + finial * 0.6, 0.9, 0.12, 0.12, 'iron')
  } else if (state.endsWith('-angel')) {
    g.box(0, 0, tip, 0.5, 0.5, finial, 'bronze')
    g.box(0, 0, tip + finial * 0.55, 1.4, 0.18, 0.5, 'bronze')
  }
  const model = g.finish(state.startsWith('leaning') ? 'Leaning bell tower of San Martino' : 'Bell tower of San Martino')
  if (state.startsWith('leaning')) {
    // Tilt the tower about its foot towards the surveyed lean. The model's local axes turn by the tower's bearing, so
    // the true south and west components are turned back into them.
    const turn = towerBearing * Math.PI / 180
    const east = -sanMartinoLean.west
    const northward = -sanMartinoLean.south
    const local = new Vector3(east * Math.cos(turn) - northward * Math.sin(turn), east * Math.sin(turn) + northward * Math.cos(turn), 0)
    const axis = new Vector3(0, 0, 1).cross(local).normalize()
    const tilt = new Matrix4().makeRotationAxis(axis, Math.atan(local.length()))
    for (const mesh of model.children) /** @type {import('three').Mesh} */ (mesh).geometry.applyMatrix4(tilt)
  }
  return model
}

/**
 * Santa Caterina's bell tower at Mazzorbo, on its own axes. `state` is `pavilion`, the tiled top of the lagoon's medieval
 * towers before the restoration of 1762, or `dome`, the domed belfry the Tironi–Sandi view shows in about 1779.
 * @param {string} state @param {boolean} overview
 */
export function santaCaterinaTowerModel(state, overview = false) {
  const g = new LandmarkGeometry(overview)
  const { side, cornice, spring, dome, cross } = santaCaterinaTower
  g.box(0, 0, -0.5, side, side, cornice + 0.5, 'brick')
  openings(g, side / 2, cornice - 3.6, 3.3, 0.9, [-0.85, 0.85])
  if (state === 'pavilion') {
    pavilion(g, side, cornice)
    return g.finish('Bell tower of Santa Caterina, Mazzorbo')
  }
  // The c. 1779 view: a cornice with small pediments, an eight-sided drum to the dome's spring, a ribbed dome, a lantern
  // and a cross, at the heights measured on the print (santaCaterinaTower).
  g.box(0, 0, cornice, side + 0.4, side + 0.4, 0.4, 'trim')
  for (const rotation of [0, Math.PI / 2]) {
    g.profile([[-side / 2, cornice + 0.4], [side / 2, cornice + 0.4], [0, cornice + 1.2]], 0, side, 'trim', 'trim', rotation)
  }
  g.round(0, 0, cornice + 0.4, 1.6, 1.6, spring - cornice - 0.4, 'brick', 8, Math.PI / 8)
  g.dome(0, 0, spring, 1.75, dome - spring, 'lead')
  const lantern = dome + 0.9
  g.round(0, 0, dome, 0.35, 0.3, lantern - dome, 'trim', 8)
  g.box(0, 0, lantern, 0.12, 0.12, cross - lantern, 'iron')
  g.box(0, 0, cross - 0.7, 0.7, 0.1, 0.1, 'iron')
  return g.finish('Domed bell tower of Santa Caterina, Mazzorbo')
}

/**
 * The edition's Burano–Torcello detailed sites, as landmark definitions.
 * @param {string} eraId
 */
export function buranoTorcelloLandmarks(eraId) {
  const states = siteStates(eraId)
  const sites = []
  for (const id of [torcelloCathedralId, torcelloBellTowerId, santaFoscaId]) if (states[id] === 'present') sites.push(torcelloSite(id))
  if (states[sanMartinoId] === 'rebuilt') sites.push(sanMartinoChurch())
  const tower = states[sanMartinoTowerId]
  if (tower) {
    sites.push({ id: sanMartinoTowerId, coordinate: towerCentre, bearing: towerBearing, pickable: true,
      build: (/** @type {boolean} */ overview) => sanMartinoTowerModel(tower, overview) })
  }
  const caterina = states[santaCaterinaTowerId]
  if (caterina) {
    sites.push({ id: santaCaterinaTowerId, coordinate: santaCaterinaTower.centre, bearing: santaCaterinaTower.bearing, pickable: true,
      build: (/** @type {boolean} */ overview) => santaCaterinaTowerModel(caterina, overview) })
  }
  return sites
}
