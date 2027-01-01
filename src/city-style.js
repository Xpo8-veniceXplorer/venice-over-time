import { omittedWaterIds } from './giudecca-water.js'
import { dogesPalacePaint } from './doges-palace.js'
import { basilicaPaint, modelRoofIds, modelWallIds, withoutIds } from './san-marco-models.js'
import { addCityPaving } from './city-paving.js'
import { addCityGardens, cityGardenLayerId } from './city-gardens.js'
import { addCityCemetery } from './city-cemetery.js'
import { bridgeDeckZoom, cityGroundFill, cityGroundNearZoom, cityGroundPattern } from './city-ground.js'
import { bridge1500Filter, bridge1500Stone } from './bridges-1500.js'
import { todayBridgeFilter } from './today-bridges.js'
import { periodBridgeEditions } from './bridges-period.js'
import { appearanceFor, ordinaryWallColour, periodMaterials } from './period-materials.js'
import { domesticWallPaint } from './domestic-facades.js'
import { ordinaryRoofColour } from './giudecca-roof-colour.js'
import { cadastreLayer, cadastreSource } from './cadastre-1808.js'
import { modernStyle } from './modern.js'
import { applyReviewStyle, gradeColors } from './review-style.js'
import { releasePath } from './release-path.js'
import { cityTileSet } from './city-tile-sets.js'
import { cityBounds, cityModelBounds, contextFadeSource, contextLand, contextWater, lagoonContextSource } from './lagoon-coverage.js'
import cityGroundIslands from './city-ground-islands.json' with { type: 'json' }
import { railwayOpeningIds } from './railway-1846-evidence.js'
import { dorsoduro1846Plan } from './dorsoduro-1846-ordinary.js'
import { santaLucia1913Locator, santaLucia1913LocatorLayer, santaLuciaFrontageEvidence } from './santa-lucia-frontage-evidence.js'
import { hasPalette, roofToneExpression, wallToneExpression } from './city-tones.js'
import { cityTextureSprite, texture, texturesSupported } from './early-textures.js'
import { editionSlot, evidenceEditionIds } from './evidence-editions.js'

// The normal render's palette, with the trachyte paving of the campi and calli.
// The cadastre, grade and tracing views keep the original palette.
const palettes = {
  plain: { water: '#36706c', land: '#c4baa9', paving: '#d3ccbf' },
  inspection: { water: '#709b98', land: '#c6bcab', paving: '#c9c0af' },
}
// The Istrian stone of small bridges, the planking of timber bridges, and the iron of the landmark models.
const bridgeStone = '#e4ded2'
const bridgeTimber = '#9a7a58'
const bridgeIron = '#655a4a'
const shore = '#637a6d'
// Wet stone at the water line and the Istrian stone kerbs above it.
const waterShade = '#1d4341'
const kerb = '#efe9dc'
const road = '#b1a99c'
const garden = '#829264'
// Burial fields of lawn, gravel paths and grave slabs: the plain land tone 45% of the way to the garden tone.
const cemetery = '#a6a88a'
const reclamation = '#d8c89a'

/** Blend two hex colours. */
function mix(from, to, share) {
  const channel = (colour, i) => Number.parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map(i => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * share)
    .toString(16).padStart(2, '0')).join('')
}

/**
 * The city rectangle, which the edition's paving covers. The island areas around it draw their own ground.
 * @returns {import('maplibre-gl').GeoJSONSourceSpecification}
 */
function cityGroundSource() {
  const [west, south, east, north] = cityBounds
  return {
    type: 'geojson',
    data: { type: 'Polygon', coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] },
  }
}

/**
 * A length of `value` metres on the ground at every zoom, never under `minimum` pixels.
 * @returns {import('maplibre-gl').ExpressionSpecification}
 */
function metres(value, minimum) {
  // At this latitude one pixel at zoom 0 covers about 54.9 km.
  const at = zoom => Math.max(minimum, value * 2 ** zoom / 54900)
  return ['interpolate', ['exponential', 2], ['zoom'], 13, at(13), 18, at(18)]
}

/**
 * @param {string | { id: string }} era
 * @param {{ cadastre?: boolean, grade?: string, tracings?: boolean }} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function cityStyle(era, { cadastre = false, grade = '', tracings = false } = {}) {
  const id = typeof era === 'string' ? era : era.id
  const edition = Math.max(0, editionSlot(id))
  const { sources } = modernStyle()
  const modern = /** @type {import('maplibre-gl').VectorSourceSpecification} */ (sources.venice)
  // The city's own cut of the base tiles, without the layers only the flat map draws (scripts/modern-tile-sets.mjs).
  modern.tiles = [location.origin + releasePath('/modern/city/{z}/{x}/{y}.pbf')]
  const giudecca = id === '1997' && !cadastre && !tracings
  // The San Giorgio campanile model of the 1970 survey stands from 1846 to Today, and the bell towers whose pyramidal cap
  // the citywide tower rule draws stand in every edition (scripts/city-geography.py, tower_spires).
  const towers = evidenceEditionIds.includes(id) && !cadastre && !tracings
  const detailed1846 = id === '1846' && !cadastre && !tracings
  const plain = !cadastre && !grade && !tracings
  // The Cadastre and Tracings views draw no 3D scene, so they keep the tile pieces the San Marco models replace.
  const scene = !cadastre && !tracings
  const { water, land, paving } = palettes[plain ? 'plain' : 'inspection']
  // In the normal render, open ground carries the edition's paving and new reclamations bare earth.
  const groundSquare = '#d1c7b7'
  /** @type {Record<string, 'paving' | 'earth'>} */
  const ground = { [land]: 'paving', [paving]: 'paving', [groundSquare]: 'paving', [reclamation]: 'earth' }
  const groundFill = (/** @type {unknown} */ colour) => plain ? { 'fill-pattern': cityGroundFill(id, colour, ground) } : {}
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const raisedColour = ['match', ['get', 'kind'],
    'garden', garden,
    'reclaimed', reclamation,
    'rail', road,
    'road', road,
    'canopy-projection', '#dbcaae',
    'deck', '#af8b63',
    // An island area's dated paved ground (research/data/islands/<area>.json), in the edition's paving.
    'paved', paving,
    land]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const giudeccaC1863Colour = ['match', ['get', 'kind'], 'giudecca-c1863-group', '#9f8e7f', 'giudecca-c1863-water', water, land]
  const baseWater = giudecca ? 'giudecca-water' : 'venice'
  const appearance = appearanceFor(id)
  // The helpers accept an expression wherever they place the period fallback.
  const asFallback = (/** @type {unknown} */ paint) => /** @type {string} */ (paint)
  const baseRoof = periodMaterials[appearance.roof.value].baseColor
  const toned = plain && hasPalette(id)
  const roofColour = ordinaryRoofColour(id, toned ? asFallback(roofToneExpression(id)) : baseRoof)
  const wallColour = toned ? asFallback(wallToneExpression(id)) : appearance.colour.value
  /** @type {import('maplibre-gl').FilterSpecification} */
  const dated = ['all', ['<=', ['get', 'first'], edition], ['>=', ['get', 'last'], edition]]
  /** @type {import('maplibre-gl').FilterSpecification} */
  const walls = ['all', dated, ['==', ['get', 'tier'], 'wall']]
  if (id === '1913' && !tracings) walls.push(['!', ['has', 'landmark_anchor']])
  /** @type {import('maplibre-gl').FilterSpecification} */
  const surfaces = ['all', dated, ['==', ['geometry-type'], 'Polygon']]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const islandBare = ['all', ['has', 'area'], ['in', ['get', 'kind'], ['literal', ['land', 'reclaimed']]]]
  // Shore lines come from each edition's water and dated ground, with the seams
  // between adjacent water polygons removed (scripts/shore-tiles.mjs). Water lies
  // to their right.
  // The modern garden ponds, and before 1997 the swimming pools, on the Giudecca stay out of the period editions.
  /** @type {import('maplibre-gl').FilterSpecification} */
  const modernPonds = ['!', ['in', ['get', 'id'], ['literal', omittedWaterIds(id)]]]
  /** @type {import('maplibre-gl').LayerSpecification[]} */
  const waterEdges = [
    // Opaque bands of pre-mixed colour, a few metres wide: translucent or blurred
    // offset lines leave dark wedges at every corner of the quays.
    {
      id: 'city-water-depth',
      type: 'line',
      source: 'shore',
      'source-layer': 'shore',
      minzoom: 13,
      paint: {
        'line-color': mix(water, waterShade, 0.22),
        'line-width': metres(3.5, 1),
        'line-offset': metres(1.75, 0.5),
      },
    },
    {
      id: 'city-water-line',
      type: 'line',
      source: 'shore',
      'source-layer': 'shore',
      minzoom: 14,
      paint: {
        // Dark enough to edge every bank, with the pale kerb above it.
        'line-color': mix(water, waterShade, 0.85),
        'line-width': metres(1, 0.5),
        'line-offset': metres(0.5, 0.25),
      },
    },
    {
      id: 'city-kerbs',
      type: 'line',
      source: 'shore',
      'source-layer': 'shore',
      minzoom: 13,
      paint: {
        'line-color': kerb,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.35, 16, 0.9],
        'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 13, 0.4, 16, 1.2, 18, 3],
        'line-offset': ['interpolate', ['exponential', 1.6], ['zoom'], 13, -0.2, 16, -0.6, 18, -1.5],
      },
    },
  ]
  /** @type {import('maplibre-gl').FilterSpecification} */
  const footprints = ['all', dated, ['==', ['get', 'tier'], 'wall'], ['==', ['get', 'base'], 0]]
  // A soft contact shade at the foot of each wall. Keep translated layers off the
  // buildings source: their query radius widens MapLibre's extrusion picks.
  /** @type {import('maplibre-gl').LayerSpecification[]} */
  const groundShade = [
    {
      id: 'city-contact-shade',
      type: 'line',
      source: 'buildings',
      'source-layer': 'buildings',
      filter: footprints,
      minzoom: 15,
      paint: {
        'line-color': '#2d2a2c',
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 15, 0, 16, 0.22],
        'line-width': ['interpolate', ['exponential', 2], ['zoom'], 15, 1, 18, 8],
        'line-blur': ['interpolate', ['exponential', 2], ['zoom'], 15, 1, 18, 8],
      },
    },
  ]
  /** @type {import('maplibre-gl').StyleSpecification} */
  const style = {
    version: 8,
    sources: {
      ...sources,
      ...(giudecca ? {
        'giudecca-water': {
          ...modern,
          tiles: modern.tiles.map(url => 'giudecca-water://' + url),
        },
        'giudecca-surfaces': {
          type: 'geojson',
          data: location.origin + releasePath('/city/giudecca-1997.geojson'),
          attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · ' +
            '<a href="https://gaia.arpa.veneto.it/layers/geonode:v_edifici">Edifici (CTRN), ARPA Veneto (ARPAV)</a> · ' +
            '<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>',
        },
      } : {}),
      ...(plain ? {
        shore: {
          type: 'vector',
          tiles: [location.origin + releasePath(`/city/shore/${id}/{z}/{x}/{y}.pbf`)],
          minzoom: 12,
          maxzoom: 14,
          bounds: cityModelBounds,
        },
      } : {}),
      ...(plain ? {
        'city-ground': cityGroundSource(),
        'city-ground-islands': { type: 'geojson', data: /** @type {GeoJSON.FeatureCollection} */ (cityGroundIslands) },
      } : {}),
      revisions: { type: 'geojson', data: location.origin + releasePath('/city/revisions.geojson') },
      ...(detailed1846 ? { 'dorsoduro-1846-plan': { type: 'geojson', data: dorsoduro1846Plan } } : {}),
      ...(detailed1846 ? { 'railway-1846': { type: 'geojson', data: location.origin + releasePath('/city/railway-1846.geojson') } } : {}),
      'lagoon-context': lagoonContextSource(),
      buildings: {
        type: 'vector',
        tiles: [location.origin + releasePath(`/city/tiles/${cityTileSet(id)}/{z}/{x}/{y}.pbf`)],
        minzoom: 12,
        maxzoom: 16,
        bounds: cityModelBounds,
      },
    },
    // In the normal render, the Three.js key light's south-west azimuth. A lower
    // sun keeps flat roof tops near the pitched roofs' tone and lights the walls
    // facing it fully. The inspection modes keep their original light.
    light: cadastre || grade || tracings
      ? { anchor: 'map', color: '#fff9ef', intensity: 0.33, position: [1.4, 320, 52] }
      : { anchor: 'map', color: '#ffffff', intensity: 0.26, position: [1.3, 51, 50] },
    layers: [
      {
        id: 'city-paper',
        type: 'background',
        paint: { 'background-color': land },
      },
      // The edition's paving over all its open ground: brick in Istrian stone frames, later trachyte
      // slabs. The water and dated ground draw over it. In the 3D scene, period-ground.js lays the
      // same materials at their true size over this. A fill over the city model rather than a
      // background, so MapLibre asks for the pattern image when it first draws it. Separate zoom
      // ranges, so each tile packs one version of the pattern.
      ...(plain ? [true, false].map(far => /** @type {import('maplibre-gl').FillLayerSpecification} */ ({
        id: 'city-ground' + (far ? '-far' : ''),
        type: 'fill',
        source: 'city-ground',
        ...(far ? { maxzoom: cityGroundNearZoom } : { minzoom: cityGroundNearZoom }),
        paint: { 'fill-pattern': cityGroundPattern(id, far), 'fill-antialias': false },
      })) : []),
      // La Certosa, the Vignole and San Secondo reach into the rectangle; their ground is left bare for the
      // island builds (scripts/city-ground-islands.mjs).
      ...(plain ? [/** @type {import('maplibre-gl').FillLayerSpecification} */ ({
        id: 'city-ground-islands', type: 'fill', source: 'city-ground-islands',
        paint: { 'fill-color': land, 'fill-antialias': false },
      })] : []),
      // The contemporary tiles also distinguish the Lido’s beaches, the fields of Sant’Erasmo
      // and the barene. Keep these fills and the roads under the mapped paving and water.
      ...(plain && id === 'today' ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([
        {
          id: 'city-present-landcover', type: 'fill', source: 'venice', 'source-layer': 'landcover',
          filter: ['in', ['get', 'class'], ['literal', ['farmland', 'wetland', 'sand']]],
          paint: { 'fill-color': ['match', ['get', 'class'], 'farmland', '#a5ae76', 'wetland', '#80977c', '#e4d4ac'] },
        },
        {
          id: 'city-present-roads', type: 'line', source: 'venice', 'source-layer': 'transportation', minzoom: 13,
          filter: ['all', ['==', ['geometry-type'], 'LineString'],
            ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'minor', 'service', 'track']]],
            ['!', ['in', ['get', 'brunnel'], ['literal', ['bridge', 'tunnel']]]]],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['match', ['get', 'class'], 'track', '#cdb896', '#948e84'],
            // Approximate road widths by class, about 4.8 pixels per metre at zoom 18.
            'line-width': ['interpolate', ['exponential', 2], ['zoom'], 13, 0.6, 18,
              ['match', ['get', 'class'], 'track', 12, 'service', 15, 'minor', 21, 30]],
          },
        },
      ]) : []),
      // Today's ground is modern, so the islands keep the paved campi and fondamente the map draws as pedestrian
      // areas. Earlier editions pave an island only where its dated input gives paved ground.
      ...(plain && id === 'today' ? [/** @type {import('maplibre-gl').FillLayerSpecification} */ ({
        id: 'city-island-paving', type: 'fill', source: 'venice', 'source-layer': 'transportation',
        filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'class'], 'path']],
        paint: { 'fill-color': paving, ...groundFill(paving), 'fill-antialias': false },
      })] : []),
      {
        id: 'city-water',
        type: 'fill',
        source: baseWater,
        'source-layer': 'water',
        ...(id !== 'today' ? { filter: modernPonds } : {}),
        paint: giudecca ? { 'fill-color': water, 'fill-antialias': false } : { 'fill-color': water, 'fill-outline-color': plain ? water : shore },
      },
      {
        id: 'city-quays',
        type: 'line',
        source: baseWater,
        'source-layer': 'water',
        ...(giudecca ? { filter: ['all', ['!=', ['get', 'dated'], true], modernPonds] } : id !== 'today' ? { filter: modernPonds } : {}),
        minzoom: 13,
        // The kerbs replace the polygon outline, which also traces open-water seams.
        ...(plain ? { layout: { visibility: 'none' } } : {}),
        paint: {
          'line-color': shore,
          'line-opacity': 0.56,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.4, 17, 1.7],
        },
      },
      // The modern map's cemetery land (San Michele), under its lawns and gardens.
      {
        id: 'city-present-cemetery',
        type: 'fill',
        source: 'venice',
        'source-layer': 'landuse',
        layout: { visibility: edition >= 6 ? 'visible' : 'none' },
        filter: ['==', ['get', 'class'], 'cemetery'],
        paint: { 'fill-color': cemetery },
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
      // An island area's dated land and reclamations stay bare in every edition: island ground was mostly gardens,
      // fields, marsh or yards. Only its `paved` surfaces pave it (research/data/islands/<area>.json).
      ...(plain ? [/** @type {import('maplibre-gl').FillLayerSpecification} */ ({
        id: 'city-island-ground',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, islandBare],
        paint: { 'fill-color': land, 'fill-antialias': false },
      })] : []),
      {
        id: 'city-raised-ground',
        type: 'fill',
        source: 'revisions',
        filter: /** @type {import('maplibre-gl').FilterSpecification} */ (['all', surfaces,
          ['in', ['get', 'kind'], ['literal', ['land', 'reclaimed', 'garden', 'rail', 'road', 'canopy-projection', 'deck', 'paved']]],
          ...(plain ? [/** @type {import('maplibre-gl').ExpressionSpecification} */ (['!', islandBare])] : [])]),
        paint: {
          'fill-color': raisedColour,
          ...groundFill(raisedColour),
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
        // The filled canals lie on the map's present land, which the normal render already paves.
        ...(plain ? { layout: { visibility: 'none' } } : {}),
        paint: {
          'line-color': paving,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1, 18, 7],
        },
      },
      ...(id === '1846' && !cadastre && !tracings ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([
        {
          id: 'city-filled-streets',
          type: 'fill',
          source: 'revisions',
          filter: ['all', surfaces, ['==', ['get', 'kind'], 'street-fill']],
          paint: { 'fill-color': paving, ...groundFill(paving) },
        },
      ]) : []),
      ...(id === '1846' && !cadastre && !tracings ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([{
        id: 'city-giudecca-1846-ground',
        type: 'fill',
        source: 'revisions',
        minzoom: 13,
        filter: ['all', surfaces, ['in', ['get', 'kind'], ['literal', ['giudecca-1846-garden', 'giudecca-1846-group']]]],
        paint: {
          'fill-color': ['match', ['get', 'kind'], 'giudecca-1846-garden', garden, '#9f8e7f'],
          'fill-opacity': 0.8,
        },
      }]) : []),
      ...(id === 'c1863' && !cadastre && !tracings ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([{
        id: 'city-giudecca-c1863-ground',
        type: 'fill',
        source: 'revisions',
        minzoom: 13,
        filter: ['all', surfaces, ['in', ['get', 'kind'], ['literal',
          ['giudecca-c1863-shore', 'giudecca-c1863-group', 'giudecca-c1863-water']]]],
        layout: { 'fill-sort-key': ['match', ['get', 'kind'], 'giudecca-c1863-group', 1, 0] },
        paint: {
          'fill-color': giudeccaC1863Colour,
          ...groundFill(giudeccaC1863Colour),
          'fill-antialias': false,
        },
      }]) : []),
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
      ...(detailed1846 ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([{
        id: 'city-dorsoduro-1846-shoreline',
        type: 'line',
        source: 'dorsoduro-1846-plan',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: {
          'line-color': shore,
          'line-width': 2,
          'line-dasharray': [2, 1.5],
        },
      }]) : []),
      detailed1846 ? {
        id: 'city-site-locator',
        type: 'circle',
        source: 'dorsoduro-1846-plan',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 2, 18, 4],
          'circle-color': '#f2e5c5',
          'circle-stroke-color': '#746853',
          'circle-stroke-width': 1.5,
          'circle-pitch-alignment': 'map',
        },
      } : {
        id: 'city-site-locator',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, ['==', ['get', 'kind'], 'site-locator']],
        paint: { 'fill-color': '#746853', 'fill-opacity': 0.25, 'fill-outline-color': '#746853' },
      },
      {
        id: 'city-fire-damaged-footprint',
        type: 'fill',
        source: 'revisions',
        filter: ['all', surfaces, ['==', ['get', 'kind'], 'fire-damaged-footprint']],
        paint: { 'fill-color': '#a55543', 'fill-opacity': 0.24 },
      },
      {
        id: 'city-fire-damaged-outline',
        type: 'line',
        source: 'revisions',
        filter: ['all', surfaces, ['==', ['get', 'kind'], 'fire-damaged-footprint']],
        paint: { 'line-color': '#834131', 'line-width': 1.8, 'line-dasharray': [2, 1.5] },
      },
      ...(plain ? groundShade : []),
      {
        id: 'city-buildings',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: scene ? ['all', walls, withoutIds(modelWallIds, id)] : walls,
        paint: {
          'fill-extrusion-color': plain ? basilicaPaint('wall', dogesPalacePaint(id, 'wall', domesticWallPaint(id, ordinaryWallColour(id, wallColour))))
            : domesticWallPaint(id, ordinaryWallColour(id, wallColour)),
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['coalesce', ['get', 'base'], 0],
          'fill-extrusion-vertical-gradient': false,
        },
      },
      {
        id: 'city-roofs',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: ['all', dated, ['==', ['get', 'tier'], 'roof'], ...(scene ? [withoutIds(modelRoofIds, id)] : [])],
        paint: {
          'fill-extrusion-color': plain ? basilicaPaint('roof', dogesPalacePaint(id, 'roof', roofColour)) : roofColour,
          'fill-extrusion-height': ['step', ['zoom'], ['get', 'height'], 15, ['+', ['get', 'base'], 0.04]],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-vertical-gradient': false,
        },
      },
      ...(towers ? /** @type {import('maplibre-gl').LayerSpecification[]} */ ([{
        id: 'city-spire-overview',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        ...(grade ? {} : { maxzoom: 15 }),
        filter: ['all', dated, ['==', ['get', 'tier'], 'spire-overview']],
        paint: {
          'fill-extrusion-color': ['get', 'surface_colour'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-vertical-gradient': false,
        },
      }, ...['belfry-overview', 'belfry-detail'].map(tier => ({
        id: 'city-' + tier,
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        ...(tier === 'belfry-overview' ? { maxzoom: 15 } : { minzoom: 15 }),
        filter: ['all', dated, ['==', ['get', 'tier'], tier]],
        paint: {
          'fill-extrusion-color': ['get', 'surface_colour'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-vertical-gradient': false,
        },
      }))]) : []),
      {
        id: 'city-ridges',
        type: 'fill-extrusion',
        source: 'buildings',
        'source-layer': 'buildings',
        filter: ['all', dated, ['==', ['get', 'tier'], 'ridge'], ...(scene ? [withoutIds(modelRoofIds, id)] : [])],
        minzoom: 14.5,
        maxzoom: 15,
        paint: {
          'fill-extrusion-color': plain ? basilicaPaint('roof', dogesPalacePaint(id, 'roof', roofColour)) : roofColour,
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
        },
      },
    ],
  }
  if (!cadastre && !tracings) addCityPaving(style, id, grade)
  if (!cadastre && !tracings) addCityGardens(style, id, grade, garden)
  if (!cadastre && !tracings) addCityCemetery(style, id, grade, cemetery)
  if (plain) {
    // The translucent gardens and plans lie over bare ground, as before the paving, not over the paving.
    for (const translucent of ['city-present-gardens', cityGardenLayerId, 'city-giudecca-1846-ground']) {
      const index = style.layers.findIndex(layer => layer.id === translucent)
      const layer = style.layers[index]
      if (layer?.type !== 'fill') continue
      style.layers.splice(index, 0, { ...layer, id: translucent + '-underfill', paint: { 'fill-color': land, 'fill-antialias': false } })
    }
  }
  if (id === '1500' && !cadastre && !tracings) {
    style.layers.push({
      id: 'city-redentore-locator',
      type: 'circle',
      source: 'revisions',
      minzoom: 16,
      filter: ['all', dated, ['==', ['get', 'id'], 'redentore-pre-church-site']],
      paint: {
        'circle-radius': 5,
        'circle-color': '#f2e5c5',
        'circle-stroke-color': '#746853',
        'circle-stroke-width': 1.5,
        'circle-pitch-alignment': 'map',
      },
    })
  }
  if (id === '1913' && !cadastre && !tracings) {
    const evidence = santaLuciaFrontageEvidence(id, santaLucia1913Locator.properties.id)
    style.sources[santaLucia1913LocatorLayer] = { type: 'geojson', data: santaLucia1913Locator }
    style.layers.push({
      id: santaLucia1913LocatorLayer,
      type: 'line',
      source: santaLucia1913LocatorLayer,
      minzoom: 15,
      paint: {
        'line-color': grade ? gradeColors[evidence.attributes[grade]?.grade ?? 'D'] : '#746853',
        'line-width': 3,
        'line-dasharray': [2, 1.5],
      },
    })
  }
  if (cadastre) {
    style.sources.cadastre = cadastreSource()
    style.layers = style.layers.filter(layer => layer.type !== 'fill-extrusion'
      && layer.id !== 'city-site-locator' && !layer.id.startsWith('city-fire-damaged-'))
    style.layers.push(cadastreLayer)
  } else if (grade) {
    applyReviewStyle(style, id, grade)
  }
  if (detailed1846) {
    // Substitute the approaches on either side of the elevated mesh, with the
    // same dated paint and evidence grades as the base ground and track layers.
    for (const layer of [...style.layers]) {
      if (layer.type !== 'fill' && layer.type !== 'line') continue
      if (layer.id !== 'city-raised-ground' && layer.id !== 'city-track-beds') continue
      const filter = /** @type {import('maplibre-gl').ExpressionSpecification} */ (layer.filter)
      style.layers.splice(style.layers.indexOf(layer) + 1, 0, { ...layer, id: layer.id + '-1846', source: 'railway-1846' })
      layer.filter = ['all', filter, ['!', ['in', ['get', 'id'], ['literal', railwayOpeningIds]]]]
    }
  }
  if (giudecca) {
    const quays = style.layers.find(layer => layer.id === 'city-quays')
    if (quays?.type === 'line') {
      style.layers.splice(style.layers.indexOf(quays) + 1, 0, {
        type: 'line', id: 'city-giudecca-quays', source: baseWater, 'source-layer': 'quays',
        minzoom: quays.minzoom, ...(quays.layout ? { layout: quays.layout } : {}), paint: quays.paint,
      })
    }
    const insertAt = style.layers.findIndex(layer => layer.id === 'city-buildings')
    /** @param {string} colour */
    const graded = colour => /** @type {import('maplibre-gl').ExpressionSpecification | string} */ (grade
      ? ['match', ['get', 'grade_' + grade], 'A', gradeColors.A, 'B', gradeColors.B,
        'C', gradeColors.C, 'D', gradeColors.D, colour]
      : colour)
    /** @type {import('maplibre-gl').FilterSpecification} */
    const extruded = ['all', dated, ['==', ['get', 'kind'], 'giudecca-building'], ['has', 'height']]
    for (const [offset, [kind, colour]] of [
      ['land', land], ['water', water], ['square', groundSquare], ['building', '#9f8e7f'],
    ].entries()) {
      style.layers.splice(insertAt + offset, 0, {
        id: 'city-giudecca-' + kind,
        type: 'fill',
        source: 'giudecca-surfaces',
        // Buildings with a recorded eaves height are extruded below; the rest stay flat plans.
        filter: /** @type {import('maplibre-gl').FilterSpecification} */ (/** @type {unknown} */ (['all', dated,
          ['==', ['get', 'kind'], 'giudecca-' + kind], ...(kind === 'building' ? [['!', ['has', 'height']]] : [])])),
        paint: {
          'fill-color': graded(colour),
          ...(kind === 'land' || kind === 'square' ? groundFill(colour) : {}),
          'fill-antialias': kind === 'square' || kind === 'building',
        },
      })
    }
    // The 1997 buildings stand to their eaves with a flat roof cap, as the CTRN volumes of the Today edition do.
    const buildingsAt = style.layers.findIndex(layer => layer.id === 'city-buildings') + 1
    style.layers.splice(buildingsAt, 0, {
      id: 'city-giudecca-building-walls',
      type: 'fill-extrusion',
      source: 'giudecca-surfaces',
      filter: extruded,
      paint: {
        'fill-extrusion-color': graded(appearance.colour.value),
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['coalesce', ['get', 'base'], 0],
        'fill-extrusion-vertical-gradient': false,
      },
    }, {
      id: 'city-giudecca-building-roofs',
      type: 'fill-extrusion',
      source: 'giudecca-surfaces',
      filter: extruded,
      paint: {
        'fill-extrusion-color': graded(baseRoof),
        'fill-extrusion-height': ['+', ['get', 'height'], 0.3],
        'fill-extrusion-base': ['get', 'height'],
        'fill-extrusion-vertical-gradient': false,
      },
    })
  }
  if (plain && texturesSupported()) {
    // Ripples and swell over each water fill, drawn by the early editions' texture
    // sprite. As there, each zoom range packs one version of the texture per tile.
    style.sprite = cityTextureSprite
    // The faint grain of worn stone and brick dust on the bare ground the paving leaves to the island builds.
    style.layers.splice(style.layers.findIndex(layer => layer.id === 'city-paper') + 1, 0, {
      id: 'city-ground-texture',
      type: 'background',
      paint: { 'background-pattern': texture('settled-far'), 'background-opacity': 0.9 },
    })
    style.layers.splice(style.layers.findIndex(layer => layer.id === 'city-ground-islands') + 1, 0, {
      id: 'city-ground-islands-texture', type: 'fill', source: 'city-ground-islands',
      paint: { 'fill-pattern': texture('settled-far'), 'fill-opacity': 0.9, 'fill-antialias': false },
    })
    const islandGround = style.layers.find(layer => layer.id === 'city-island-ground')
    if (islandGround?.type === 'fill') {
      style.layers.splice(style.layers.indexOf(islandGround) + 1, 0, {
        ...islandGround, id: 'city-island-ground-texture',
        paint: { 'fill-pattern': texture('settled-far'), 'fill-opacity': 0.9, 'fill-antialias': false },
      })
    }
    /** @type {[string, import('maplibre-gl').FilterSpecification | undefined][]} */
    const waters = [['city-water', undefined], ['city-historic-ground', undefined], ['city-giudecca-water', undefined],
      ['city-giudecca-c1863-ground', ['all', surfaces, ['==', ['get', 'kind'], 'giudecca-c1863-water']]]]
    for (const [id, filter] of waters) {
      const layer = style.layers.find(item => item.id === id)
      if (layer?.type !== 'fill') continue
      style.layers.splice(style.layers.indexOf(layer) + 1, 0, ...['-far', ''].map(version => (
        /** @type {import('maplibre-gl').FillLayerSpecification} */ ({
          id: id + '-texture' + version,
          type: 'fill',
          source: layer.source,
          ...(layer['source-layer'] ? { 'source-layer': layer['source-layer'] } : {}),
          ...(filter ?? layer.filter ? { filter: filter ?? layer.filter } : {}),
          // Never below the zoom where the water itself appears.
          ...(version ? { maxzoom: 15, ...(layer.minzoom ? { minzoom: layer.minzoom } : {}) }
            : { minzoom: Math.max(15, layer.minzoom ?? 0) }),
          paint: {
            // No feature has a texture property. Reading one makes MapLibre pack the
            // pattern per drawn feature, so only tiles with water carry it.
            'fill-pattern': ['image', ['coalesce', ['get', 'texture'], texture('water' + version)]],
            'fill-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0.35, 15, 0.7, 17, 0.8],
            'fill-antialias': false,
          },
        }))))
    }
  }
  if (plain) {
    // The shore follows the dated ground, so it draws above every ground fill.
    // Timber decks, canopies and the edition's bridges stand over it, and the
    // lagoon context still masks everything outside the city model.
    const raised = style.layers.find(layer => layer.id === 'city-raised-ground')
    // The decks and canopies are solid, so they keep the plain fill without the ground's pattern.
    const overhangPaint = Object.fromEntries(Object.entries(raised?.type === 'fill' ? raised.paint ?? {} : {})
      .filter(([key]) => key !== 'fill-pattern'))
    const overhangs = raised?.type === 'fill' ? [{
      ...raised, id: 'city-overhangs', paint: overhangPaint,
      filter: /** @type {import('maplibre-gl').FilterSpecification} */ (['all', surfaces,
        ['in', ['get', 'kind'], ['literal', ['deck', 'canopy-projection']]]]),
    }] : []
    const period = periodBridgeEditions[id]
    if (period) style.sources['period-bridges'] = { type: 'geojson', data: period.outlines }
    const bridges = id === 'today' ? [/** @type {import('maplibre-gl').LayerSpecification} */ ({
      id: 'city-present-bridges',
      type: 'fill',
      source: 'venice',
      'source-layer': 'transportation',
      minzoom: 14,
      filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['in', ['get', 'class'], ['literal', ['bridge', 'pier']]], todayBridgeFilter],
      paint: {
        'fill-color': ['match', ['get', 'class'], 'pier', paving, bridgeStone],
        // The stone moles and quays mapped as piers are paved like the ground they leave from.
        ...groundFill(['match', ['get', 'class'], 'pier', paving, bridgeStone]),
        'fill-outline-color': '#9d9384',
        // Closer in, the period scene steps each bridge up over the water.
        'fill-opacity': ['step', ['zoom'], 1, bridgeDeckZoom, ['match', ['get', 'class'], 'bridge', 0, 1]],
      },
    })] : id === '1500' ? [/** @type {import('maplibre-gl').LayerSpecification} */ ({
      // Only the present-day bridges at a crossing the woodcut shows (src/bridges-1500.js).
      id: 'city-1500-bridges',
      type: 'fill',
      source: 'venice',
      'source-layer': 'transportation',
      minzoom: 14,
      filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'class'], 'bridge'], bridge1500Filter],
      paint: {
        'fill-color': ['case', bridge1500Stone, bridgeStone, bridgeTimber],
        'fill-outline-color': '#7d6a55',
        // Closer in, the period scene raises each deck over the water.
        'fill-opacity': ['step', ['zoom'], 1, bridgeDeckZoom, 0],
      },
    })] : period ? [/** @type {import('maplibre-gl').LayerSpecification} */ ({
      // Only the present-day bridges at a crossing standing in the edition (src/bridges-period.js).
      id: 'city-period-bridges',
      type: 'fill',
      source: 'venice',
      'source-layer': 'transportation',
      minzoom: 14,
      filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'class'], 'bridge'], period.filter],
      paint: {
        'fill-color': ['case', period.stone, bridgeStone, period.iron, bridgeIron, bridgeTimber],
        'fill-outline-color': '#7d6a55',
        'fill-opacity': ['step', ['zoom'], 1, bridgeDeckZoom, 0],
      },
    }), /** @type {import('maplibre-gl').LayerSpecification} */ ({
      // The crossings with no present-day outline, on their period outlines.
      id: 'city-period-bridge-outlines',
      type: 'fill',
      source: 'period-bridges',
      minzoom: 14,
      paint: {
        'fill-color': ['match', ['get', 'material'], 'stone', bridgeStone, 'iron', bridgeIron, bridgeTimber],
        'fill-outline-color': '#7d6a55',
        'fill-opacity': ['step', ['zoom'], 1, bridgeDeckZoom, 0],
      },
    })] : []
    const context = style.layers.splice(style.layers.findIndex(layer => layer.id === 'lagoon-context'), 1)
    // A haze just inside the edge of the city model, towards the colour of the present-day
    // context across the edge, so the two do not meet on a hard line.
    style.sources['lagoon-context-fade'] = contextFadeSource()
    /** @type {import('maplibre-gl').LayerSpecification} */
    const fade = {
      id: 'lagoon-context-fade',
      type: 'fill',
      source: 'lagoon-context-fade',
      paint: {
        'fill-color': ['match', ['get', 'kind'], 'land', contextLand, contextWater],
        'fill-opacity': ['get', 'opacity'],
        'fill-antialias': false,
      },
    }
    style.layers.splice(style.layers.findIndex(layer => layer.id === 'city-buildings'), 0,
      ...waterEdges, ...overhangs, ...bridges, ...context, fade)
  }
  return style
}
