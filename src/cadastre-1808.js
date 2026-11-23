import { releasePath } from './release-path.js'

export const cadastre1808 = {
  id: 'epfl-1808',
  doi: 'https://doi.org/10.5281/zenodo.16761169',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  credit: 'Isabella di Lenardo, Cédric Viaccoz, Paul Guhennec, Carlo Musso & Frédéric Kaplan (EPFL)',
  /** @type {[number, number, number, number]} */
  bounds: [12.3065061, 45.4241568, 12.3698376, 45.4522034],
  minzoom: 14,
  maxzoom: 16,
}

/** @returns {import('maplibre-gl').VectorSourceSpecification} */
export function cadastreSource() {
  const { bounds, minzoom, maxzoom, doi, license, credit } = cadastre1808
  return {
    type: 'vector',
    tiles: [location.origin + releasePath('/cadastre/tiles/{z}/{x}/{y}.pbf')],
    bounds,
    minzoom,
    maxzoom,
    attribution: `<a href="${doi}">${credit}</a> · <a href="${license}">CC BY 4.0</a>`,
  }
}

/** @type {import('maplibre-gl').LayerSpecification} */
export const cadastreLayer = {
  id: 'cadastre-fill',
  type: 'fill',
  source: 'cadastre',
  'source-layer': 'parcels',
  minzoom: cadastre1808.minzoom,
  paint: {
    'fill-color': ['match', ['get', 'kind'],
      'building', '#a66c57',
      'courtyard', '#f4deae',
      'street', '#faefd7',
      'sottoportico', '#dbac76',
      'water', '#9caea4',
      '#ded5c5'],
    'fill-outline-color': '#785e4d',
    'fill-opacity': 0.85,
  },
}
