import medievalWaterwayBanks from '../research/data/early-lagoon/waterway-banks.json' with { type: 'json' }
import { drawsEarlyBlocks, earlyBlockLayers } from './early-block-groups.js'
import { earlyLandscape } from './early-landscape.js'
import { earlyDetailZoom } from './early-work-views.js'
import { earlyPiazzaId, earlyPiazzaPattern } from './early-piazza.js'
import { sanNicoloId } from './early-san-nicolo.js'
import { arsenaleMeshIds } from './early-arsenale-ids.js'
import { roofMeshVolumes, towerMeshVolumes } from './early-roof-forms.js'
import { castelloArsenaleBanks, earlySiteFeatures, santaCroceGround } from './early-sites.js'
import { earlyTextureSprite, texture, texturesSupported } from './early-textures.js'
import { gradeColors } from './grade-colors.js'
import { shadowStep } from './key-light.js'
import { arcadeModelsFor } from './grand-canal-arcades.js'
import { palmieriHouse, palmieriTowers } from './early-palmieri-evidence.js'
import { donatoBrickColour, donatoId } from './murano-donato.js'
import { appearanceFieldsFor, appearanceFor, periodMaterials } from './period-materials.js'
import { defaultChurchReading, settlementEditions } from './state.js'

export { attachEarlyBlocks } from './early-block-groups.js'
export { northernLagoonSiteBounds } from './early-sites.js'

// Each water scenario shifts the lagoon's tone: paler and siltier at low water,
// deeper and cooler at high water. Ground classes keep one hue across all three.
// Settled and reclaimed ground stands above the tidal range, so low water leaves it as at working water.
// Mudflat lies below the scenario's water level, so it reads as shallow water over the flats.
const palettes = {
  low: { water: '#6c968e', sea: '#4c7c80', shallows: '#a9c0a4', land: '#b9b38b', marsh: '#8b9762', mudflat: '#91af9b', settled: '#b5a98c', dune: '#cbbf9c' },
  working: { water: '#5d8c88', sea: '#44767d', shallows: '#93b5a6', land: '#b4af89', marsh: '#82905d', mudflat: '#7da59a', settled: '#b5a98c', dune: '#c7bb98' },
  high: { water: '#518280', sea: '#3c6e78', shallows: '#83aba2', land: '#afab87', marsh: '#7a8a5b', mudflat: '#6f9b94', settled: '#b0a488', dune: '#c2b694' },
}
const bankColor = '#56786f'

// Ground shown as lived-on rather than wild: dated settlement cells in every edition,
// and the Rivoalto islands once the medieval city covers them.
const settlementZones = ['san-marco-settlement-ground', 'torcello-cathedral-ground', 'torcello-port', 'san-francesco-monastery-ground']
// The barrier islands between the lagoon and the sea read as dunes.
const dunes = ['lido-barrier', 'east-barrier', 'san-nicolo-shore']
// Each salt complex is drawn as closed water within an approximate dike outline.
const saltPanZones = ['rivoalto-salt-pans', 'murano-salt-pans', 'castello-salt-pans']
const cityZones = ['rivoalto-north', 'rivoalto-south', 'rivoalto-flats', 'dorsoduro-flats', 'olivolo', 'rialto-east-bank', 'rialto-west-bank']
// From c. 1200 the settled ground is the built city, so it takes the 1500 to Today
// ground colour (palettes.plain.land in city-style.js) under the same settled texture.
const cityGround = '#c4baa9'

/** Blend two hex colours. */
function mix(from, to, share) {
  const channel = (colour, i) => Number.parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map(i => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * share)
    .toString(16).padStart(2, '0')).join('')
}

/** A world-scaled length in pixels: `value` metres at every zoom, never under `minimum` pixels. */
function metres(value, minimum = 0, maximum = Infinity) {
  // At this latitude one pixel at zoom 0 covers about 54.9 km.
  const at = zoom => Math.sign(value) * Math.min(maximum, Math.max(minimum, Math.abs(value) * 2 ** zoom / 54900))
  // A capped width stops growing at the zoom where it reaches the cap.
  const cap = Math.log2(maximum * 54900 / Math.abs(value))
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const width = cap > 9 && cap < 18
    ? ['interpolate', ['exponential', 2], ['zoom'], 9, at(9), cap, at(cap), 18, at(18)]
    : ['interpolate', ['exponential', 2], ['zoom'], 9, at(9), 18, at(18)]
  // Preserve the original blend up to 18, then keep the same width in metres near the workers.
  if (cap > 18) width.push(earlyDetailZoom, at(earlyDetailZoom))
  return width
}

/** `value` metres, held at `minimum` pixels while zoomed out until the metres are wider, and capped at `maximum`
 * pixels. `metres` instead blends its minimum into every width up to zoom 18. */
function metresAtLeast(value, minimum, maximum = Infinity) {
  const zoom = (/** @type {number} */ pixels) => Math.log2(pixels * 54900 / value)
  const top = Math.min(earlyDetailZoom, zoom(maximum))
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const width = ['interpolate', ['exponential', 2], ['zoom'], zoom(minimum), minimum, top, value * 2 ** top / 54900]
  return width
}
/**
 * A ground offset of `metres` along an east and north direction, as map pixels at every zoom.
 * @returns {import('maplibre-gl').ExpressionSpecification}
 */
function groundOffset(metres, [east, north]) {
  const length = Math.hypot(east, north)
  const at = (/** @type {number} */ zoom) => [east, -north].map(value => metres * value / length * 2 ** zoom / 54900)
  return ['interpolate', ['exponential', 2], ['zoom'], 12, ['literal', at(12)], earlyDetailZoom, ['literal', at(earlyDetailZoom)]]
}
// Wide shore strokes stay within the GeoJSON tiles' 128-pixel buffer, so they do
// not end at tile edges: half of a 240-pixel line reaches 120 pixels.
const bufferedWidth = 240

const bankedWaterways = ['medieval-grand-canal']
// Keep the dated site records in the evidence inventory. The terrain draws
// these surfaces so the water scenario can change their appearance.
const giudeccaTerrainOverlays = [
  'medieval-giudecca-channel', 'medieval-spinale-settled-core', 'medieval-giudecca-back-marsh',
  'medieval-giudecca-west-convent-ground', 'medieval-giudecca-back-fill',
]

/** @type {import('maplibre-gl').ExpressionSpecification} */
const hasVolume = ['>', ['number', ['get', 'height'], 0], ['number', ['get', 'base'], 0]]

/** The sites the period scene draws as meshes, which the map does not extrude. @param {string} eraId */
export const earlyMeshSites = eraId => ['altinum-episcopal-church', donatoId, palmieriHouse, palmieriTowers, sanNicoloId,
  ...arsenaleMeshIds, ...roofMeshVolumes, ...towerMeshVolumes(eraId), ...Object.keys(arcadeModelsFor(eraId))]

// These Rivoalto polygons mark the locations of trenches and documentary evidence.
const markerIds = [
  'ca-foscari-reclamation', 'malibran-reclamation', 'ex-cinema-reclamation',
  'san-lorenzo-reclamation', 'san-lorenzo-vineyards', 'olivolo-castle', 'san-marco-canal-fill',
]
// Open sites whose records name planted ground: the 982 grant to San Giorgio names a vineyard.
const gardenGroundIds = ['medieval-san-giorgio-monastic-ground']
// Evidence markers that stand inside the c. 1346 city. Lagoon markers, Sant’Elena’s islet among them, keep their halo.
const cityMarkerIds = [
  'medieval-riva-schiavoni-early-quay', 'medieval-zattere-timber-yard', 'medieval-zanipolo-gothic-works', 'medieval-san-biagio-granary',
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
 * @param {{water?: 'low'|'working'|'high', reading?: 'cattaneo'|'forlati'|'dorigo'|'herzner', flat?: boolean, grade?: string,
 *   terrainReference?: boolean, arcades?: string, settlement?: string}} [options] `settlement: 'hidden'` switches off the
 *   conjectural houses of c. 700 and c. 840.
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function earlyStyle(eraId, {
  water = 'working', reading = defaultChurchReading, flat = false, grade = '', terrainReference = false, arcades = '', settlement = '',
} = {}) {
  const landscape = earlyLandscape(terrainReference ? '1500' : eraId, water)
  const siteMarker = siteMarkerFor(water)
  const banks = !terrainReference && Object.hasOwn(medievalWaterwayBanks, eraId) ? medievalWaterwayBanks[eraId] : null
  const materialOrColourGrade = grade === 'material' || grade === 'colour'
  const landscapeGrade = grade && !terrainReference && !materialOrColourGrade
  // Inspection views keep plain fills so the grade colours read without texture.
  const painterly = !grade || terrainReference
  const textured = painterly && texturesSupported()
  const colors = palettes[water] ?? palettes.working
  const channelColor = colors.water
  const shallows = water === 'low' ? 160 : water === 'high' ? 90 : 120
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const definiteLandscape = ['!=', ['get', 'uncertain'], true]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const ground = ['in', ['get', 'classification'], ['literal', ['land', 'marsh', 'mudflat']]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const banked = ['in', ['get', 'classification'], ['literal', ['land', 'marsh']]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const classColor = ['match', ['get', 'classification'],
    'land', colors.land, 'marsh', colors.marsh, 'mudflat', colors.mudflat, channelColor]
  const medieval = terrainReference || eraId === 'c1200' || eraId === 'c1346'
  // Altinum was still a Roman town until the sixth century.
  const settledZones = [...settlementZones, ...(medieval ? cityZones : []), ...(eraId === '421' || eraId === 'c540' ? ['altinum'] : [])]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const settled = ['all', ['==', ['get', 'classification'], 'land'], ['any', ['in', ['get', 'zone'], ['literal', settledZones]],
    // The built ground of the dated edges carries the medieval houses.
    ['==', ['index-of', 'built-ground-', ['get', 'zone']], 0]]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const dune = ['all', ['==', ['get', 'classification'], 'land'], ['in', ['get', 'zone'], ['literal', dunes]]]
  const settledColor = medieval ? cityGround : colors.settled
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const groundColor = ['case', settled, settledColor, dune, colors.dune, classColor]
  // In the normal c. 1200 and c. 1346 scene the city meets the water at built banks, not tidal shores.
  // The shallows, the ground fade and the ink stop at its edge, and a dark band marks the drop to the water instead.
  const builtCity = painterly && !terrainReference && (eraId === 'c1200' || eraId === 'c1346')
  // The city's zones in any class: at working water the Rivoalto flats and Olivolo lie submerged beside the built banks.
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const cityZone = ['any', ['in', ['get', 'zone'], ['literal', ['san-marco-settlement-ground', ...cityZones]]],
    ['==', ['index-of', 'built-ground-', ['get', 'zone']], 0]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const cityEdge = ['all', ['==', ['get', 'classification'], 'land'], cityZone]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const shore = builtCity ? ['all', ground, ['!', cityEdge]] : ground
  // Submerged city flats would bleed their colour over the banks beside them.
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const fade = builtCity ? ['all', ground, ['!', cityZone]] : ground
  /** @type {import('maplibre-gl').LineLayerSpecification['paint']} */
  const landscapeEdge = {
    'line-color': ['match', ['get', 'kind'], 'land', '#7f7c58', 'marsh', '#56694a',
      'mudflat', '#86765f', 'channel', bankColor, '#6b8880'],
    // Water and the shallow water over the flats meet without a seam; the soft shore layers carry the waterline.
    // Zoomed out over the whole lagoon the ink would trace the schematic outlines' long straight edges, so it fades in.
    // MapLibre samples a data-driven value at whole zooms, so the fade starts on one.
    'line-opacity': painterly
      ? ['interpolate', ['linear'], ['zoom'], 12, 0, 14, ['match', ['get', 'kind'], ['channel', 'mudflat'], 0, 0.22]]
      : 0.5,
    'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 17, 1],
  }
  /** @param {string} name @param {import('maplibre-gl').ExpressionSpecification} filter @param {number} opacity
   * @returns {import('maplibre-gl').FillLayerSpecification[]} */
  const textureLayer = (name, filter, opacity, source = 'early-landscape') => {
    if (!textured) return []
    const id = ({ 'early-sites': 'early-site-texture-', 'early-blocks': 'early-block-texture-' }[source] ?? 'early-texture-') + name
    const paint = (/** @type {string} */ image) => /** @type {import('maplibre-gl').FillLayerSpecification['paint']} */ ({
      // No feature has a texture property. Reading one makes MapLibre collect the pattern
      // per drawn feature, so a tile packs only the textures its features use.
      'fill-pattern': ['image', ['coalesce', ['get', 'texture'], texture(image)]],
      // Held when zoomed out, so the wide marsh and flats do not read as flat colour.
      'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, opacity * 0.85, 16, opacity],
    })
    // Separate zoom ranges, rather than a zoom expression, so each tile packs one version of each texture.
    return [
      { id: id + '-far', type: 'fill', source, filter, maxzoom: 15, paint: paint(name + '-far') },
      { id, type: 'fill', source, filter, minzoom: 15, paint: paint(name) },
    ]
  }
  /** @type {import('maplibre-gl').LayerSpecification[]} */
  const scenery = painterly ? [
    // The open Adriatic reads deeper than the lagoon and fades into it at the inlets.
    {
      id: 'early-sea', type: 'fill', source: 'early-landscape',
      filter: ['==', ['get', 'zone'], 'adriatic'], paint: { 'fill-color': colors.sea },
    },
    {
      id: 'early-sea-fade', type: 'line', source: 'early-landscape',
      filter: ['==', ['get', 'zone'], 'adriatic'],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': colors.sea, 'line-width': metres(240, 2, bufferedWidth), 'line-blur': metres(240, 2, bufferedWidth),
        'line-opacity': 0.8,
      },
    },
    ...textureLayer('water', ['==', ['get', 'classification'], 'channel'], 0.75),
    // Shallows: opaque bands that pale towards every shore. Opaque bands overlap at
    // corners without the wedges that one wide translucent blur leaves there.
    ...[1, 0.74, 0.52, 0.34, 0.2, 0.09].map((reach, index, bands) => /** @type {import('maplibre-gl').LineLayerSpecification} */ ({
      id: 'early-shallows-' + index, type: 'line', source: 'early-landscape', filter: shore,
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': mix(channelColor, colors.shallows, (index + 1) / bands.length),
        // Capping each band in proportion keeps their spacing at close zoom. Zoomed out over the whole lagoon,
        // a 16-pixel floor keeps the shores fading into the water, and narrow channels keep a dark core.
        'line-width': metresAtLeast(shallows * reach, 16 * reach, bufferedWidth * reach),
        'line-blur': metres(shallows * 0.07, 1),
      },
    })),
    // The banks of the land and marsh stand above the water. Copies of each bank, shifted towards
    // and away from the south-west key light, leave a lit rim on its sunward side and a shaded
    // slope on the other. The bank widths are illustrative.
    ...(terrainReference ? [] : [
      { side: 'shade', colour: mix(channelColor, '#17262c', 0.55), opacity: 0.5, metres: 4, sunward: false },
      { side: 'lit', colour: mix(colors.land, '#fffaf0', 0.45), opacity: 0.55, metres: 2.5, sunward: true },
    ].map(({ side, colour, opacity, metres, sunward }) => /** @type {import('maplibre-gl').FillLayerSpecification} */ ({
      id: 'early-bank-' + side, type: 'fill', source: 'early-landscape', filter: banked,
      paint: {
        'fill-color': colour,
        'fill-opacity': opacity,
        'fill-translate': groundOffset(metres, sunward ? [-shadowStep[0], -shadowStep[1]] : [shadowStep[0], shadowStep[1]]),
        'fill-translate-anchor': 'map',
        'fill-antialias': false,
      },
    }))),
    {
      id: 'early-ground', type: 'fill', source: 'early-landscape', filter: ground,
      paint: { 'fill-color': groundColor },
    },
    // About 1.5 m of shade at the foot of each built bank, over open water and submerged flats.
    // The dry ground is drawn again over it, so only the half beyond the bank shows. The width is
    // illustrative. It fades in at street scale, so zoomed out a pixel-wide minimum does not turn
    // narrow strips of built ground into dark bars.
    ...(builtCity ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([{
      id: 'early-quay-edge', type: 'line', source: 'early-landscape', filter: cityEdge,
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': mix(channelColor, '#17262c', 0.5),
        'line-width': metres(3, 1),
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, 1],
      },
    }, {
      id: 'early-quay-mask', type: 'fill', source: 'early-landscape',
      filter: ['all', ground, ['!=', ['get', 'classification'], 'mudflat']],
      paint: { 'fill-color': groundColor },
    }]) : []),
    // Faint, as mud seen through shallow water.
    ...textureLayer('mudflat', ['==', ['get', 'classification'], 'mudflat'], 0.4),
    ...textureLayer('marsh', ['==', ['get', 'classification'], 'marsh'], 1),
    ...textureLayer('land', ['all', ['==', ['get', 'classification'], 'land'], ['!', settled], ['!', dune]], 0.85),
    ...textureLayer('dune', dune, 0.9),
    // The medieval city's open ground reads at street scale; earlier settlements keep the calmer settled texture.
    ...textureLayer(builtCity ? 'ground' : 'settled', settled, 0.9),
    // Each ground class bleeds past its outline over its neighbours' texture, so
    // shores and class boundaries blend instead of meeting on a hard edge. The 10-pixel floor keeps
    // the blend visible zoomed out, where 26 m is a pixel or two.
    {
      id: 'early-ground-fade', type: 'line', source: 'early-landscape', filter: fade,
      layout: { 'line-join': 'round' },
      paint: { 'line-color': groundColor, 'line-width': metresAtLeast(26, 10), 'line-blur': metresAtLeast(26, 10), 'line-opacity': 0.75 },
    },
    // A soft, darker fringe of reeds along each marsh edge.
    {
      id: 'early-marsh-fringe', type: 'line', source: 'early-landscape',
      filter: ['==', ['get', 'classification'], 'marsh'],
      layout: { 'line-join': 'round' },
      paint: { 'line-color': mix(colors.marsh, '#24331d', 0.55), 'line-width': metres(9, 1), 'line-blur': metres(6, 1), 'line-opacity': 0.45 },
    },
  ] : []
  /** @type {import('maplibre-gl').StyleSpecification} */
  const style = {
    version: 8,
    ...(textured && { sprite: earlyTextureSprite }),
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
    // Warm afternoon light from the south-west over the lagoon.
    light: { anchor: 'map', color: '#fff0d6', intensity: 0.5, position: [1.15, 210, 40] },
    layers: [
      { id: 'early-water', type: 'background', paint: { 'background-color': channelColor } },
      {
        id: 'early-landscape', type: 'fill', source: 'early-landscape',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': landscapeGrade ? gradeColor('review_grade') : classColor,
          'fill-antialias': false,
        },
      },
      ...scenery,
      {
        id: 'early-landscape-ink', type: 'line', source: 'early-landscape',
        filter: banks ? ['all', definiteLandscape, ['!', ['in', ['get', 'zone'],
          ['literal', ['medieval-grand-canal', 'san-marco-basin', 'giudecca-channel']]]],
          // Ink on the built city would trace the seams between its ground patches; the quay edge marks its shore.
          builtCity ? ['!', cityEdge] : true] : definiteLandscape,
        paint: landscapeEdge,
      },
      // A dike of earth round each salt-pan basin, at every water level and in every view, where the closed water alone
      // would read as open lagoon. Its width is illustrative.
      {
        id: 'early-salt-pan-dikes', type: 'line', source: 'early-landscape',
        filter: ['in', ['get', 'zone'], ['literal', saltPanZones]],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': mix(colors.land, '#5e4b33', 0.35), 'line-width': metresAtLeast(4, 1.5), 'line-opacity': 0.95 },
      },
      ...(banks ? [/** @type {import('maplibre-gl').LineLayerSpecification} */ ({
        id: 'early-landscape-waterway-banks', type: 'line', source: 'early-waterway-banks',
        filter: ['==', ['get', 'kind'], 'channel'], paint: { ...landscapeEdge, 'line-opacity': 0.5 },
      })] : []),
      // The inspection views and the terrain reference outline the cells that change class with the
      // water level. The ordinary scene leaves them to the reader cards.
      ...(grade || terrainReference ? [/** @type {import('maplibre-gl').LineLayerSpecification} */ ({
        id: 'early-landscape-uncertainty', type: 'line', source: 'early-landscape',
        filter: ['==', ['get', 'uncertain'], true],
        paint: { 'line-color': '#8d7456', 'line-width': 1, 'line-dasharray': [3, 2] },
      })] : []),
    ],
  }
  if (terrainReference) return style
  const sites = earlySiteFeatures(eraId, reading, arcades, { water })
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
          properties: {
            ...properties,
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
    ['match', ['get', 'kind'], 'water', channelColor, 'marsh', colors.marsh,
      'surface', ['get', 'surfaceColour'], settledColor]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const separateBank = ['any', ['boolean', ['get', 'separateBankLine'], false],
    ['in', ['get', 'id'], ['literal', eraId === 'c1200'
      ? [...bankedWaterways, 'medieval-cannaregio-channel'] : bankedWaterways]]]
  // Evidence markers inside the built city, in its normal scene.
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const cityMarker = ['all', siteMarker, ['in', ['get', 'id'], ['literal', builtCity ? cityMarkerIds : []]]]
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
      'fill-outline-color': ['case', separateBank, 'transparent', cityMarker, 'transparent', siteMarker, 'rgba(91, 79, 63, 0.48)',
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
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const siteKind = ['all', ['!', hasVolume], ['!', siteMarker], ['!', ['boolean', ['get', 'terrainOverlay'], false]],
    ['!', ['in', ['get', 'id'], ['literal', giudeccaTerrainOverlays]]]]
  // The dated canals' banks are schematic, so the water feathers into the ground beside
  // them. At built banks keep the zoom 18 stroke width in close views. Otherwise it
  // colours 14 m of dry land at Rialto, including the people walking across the market.
  const fadeLimit = builtCity ? 2 ** 18 / 54900 : Infinity
  if (painterly) style.layers.splice(style.layers.findIndex(layer => layer.id === 'early-site'), 0, {
    id: 'early-site-water-fade', type: 'line', source: 'early-sites', filter: ['all', siteKind, ['==', ['get', 'kind'], 'water']],
    layout: { 'line-join': 'round' },
    // Solid on the bank line, then clear within 14 m. MapLibre adds a pixel to the blur and
    // scales it by the foreshortening, up to about 3 at the 60° maximum pitch, but leaves the
    // width alone, so the blur stays under a third of the half-width less that pixel.
    paint: { 'line-color': channelColor, 'line-width': metres(28, 2, 28 * fadeLimit), 'line-blur': metres(2.5, 0.5, 2.5 * fadeLimit) },
  })
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const openSite = ['all', siteKind, ['==', ['get', 'kind'], 'land']]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const gardenSite = ['in', ['get', 'id'], ['literal', gardenGroundIds]]
  if (painterly) style.layers.push(
    ...(medieval ? [
      ...textureLayer('ground', ['all', openSite, ['!', gardenSite]], 0.9, 'early-sites'),
      ...textureLayer('plot', ['all', openSite, gardenSite], 0.9, 'early-sites'),
    ] : textureLayer('settled', openSite, 0.9, 'early-sites')),
    ...textureLayer('marsh', ['all', siteKind, ['==', ['get', 'kind'], 'marsh']], 1, 'early-sites'),
    // Dated waterways and footprints return above the ground textures.
    {
      id: 'early-site-water', type: 'fill', source: 'early-sites', filter: ['all', siteKind, ['==', ['get', 'kind'], 'water']],
      paint: { 'fill-color': channelColor, 'fill-outline-color': ['case', separateBank, 'transparent', bankColor] },
    },
    // Dated canals stay plain inside their banks: an outline band would also cross
    // each open mouth where a canal meets other water.
    ...textureLayer('water', ['all', siteKind, ['==', ['get', 'kind'], 'water']], 0.75, 'early-sites'),
    {
      id: 'early-site-surface', type: 'fill', source: 'early-sites', filter: ['==', ['get', 'kind'], 'surface'],
      paint: { 'fill-color': ['get', 'surfaceColour'] },
    },
    {
      id: 'early-site-footprint', type: 'fill', source: 'early-sites', filter: hasVolume,
      paint: { 'fill-color': ['get', 'wall_colour'] },
    },
    // Evidence markers: a pale halo lifts each outline off textured ground. Inside the built
    // city a glow reads as a fault in the ground, so there the outline is a faint dashed line,
    // as for an approximate location. At Altinum the 10 m halo folds back across the
    // narrow foundation band and leaves spikes at its corners. Keep just the two edges.
    {
      id: 'early-site-marker-halo', type: 'line', source: 'early-sites',
      filter: ['all', siteMarker, ['!', cityMarker], ['!=', ['get', 'id'], 'altinum-episcopal-church-site']],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': '#f6eedb', 'line-width': metres(10, 3), 'line-offset': metres(5, 1.5),
        'line-blur': metres(10, 3), 'line-opacity': 0.6,
      },
    },
    {
      id: 'early-site-marker-edge', type: 'line', source: 'early-sites', filter: ['all', siteMarker, ['!', cityMarker]],
      layout: { 'line-join': 'round' },
      paint: { 'line-color': '#6a5641', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 17, 1.6], 'line-opacity': 0.7 },
    },
    ...(builtCity ? [/** @type {import('maplibre-gl').LineLayerSpecification} */ ({
      id: 'early-site-marker-edge-city', type: 'line', source: 'early-sites', filter: cityMarker,
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': '#6a5641', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 17, 1.6],
        'line-opacity': 0.55, 'line-dasharray': [3, 2],
      },
    })] : []),
    // A soft contact shadow seats each structure on its ground. San Nicolò's three apses are arcs of short segments, along
    // which the offset line folds into dark streaks, so it has none; in 3D its mesh casts a ground shadow.
    {
      id: 'early-site-shadow', type: 'line', source: 'early-sites', filter: ['all', hasVolume, ['!=', ['get', 'id'], sanNicoloId]],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': '#2b2519', 'line-width': metres(8, 2), 'line-offset': metres(4, 1),
        'line-blur': metres(8, 2), 'line-opacity': 0.42,
      },
    },
  )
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
  if (drawsEarlyBlocks(eraId, settlement)) {
    const conjectural = settlementEditions.includes(eraId)
    // The plots arrive after the style loads. At zoom 21 MapLibre can keep the empty terrain
    // texture when an overscaled zoom-18 tile fills in. Give the relief native tiles up to the work views.
    style.sources['early-blocks'] = {
      type: 'geojson', data: { type: 'FeatureCollection', features: [] },
      ...(conjectural && !flat && !grade && { maxzoom: earlyDetailZoom }),
    }
    const blockLayers = earlyBlockLayers({ flat, grade, water: channelColor, settlement: conjectural, highWater: water === 'high' })
    if (!conjectural) {
      // The canals carry the same ripples as the lagoon.
      blockLayers.splice(1, 0, ...textureLayer('water', ['==', ['get', 'kind'], 'canal'], 0.75, 'early-blocks'))
      // Open plots, yards and gardens carry the garden texture over their tint.
      blockLayers.splice(blockLayers.findIndex(layer => layer.id === 'early-block-plots') + 1, 0,
        ...textureLayer('plot', ['==', ['get', 'kind'], 'open-plot'], 0.85, 'early-blocks'))
    } else {
      // Each plot carries the surface of its own use over its tint, so no pen reads as cultivated ground. The plots'
      // own filter leaves out at high water those the model shows as marsh. A plot without a use keeps its plain tint.
      const plots = blockLayers.findIndex(layer => layer.id === 'early-block-plots')
      const { filter } = /** @type {import('maplibre-gl').FillLayerSpecification} */ (blockLayers[plots])
      blockLayers.splice(plots + 1, 0, ...['garden', 'vineyard', 'pen'].flatMap(use =>
        textureLayer(use, /** @type {import('maplibre-gl').ExpressionSpecification} */ (
          ['all', filter, ['==', ['get', 'use'], use]]), 0.85, 'early-blocks')))
    }
    style.layers.push(...blockLayers)
  }
  if (!flat) style.layers.push({
    id: 'early-site-volume', type: 'fill-extrusion', source: 'early-sites',
    filter: ['all', ['==', ['geometry-type'], 'Polygon'], hasVolume,
      ['!', ['in', ['get', 'id'], ['literal', earlyMeshSites(eraId)]]]],
    paint: {
      'fill-extrusion-color': siteColor,
      'fill-extrusion-height': ['number', ['get', 'upper_wall_base'], ['get', 'height'], 0],
      'fill-extrusion-base': ['number', ['get', 'base'], 0],
      'fill-extrusion-vertical-gradient': !grade,
    },
  })
  if (!flat && eraId === 'c700') style.layers.push(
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
  if (sites.features.some(({ properties }) => properties.kind === 'locator')) style.layers.push({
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
