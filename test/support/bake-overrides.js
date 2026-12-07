// Reads research/data/period-city/bake-overrides.json, which the city bake writes.
import { readFileSync } from 'node:fs'

export const overrides = JSON.parse(readFileSync(new URL('../../research/data/period-city/bake-overrides.json', import.meta.url), 'utf8'))

/** The class under which the 1846–1913 integration kept a stock wall, or undefined if retired.
 * @param {number} edition @param {string} id */
export function keptClass(edition, id) {
  if (overrides.keptStock['outside-1808-coverage'].includes(id)) return 'outside-1808-coverage'
  const groups = overrides.keptStock[String(edition)] ?? {}
  return Object.keys(groups).find(group => Array.isArray(groups[group]) ? groups[group].includes(id) : Object.hasOwn(groups[group], id))
}
