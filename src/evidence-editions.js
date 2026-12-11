// The city editions with their slots and mask bits, in date order (scripts/period_city/slots.py). A tile, roof chunk or
// tracing feature stands in an edition when first <= slot <= last. c. 1600 takes slot 0.5 between 1500 and c. 1729,
// so a slot is no list index; each edition also has a bit of its own for edition masks.
/** @type {{id: string, year: number, slot: number, bit: number}[]} */
export const editionTable = ([
  { id: '1500', year: 1500, slot: 0, bit: 0 },
  { id: 'c1600', year: 1600, slot: 0.5, bit: 8 },
  { id: 'c1729', year: 1729, slot: 1, bit: 1 },
  { id: '1846', year: 1846, slot: 2, bit: 2 },
  { id: 'c1863', year: 1863, slot: 3, bit: 3 },
  { id: 'c1886', year: 1886, slot: 4, bit: 4 },
  { id: '1913', year: 1913, slot: 5, bit: 5 },
  { id: '1997', year: 1997, slot: 6, bit: 6 },
  { id: 'today', year: 2026, slot: 7, bit: 7 },
])
export const evidenceEditionIds = editionTable.map(({ id }) => id)
export const evidenceAttributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']

const byId = new Map(editionTable.map(row => [row.id, row]))

/** The slot of a city edition in the tiles, roof chunks and tracings, or -1 for any other edition. @param {string} eraId */
export function editionSlot(eraId) {
  return byId.get(eraId)?.slot ?? -1
}

/** The bit of a city edition in an edition mask, or -1 for any other edition. @param {string} eraId */
export function editionBit(eraId) {
  return byId.get(eraId)?.bit ?? -1
}

/** Whether a value is the slot of a city edition, as a tile feature's first and last are. @param {unknown} value */
export function isEditionSlot(value) {
  return editionTable.some(row => row.slot === value)
}

/** The city edition at a slot. @param {number} slot */
export function editionAtSlot(slot) {
  return editionTable.find(row => row.slot === slot)?.id
}
