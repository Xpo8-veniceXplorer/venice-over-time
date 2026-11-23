import medievalWaterwayBanks from '../data/early-lagoon/waterway-banks.json' with { type: 'json' }
import { earlyLandscape } from './early-landscape.js'
import { earlySiteFeatures } from './early-sites.js'
import { gradeColors } from './review-style.js'

const waterColor = '#afc5bc'
const channelColor = '#98b6ae'
const bankColor = '#6e928a'

/** @type {import('maplibre-gl').ExpressionSpecification} */
const basinWaterway = ['in', ['get', 'id'], ['literal', ['medieval-grand-canal', 'medieval-giudecca-channel']]]

/** @type {import('maplibre-gl').ExpressionSpecification} */
const hasVolume = ['>', ['number', ['get', 'height'], 0], ['number', ['get', 'base'], 0]]

// These Rivoalto polygons mark the locations of trenches and documentary evidence.
/** @type {import('maplibre-gl').ExpressionSpecification} */
const siteMarker = ['all', ['!', hasVolume], ['any',
  ['==', ['get', 'kind'], 'block'],
  ['in', ['get', 'id'], ['literal', [
    'ca-foscari-reclamation', 'malibran-reclamation', 'ex-cinema-reclamation',
    'san-lorenzo-reclamation', 'san-lorenzo-vineyards', 'olivolo-castle',
  ]]],
]]

/** @param {string} property @returns {import('maplibre-gl').ExpressionSpecification} */
function gradeColor(property) {
  return ['match', ['get', property], 'A', gradeColors.A, 'B', gradeColors.B,
    'C', gradeColors.C, gradeColors.D]
}

/**
 * @param {string} eraId
 * @param {{water?: 'low'|'working'|'high', reading?: 'cattaneo'|'forlati'|'dorigo'|'herzner', flat?: boolean, grade?: string, terrainReference?: boolean}} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function earlyStyle(eraId, {
  water = 'working', reading = 'forlati', flat = false, grade = '', terrainReference = false,
} = {}) {
  const landscape = earlyLandscape(terrainReference ? '1500' : eraId, water)
  const banks = !terrainReference && Object.hasOwn(medievalWaterwayBanks, eraId) ? medievalWaterwayBanks[eraId] : null
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const definiteLandscape = ['!=', ['get', 'uncertain'], true]
  /** @type {import('maplibre-gl').LineLayerSpecification['paint']} */
  const landscapeInk = {
    'line-color': ['match', ['get', 'kind'], 'land', '#887858', 'marsh', '#687754',
      'mudflat', '#978265', 'channel', bankColor, '#78877d'],
    'line-opacity': 0.76,
    'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.65, 17, 1.6],
  }
  /** @type {import('maplibre-gl').StyleSpecification} */
  const style = {
    version: 8,
    sources: {
      'early-landscape': {
        type: 'geojson',
        data: grade && !terrainReference ? {
          ...landscape,
          features: landscape.features.map(feature => ({
            ...feature,
            properties: { ...feature.properties, review_grade: feature.properties.grades?.[grade] },
          })),
        } : landscape,
      },
      ...(banks ? { 'early-waterway-banks': { type: 'geojson', data: banks } } : {}),
    },
    light: { anchor: 'map', color: '#fff9ef', intensity: 0.33, position: [1.4, 320, 52] },
    layers: [
      { id: 'early-water', type: 'background', paint: { 'background-color': waterColor } },
      {
        id: 'early-landscape', type: 'fill', source: 'early-landscape',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': grade && !terrainReference ? gradeColor('review_grade') : ['match', ['get', 'classification'],
            'land', '#eeddb6', 'marsh', '#abb590', 'mudflat', '#cdbd9f',
            'channel', channelColor, waterColor],
          'fill-antialias': false,
        },
      },
      {
        id: 'early-landscape-ink', type: 'line', source: 'early-landscape',
        filter: banks ? ['all', definiteLandscape, ['!', ['in', ['get', 'zone'],
          ['literal', ['medieval-grand-canal', 'san-marco-basin']]]]] : definiteLandscape,
        paint: landscapeInk,
      },
      ...(banks ? [/** @type {import('maplibre-gl').LineLayerSpecification} */ ({
        id: 'early-landscape-waterway-banks', type: 'line', source: 'early-waterway-banks',
        filter: ['==', ['get', 'kind'], 'channel'], paint: landscapeInk,
      })] : []),
      {
        id: 'early-landscape-uncertainty', type: 'line', source: 'early-landscape',
        filter: ['==', ['get', 'uncertain'], true],
        paint: { 'line-color': '#8d7456', 'line-width': 1, 'line-dasharray': [3, 2] },
      },
    ],
  }
  if (terrainReference) return style
  style.sources['early-sites'] = { type: 'geojson', data: earlySiteFeatures(eraId, reading) }
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const siteColor = grade ? gradeColor(grade + '_grade') : ['match', ['get', 'material'],
    ['timber', 'wood'], '#a57b56', 'brick', '#b27154', ['masonry', 'stone'], '#d9c5a6',
    ['earth', 'wattle', 'reed'], '#bd9c68',
    ['match', ['get', 'kind'], 'water', '#93b1a9', 'marsh', '#a0ad81',
      'land', '#d9c79e', 'block', '#c09b78', '#c2a17e']]
  style.layers.push({
    id: 'early-site', type: 'fill', source: 'early-sites',
    filter: ['==', ['geometry-type'], 'Polygon'],
    layout: {
      // Dated waterways cut local ground. Site evidence and structures sit above both.
      'fill-sort-key': ['case', hasVolume, 3, siteMarker, 2, ['==', ['get', 'kind'], 'water'], 1, 0],
    },
    paint: {
      'fill-color': grade ? siteColor : ['case', siteMarker, 'rgba(121, 94, 80, 0.16)',
        basinWaterway, channelColor, siteColor],
      'fill-outline-color': ['case', basinWaterway, 'transparent',
        ['match', ['get', 'kind'], 'water', bankColor, 'marsh', '#687754', '#665141']],
    },
  })
  if (banks) style.layers.push({
    id: 'early-site-waterway-banks', type: 'line', source: 'early-waterway-banks',
    filter: ['==', ['get', 'kind'], 'water'], paint: { 'line-color': bankColor, 'line-width': 1 },
  })
  if (!flat) style.layers.push({
    id: 'early-site-volume', type: 'fill-extrusion', source: 'early-sites',
    filter: ['all', ['==', ['geometry-type'], 'Polygon'], hasVolume],
    paint: {
      'fill-extrusion-color': siteColor,
      'fill-extrusion-height': ['number', ['get', 'height'], 0],
      'fill-extrusion-base': ['number', ['get', 'base'], 0],
      'fill-extrusion-vertical-gradient': false,
    },
  })
  return style
}
