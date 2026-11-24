const saluteId = 'santa-maria-della-salute'

export const grandCanalMouthSource = {
  id: 'salute-canaletto-400519',
  title: 'The Mouth of the Grand Canal looking West towards the Carità',
  url: 'https://col.rct.uk/collection/400519/the-mouth-of-the-grand-canal-looking-west-towards-the-caritagrave',
}

export const grandCanalMouthView = {
  label: { en: 'Grand Canal mouth · Canaletto', it: 'Imbocco del Canal Grande · Canaletto' },
  camera: {
    center: /** @type {[number, number]} */ ([12.3356, 45.43114]),
    zoom: 17.07,
    pitch: 60,
    bearing: 256,
  },
}

export const grandCanalMouthAppearance = {
  title: { en: 'Surfaces depicted around 1729–30', it: 'Superfici raffigurate intorno al 1729–30' },
  notes: {
    en: 'The painting shows the pediment over the entrance arch, pale warm tones on the drum and pediment, and cool grey dome shells (B). The colours are illustrative. The stone and roof covering require separate evidence. The saved atlas view is elevated and follows the painted direction from the canal mouth. Several buildings appear here as blocks.',
    it: 'Il dipinto mostra il frontone sopra l’arco d’ingresso, toni chiari e caldi sul tamburo e sul frontone, e calotte grigie (B). Le tinte sono indicative. Per identificare la pietra e il materiale di copertura servono altre fonti. La veduta rialzata dell’atlante riprende la direzione del dipinto dall’imbocco del canale. Alcuni edifici sono rappresentati come isolati.',
  },
}

const surfaceColours = {
  'principal-drum-wall': '#d6c5a8',
  'entrance-pediment': '#d9c8ad',
  'principal-dome-shell': '#8b9295',
  'secondary-dome-shell': '#92999b',
}

export function hasGrandCanalMouthView(eraId, placeId) {
  return eraId === 'c1729' && placeId === saluteId
}

export function isGrandCanalMouthCamera(camera) {
  const saved = grandCanalMouthView.camera
  const bearing = ((camera.bearing % 360) + 360) % 360
  return camera.center.every((value, index) => Math.abs(value - saved.center[index]) < 0.000005) &&
    Math.abs(camera.zoom - saved.zoom) < 0.005 &&
    Math.abs(camera.pitch - saved.pitch) < 0.05 &&
    Math.abs(bearing - saved.bearing) < 0.05
}

export function grandCanalMouthSurfaceColour(eraId, placeId, surface) {
  return hasGrandCanalMouthView(eraId, placeId) && Object.hasOwn(surfaceColours, surface)
    ? surfaceColours[surface] : undefined
}
