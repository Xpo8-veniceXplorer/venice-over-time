// Whether the people at work are drawn: set by the switch in the map's tools and read by the scenes that draw them, so
// turning them off or on hides or shows the figures without reloading the scene. No imports, so the startup bundle can
// load it beside the scenes' own chunks.
/** Editions with a people record, including the empty records for 421 and c. 540. */
export const peopleEditionIds = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500', 'c1600', 'c1729',
  '1846', 'c1863', 'c1886', '1913', '1997', 'today']

/** Whether an edition has people at work. @param {string} eraId */
export const hasPeople = eraId => !['421', 'c540'].includes(eraId) && peopleEditionIds.includes(eraId)

let shown = true
/** @type {Set<(shown: boolean) => void>} */
const listeners = new Set()

export const peopleShown = () => shown

/** @param {boolean} value */
export function showPeople(value) {
  if (shown === value) return
  shown = value
  for (const listener of listeners) listener(value)
}

/** Call `listener` each time the people are shown or hidden. @param {(shown: boolean) => void} listener */
export function onPeopleShown(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
