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

/**
 * Whether a point lies in the dated model: the city rectangle, or an island area with the water around it. The muted
 * context covers everything else, such as the mainland, Pellestrina and the Treporti shore.
 * @param {number[]} point
 */
export function insideModel(point) {
  return insideBounds(point, cityBounds) || insideBounds(point, cityModelBounds) &&
    modelRegion.polygons.some(([shell, ...holes]) => insideRing(point, shell) && !holes.some(hole => insideRing(point, hole)))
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
