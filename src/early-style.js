import medievalWaterwayBanks from '../data/early-lagoon/waterway-banks.json' with { type: 'json' }
import { earlyLandscape } from './early-landscape.js'
import { earlyPiazzaId, earlyPiazzaPattern } from './early-piazza.js'
import { sanNicoloId } from './early-san-nicolo.js'
import { arsenaleMeshIds } from './early-arsenale-ids.js'
import { castelloArsenaleBanks, earlySiteFeatures, santaCroceGround, santaCroceHousing } from './early-sites.js'
import { gradeColors } from './grade-colors.js'
import { arcadeModelsFor } from './grand-canal-arcades.js'
import { palmieriHouse, palmieriTowers } from './early-palmieri-evidence.js'
import { donatoBrickColour, donatoId } from './murano-donato.js'
import { appearanceFieldsFor, appearanceFor, periodMaterials } from './period-materials.js'
import { defaultChurchReading } from './state.js'

export { northernLagoonSiteBounds } from './early-sites.js'

const waterColor = '#84a8a3'
const channelColor = '#6a9691'
const bankColor = '#597f79'
const landColor = '#b8b48f'
const marshColor = '#889b75'
const mudflatColor = '#b39e84'

const bankedWaterways = ['medieval-grand-canal']
// Keep the dated site records in the evidence inventory. The terrain draws
// these surfaces so the water scenario can change their appearance.
const giudeccaTerrainOverlays = [
  'medieval-giudecca-channel', 'medieval-spinale-settled-core', 'medieval-giudecca-back-marsh',
  'medieval-giudecca-west-convent-ground', 'medieval-giudecca-back-fill',
]

/** @type {import('maplibre-gl').ExpressionSpecification} */
const hasVolume = ['>', ['number', ['get', 'height'], 0], ['number', ['get', 'base'], 0]]

// These Rivoalto polygons mark the locations of trenches and documentary evidence.
const markerIds = [
  'ca-foscari-reclamation', 'malibran-reclamation', 'ex-cinema-reclamation',
  'san-lorenzo-reclamation', 'san-lorenzo-vineyards', 'olivolo-castle', 'san-marco-canal-fill',
]
// The bank tops of the c. 840 reclaimed patches are unknown, so high water shows them as markers.
const reclaimedGroundIds = ['ca-foscari', 'malibran', 'ex-cinema', 'san-lorenzo'].map(site => site + '-reclaimed-ground')

/** @param {string} water @returns {import('maplibre-gl').ExpressionSpecification} */
function siteMarkerFor(water) {
  return ['all', ['!', hasVolume], ['any',
    ['==', ['get', 'kind'], 'block'],
    ['in', ['get', 'id'], ['literal', water === 'high' ? [...markerIds, ...reclaimedGroundIds] : markerIds]],
  ]]
}

function markerTint(hex) {
  const rgb = Number.parseInt(hex.slice(1), 16)
  return `rgba(${rgb >> 16}, ${(rgb >> 8) & 255}, ${rgb & 255}, 0.16)`
}

/** @param {string} property @returns {import('maplibre-gl').ExpressionSpecification} */
function gradeColor(property) {
  return ['match', ['get', property], 'A', gradeColors.A, 'B', gradeColors.B,
    'C', gradeColors.C, 'N', '#dedcd4', gradeColors.D]
}

/**
 * @param {string} eraId
 * @param {{water?: 'low'|'working'|'high', reading?: 'cattaneo'|'forlati'|'dorigo'|'herzner', flat?: boolean, grade?: string, terrainReference?: boolean, arcades?: string}} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function earlyStyle(eraId, {
  water = 'working', reading = defaultChurchReading, flat = false, grade = '', terrainReference = false, arcades = '',
} = {}) {
  const landscape = earlyLandscape(terrainReference ? '1500' : eraId, water)
  const siteMarker = siteMarkerFor(water)
  const banks = !terrainReference && Object.hasOwn(medievalWaterwayBanks, eraId) ? medievalWaterwayBanks[eraId] : null
  const materialOrColourGrade = grade === 'material' || grade === 'colour'
  const landscapeGrade = grade && !terrainReference && !materialOrColourGrade
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const definiteLandscape = ['!=', ['get', 'uncertain'], true]
  /** @type {import('maplibre-gl').LineLayerSpecification['paint']} */
  const landscapeEdge = {
    'line-color': ['match', ['get', 'kind'], 'land', '#7c815f', 'marsh', '#5c7555',
      'mudflat', '#8c7965', 'channel', bankColor, '#6b8880'],
    'line-opacity': 0.5,
    'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 17, 1.2],
  }
  /** @type {import('maplibre-gl').StyleSpecification} */
  const style = {
    version: 8,
    sources: {
      'early-landscape': {
        type: 'geojson',
        data: landscapeGrade ? {
          ...landscape,
          features: landscape.features.map(feature => ({
            ...feature,
            properties: { ...feature.properties, review_grade: feature.properties.grades?.[grade] },
          })),
        } : landscape,
      },
      ...(banks ? { 'early-waterway-banks': { type: 'geojson', data: eraId === 'c1346'
        ? { ...banks, features: [...banks.features, ...castelloArsenaleBanks] } : banks } } : {}),
    },
    light: { anchor: 'map', color: '#fff9ef', intensity: 0.33, position: [1.4, 320, 52] },
    layers: [
      { id: 'early-water', type: 'background', paint: { 'background-color': waterColor } },
      {
        id: 'early-landscape', type: 'fill', source: 'early-landscape',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': landscapeGrade ? gradeColor('review_grade') : ['match', ['get', 'classification'],
            'land', landColor, 'marsh', marshColor, 'mudflat', mudflatColor,
            'channel', channelColor, waterColor],
          'fill-antialias': false,
        },
      },
      {
        id: 'early-landscape-ink', type: 'line', source: 'early-landscape',
        filter: banks ? ['all', definiteLandscape, ['!', ['in', ['get', 'zone'],
          ['literal', ['medieval-grand-canal', 'san-marco-basin', 'giudecca-channel']]]]] : definiteLandscape,
        paint: landscapeEdge,
      },
      ...(banks ? [/** @type {import('maplibre-gl').LineLayerSpecification} */ ({
        id: 'early-landscape-waterway-banks', type: 'line', source: 'early-waterway-banks',
        filter: ['==', ['get', 'kind'], 'channel'], paint: landscapeEdge,
      })] : []),
      {
        id: 'early-landscape-uncertainty', type: 'line', source: 'early-landscape',
        filter: ['==', ['get', 'uncertain'], true],
        paint: { 'line-color': '#8d7456', 'line-width': 1, 'line-dasharray': [3, 2] },
      },
    ],
  }
  if (terrainReference) return style
  const sites = earlySiteFeatures(eraId, reading, arcades)
  const lateMedieval = eraId === 'c1346'
  style.sources['early-sites'] = {
    type: 'geojson',
    // At regional zoom GeoJSON simplification drops the narrow Sparesera alignment.
    ...(eraId === '421' && { tolerance: 0 }),
    data: {
      ...sites,
      features: sites.features.map(feature => {
        const { properties } = feature
        if (lateMedieval && properties.id === santaCroceGround) return {
          ...feature, properties: { ...properties, terrainOverlay: true },
        }
        const volume = properties.height > (properties.base ?? 0)
        const fields = appearanceFieldsFor(eraId, properties.id)
        const exactColour = fields.includes('colour')
        if (!volume && !exactColour && !fields.includes('surface')) return feature

        const { wall, colour, surface, upperWall, roof } = appearanceFor(eraId, properties.id)
        const markerColour = periodMaterials[surface?.value ?? wall.value].baseColor
        // The medieval massing already identifies representative timber and brick structures.
        const material = properties.material === 'timber' ? 'timber' :
          properties.material === 'brick' ? (eraId === 'c1346' ? 'gothic-brick' : 'altinella-brick') : undefined
        return {
          ...feature,
          ...(properties.id === santaCroceHousing && water === 'high' && feature.geometry.type === 'MultiPolygon'
            // Both western examples overlap terrain classified as marsh in this scenario.
            ? { geometry: { ...feature.geometry, coordinates: feature.geometry.coordinates.slice(2) } } : {}),
          properties: {
            ...properties,
            // The separately rendered gable carries the group's grade-C roof evidence.
            ...(grade === 'roof' && properties.id === santaCroceHousing && { roof_grade: 'D' }),
            wall_colour: properties.id === donatoId ? donatoBrickColour :
              material && !exactColour ? periodMaterials[material].baseColor : colour.value,
            material_grade: surface?.grade ?? wall.grade,
            colour_grade: surface ? 'C' : colour.grade,
            ...(!volume && {
              surfaceColour: surface
                ? (properties.solidSurface ? markerColour : markerTint(markerColour))
                : properties.surfaceColour ?? markerTint(markerColour),
            }),
            ...(upperWall && {
              upper_wall_colour: periodMaterials[upperWall.value].baseColor,
              upper_wall_grade: upperWall.grade,
              upper_wall_base: properties.height / 3,
              // A thin cap keeps the covering separate from the upper wall.
              roof_cap_base: properties.height - 0.01,
              roof_cap_colour: periodMaterials[roof.value].baseColor,
              roof_cap_grade: roof.grade,
            }),
          },
        }
      }),
    },
  }
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const naturalSiteColor = ['case', hasVolume, ['get', 'wall_colour'],
    siteMarker, ['coalesce', ['get', 'surfaceColour'], 'rgba(121, 94, 80, 0.16)'],
    ['match', ['get', 'kind'], 'water', channelColor, 'marsh', marshColor,
      'surface', ['get', 'surfaceColour'], landColor]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const bankedWaterway = ['in', ['get', 'id'], ['literal', eraId === 'c1200'
    ? [...bankedWaterways, 'medieval-cannaregio-channel'] : bankedWaterways]]
  const gradeProperty = grade + '_grade'
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const siteColor = materialOrColourGrade ? ['case', ['has', gradeProperty], gradeColor(gradeProperty), naturalSiteColor]
    : grade ? gradeColor(gradeProperty) : naturalSiteColor
  style.layers.push({
    id: 'early-site', type: 'fill', source: 'early-sites',
    filter: ['all', ['==', ['geometry-type'], 'Polygon'],
      ['!', ['in', ['get', 'id'], ['literal', giudeccaTerrainOverlays]]]],
    layout: {
      // Dated waterways cut local ground. Site evidence and structures sit above both.
      'fill-sort-key': ['case', hasVolume, 3, ['boolean', ['get', 'surfaceDetail'], false], 2.5,
        siteMarker, 2, ['==', ['get', 'kind'], 'water'], 1, 0],
    },
    paint: {
      'fill-color': siteColor,
      ...(lateMedieval && { 'fill-opacity': ['case', ['boolean', ['get', 'terrainOverlay'], false], grade ? 0.5 : 0.16, 1] }),
      'fill-outline-color': ['case', bankedWaterway, 'transparent',
        ['boolean', ['get', 'separateBankLine'], false], 'transparent', siteMarker, 'rgba(91, 79, 63, 0.48)',
        ['match', ['get', 'kind'], 'water', bankColor, 'marsh', '#6f8565',
          'land', 'rgba(124, 129, 95, 0.5)', 'transparent']],
    },
  })
  if (eraId === '421') style.layers.push({
    id: 'early-site-outline', type: 'line', source: 'early-sites', maxzoom: 14,
    layout: { 'line-join': 'round' },
    paint: {
      'line-color': grade ? siteColor : ['case', ['has', 'surfaceColour'], '#8a684b', '#5b4f3f'],
      'line-width': 1.5,
      'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.85, 14, 0],
    },
  })
  if (eraId === 'c1346' && !grade) style.layers.push({
    id: earlyPiazzaPattern,
    type: 'fill',
    source: 'early-sites',
    minzoom: 16,
    filter: ['==', ['get', 'id'], earlyPiazzaId],
    paint: { 'fill-pattern': earlyPiazzaPattern },
  })
  if (banks) style.layers.push({
    id: 'early-site-waterway-banks', type: 'line', source: 'early-waterway-banks',
    filter: ['==', ['get', 'kind'], 'water'], paint: { 'line-color': bankColor, 'line-width': 1 },
  })
  if (!flat) style.layers.push({
    id: 'early-site-volume', type: 'fill-extrusion', source: 'early-sites',
    filter: ['all', ['==', ['geometry-type'], 'Polygon'], hasVolume,
      ['!', ['in', ['get', 'id'], ['literal', ['altinum-episcopal-church', donatoId, palmieriHouse, palmieriTowers, sanNicoloId,
        ...arsenaleMeshIds, ...Object.keys(arcadeModelsFor(eraId))]]]]],
    paint: {
      'fill-extrusion-color': siteColor,
      'fill-extrusion-height': ['number', ['get', 'upper_wall_base'], ['get', 'height'], 0],
      'fill-extrusion-base': ['number', ['get', 'base'], 0],
      'fill-extrusion-vertical-gradient': !grade,
    },
  })
  if (!flat && eraId === 'c540') style.layers.push(
    {
      id: 'early-site-upper-wall', type: 'fill-extrusion', source: 'early-sites',
      filter: ['has', 'upper_wall_base'],
      paint: {
        'fill-extrusion-color': grade === 'material' ? gradeColor('upper_wall_grade') :
          grade ? siteColor : ['get', 'upper_wall_colour'],
        'fill-extrusion-height': ['get', 'roof_cap_base'],
        'fill-extrusion-base': ['get', 'upper_wall_base'],
        'fill-extrusion-vertical-gradient': !grade,
      },
    },
    {
      id: 'early-site-roof-cap', type: 'fill-extrusion', source: 'early-sites',
      filter: ['has', 'roof_cap_base'],
      paint: {
        'fill-extrusion-color': !grade ? ['get', 'roof_cap_colour'] :
          ['roof', 'appearance', 'material', 'colour'].includes(grade) ? gradeColor('roof_cap_grade') : siteColor,
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['get', 'roof_cap_base'],
        'fill-extrusion-vertical-gradient': false,
      },
    },
  )
  if (lateMedieval) style.layers.push({
    id: 'early-site-locator', type: 'circle', source: 'early-sites',
    filter: ['==', ['get', 'kind'], 'locator'],
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 3, 18, 7],
      'circle-color': grade && !materialOrColourGrade ? gradeColor(gradeProperty) : '#e4d5b9',
      'circle-stroke-color': '#64513e',
      'circle-stroke-width': 1.5,
    },
  })
  return style
}
