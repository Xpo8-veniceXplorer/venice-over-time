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

/**
 * Disjoint frames just inside the city model's edge, each more transparent than the
 * one outside it, so the reconstruction fades into the present-day context.
 * @returns {GeoJSON.FeatureCollection<GeoJSON.Polygon, { opacity: number }>}
 */
export function contextFade(depth = 320, steps = 16) {
  const [west, south, east, north] = cityModelBounds
  const metresPerDegree = 111320
  /** @param {number} inset */
  const rect = inset => {
    const dy = inset / metresPerDegree
    const dx = inset / (metresPerDegree * Math.cos((south + north) / 2 * Math.PI / 180))
    return [[west + dx, north - dy], [east - dx, north - dy], [east - dx, south + dy], [west + dx, south + dy], [west + dx, north - dy]]
  }
  return {
    type: 'FeatureCollection',
    features: Array.from({ length: steps }, (_, i) => {
      const t = (i + 0.5) / steps
      return {
        type: 'Feature',
        properties: { opacity: 1 - t * t * (3 - 2 * t) },
        // The inner ring winds the other way, as a hole.
        geometry: { type: 'Polygon', coordinates: [rect(i * depth / steps), rect((i + 1) * depth / steps).reverse()] },
      }
    }),
  }
}

/** @returns {import('maplibre-gl').GeoJSONSourceSpecification} */
export function lagoonContextSource() {
  return { type: 'geojson', data: releasePath('/modern/lagoon-context.geojson') }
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
