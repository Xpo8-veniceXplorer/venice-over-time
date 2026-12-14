// The c. 1200 and c. 1346 block groups built by scripts/period_city/medieval_blocks.py, with the
// parish churches, campanili and palaces of scripts/period_city/medieval_landmarks.py, and the canals
// built by scripts/period_city/medieval_canals.py. MapLibre draws the canals, walls and open plots.
// early-block-roofs.js adds the pitched roofs in 3D. The c. 700, c. 840 and c. 1000 editions load the conjectural
// houses and landings of scripts/early-settlement.mjs the same way, in a paler tone of their materials, with
// their boats, ships, reed fish fences, gardens, vineyard and pens.
import { gradeColors } from './grade-colors.js'
import { periodMaterials } from './period-materials.js'
import { hiddenSettlement, settlementEditions } from './state.js'

const urls = {
  c700: new URL('../research/data/early-settlement-c700.geojson', import.meta.url),
  c840: new URL('../research/data/early-settlement-c840.geojson', import.meta.url),
  c1000: new URL('../research/data/early-settlement-c1000.geojson', import.meta.url),
  c1050: new URL('../research/data/early-settlement-c1050.geojson', import.meta.url),
  c1100: new URL('../research/data/early-settlement-c1100.geojson', import.meta.url),
  c1120: new URL('../research/data/early-settlement-c1120.geojson', import.meta.url),
  c1160: new URL('../research/data/early-settlement-c1160.geojson', import.meta.url),
  c1200: new URL('../research/data/period-city/blocks-c1200.geojson.gz', import.meta.url),
  c1346: new URL('../research/data/period-city/blocks-c1346.geojson.gz', import.meta.url),
}
const canalUrls = {
  c1200: new URL('../research/data/period-city/canals-c1200.geojson.gz', import.meta.url),
  c1346: new URL('../research/data/period-city/canals-c1346.geojson.gz', import.meta.url),
}
// c. 1000 draws its houses once the app shows the edition, which lists it among the settlement editions of state.js.
export const earlyBlockEditions = Object.keys(urls)
/** Whether an edition draws its block source: always from c. 1200, and for c. 700 and c. 840, whose source holds
 * the conjectural houses, unless the reader has switched them off.
 * @param {string} eraId @param {string} [settlement] */
export const drawsEarlyBlocks = (eraId, settlement = '') =>
  earlyBlockEditions.includes(eraId) && !(settlementEditions.includes(eraId) && settlement === hiddenSettlement)
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
export const plotColour = '#97976a'
// The conjectural houses keep their material hues, washed toward the pale ground of a sketch model.
const wash = '#f2ead9'
const washShare = 0.32
/** The paler tone of a material colour that marks conjectural massing. @param {string} hex */
export function conjecturalTone(hex) {
  const channel = (colour, i) => Number.parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map(i => Math.round(channel(hex, i) + (channel(wash, i) - channel(hex, i)) * washShare)
    .toString(16).padStart(2, '0')).join('')
}
// The conjectural gardens are a garden green, the vineyard a darker one, the pens trodden clay. They stay unwashed,
// so they read on the pale ground; their fences, and on the flat map their dashed edges, mark them as conjecture.
const conjecturalPlots = { garden: '#8d9a5b', vineyard: '#6e7b45', pen: periodMaterials['compacted-clay'].baseColor }
const tone = (material, conjectural) => conjectural ? conjecturalTone(periodMaterials[material].baseColor) : periodMaterials[material].baseColor

/** @typedef {{id: string, kind: 'roof-unit' | 'open-plot' | 'landmark-part' | 'canal' | 'landing' | 'boat' | 'ship' | 'fence', block_id?: string,
 *   area?: string, setting?: string, item?: string, use?: string, mast?: number,
 *   wall?: string, roof?: string, storeys?: number, height?: number, base?: number, ridge?: number,
 *   source_storeys?: number, documented?: string, fixed?: string, events?: string[], landmark?: string, part?: string,
 *   roof_form?: 'gable' | 'shed' | 'cone', shed?: number, apex?: [number, number], rise?: number, pitch?: number,
 *   reach?: string, event?: string, conjectural?: boolean, marsh_at_high?: boolean, overhang?: number}} BlockProperties */
/** @typedef {{id: string, kind: 'church' | 'palace', name: {en: string, it: string}, description: {en: string, it: string},
 *   grades: Record<string, string>, reasoning: Record<string, {en: string, it: string}>, sources: Record<string, string[]>,
 *   wall: string}} LandmarkRecord */
/** @typedef {{profiles: Record<string, {label: {en: string, it: string}, sources: string[],
 *   reasoning: Record<string, {en: string, it: string}>}>,
 *   events: Record<string, {title: {en: string, it: string}, earliest: number, latest: number, dateGrade: string,
 *     sources: {title: string, url: string}[], note?: {en: string, it: string}}>}} EarlyCanals */
/** @typedef {{grades: Record<string, string>, reasoning: Record<string, {en: string, it: string}>, note: {en: string, it: string},
 *   sources: string[]}} WaterYardRecord The shared grades and reasoning of a conjectural boat, ship, fence, garden, vineyard or pen. */
/** @typedef {{edition: string, profiles: Record<string, any>, sources: Record<string, {title: string, url: string}>,
 *   waterYards: Record<string, WaterYardRecord>, summary: Record<string, any>,
 *   documented: Record<string, {en: string, it: string, share: number}>, landmarks: Record<string, LandmarkRecord>,
 *   groups: Map<string, GeoJSON.Feature>, records: Map<string, GeoJSON.Feature>,
 *   parts: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon | GeoJSON.LineString, BlockProperties & Record<string, unknown>>[],
 *   canals: EarlyCanals, collection: GeoJSON.FeatureCollection}} EarlyBlocks */

/** @type {Map<string, Promise<EarlyBlocks | undefined>>} */
const requests = new Map()
/** @type {Map<string, EarlyBlocks>} */
const ready = new Map()

/**
 * Index a generated collection and its canals for drawing and for the reader.
 * @param {any} collection
 * @param {any} [canals] The canal network of the same edition.
 * @returns {EarlyBlocks}
 */
export function prepareEarlyBlocks(collection, canals = { features: [], sources: {}, profiles: {}, events: {} }) {
  const { edition, profiles, documented, waterYards = {}, summary = {} } = collection
  const sources = { ...canals.sources, ...collection.sources }
  const groups = new Map()
  const records = new Map()
  const parts = []
  for (const feature of canals.features) {
    const { properties } = feature
    records.set(properties.id, feature)
    parts.push({
      type: 'Feature', geometry: feature.geometry,
      // Water has no material or colour of its own to grade.
      properties: { ...properties, ...Object.fromEntries(attributes.map(attribute => [attribute + '_grade', properties.grades[attribute]])),
        material_grade: 'N', colour_grade: 'N' },
    })
  }
  for (const feature of collection.features) {
    const { properties } = feature
    records.set(properties.id, feature)
    if (properties.kind === 'block-group') {
      groups.set(properties.id, feature)
      continue
    }
    const profile = profiles[properties.setting]
    // A conjectural boat, fence, garden or pen takes the grades its kind shares across the nuclei.
    const record = properties.item ? waterYards[properties.item] : undefined
    const plot = properties.kind === 'open-plot' && !record
    // A house a deed records takes its own grades.
    const grades = record?.grades ?? (properties.fixed ? profile.fixed[properties.fixed].grades
      : plot ? profile.plotGrades : properties.kind === 'landing' ? profile.landingGrades : profile.grades)
    parts.push({
      type: 'Feature', geometry: feature.geometry,
      properties: {
        ...properties,
        ...Object.fromEntries(attributes.map(attribute => [attribute + '_grade', grades[attribute]])),
        material_grade: plot ? 'N' : grades.material ?? grades.appearance,
        colour_grade: plot ? 'N' : grades.colour ?? grades.appearance,
        ...(!plot && {
          wall_colour: tone(properties.wall, properties.conjectural),
          // A landing is a bare deck: seen from above it shows its timber.
          roof_colour: tone(properties.roof ?? properties.wall, properties.conjectural),
        }),
      },
    })
  }
  // Churches, campanili and palaces carry their own records and grades.
  const landmarks = collection.landmarks?.records ?? {}
  for (const feature of collection.landmarks?.features ?? []) {
    const { properties } = feature
    const { grades } = landmarks[properties.landmark]
    records.set(properties.id, feature)
    parts.push({
      type: 'Feature', geometry: feature.geometry,
      properties: {
        ...properties,
        ...Object.fromEntries(attributes.map(attribute => [attribute + '_grade', grades[attribute]])),
        material_grade: grades.appearance, colour_grade: grades.appearance,
        wall_colour: periodMaterials[properties.wall].baseColor,
        roof_colour: periodMaterials[properties.roof].baseColor,
      },
    })
  }
  const blocks = {
    edition, profiles, sources, documented, landmarks, groups, records, parts, waterYards, summary,
    canals: { profiles: canals.profiles, events: canals.events },
    collection: /** @type {GeoJSON.FeatureCollection} */ ({ type: 'FeatureCollection', features: parts }),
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

/** @param {URL} url */
function fetchCollection(url) {
  return fetch(url).then(response => {
    if (!response.ok) throw new Error('Block groups unavailable')
    return decode(response)
  })
}

/** @param {string} eraId @returns {Promise<EarlyBlocks | undefined>} */
export function loadEarlyBlocks(eraId) {
  if (!Object.hasOwn(urls, eraId)) return Promise.resolve(undefined)
  let request = requests.get(eraId)
  if (!request) {
    request = Promise.all([fetchCollection(urls[eraId]), Object.hasOwn(canalUrls, eraId) ? fetchCollection(canalUrls[eraId]) : undefined])
      .then(([collection, canals]) => prepareEarlyBlocks(collection, canals))
    request.catch(() => { if (requests.get(eraId) === request) requests.delete(eraId) })
    requests.set(eraId, request)
  }
  return request
}

/** The loaded blocks of an edition, if any. @param {string} eraId */
export function earlyBlocksFor(eraId) {
  return ready.get(eraId)
}

/**
 * Fill the edition's block source once its data arrives. A replaced style has a new source,
 * so a late response for an old style is ignored.
 * Houses inside the dated edges of built ground are drawn at every water level, standing in the
 * water where the terrain floods.
 * @param {import('maplibre-gl').Map} map
 * @param {{eraId: string}} options
 */
export async function attachEarlyBlocks(map, { eraId }) {
  const source = /** @type {import('maplibre-gl').GeoJSONSource | undefined} */ (map.getSource('early-blocks'))
  if (!source) return
  const blocks = await loadEarlyBlocks(eraId)
  if (blocks && map.getSource('early-blocks') === source) source.setData(blocks.collection)
}

/** The neutral tone of an attribute that does not apply, such as the roof of a boat. */
export const notApplicableColour = '#dedcd4'

/** @param {string} grade @returns {import('maplibre-gl').ExpressionSpecification} */
function gradeColour(grade) {
  return ['match', ['get', grade + '_grade'], 'A', gradeColors.A, 'B', gradeColors.B, 'C', gradeColors.C, 'N', notApplicableColour, gradeColors.D]
}

/**
 * Layers for the canals and block groups, drawn below the dated site volumes.
 * @param {{flat: boolean, grade: string, water: string, settlement?: boolean, highWater?: boolean}} options `water` is the
 *   channel colour of the scenario. `settlement` draws the conjectural houses and landings of c. 700 and c. 840 instead,
 *   leaving out at high water those whose ground the model shows as marsh.
 * @returns {import('maplibre-gl').LayerSpecification[]}
 */
export function earlyBlockLayers({ flat, grade, water, settlement = false, highWater = false }) {
  if (settlement) return settlementLayers({ flat, grade, highWater })
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const unit = ['in', ['get', 'kind'], ['literal', ['roof-unit', 'landmark-part']]]
  /** @type {import('maplibre-gl').ExpressionSpecification} */
  const plot = ['==', ['get', 'kind'], 'open-plot']
  return [
    {
      id: 'early-block-canals', type: 'fill', source: 'early-blocks', filter: ['==', ['get', 'kind'], 'canal'],
      paint: { 'fill-color': grade ? gradeColour(grade) : water },
    },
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

/** The conjectural houses and landings: on the flat map their roofs with a dashed outline, the mark of conjecture. The plain
 * 3D view stands on the relief, and early-block-roofs.js draws them whole there, each wall down to the ground under it; the
 * evidence views stand on flat ground and draw them as volumes. Their gardens, vineyard and pens are tinted plots in every
 * view. On the flat map the boats and ships show their hulls and the fish fences a dashed line; in 3D early-block-roofs.js
 * draws them.
 * @param {{flat: boolean, grade: string, highWater: boolean}} options @returns {import('maplibre-gl').LayerSpecification[]} */
function settlementLayers({ flat, grade, highWater }) {
  /** @returns {import('maplibre-gl').ExpressionSpecification} */
  const shown = (/** @type {string[]} */ kinds, /** @type {import('maplibre-gl').ExpressionSpecification[]} */ ...more) =>
    ['all', ['in', ['get', 'kind'], ['literal', kinds]], ...more,
      ...(highWater ? /** @type {import('maplibre-gl').ExpressionSpecification[]} */ ([['!=', ['get', 'marsh_at_high'], true]]) : [])]
  /** @type {import('maplibre-gl').LayerSpecification} */
  const plots = {
    id: 'early-block-plots', type: 'fill', source: 'early-blocks', filter: shown(['open-plot']),
    paint: grade
      ? { 'fill-color': gradeColour(grade), 'fill-opacity': 0.55 }
      : {
        'fill-color': ['match', ['get', 'use'], 'vineyard', conjecturalPlots.vineyard, 'pen', conjecturalPlots.pen, conjecturalPlots.garden],
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0.35, 16, 0.8],
      },
  }
  return flat ? [
    plots,
    {
      id: 'early-block-footprint', type: 'fill', source: 'early-blocks', filter: shown(['roof-unit', 'landing', 'boat', 'ship']),
      paint: { 'fill-color': grade ? gradeColour(grade) : ['get', 'roof_colour'] },
    },
    {
      id: 'early-block-conjectural-edge', type: 'line', source: 'early-blocks',
      filter: shown(['roof-unit', 'landing', 'boat', 'ship', 'fence', 'open-plot']),
      paint: {
        'line-color': '#5b4a36', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 0.4, 18, 1.2],
        'line-dasharray': [2, 1.5], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0.3, 16, 0.8],
      },
    },
  ] : [plots, {
    id: 'early-block-volume', type: 'fill-extrusion', source: 'early-blocks',
    filter: grade ? shown(['roof-unit', 'landing']) : shown(['roof-unit', 'landing'], ['!=', ['get', 'conjectural'], true]),
    paint: {
      'fill-extrusion-color': grade ? gradeColour(grade) : ['get', 'wall_colour'],
      'fill-extrusion-height': ['get', 'height'],
      'fill-extrusion-base': 0,
      'fill-extrusion-vertical-gradient': !grade,
    },
  }]
}

export const earlyBlockLayerIds = ['early-block-volume', 'early-block-footprint', 'early-block-plots', 'early-block-canals', 'early-block-conjectural-edge']
