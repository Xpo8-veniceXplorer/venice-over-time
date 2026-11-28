import { dieciSaviChimney } from './dieci-savi-chimney.js'
import { modernStockSources, surveySource } from './stock-sources.js'

// Same Rialto extent and dated house types as the close façade trial.
export const rialtoFacadeBounds = { west: 12.3340, south: 45.4367, east: 12.3379, north: 45.4394 }
export const rialtoFacadeEditions = { '1500': 0, c1729: 1, today: 7 }

const minHeight = 5.5
const maxHeight = 24
const rialtoPiers = new Set([
  'osm-19269730-b195092f8da1b1e1', 'osm-19269730-cb867f47dd06c397',
  'osm-1388002230-18500f85a49267fe', 'osm-1388002230-e809a20713e6e9e8',
  'osm-19269730-52b0d120540ce444', 'osm-1388002230-1ad4bd46c53b8ff5',
])

// Named forms in the massing extract. Use exact footprint IDs because an OSM
// tile's numeric ID can also group unrelated buildings.
const nonHouseWalls = new Set([
  dieciSaviChimney.featureId,
  // San Giacomo di Rialto and San Giovanni Elemosinario
  'ctrn-2850018-d32e793499ca2ef0', 'osm-20223010-e052f24780c30191',
  'ctrn-2848329-510007c64ce778f7', 'osm-19269730-88496c0519f0da8e',
  // San Bartolomeo and San Giovanni Grisostomo
  'osm-1388006700-23c82af9fe860342', 'osm-1388006700-514d81f0c66d720e',
  'osm-1388006700-7693dc95c7ec6d5b', 'osm-1388006700-df78b5f6d1228953',
  'ctrn-2842514-a6e216618853bad8', 'osm-23733090-115d95f6213eccdd',
  // Fabbriche Nuove, Fabbriche Vecchie and Palazzo dei Camerlenghi
  'ctrn-2850052-e1360864bd22bc11', 'ctrn-2850053-9ce802a8e3eadab4',
  'ctrn-2850051-ff58c0c9fd7d7826', 'osm-19269730-0e239830214b33d2',
  'ctrn-2850050-3833ed987c422474', 'ctrn-2850049-6507d593eb8816e3',
  'ctrn-2850048-787e4d20d1cdf398', 'ctrn-2850061-2b856f1df84141bf',
  'ctrn-2850024-17dfa72292a5ba30', 'osm-19269990-4f68ea29cf443768',
  'ctrn-2850058-e0d93454b513f347', 'osm-19269990-0f41ec2fda59daaa',
  // Palazzo Bembo and Teatro Malibran
  'ctrn-2847603-55052047af057de5', 'osm-3121113672-95575cf6b32e6158',
  'ctrn-2850484-57fb192b74fb7d14', 'ctrn-2850486-c9a13b7439aea093',
  'osm-19269730-49972d77581757b6',
])

const finishDigits = ['048c', '159d', '26ae', '37bf']

/** @typedef {import('./period-materials.js').MaterialId} MaterialId */
/** @typedef {import('./period-materials.js').SourceId} SourceId */
/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {Record<string, unknown>} WallProperties */
/** @typedef {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} WallPaint */
/** @typedef {import('maplibre-gl').ExpressionSpecification} Expression */

/** @param {MaterialId} material @param {string} hex @param {SourceId} view @param {SourceId} study
 * @returns {Pick<Appearance, 'wall' | 'colour'>}
 */
function finish(material, hex, view, study) {
  const sourceIds = /** @type {SourceId[]} */ ([study, view])
  const evidence = { grade: /** @type {const} */ ('C'), illustrative: true, sourceIds }
  return {
    wall: { ...evidence, value: material },
    colour: { ...evidence, value: hex },
  }
}

const lime1500 = hex => finish('lime-plaster', hex, 'rialto-carpaccio-frontages', 'doglioni-finishes')
const lime1729 = hex => finish('lime-plaster', hex, 'rialto-canaletto-frontages', 'doglioni-finishes')
const limeToday = hex => finish('lime-plaster', hex, 'rialto-today-frontages', 'venezia-plaster-abaco')

const finishes = {
  '1500': [
    lime1500('#ddd0b3'), lime1500('#cdb38d'), lime1500('#c38b7c'),
    finish('regalzier', '#ab6354', 'rialto-carpaccio-frontages', 'squassina-finishes'),
  ],
  c1729: [lime1729('#ded7c8'), lime1729('#cbb189'), lime1729('#ba8e6d'), lime1729('#ae6650')],
  today: [limeToday('#e1dacb'), limeToday('#d6b681'), limeToday('#cc9080'), limeToday('#b56a51')],
}

export function isRialtoNonHouse(id) {
  return rialtoPiers.has(id) || nonHouseWalls.has(id)
}

/** @param {WallProperties} properties @param {number} edition */
export function isRialtoFacadeWall(properties, edition) {
  const { building_id: id, building_lon: lon, building_lat: lat, tier, base, height, first, last, height_source: source } = properties
  const { west, south, east, north } = rialtoFacadeBounds
  return tier === 'wall' && base === 0 && typeof height === 'number' && height >= minHeight && height <= maxHeight &&
    typeof lon === 'number' && lon >= west && lon <= east && typeof lat === 'number' && lat >= south && lat <= north &&
    typeof first === 'number' && Number.isInteger(first) && first <= edition &&
    typeof last === 'number' && Number.isInteger(last) && last >= edition &&
    typeof id === 'string' && !isRialtoNonHouse(id) &&
    ((modernStockSources.includes(String(source)) && id.startsWith('osm-')) || (source === surveySource && id.startsWith('ctrn-')))
}

/** @param {string} eraId @param {string | undefined} id @param {WallProperties} [properties] */
export function rialtoWallFinish(eraId, id, properties) {
  if (!id || !properties || properties.building_id !== id || !Object.hasOwn(finishes, eraId) ||
      !isRialtoFacadeWall(properties, rialtoFacadeEditions[eraId])) return undefined
  return finishes[eraId][finishDigits.findIndex(digits => digits.includes(id.at(-1)))]
}

/**
 * Evaluate the same wall and finish rules on the vector source, using the
 * original footprint's attributes even where the polygon is clipped.
 * @param {string} eraId @param {string} fallback @param {string[]} exactIds
 * @returns {WallPaint}
 */
export function rialtoWallPaint(eraId, fallback, exactIds) {
  if (!Object.hasOwn(finishes, eraId)) return fallback

  const { west, south, east, north } = rialtoFacadeBounds
  const edition = rialtoFacadeEditions[eraId]
  /** @type {Expression} */
  const eligible = ['all',
    ['==', ['get', 'tier'], 'wall'], ['==', ['get', 'base'], 0],
    ['>=', ['number', ['get', 'height'], 0], minHeight], ['<=', ['number', ['get', 'height'], 0], maxHeight],
    ['>=', ['number', ['get', 'building_lon'], 0], west], ['<=', ['number', ['get', 'building_lon'], 0], east],
    ['>=', ['number', ['get', 'building_lat'], 0], south], ['<=', ['number', ['get', 'building_lat'], 0], north],
    ['<=', ['var', 'first'], edition], ['>=', ['var', 'last'], edition],
    ['==', ['%', ['var', 'first'], 1], 0], ['==', ['%', ['var', 'last'], 1], 0],
    ['!', ['in', ['var', 'id'], ['literal', [...rialtoPiers, ...nonHouseWalls, ...exactIds]]]],
    ['any',
      ['all', ['in', ['get', 'height_source'], ['literal', modernStockSources]], ['==', ['slice', ['var', 'id'], 0, 4], 'osm-']],
      ['all', ['==', ['get', 'height_source'], surveySource], ['==', ['slice', ['var', 'id'], 0, 5], 'ctrn-']],
    ],
  ]
  /** @type {Expression} */
  const colour = ['match', ['slice', ['var', 'id'], -1],
    [...finishDigits[0]], finishes[eraId][0].colour.value,
    [...finishDigits[1]], finishes[eraId][1].colour.value,
    [...finishDigits[2]], finishes[eraId][2].colour.value,
    [...finishDigits[3]], finishes[eraId][3].colour.value,
    fallback,
  ]
  return ['let',
    'id', ['string', ['get', 'building_id'], ''],
    'first', ['number', ['get', 'first'], 8],
    'last', ['number', ['get', 'last'], -1],
    ['case', eligible, colour, fallback],
  ]
}
