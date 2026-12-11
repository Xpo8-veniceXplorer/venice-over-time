import { releasePath } from './release-path.js'
import { cityModelBounds, lagoonBounds, lagoonMinZoom } from './lagoon-coverage.js'

// The base map's tiles reach the whole dated model, the city and the island areas, whose water and paving they draw.
/** @type {[number,number,number,number]} */
export const modernBounds = cityModelBounds

// A quiet contemporary plate: warm paper land, sea-glass water, stone-coloured
// buildings lifted by a soft offset shadow, and pale paving for calli and campi.
const ink = {
  paper: '#f4efe4',
  paving: '#fdfbf6',
  sand: '#efe5cc',
  garden: '#d5dfc4',
  wood: '#c7d4b4',
  marsh: '#bcd3c4',
  water: '#acd2d2',
  waterEdge: '#86b9ba',
  channel: '#9ac7c8',
  building: '#e3d5bf',
  buildingEdge: '#c9b89d',
  buildingShadow: '#cdbfa8',
  bridgeEdge: '#b9a98f',
  label: '#5b5245',
  waterLabel: '#1f5c5e',
  halo: '#fbf8f1',
}
const zoom = (...stops) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops]
const isLine = ['==', ['geometry-type'], 'LineString']
const isArea = ['==', ['geometry-type'], 'Polygon']
const font = ['Noto Sans Regular']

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
  const street = ['all', isLine, ['!', ['match', ['get', 'class'], ['ferry', 'pier', 'rail', 'transit'], true, false]]]
  const bridge = ['all', street, ['==', ['get', 'brunnel'], 'bridge']]
  return {
    version: 8,
    glyphs: location.origin + releasePath('/modern/font/{range}.pbf?font={fontstack}'),
    sources: {
      venice: {
        type: 'vector',
        tiles: [location.origin + releasePath('/modern/{z}/{x}/{y}.pbf')],
        bounds: lagoon ? lagoonBounds : modernBounds,
        minzoom: lagoon ? lagoonMinZoom : 11,
        maxzoom: 14,
        attribution:
          '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a>',
      },
    },
    layers: [
      {
        id: 'paper',
        type: 'background',
        paint: { 'background-color': ink.paper },
      },
      layer('sand', 'landcover', 'fill', { 'fill-color': ink.sand }, { filter: ['==', ['get', 'class'], 'sand'] }),
      layer('gardens', 'landcover', 'fill', {
        'fill-color': ['match', ['get', 'class'], 'wood', ink.wood, ink.garden],
        'fill-opacity': zoom(11, 0.55, 15, 1),
      }, { filter: ['match', ['get', 'class'], ['grass', 'wood', 'farmland'], true, false] }),
      layer('parks', 'park', 'fill', { 'fill-color': ink.garden }),
      layer('cemeteries', 'landuse', 'fill', { 'fill-color': '#dfe3d3' }, { filter: ['==', ['get', 'class'], 'cemetery'] }),
      // Barene and salt marsh read as islands of reed; open water covers the rest.
      layer('marsh', 'landcover', 'fill', {
        'fill-color': ink.marsh,
        'fill-opacity': zoom(9, 0.6, 14, 0.9),
      }, { filter: ['==', ['get', 'class'], 'wetland'] }),
      layer('water', 'water', 'fill', {
        'fill-color': ink.water,
        'fill-outline-color': ink.waterEdge,
      }),
      layer('channels', 'waterway', 'line', {
        'line-color': ink.channel,
        'line-width': zoom(10, 0.4, 14, 1.2, 17, 3),
        'line-opacity': zoom(14, 1, 16, 0.35),
      }, { filter: ['!=', ['get', 'brunnel'], 'tunnel'] }),
      layer('ferries', 'transportation', 'line', {
        'line-color': '#5f9a9c',
        'line-opacity': zoom(12, 0.25, 16, 0.45),
        'line-width': zoom(12, 0.6, 17, 1.2),
        'line-dasharray': [3, 3],
      }, { minzoom: 12, filter: ['==', ['get', 'class'], 'ferry'] }),
      layer('piers', 'transportation', 'fill', { 'fill-color': ink.paving, 'fill-outline-color': ink.bridgeEdge },
        { filter: ['all', isArea, ['==', ['get', 'class'], 'pier']] }),
      layer('pier-lines', 'transportation', 'line', {
        'line-color': ink.paving,
        'line-width': zoom(14, 1, 17, 4),
      }, { minzoom: 14, filter: ['all', isLine, ['==', ['get', 'class'], 'pier']] }),
      layer('squares', 'transportation', 'fill', { 'fill-color': ink.paving },
        { filter: ['all', isArea, ['!', ['match', ['get', 'class'], ['pier', 'bridge'], true, false]]] }),
      layer('streets', 'transportation', 'line', {
        'line-color': ink.paving,
        'line-width': zoom(12, 0.5, 14, 1.2, 17, 6, 18, 9),
      }, { filter: street, layout: { 'line-cap': 'round', 'line-join': 'round' } }),
      layer('bridge-decks', 'transportation', 'fill', {
        'fill-color': ink.paving,
        'fill-outline-color': ink.bridgeEdge,
      }, { filter: ['all', isArea, ['==', ['get', 'class'], 'bridge']] }),
      layer('bridge-casings', 'transportation', 'line', {
        'line-color': ink.bridgeEdge,
        'line-width': zoom(14, 2.4, 17, 8.5, 18, 12),
      }, { minzoom: 14, filter: bridge }),
      layer('bridges', 'transportation', 'line', {
        'line-color': ink.paving,
        'line-width': zoom(14, 1.2, 17, 6, 18, 9),
      }, { minzoom: 14, filter: bridge }),
      layer('building-shadows', 'building', 'fill', {
        'fill-color': ink.buildingShadow,
        'fill-translate': zoom(14, ['literal', [0.4, 0.4]], 18, ['literal', [2.5, 2.5]]),
        'fill-opacity': zoom(14, 0, 15.5, 1),
      }, { minzoom: 14 }),
      layer('buildings', 'building', 'fill', {
        'fill-color': ink.building,
        'fill-outline-color': ink.buildingEdge,
      }),
      layer('canal-names', 'waterway', 'symbol', {
        'text-color': ink.waterLabel,
        'text-halo-color': ink.water,
        'text-halo-width': 1.4,
      }, {
        minzoom: 14,
        filter: ['all', ['has', 'name'], ['==', ['get', 'class'], 'canal']],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 420,
          'text-field': ['get', 'name'],
          'text-font': font,
          'text-size': zoom(14, 10.5, 17, 13),
          'text-letter-spacing': 0.08,
          'text-max-angle': 30,
        },
      }),
      layer('street-names', 'transportation_name', 'symbol', {
        'text-color': ink.label,
        'text-halo-color': ink.halo,
        'text-halo-width': 1.6,
      }, {
        minzoom: 15,
        filter: ['!=', ['get', 'class'], 'ferry'],
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 320,
          'text-field': ['get', 'name'],
          'text-font': font,
          'text-size': zoom(15, 10, 18, 12.5),
          'text-max-angle': 35,
        },
      }),
      layer('islands', 'place', 'symbol', {
        'text-color': ['match', ['get', 'class'], 'island', '#4a6d6c', ink.label],
        'text-halo-color': ink.halo,
        'text-halo-width': 1.6,
        'text-opacity': zoom(9, 1, 14.5, 1, 15.5, 0),
      }, {
        maxzoom: 15.5,
        // Towns name the overview. Venice's own island needs no label once its streets show.
        filter: ['any',
          ['all', ['==', ['get', 'class'], 'island'], ['!=', ['get', 'name'], 'Venezia']],
          ['all', ['match', ['get', 'class'], ['city', 'town', 'village'], true, false], ['<', ['zoom'], 13]]],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': font,
          'text-size': ['match', ['get', 'class'], 'city', 14, 'town', 12.5, 11.5],
          'text-transform': 'uppercase',
          'text-letter-spacing': 0.18,
          'text-max-width': 8,
          'symbol-sort-key': ['match', ['get', 'class'], 'city', 0, 'town', 1, 'island', 2, 3],
        },
      }),
    ],
  }
}
