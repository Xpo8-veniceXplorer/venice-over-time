import { releasePath } from './release-path.js'

// Two garden ponds on the Giudecca (OSM 1232459025 and 1232459031) are modern. The period editions leave them out of
// the water and its shores (research/data/period-city/giudecca-period-mask.json, research/notes/city/period-city.md#giudecca-period-mask).
export const modernPondIds = [1232459025, 1232459031]
// Two swimming pools, OSM 138995740 east of the Zitelle and 138988145 by San Biagio, show in the AIMA orthophoto of
// August 1996 and the MASE orthophoto of 9 July 1998, so they stand in 1997 and only the earlier editions leave them out
// (giudecca-*-independent-final-recheck-i4.json, outsideScope).
export const modernPoolIds = [138995740, 138988145]

/** The modern water features an edition leaves out of its water and shores. @param {string} id */
export function omittedWaterIds(id) {
  return id === 'today' ? [] : id === '1997' ? modernPondIds : [...modernPondIds, ...modernPoolIds]
}

// Include the native vector buffer on both sides of the local revision.
const bounds = [12.306, 45.421, 12.344, 45.431]

export function giudeccaWaterTile(z, x, y) {
  const n = 2 ** z
  const longitude = lng => (lng + 180) / 360 * n
  const latitude = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * n / 2
  const [west, south, east, north] = bounds
  const buffer = 0.04
  return x + 1 + buffer >= longitude(west) && x - buffer <= longitude(east) &&
    y + 1 + buffer >= latitude(north) && y - buffer <= latitude(south)
}

export function giudeccaWaterURL(url) {
  const base = url.slice('giudecca-water://'.length)
  const match = /\/modern\/(?:city\/)?(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(base)
  return match && giudeccaWaterTile(...match.slice(1).map(Number))
    ? location.origin + releasePath(`/city/giudecca-1997-water/${match.slice(1).join('/')}.pbf`)
    : base
}
