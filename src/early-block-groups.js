// The c. 1200 and c. 1346 block groups built by scripts/period_city/medieval_blocks.py.
// MapLibre draws the walls and open plots. early-block-roofs.js adds the pitched roofs in 3D.
import { earlyLandscape } from './early-landscape.js'
import { gradeColors } from './grade-colors.js'
import { periodMaterials } from './period-materials.js'
import { insideFootprint } from './state.js'

const urls = {
  c1200: new URL('../data/period-city/blocks-c1200.geojson.gz', import.meta.url),
  c1346: new URL('../data/period-city/blocks-c1346.geojson.gz', import.meta.url),
}
export const earlyBlockEditions = Object.keys(urls)
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
export const plotColour = '#97976a'
// Wet ground in a water scenario: houses are not drawn there.
const wet = ['channel', 'marsh', 'mudflat']

/** @typedef {{id: string, kind: 'roof-unit' | 'open-plot', block_id: string, area: string, setting: string,
 *   wall?: string, roof?: string, storeys?: number, height?: number, base?: number, ridge?: number,
 *   source_storeys?: number, documented?: string, events?: string[]}} BlockProperties */
/** @typedef {{edition: string, profiles: Record<string, any>, sources: Record<string, {title: string, url: string}>,
 *   documented: Record<string, {en: string, it: string, share: number}>,
 *   groups: Map<string, GeoJSON.Feature>, records: Map<string, GeoJSON.Feature>,
 *   parts: GeoJSON.Feature<GeoJSON.Polygon, BlockProperties & Record<string, unknown>>[],
 *   visible: Map<string, GeoJSON.FeatureCollection>}} EarlyBlocks */

/** @type {Map<string, Promise<EarlyBlocks | undefined>>} */
const requests = new Map()
/** @type {Map<string, EarlyBlocks>} */
const ready = new Map()

const sampleGrid = 5

/**
 * Points spread over a footprint: the centres of a grid over its bounding box that fall inside it,
 * or its vertices when the footprint is too thin for the grid.
 * @param {number[][][]} rings @returns {[number, number][]}
 */
export function footprintSamples(rings) {
  const xs = rings[0].map(([x]) => x), ys = rings[0].map(([, y]) => y)
  const [west, south, east, north] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  const points = []
  for (let i = 0; i < sampleGrid; i++) for (let j = 0; j < sampleGrid; j++) {
    const point = /** @type {[number, number]} */ ([west + (east - west) * (i + 0.5) / sampleGrid, south + (north - south) * (j + 0.5) / sampleGrid])
    if (insidePolygon(point, rings)) points.push(point)
  }
  return points.length ? points : rings[0].slice(0, -1).map(([x, y]) => /** @type {[number, number]} */ ([x, y]))
}

/**
 * Index a generated collection for drawing and for the reader.
 * @param {any} collection
 * @returns {EarlyBlocks}
 */
export function prepareEarlyBlocks(collection) {
  const { edition, profiles, sources, documented } = collection
  const groups = new Map()
  const records = new Map()
  const parts = []
  for (const feature of collection.features) {
    const { properties } = feature
    records.set(properties.id, feature)
    if (properties.kind === 'block-group') {
      groups.set(properties.id, feature)
      continue
    }
    const profile = profiles[properties.setting]
    const plot = properties.kind === 'open-plot'
    const grades = plot ? profile.plotGrades : profile.grades
    parts.push({
      type: 'Feature', geometry: feature.geometry,
      properties: {
        ...properties,
        ...Object.fromEntries(attributes.map(attribute => [attribute + '_grade', grades[attribute]])),
        material_grade: plot ? 'N' : grades.appearance,
        colour_grade: plot ? 'N' : grades.appearance,
        ...(!plot && {
          wall_colour: periodMaterials[properties.wall].baseColor,
          roof_colour: periodMaterials[properties.roof].baseColor,
        }),
      },
    })
  }
  const blocks = {
    edition, profiles, sources, documented, groups, records, parts,
    visible: new Map(),
  }
  ready.set(edition, blocks)
  return blocks
}

async function decode(response) {
  const bytes = new Uint8Array(await response.arrayBuffer())
  // Dev servers may send the file with Content-Encoding, so fetch has already decoded it.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return JSON.parse(new TextDecoder().decode(bytes))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).json()
}

/** @param {string} eraId @returns {Promise<EarlyBlocks | undefined>} */
export function loadEarlyBlocks(eraId) {
  if (!Object.hasOwn(urls, eraId)) return Promise.resolve(undefined)
  let request = requests.get(eraId)
  if (!request) {
    request = fetch(urls[eraId]).then(response => {
      if (!response.ok) throw new Error('Block groups unavailable')
      return decode(response)
    }).then(prepareEarlyBlocks)
    request.catch(() => { if (requests.get(eraId) === request) requests.delete(eraId) })
    requests.set(eraId, request)
  }
  return request
}

/** The loaded blocks of an edition, if any. @param {string} eraId */
export function earlyBlocksFor(eraId) {
  return ready.get(eraId)
}

function insidePolygon(point, rings) {
  return insideFootprint(point, rings[0]) && !rings.slice(1).some(ring => insideFootprint(point, ring))
}

/**
 * Wet terrain of the scenario as bounding boxes and polygons.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 */
export function wetGround(eraId, water) {
  return earlyLandscape(eraId, water).features.flatMap(({ geometry, properties }) => {
    if (!wet.includes(properties.classification)) return []
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
    return polygons.map(rings => {
      const xs = rings[0].map(([x]) => x)
      const ys = rings[0].map(([, y]) => y)
      return { rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
    })
  })
}

/**
 * The share of a footprint's sample points on wet ground.
 * @param {[number, number][]} samples @param {ReturnType<typeof wetGround>} ground
 */
export function wetShare(samples, ground) {
  return samples.filter(point => onWetGround(point, ground)).length / samples.length
}

/** @param {[number, number]} point @param {ReturnType<typeof wetGround>} ground */
function onWetGround([x, y], ground) {
  return ground.some(({ rings, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && insidePolygon([x, y], rings))
}

/**
 * The units and plots on dry ground in a water scenario. Where the terrain model shows
 * channel, marsh or mudflat under half or more of a footprint, the unit is not drawn.
 * @param {EarlyBlocks} blocks @param {'low' | 'working' | 'high'} water
 * @returns {GeoJSON.FeatureCollection}
 */
export function visibleEarlyBlocks(blocks, water) {
  let visible = blocks.visible.get(water)
  if (visible) return visible
  const ground = wetGround(blocks.edition, water)
  visible = { type: 'FeatureCollection', features: blocks.parts.filter(({ geometry }) => {
    // Most footprints lie wholly on one class. Only a footprint whose corners disagree is sampled across.
    const corners = geometry.coordinates[0].slice(0, -1).map(([x, y]) => /** @type {[number, number]} */ ([x, y]))
    const wet = corners.filter(point => onWetGround(point, ground)).length
    if (wet === 0 || wet === corners.length) return wet === 0
    return wetShare(footprintSamples(geometry.coordinates), ground) < 0.5
  }) }
  blocks.visible.set(water, visible)
  return visible
}

/**
 * Fill the edition's block source once its data arrives. A replaced style has a new source,
 * so a late response for an old style is ignored.
 * @param {import('maplibre-gl').Map} map
 * @param {{eraId: string, water?: 'low' | 'working' | 'high'}} options
 */
export async function attachEarlyBlocks(map, { eraId, water = 'working' }) {
  const source = /** @type {import('maplibre-gl').GeoJSONSource | undefined} */ (map.getSource('early-blocks'))
  if (!source) return
  const blocks = await loadEarlyBlocks(eraId)
  if (blocks && map.getSource('early-blocks') === source) source.setData(visibleEarlyBlocks(blocks, water))
}

/** @param {string} grade @returns {import('maplibre-gl').ExpressionSpecification} */
function gradeColour(grade) {
  return ['match', ['get', grade + '_grade'], 'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'N', '#dedcd4', gradeColors.D]
}

/**
 * Layers for the block groups, drawn below the dated sites so a site wins a shared click.
 * @param {{flat: boolean, grade: string}} options
 * @returns {import('maplibre-gl').LayerSpecification[]}
 */
export function earlyBlockLayers({ flat, grade }) {
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const unit = ['==', ['get', 'kind'], 'roof-unit']
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const plot = ['==', ['get', 'kind'], 'open-plot']
  return [
    {
      id: 'early-block-plots', type: 'fill', source: 'early-blocks', filter: plot,
      paint: grade
        ? { 'fill-color': gradeColour(grade), 'fill-opacity': 0.55 }
        : { 'fill-color': plotColour, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.25, 16, 0.6] },
    },
    flat ? {
      id: 'early-block-footprint', type: 'fill', source: 'early-blocks', filter: unit,
      // Seen from above, the roof covering is the house.
      paint: { 'fill-color': grade ? gradeColour(grade) : ['get', 'roof_colour'] },
    } : {
      id: 'early-block-volume', type: 'fill-extrusion', source: 'early-blocks', filter: unit,
      paint: {
        'fill-extrusion-color': grade ? gradeColour(grade) : ['get', 'wall_colour'],
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['coalesce', ['get', 'base'], 0],
        'fill-extrusion-vertical-gradient': !grade,
      },
    },
  ]
}

export const earlyBlockLayerIds = ['early-block-volume', 'early-block-footprint', 'early-block-plots']
