import { sceneLocation } from './scene-location.js'
import { earlyWorkView } from './early-work-views.js'
import { arcadeView } from './grand-canal-arcades.js'
import { grandCanalMouthView } from './grand-canal-mouth.js'
import { rialtoComparisonView } from './rialto-comparison-views.js'

// Reopening the same camera in another edition keeps land and water comparable.
export const reviewRoute = [
  ['santa-lucia', 15.8, 115], ['san-stae', 16.2, 110],
  ['ponte-di-rialto', 17, 22], ['ponte-dell-accademia', 16.7, 298],
  ['santa-maria-della-salute', 16.1, 80], ['campanile-di-san-marco', 15.7, 340],
  ['san-giorgio-maggiore', 15.7, 160], ['il-redentore', 16, 180],
  ['sacca-fisola', 15.45, 0], ['arsenale', 16.5, 10],
]

export function reviewCamera(place, approach, eraId = '') {
  if (approach === 'early-work') {
    const work = earlyWorkView(eraId, place.id)
    if (work) return work.camera
  }
  if (place.id === 'santa-lucia' && approach === 'first' && eraId === 'c1886') {
    return { center: [12.32166, 45.44081], zoom: 17.35, pitch: 56, bearing: 315 }
  }
  if (place.id === 'ponte-di-rialto' && approach === 'grand-canal-arcades') return arcadeView.camera
  if (place.id === 'santa-maria-della-salute' && approach === 'grand-canal-mouth') return grandCanalMouthView.camera
  const rialto = rialtoComparisonView(eraId, place.id)
  if (rialto && rialto.approach === approach) return rialto.camera
  if (place.id === 'early-murano' && approach === 'murano-donato') {
    return { center: [12.35736, 45.45746], zoom: 17.9, pitch: 39, bearing: -82 }
  }
  const route = reviewRoute.find(([id]) => id === place.id)
  const bearing = Number(route?.[2] ?? 25)
  // Center the route stop between the c. 1886 patches so both fit on a phone.
  const reclamation = place.id === 'sacca-fisola' && approach === 'route'
  const closeZoom = {
    'campanile-di-san-marco': 16.25,
    'santa-maria-della-salute': 16.9,
    'il-redentore': 16.9,
    'ponte-delle-guglie': 18,
  }[place.id] ?? 17.5
  // A lower pitch clears the roofs in front of the Guglie crossing.
  if (place.id === 'ponte-delle-guglie' && approach === 'first') {
    return {center: sceneLocation(place), zoom: closeZoom, pitch: 20, bearing}
  }
  // From the piazza, the Campanile's plinth clears the foreground roofs.
  if (place.id === 'campanile-di-san-marco' && approach === 'first') {
    return {center: sceneLocation(place), zoom: closeZoom, pitch: 45, bearing: 65}
  }
  return {
    center: reclamation ? [12.31625, 45.4269] : sceneLocation(place),
    zoom: approach === 'route' ? Number(route?.[1] ?? 16) : closeZoom,
    pitch: reclamation ? 35 : 55,
    bearing: (bearing + ({ first: 0, second: 120, third: 240 }[approach] ?? 0)) % 360,
  }
}

export function isComparisonCamera(camera, saved) {
  const bearing = ((camera.bearing % 360) + 360) % 360
  return camera.center.every((value, index) => Math.abs(value - saved.center[index]) < 0.000005) &&
    Math.abs(camera.zoom - saved.zoom) < 0.005 &&
    Math.abs(camera.pitch - saved.pitch) < 0.05 &&
    Math.abs(bearing - saved.bearing) < 0.05
}

// Modern geographic anchors keep adjoining banks at the same position across dates.
// The Giudecca boundary approach crosses open water towards the Zattere.
const districtViews = {
  cannaregio: [[12.3289,45.4447,14.6,118], [12.32179,45.44093,16.5,132]],
  castello: [[12.3528,45.4355,14.3,88], [12.3414,45.43433,16.6,5]],
  dorsoduro: [[12.3244,45.4316,14.5,100], [12.32894,45.43169,16.4,305]],
  'san-marco': [[12.3345,45.4345,14.6,78], [12.32894,45.43169,17.05,238]],
  'san-polo': [[12.3300,45.4375,15,70], [12.33594,45.43805,16.4,42]],
  'santa-croce': [[12.3213,45.4381,14.6,80], [12.32179,45.44093,16.5,132]],
  giudecca: [[12.3258,45.4270,14.3,0,32], [12.3269,45.4279,15.7,10]],
  // An island area's boundary view crosses the water from the city, or from the nearest island the boats call at.
  murano: [[12.3530,45.4575,14.7,0], [12.3455,45.4490,15.4,20,60]],
  'burano-torcello': [[12.4140,45.4920,14.1,0], [12.4135,45.4820,15.2,20,60]],
  'sant-erasmo': [[12.4040,45.4530,13.9,0], [12.3680,45.4305,15.6,50,60]],
  lido: [[12.3620,45.3920,12.9,25], [12.3600,45.4190,15.3,150,60]],
  'minor-islands': [[12.3375,45.4150,13.4,0], [12.3520,45.4235,15.3,165,60]],
}

export function districtCamera(area, approach) {
  const boundary = approach === 'boundary'
  const [lng,lat,zoom,bearing,pitch = boundary ? 52 : 35] = districtViews[area][boundary ? 1 : 0]
  return {center:[lng,lat],zoom,bearing,pitch}
}

// A close orbit of each island area's landmark, centred on its OpenStreetMap footprint: Santi Maria e Donato (way
// 142023249), San Martino at Burano (way 176657474), Sant'Erasmo's church (way 141996824), San
// Nicolò al Lido (way 140950703) and the San Lazzaro campanile (way 141987051), seen from three bearings a third of a
// turn apart. Every centre lies in the model, so the capture never stops on the outside-the-model status.
const islandLandmarks = {
  murano: [12.35717, 45.45749, 17.3, 300],
  'burano-torcello': [12.41881, 45.48417, 17.4, 20],
  'sant-erasmo': [12.41038, 45.45904, 17.2, 40],
  lido: [12.38082, 45.42793, 17.2, 200],
  'minor-islands': [12.36185, 45.41253, 17.4, 150],
}

/** The landmark orbit of an island area, three cameras at bearings a third of a turn apart. @param {string} area */
export function islandOrbit(area) {
  const [lng, lat, zoom, bearing] = islandLandmarks[area]
  return [0, 120, 240].map(turn => ({center: [lng, lat], zoom, pitch: 58, bearing: (bearing + turn) % 360}))
}

export function nearestPlace(places, center) {
  const distance = p => Math.hypot((p.coordinate[0] - center[0]) * 0.7, p.coordinate[1] - center[1])
  return places.reduce((a, b) => distance(a) < distance(b) ? a : b)
}
