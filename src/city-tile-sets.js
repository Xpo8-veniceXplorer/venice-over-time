// The city editions whose buildings share one set of tiles in a release. Most walls and roofs stand in all the editions
// of one set and in none of another's, so a visitor downloads one city instead of five, and little is stored twice.
// The build cuts the sets from public/city/tiles (scripts/city-tile-sets.mjs). No name is a plain number, as the zoom
// directories beside them are.
/** @type {Record<string, string[]>} */
export const cityTileSets = {
  'e1500': ['1500'],
  'e1600-1729': ['c1600', 'c1729'],
  'e1846-1913': ['1846', 'c1863', 'c1886', '1913'],
  'e1997': ['1997'],
  'today': ['today'],
}

/** The tile set that holds a city edition. Any other edition takes 1500's, as its slot does. @param {string} eraId */
export function cityTileSet(eraId) {
  return Object.keys(cityTileSets).find(set => cityTileSets[set].includes(eraId)) ?? 'e1500'
}
