import { releasePath } from './release-path.js'

/** @type {[number,number,number,number]} */
export const modernBounds = [12.275, 45.407, 12.395, 45.462]
/** @type {[number,number,number,number]} */
const lagoonBounds = [12.24, 45.33, 12.52, 45.56]

/**
 * @param {{ lagoon?: boolean }} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function modernStyle({ lagoon = false } = {}) {
  const layer = (id, sourceLayer, type, paint, extra = {}) => ({
    id,
    type,
    source: 'venice',
    'source-layer': sourceLayer,
    paint,
    ...extra,
  })
  return {
    version: 8,
    glyphs: location.origin + releasePath('/modern/font/{range}.pbf?font={fontstack}'),
    sources: {
      venice: {
        type: 'vector',
        tiles: [location.origin + releasePath('/modern/{z}/{x}/{y}.pbf')],
        bounds: lagoon ? lagoonBounds : modernBounds,
        minzoom: lagoon ? 9 : 11,
        maxzoom: 14,
        attribution:
          '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a>',
      },
    },
    layers: [
      {
        id: 'paper',
        type: 'background',
        paint: { 'background-color': '#f6f0e4' },
      },
      layer('gardens', 'park', 'fill', { 'fill-color': '#cdddc2' }),
      layer('water', 'water', 'fill', {
        'fill-color': '#a9d3d5',
        'fill-outline-color': '#81b5b7',
      }),
      layer('channels', 'waterway', 'line', {
        'line-color': '#9ac9ce',
        'line-width': 2,
      }),
      layer(
        'streets',
        'transportation',
        'line',
        {
          'line-color': '#fffdf7',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 17, 7],
        },
        { filter: ['!=', ['get', 'class'], 'ferry'] },
      ),
      layer('buildings', 'building', 'fill', {
        'fill-color': '#e5d7c1',
        'fill-outline-color': '#ccbca6',
      }),
      layer(
        'street-names',
        'transportation_name',
        'symbol',
        {
          'text-color': '#655c50',
          'text-halo-color': '#fffdf7',
          'text-halo-width': 1.5,
        },
        {
          minzoom: 14,
          layout: {
            'symbol-placement': 'line',
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
          },
        },
      ),
    ],
  }
}
