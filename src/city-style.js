import { cadastreLayer, cadastreSource } from './cadastre-1808.js'
import { modernStyle } from './modern.js'
import { applyReviewStyle } from './review-style.js'
import { releasePath } from './release-path.js'
import { cityModelBounds, contextLand, contextWater, lagoonContextSource } from './lagoon-coverage.js'

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const water = '#b5c5bc'
const land = '#f1ddb5'
const shore = '#637a6d'
const road = '#d6c29a'
const garden = '#b9b78c'
const reclamation = '#d8c89a'

/**
 * @param {string | { id: string }} era
 * @param {{ cadastre?: boolean, grade?: string }} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function cityStyle(era, { cadastre = false, grade = '' } = {}) {
  const id = typeof era === 'string' ? era : era.id
  const edition = Math.max(0, editions.indexOf(id))
  const { sources } = modernStyle()
  /** @type {import('maplibre-gl').FilterSpecification} */
  const dated = ['all', ['<=', ['get', 'first'], edition], ['>=', ['get', 'last'], edition]]
  /** @type {import('maplibre-gl').FilterSpecification} */
  const surfaces = ['all', dated, ['==', ['geometry-type'], 'Polygon']]
  /** @type {import('maplibre-gl').StyleSpecification} */
  const style = {
    version: 8,
    sprite: location.origin + releasePath('/engraving/sprite'),
    sources: {
      ...sources,
      revisions: { type: 'geojson', data: location.origin + releasePath('/city/revisions.geojson') },
      'lagoon-context': lagoonContextSource(),
      buildings: {
        type: 'vector',
        tiles: [location.origin + releasePath('/city/tiles/{z}/{x}/{y}.pbf')],
        minzoom: 12,
        maxzoom: 16,
        bounds: cityModelBounds,
      },
    },
    light: { anchor: 'map', color: '#fff9ef', intensity: 0.33, position: [1.4, 320, 52] },
    layers: [
      {
        id: 'city-paper',
        type: 'background',
        paint: { 'background-color': land },
      },
      {
        id: 'city-water',
        type: 'fill',
        source: 'venice',
        'source-layer': 'water',
        paint: { 'fill-color': water, 'fill-outline-color': shore },
      },
      {
        id: 'city-water-ink',
        type: 'fill',
        source: 'venice',
        'source-layer': 'water',
        paint: { 'fill-pattern': 'engraving-water' },
      },
      {
        id: 'city-quays',
        type: 'line',
        source: 'venice',
        'source-layer': 'water',
        minzoom: 13,
        paint: {
          'line-color': shore,
          'line-opacity': 0.56,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.4, 17, 1.7],
        },
      },
      {
        id: 'city-present-gardens',
        type: 'fill',
        source: 'venice',
        'source-layer': 'landcover',
        layout: { visibility: edition >= 6 ? 'visible' : 'none' },
        filter: ['in', 'class', 'grass', 'wood'],
        paint: { 'fill-color': garden, 'fill-opacity': 0.55 },
      },
      {
        id: 'city-historic-ground',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, ['==', ['get', 'kind'], 'water']],
        paint: { 'fill-color': water, 'fill-antialias': false },
      },
      // Paint old shoreline additions over the hatching, including small reclaimed islets.
      {
        id: 'city-historic-water-ink',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, ['==', ['get', 'kind'], 'water']],
        paint: { 'fill-pattern': 'engraving-water' },
      },
      {
        id: 'city-raised-ground',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, ['in', ['get', 'kind'], ['literal', ['land', 'reclaimed', 'garden', 'rail', 'road', 'canopy-projection', 'deck']]]],
        paint: {
          'fill-color': ['match', ['get', 'kind'],
            'garden', garden,
            'reclaimed', reclamation,
            'rail', road,
            'road', road,
            'canopy-projection', '#dbcaae',
            'deck', '#af8b63',
            land],
          'fill-outline-color': ['match', ['get', 'kind'],
            'garden', '#92956e', 'reclaimed', '#aa956e', 'canopy-projection', '#ad9679', 'deck', '#826546', '#cfba93'],
        },
      },
      {
        id: 'city-track-beds',
        type: 'line',
        source: 'revisions',
        filter: ['all', dated, ['==', ['get', 'kind'], 'track']],
        paint: {
          'line-color': '#6b5a4d',
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 18, 2.4],
          'line-opacity': 0.85,
        },
      },
      {
        id: 'city-streets',
        type: 'line',
        source: 'revisions',
        filter: ['all', dated, ['==', ['get', 'kind'], 'street']],
        paint: {
          'line-color': '#f9e8c6',
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1, 18, 7],
        },
      },
      // Keep the existing city surfaces visible through the clipped rectangle.
      {
        id: 'lagoon-context',
        type: 'fill',
        source: 'lagoon-context',
        filter: ['!=', ['get', 'kind'], 'city-water'],
        layout: { 'fill-sort-key': ['match', ['get', 'kind'], 'water', 1, 0] },
        paint: {
          'fill-color': ['match', ['get', 'kind'], 'water', contextWater, contextLand],
          'fill-antialias': false,
        },
      },
      {
        id: 'city-buildings',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: ['all', dated, ['==', ['get', 'tier'], 'wall']],
        paint: {
          'fill-extrusion-pattern': ['match', ['get', 'tone'],
            0, 'engraving-wall-ivory', 2, 'engraving-wall-ochre', 4, 'engraving-wall-ochre', 'engraving-wall'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-vertical-gradient': false,
        },
      },
      {
        id: 'city-roofs',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: ['all', dated, ['==', ['get', 'tier'], 'roof']],
        paint: {
          'fill-extrusion-pattern': 'engraving-roof',
          'fill-extrusion-height': ['step', ['zoom'], ['get', 'height'], 15, ['+', ['get', 'base'], 0.04]],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-vertical-gradient': false,
        },
      },
      {
        id: 'city-ridges',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: ['all', dated, ['==', ['get', 'tier'], 'ridge']],
        minzoom: 14.5,
        maxzoom: 15,
        paint: {
          'fill-extrusion-color': '#a77b55',
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
        },
      },
    ],
  }
  if (cadastre) {
    style.sources.cadastre = cadastreSource()
    style.layers = style.layers.filter(layer => layer.type !== 'fill-extrusion')
    style.layers.push(cadastreLayer)
  } else if (grade) {
    applyReviewStyle(style, id, grade)
  }
  return style
}
