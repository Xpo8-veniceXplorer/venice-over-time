import { insideBounds, lagoonBounds } from './lagoon-coverage.js'

/** @param {import('./catalog.js').Place} place */
export function isEarlyEdgePlace(place) {
  const [longitude, latitude] = place.coordinate
  return place.type === 'edge' && !insideBounds([longitude, latitude], lagoonBounds)
}

/**
 * @param {number[]} coordinate
 * @param {[number, number]} center
 * @param {number} bearing
 */
export function edgeLabelDirection([longitude, latitude], [centerLongitude, centerLatitude], bearing) {
  const east = (longitude - centerLongitude) * Math.cos(centerLatitude * Math.PI / 180)
  const north = latitude - centerLatitude
  const angle = Math.atan2(-north, east) * 180 / Math.PI - bearing
  return { angle, side: Math.cos(angle * Math.PI / 180) < 0 ? 'left' : 'right' }
}
