// Write the island ground inside the city rectangle: node scripts/city-ground-islands.mjs
// The dated model holds the city rectangle and the island areas widened around it
// (scripts/lagoon-context.py). The city's paving covers the rectangle, but La Certosa, the Vignole and San Secondo
// reach into it, and their ground is the island builds' to draw. This writes the island production areas clipped to
// the rectangle, which the city style keeps as bare ground over the paving.
import { readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import { cityBounds } from '../src/lagoon-coverage.js'
import { islandAreas } from '../src/island-evidence.js'

/**
 * Keep the part of a ring where `distance` is at least zero.
 * @param {number[][]} ring @param {(point: number[]) => number} distance
 */
function clip(ring, distance) {
  const out = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const [da, db] = [distance(a), distance(b)]
    if (da >= 0) out.push(a)
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/**
 * The island areas' polygons clipped to a rectangle, each ring rounded to six decimals and closed.
 * @param {{properties: {areaId: string}, geometry: {type: string, coordinates: any}}[]} areas
 * @param {number[]} bounds West, south, east, north.
 * @returns {GeoJSON.FeatureCollection<GeoJSON.Polygon>}
 */
export function islandGround(areas, [west, south, east, north]) {
  /** @type {((point: number[]) => number)[]} */
  const sides = [([x]) => x - west, ([x]) => east - x, ([, y]) => y - south, ([, y]) => north - y]
  const features = []
  for (const { properties: { areaId }, geometry } of areas) {
    if (!Object.hasOwn(islandAreas, areaId)) continue
    for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
      const [outer, ...holes] = polygon.map(ring => sides.reduce(clip, ring.slice(0, -1))
        .map(point => point.map(value => Math.round(value * 1e6) / 1e6)))
      // An area wholly outside the rectangle drops out, and so does a hole cut away with the rest.
      if (outer.length < 3) continue
      const rings = [outer, ...holes.filter(ring => ring.length >= 3)]
      features.push({ type: /** @type {const} */ ('Feature'), properties: { areaId },
        geometry: { type: /** @type {const} */ ('Polygon'), coordinates: rings.map(ring => [...ring, ring[0]]) } })
    }
  }
  return { type: 'FeatureCollection', features }
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const areas = JSON.parse(readFileSync(new URL('../research/data/production-areas.geojson', import.meta.url), 'utf8')).features
  const target = fileURLToPath(new URL('../src/city-ground-islands.json', import.meta.url))
  writeFileSync(target, JSON.stringify(islandGround(areas, cityBounds)) + '\n')
}
