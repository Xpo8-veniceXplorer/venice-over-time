import { releasePath } from './release-path.js'

/** @type {[number, number, number, number]} */
export const lagoonBounds = [12.24, 45.33, 12.52, 45.56]
export const lagoonMinZoom = 9

/** @type {[number, number, number, number]} */
export const cityModelBounds = [12.306, 45.421, 12.374, 45.4512]

export const contextLand = '#e6e3da'
export const contextWater = '#cdd5d3'

export function insideBounds([lng, lat], [west, south, east, north]) {
  return lng >= west && lng <= east && lat >= south && lat <= north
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
