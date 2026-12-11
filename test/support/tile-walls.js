// Shared lookups for tests that read the published city tiles.
import { readFileSync } from 'node:fs'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'

const layers = new Map()

/** @param {number} z @param {number} x @param {number} y */
export function tileFeatures(z, x, y) {
  const key = `${z}/${x}/${y}`
  if (!layers.has(key)) {
    // A small file can sit in Node's shared buffer pool at an offset that Pbf's number reads ignore, so copy it.
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`../../public/city/tiles/${key}.pbf`, import.meta.url))))).layers.buildings
    layers.set(key, Array.from({ length: layer?.length ?? 0 }, (_, index) => layer.feature(index)))
  }
  return layers.get(key)
}

/** @param {[number, number]} point @param {number[][]} ring */
export function insideRing([px, py], ring) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/** @param {[number, number]} point @param {number[][]} ring */
function distance([px, py], ring) {
  let best = Infinity
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    const length = (bx - ax) ** 2 + (by - ay) ** 2
    const t = length ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length)) : 0
    best = Math.min(best, Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay)))
  }
  return best
}

/**
 * The ground wall drawn at a point in one edition, such as the 1808 parcel that replaced a
 * modern stock wall in 1846–1913. Unless `exact`, a point in a courtyard takes the nearest wall within
 * about 5 m. Returns the vector tile feature.
 * @param {[number, number]} point @param {number} edition @param {number} [z] @param {boolean} [exact]
 */
export function wallAt([lng, lat], edition, z = 16, exact = false) {
  const scale = 2 ** z
  const x = Math.floor((lng + 180) / 360 * scale)
  const sin = Math.sin(lat * Math.PI / 180)
  const y = Math.floor((0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale)
  const walls = groundWalls(z, x, y).filter(({ feature: { properties: p } }) => p.first <= edition && p.last >= edition)
    .map(({ feature, polygons }) => {
      const hit = polygons.some(([outline, ...holes]) => insideRing([lng, lat], outline) && !holes.some(hole => insideRing([lng, lat], hole)))
      return { feature, gap: hit ? 0 : exact ? Infinity : Math.min(...polygons.flat().map(ring => distance([lng, lat], ring))) }
    }).sort((a, b) => a.gap - b.gap)
  return walls[0]?.gap < (exact ? Number.EPSILON : 0.00006) ? walls[0].feature : undefined
}

const grounds = new Map()

/** Ground walls of a tile with their decoded rings, decoded once. @param {number} z @param {number} x @param {number} y */
function groundWalls(z, x, y) {
  const key = `${z}/${x}/${y}`
  if (!grounds.has(key)) {
    grounds.set(key, tileFeatures(z, x, y).filter(({ properties: p }) => p.tier === 'wall' && p.base === 0).map(feature => {
      const { geometry } = feature.toGeoJSON(x, y, z)
      return { feature, polygons: geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates }
    }))
  }
  return grounds.get(key)
}
