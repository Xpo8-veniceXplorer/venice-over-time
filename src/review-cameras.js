import { sceneLocation } from './scene-location.js'

// Reopening the same camera in another edition keeps land and water comparable.
export const reviewRoute = [
  ['santa-lucia', 15.8, 115], ['san-stae', 16.2, 110],
  ['ponte-di-rialto', 17, 22], ['ponte-dell-accademia', 16.7, 298],
  ['santa-maria-della-salute', 16.1, 80], ['campanile-di-san-marco', 15.7, 340],
  ['san-giorgio-maggiore', 15.7, 160], ['il-redentore', 16, 180],
  ['sacca-fisola', 15.7, 238], ['arsenale', 16.5, 10],
]

export function reviewCamera(place, approach) {
  const route = reviewRoute.find(([id]) => id === place.id)
  const bearing = Number(route?.[2] ?? 25)
  const closeZoom = {
    'campanile-di-san-marco': 16.25,
    'santa-maria-della-salute': 16.9,
    'il-redentore': 16.9,
    'ponte-delle-guglie': 18,
  }[place.id] ?? 17.5
  return {
    center: sceneLocation(place),
    zoom: approach === 'route' ? Number(route?.[1] ?? 16) : closeZoom,
    pitch: 55,
    bearing: (bearing + ({ first: 0, second: 120, third: 240 }[approach] ?? 0)) % 360,
  }
}
