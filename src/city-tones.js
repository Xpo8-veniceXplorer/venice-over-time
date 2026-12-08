// Ordinary buildings take their tones from the sampled palette of their edition
// (research/data/period-palettes.json, made by scripts/period-palettes.py). Two hexadecimal
// characters of the building ID pick the wall tone and two others the trim tone.
// Roofs use the building's baked tone bin (0–5), which the extrusion tiles and the
// close-up roof meshes share. Each palette's shares set how often a tone is picked.
// Exact evidence colours never pass here.
import palettes from '../research/data/period-palettes.json' with { type: 'json' }

const hexDigits = '0123456789abcdef'
const bins = 6
/** @type {Record<'wall' | 'trim', [number, number | undefined][]>} */
const hashCharacters = { wall: [[-2, -1], [-1, undefined]], trim: [[-4, -3], [-3, -2]] }

/** @typedef {'wall' | 'trim' | 'roof'} Part */
/** @typedef {{colour: string, material: string, share: number}} Tone */
/** @typedef {{basis: string, sourceIds: string[], tones: Tone[], samples?: number, from?: string[]}} Palette */

/** @param {string} eraId */
export function hasPalette(eraId) {
  return Object.hasOwn(palettes, eraId)
}

/** @param {string} eraId @param {Part} part @returns {Palette} */
export function paletteFor(eraId, part) {
  return palettes[/** @type {keyof typeof palettes} */ (eraId)][part]
}

/** The tone whose cumulative share covers the middle of the slot. @param {Tone[]} tones @param {number} slot @param {number} slots */
function toneAt(tones, slot, slots) {
  const position = (slot + 0.5) / slots * tones.reduce((sum, tone) => sum + tone.share, 0)
  let cumulative = 0
  return tones.find(tone => (cumulative += tone.share) > position) ?? tones[tones.length - 1]
}

/**
 * Two hexadecimal characters of the building ID, 0–255. Other characters count as 0.
 * @param {string} [id] @param {'wall' | 'trim'} [part]
 */
export function buildingHash(id = '', part = 'wall') {
  const [high, low] = hashCharacters[part].map(([start, end]) => Math.max(0, hexDigits.indexOf(id.slice(start, end))))
  return 16 * high + low
}

/** @param {'wall' | 'trim'} part @returns {import('maplibre-gl').ExpressionSpecification} */
function hashExpression(part) {
  const [high, low] = hashCharacters[part].map(range =>
    ['max', 0, ['index-of', ['slice', ['var', 'id'], ...range.filter(index => index !== undefined)], hexDigits]])
  return /** @type {import('maplibre-gl').ExpressionSpecification} */ (/** @type {unknown} */ (
    ['let', 'id', ['to-string', ['get', 'building_id']], ['+', ['*', 16, high], low]]))
}

/** @param {string} eraId @param {string} [id] */
export function wallTone(eraId, id) {
  return toneAt(paletteFor(eraId, 'wall').tones, buildingHash(id), 256)
}

/** @param {string} eraId @param {string} [id] */
export function trimTone(eraId, id) {
  return toneAt(paletteFor(eraId, 'trim').tones, buildingHash(id, 'trim'), 256)
}

/** @param {string} eraId @param {number} [bin] The building's baked tone bin. */
export function roofTone(eraId, bin = 0) {
  return toneAt(paletteFor(eraId, 'roof').tones, bin % bins, bins)
}

/** @param {string} eraId @returns {string[]} The roof colour of each tone bin. */
export function roofTones(eraId) {
  return Array.from({ length: bins }, (_, bin) => roofTone(eraId, bin).colour)
}

/** @param {string} eraId @returns {import('maplibre-gl').ExpressionSpecification} */
export function wallToneExpression(eraId) {
  const tones = paletteFor(eraId, 'wall').tones
  /** @type {(string | number)[]} */
  const steps = [toneAt(tones, 0, 256).colour]
  for (let slot = 1; slot < 256; slot++) {
    const colour = toneAt(tones, slot, 256).colour
    if (colour !== steps[steps.length - 1]) steps.push(slot, colour)
  }
  return /** @type {import('maplibre-gl').ExpressionSpecification} */ (
    steps.length > 1 ? ['step', hashExpression('wall'), ...steps] : steps[0])
}

/** @param {string} eraId @returns {import('maplibre-gl').ExpressionSpecification} */
export function roofToneExpression(eraId) {
  const [first, ...rest] = roofTones(eraId)
  return /** @type {import('maplibre-gl').ExpressionSpecification} */ (/** @type {unknown} */ (
    ['match', ['%', ['to-number', ['get', 'tone'], 0], bins], ...rest.flatMap((tone, i) => [i + 1, tone]), first]))
}
