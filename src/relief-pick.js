import { insideFootprint } from './state.js'

/**
 * On the relief MapLibre reads the ground under a screen point from its terrain's grid of
 * coordinates, a pixel or two wide, so a point query can miss a site drawn smaller than that.
 * `project` places a point exactly, so a site whose projected outline holds the point, or passes
 * within `reach` pixels of it, is drawn there. Of those, the site whose outline passes nearest wins,
 * so a sub-pixel church beats the field around it; the first wins a tie.
 * @template {{geometry: GeoJSON.Geometry}} T
 * @param {{x: number, y: number}} point @param {T[]} features Sites drawn near the point.
 * @param {(lngLat: [number, number]) => {x: number, y: number}} project @param {number} reach
 * @returns {T | undefined}
 */
export function siteAtPoint(point, features, project, reach) {
  /** @type {T | undefined} */
  let nearest
  let gap = Infinity
  for (const feature of features) {
    const { geometry } = feature
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
    for (const rings of polygons) {
      const screen = rings.map(ring => ring.map(lngLat => {
        const { x, y } = project(/** @type {[number, number]} */ (lngLat))
        return [x, y]
      }))
      const inside = screen.reduce((held, ring) => held !== insideFootprint([point.x, point.y], ring), false)
      const distance = Math.min(...screen.flatMap(ring => ring.slice(1).map(([bx, by], i) => {
        const [ax, ay] = ring[i]
        const [dx, dy] = [bx - ax, by - ay]
        const t = Math.max(0, Math.min(1, ((point.x - ax) * dx + (point.y - ay) * dy) / (dx * dx + dy * dy || 1)))
        return Math.hypot(point.x - ax - t * dx, point.y - ay - t * dy)
      })))
      if ((inside || distance <= reach) && (nearest === undefined || distance < gap)) {
        nearest = feature
        gap = distance
      }
    }
  }
  return nearest
}
