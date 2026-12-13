import { releasePath } from './release-path.js'
import modelRegion from './model-region.json' with { type: 'json' }

/** @type {[number, number, number, number]} */
export const lagoonBounds = [12.24, 45.33, 12.52, 45.56]
export const lagoonMinZoom = 9

/** The city rectangle, which the dated city model filled before the island areas joined it. */
/** @type {[number, number, number, number]} */
export const cityBounds = [12.306, 45.421, 12.374, 45.4512]

/**
 * The bounds of the dated 3D model: the city rectangle and the five island areas, each widened over the water around
 * it (scripts/lagoon-context.py writes src/model-region.json). The building, shore and relief sources stop here.
 * @type {[number, number, number, number]}
 */
export const cityModelBounds = /** @type {[number, number, number, number]} */ (modelRegion.bounds)

export const contextLand = '#e6e3da'
export const contextWater = '#cdd5d3'

/** @param {number[]} point @param {number[]} bounds */
export function insideBounds([lng, lat], [west, south, east, north]) {
  return lng >= west && lng <= east && lat >= south && lat <= north
}

/** @param {number[]} point @param {number[][]} ring */
function insideRing([lng, lat], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if (y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

// Most shore segments are far from all but one of the model polygons.
const areas = modelRegion.polygons.map(rings => {
  const xs = rings[0].map(point => point[0]), ys = rings[0].map(point => point[1])
  return { rings, bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
})

/**
 * Whether a point lies in the dated model: the city rectangle, or an island area with the water around it. The muted
 * context covers everything else, such as the mainland, Pellestrina and the Treporti shore.
 * @param {number[]} point
 */
export function insideModel(point) {
  return insideBounds(point, cityBounds) || insideBounds(point, cityModelBounds) &&
    areas.some(({ bounds, rings }) => insideBounds(point, bounds) && insideRing(point, rings[0]) &&
      !rings.slice(1).some(hole => insideRing(point, hole)))
}

/**
 * Split a shore at every model boundary crossing. A single segment can leave a
 * concave island and re-enter it. Keep adjacent covered pieces joined for shade at corners.
 * @param {number[][]} line
 * @returns {number[][][]}
 */
export function clipShore(line) {
  if (line.every(point => insideBounds(point, cityBounds))) return [line]
  const runs = []
  let run
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const cuts = [0, 1]
    for (const { bounds: [west, south, east, north], rings } of areas) {
      if (Math.max(a[0], b[0]) < west || Math.min(a[0], b[0]) > east ||
          Math.max(a[1], b[1]) < south || Math.min(a[1], b[1]) > north) continue
      for (const ring of rings) {
        for (let j = 1; j < ring.length; j++) {
          const p = ring[j - 1], q = ring[j]
          const ex = q[0] - p[0], ey = q[1] - p[1]
          const det = dx * ey - dy * ex
          if (det === 0) continue
          const x = p[0] - a[0], y = p[1] - a[1]
          const t = (x * ey - y * ex) / det, u = (x * dy - y * dx) / det
          if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t)
        }
      }
    }
    cuts.sort((x, y) => x - y)
    const at = t => t === 0 ? a : t === 1 ? b : [a[0] + t * dx, a[1] + t * dy]
    for (let j = 1; j < cuts.length; j++) {
      const start = cuts[j - 1], end = cuts[j]
      if (start === end) continue
      if (!insideModel(at((start + end) / 2))) {
        run = undefined
        continue
      }
      if (!run) {
        run = [at(start)]
        runs.push(run)
      }
      run.push(at(end))
    }
  }
  return runs
}

const mercatorY = (/** @type {number} */ lat) => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2
const latitude = (/** @type {number} */ y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI
const clamp = (/** @type {number} */ value, /** @type {number} */ low, /** @type {number} */ high) => Math.min(high, Math.max(low, value))

/**
 * The camera nearest `view` whose `width` × `height` pixel view lands on level ground inside `bounds`. MapLibre's
 * maxBounds holds only the level, unrotated view inside its bounds, so a turned or tilted view sees past them. The
 * level view at the bearing zooms in or moves until it fits, then the pitch drops in half-degree steps until all four
 * corners land inside. MapLibre's default field of view puts the camera 1.5 view heights from the centre.
 * @param {{center: number[], zoom: number, bearing: number, pitch: number, width: number, height: number}} view
 * @param {number[]} bounds
 */
export function frameCamera({ center: [lng, lat], zoom, bearing, pitch, width, height }, [west, south, east, north]) {
  const [left, right, top, bottom] = [(west + 180) / 360, (east + 180) / 360, mercatorY(north), mercatorY(south)]
  const turn = bearing * Math.PI / 180
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const reachX = (width * Math.abs(cos) + height * Math.abs(sin)) / 2
  const reachY = (width * Math.abs(sin) + height * Math.abs(cos)) / 2
  zoom = Math.max(zoom, Math.log2(Math.max(2 * reachX / (right - left), 2 * reachY / (bottom - top)) / 512))
  const worldSize = 512 * 2 ** zoom
  const [startX, startY] = [(lng + 180) / 360, mercatorY(lat)]
  const x = clamp(startX, left + reachX / worldSize, right - reachX / worldSize)
  const y = clamp(startY, top + reachY / worldSize, bottom - reachY / worldSize)
  const distance = 1.5 * height
  const inside = (/** @type {number} */ degrees) => {
    const tilt = degrees * Math.PI / 180
    return [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([side, up]) => {
      // The ray through the corner meets the ground `ahead` of the centre along the bearing and `across` it to the right.
      const drop = distance * Math.cos(tilt) - up * height / 2 * Math.sin(tilt)
      if (drop <= 0) return false
      const scale = distance * Math.cos(tilt) / drop
      const ahead = scale * (up * height / 2 * Math.cos(tilt) + distance * Math.sin(tilt)) - distance * Math.sin(tilt)
      const across = scale * side * width / 2
      // Mercator y grows southward; the bearing turns the view clockwise from north.
      const px = x + (across * cos + ahead * sin) / worldSize
      const py = y + (across * sin - ahead * cos) / worldSize
      return px >= left && px <= right && py >= top && py <= bottom
    })
  }
  while (pitch > 0 && !inside(pitch)) pitch = Math.max(0, pitch - 0.5)
  return { center: [x === startX ? lng : x * 360 - 180, y === startY ? lat : latitude(y)], zoom, pitch }
}

/** @returns {import('maplibre-gl').GeoJSONSourceSpecification} */
export function lagoonContextSource() {
  return { type: 'geojson', data: releasePath('/modern/lagoon-context.geojson') }
}

/**
 * Frames just inside the city model's edge, each with an `opacity` below the one
 * outside it and the `kind` of the modern ground under it (scripts/lagoon-context.py).
 * @returns {import('maplibre-gl').GeoJSONSourceSpecification}
 */
export function contextFadeSource() {
  return { type: 'geojson', data: releasePath('/modern/lagoon-context-fade.geojson') }
}

/** @returns {import('maplibre-gl').StyleSpecification} */
export function lagoonReferenceStyle() {
  return {
    version: 8,
    sources: { 'lagoon-context': lagoonContextSource() },
    layers: [
      { id: 'outside-sheet', type: 'background', paint: { 'background-color': contextLand } },
      {
        id: 'lagoon-water',
        type: 'fill',
        source: 'lagoon-context',
        filter: ['!=', ['get', 'kind'], 'land'],
        paint: { 'fill-color': contextWater, 'fill-antialias': false },
      },
    ],
  }
}
