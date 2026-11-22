/** @type {[number, number]} */
export const arsenaleGate = [12.350201, 45.434836]

// The atlas pin locates the entire shipyard. In the model visitors select its gateway.
export function sceneLocation(place) {
  return place.id === 'arsenale' ? arsenaleGate : place.coordinate
}
