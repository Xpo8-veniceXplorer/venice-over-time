import data from '../research/data/giudecca-early-frontages.json' with { type: 'json' }

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {{ edition: string, title: { en: string, it: string }, scope: { en: string, it: string },
 * appearance: Pick<Appearance, 'wall' | 'colour' | 'facade'> }} Frontage */

export const eufemiaBellTowerId = 'sant-eufemia-bell-tower'
export const giudeccaEarlyFrontageSources = data.sources
const frontages = /** @type {Record<string, Frontage>} */ (/** @type {unknown} */ (data.frontages))

export function giudeccaEarlyFrontage(eraId, id) {
  const record = Object.hasOwn(frontages, id) ? frontages[id] : undefined
  return record?.edition === eraId ? record : undefined
}
