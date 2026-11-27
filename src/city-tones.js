// Illustrative finish variety for ordinary buildings, not evidence. The period
// colour anchors each palette. A stable hash of the building ID chooses a nearby
// Venetian plaster tone, and the building's baked tone bin (0–5), which the
// extrusion tiles and the close-up roof meshes share, chooses its tile tone.
// Exact evidence colours never pass here.

const hexDigits = '0123456789abcdef'
// Lime-plaster families: rosso veneziano, rose, salmon, ochre, sand, cream,
// terracotta, peach and a weathered stone grey.
const plasters = ['#a9503e', '#c98a7b', '#d49b7d', '#cfa560', '#dcc9a3', '#e4dac4', '#b66b4e', '#d8b08f', '#cdc6b8']
// Coppi: fresh orange, aged brown, rose, faded and dark red. With the period
// colour, one tone for each of the six baked tone bins.
const tiles = ['#bd6a40', '#8b5a45', '#ab5a4b', '#b8805f', '#92483a']

/** @param {string} hex */
function rgb(hex) {
  return [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16))
}

/** @param {string} from @param {string} to @param {number} amount */
function mix(from, to, amount) {
  const a = rgb(from)
  const b = rgb(to)
  return '#' + a.map((value, i) => Math.round(value + (b[i] - value) * amount).toString(16).padStart(2, '0')).join('')
}

/** @param {string} base @returns {string[]} The period colour first, then its variants. */
export function wallTones(base) {
  return [base, ...plasters.map(tone => mix(base, tone, 0.65))]
}

/** @param {string} base @returns {string[]} */
export function roofTones(base) {
  return [base, ...tiles.map(tone => mix(base, tone, 0.7))]
}

/**
 * The last two hexadecimal characters of the building ID, 0–255.
 * @param {string} [id]
 */
export function buildingHash(id = '') {
  const digit = (/** @type {string} */ character) => Math.max(0, hexDigits.indexOf(character))
  return 16 * digit(id.slice(-2, -1)) + digit(id.slice(-1))
}

/** @type {import('maplibre-gl').ExpressionSpecification} */
const hashExpression = ['let', 'id', ['to-string', ['get', 'building_id']], ['+',
  ['*', 16, ['max', 0, ['index-of', ['slice', ['var', 'id'], -2, -1], hexDigits]]],
  ['max', 0, ['index-of', ['slice', ['var', 'id'], -1], hexDigits]]]]

/** @type {import('maplibre-gl').ExpressionSpecification} */
const binExpression = ['to-number', ['get', 'tone'], 0]

/**
 * @param {string[]} tones
 * @param {import('maplibre-gl').ExpressionSpecification} key
 * @returns {import('maplibre-gl').ExpressionSpecification}
 */
function toneExpression(tones, key) {
  return /** @type {import('maplibre-gl').ExpressionSpecification} */ (['match', ['%', key, tones.length],
    ...tones.slice(1).flatMap((tone, i) => [i + 1, tone]), tones[0]])
}

/** @param {string} base */
export function wallToneExpression(base) {
  return toneExpression(wallTones(base), hashExpression)
}

/** @param {string} base */
export function roofToneExpression(base) {
  return toneExpression(roofTones(base), binExpression)
}

/** @param {string} base @param {string} [id] */
export function wallTone(base, id) {
  const tones = wallTones(base)
  return tones[buildingHash(id) % tones.length]
}

/** @param {string} base @param {number} [bin] The building's baked tone bin. */
export function roofTone(base, bin = 0) {
  const tones = roofTones(base)
  return tones[bin % tones.length]
}
