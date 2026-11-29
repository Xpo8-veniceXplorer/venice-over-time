// Two garden ponds (OSM 1232459025 and 1232459031) and two swimming pools (OSM 138995740 east of the Zitelle and
// 138988145 by San Biagio) on the Giudecca are modern. The period editions leave them out of the water and its shores
// (data/period-city/giudecca-period-mask.json, docs/period-city.md#giudecca-period-mask).
export const modernPondIds = [1232459025, 1232459031, 138995740, 138988145]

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
  const match = /\/modern\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(base)
  return match && giudeccaWaterTile(...match.slice(1).map(Number))
    ? base.replace(/\/modern\/([^/]+\/[^/]+\/[^/]+\.pbf)$/, '/city/giudecca-1997-water/$1')
    : base
}
