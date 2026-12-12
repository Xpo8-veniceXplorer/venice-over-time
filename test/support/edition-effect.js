// An event's state at a city slot. The event register lists the eight baked editions; c. 1600 (slot 0.5) takes the state
// of 1500 and c. 1729 where they agree, and otherwise the treatment the bake recorded for it
// (scripts/period_city/c1600.py, research/data/period-city/bake-overrides.json).
import overrides from '../../research/data/period-city/bake-overrides.json' with { type: 'json' }

/** @param {{id: string, effect: {before: number[], after: number[]}}} event @param {number} slot
 * @returns {'before' | 'after' | 'site'} */
export function stateAt({ id, effect }, slot) {
  if (effect.before.includes(slot)) return 'before'
  if (effect.after.includes(slot)) return 'after'
  if (slot !== 0.5) throw new Error(`${id}: no state at slot ${slot}`)
  if (effect.before.includes(0) && effect.before.includes(1)) return 'before'
  if (effect.after.includes(0) && effect.after.includes(1)) return 'after'
  const treatment = overrides.c1600.treatments[id]
  return treatment === 'revert' ? 'before' : treatment === 'after' ? 'after' : 'site'
}
