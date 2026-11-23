import { modernBounds } from './modern.js'
import { sceneLocation } from './scene-location.js'
export const defaultCamera = {
  center: [12.3359, 45.438],
  zoom: 14.7,
  pitch: 45,
  bearing: -60,
}
export const homePlace = 'ponte-di-rialto'

export function editionView(era, requested) {
  if (requested === '3d') return '3d'
  if (era.mode !== 'survey') return era.mode
  return ['historic', 'today'].includes(requested) ? requested : 'split'
}

export function readState(search, eras, places) {
  const params = new URLSearchParams(search)
  const requested = params.get('view')
  const fresh = !['era', 'view', 'place', 'cam', 'split'].some((key) => params.has(key))
  const city = fresh || requested === '3d'
  const initialMode = city ? 'print' : 'survey'
  const fallback = eras.find((era) => era.mode === initialMode) || eras.at(-1)
  const era = eras.find((era) => era.id === params.get('era')) || fallback
  const place =
    places.find((place) => place.id === params.get('place')) ||
    places.find((place) => place.id === homePlace) ||
    places[0]
  const view = editionView(era, city ? '3d' : requested)
  const raw = params.get('cam')?.split(',')
  let camera = { ...defaultCamera, center: place.coordinate }
  if (city) camera = { center: sceneLocation(place), zoom: 17.7, pitch: 55, bearing: 22 }
  if (
    raw?.length === 5 &&
    raw.every((value) => value.trim() && Number.isFinite(Number(value)))
  ) {
    const [lng, lat, zoom, pitch, bearing] = raw.map(Number)
    if (
      lng >= modernBounds[0] &&
      lng <= modernBounds[2] &&
      lat >= modernBounds[1] &&
      lat <= modernBounds[3] &&
      zoom >= 11 &&
      zoom <= 18 &&
      pitch >= 0 &&
      pitch <= 60
    ) {
      camera = {
        center: [lng, lat],
        zoom,
        pitch,
        bearing: ((bearing % 360) + 360) % 360,
      }
    }
  }
  const inspection = view === '3d' && ['position', 'footprint', 'height', 'roof', 'appearance', 'date', 'cadastre', 'tracings'].includes(params.get('inspect'))
    ? params.get('inspect') : ''
  const building = params.get('building') || ''
  const trace = params.get('trace') || ''
  const split = Number(params.get('split') || 52)
  return {
    era: era.id,
    place: place.id,
    view,
    camera,
    inspection,
    trace: inspection === 'tracings' && /^[a-z0-9-]{1,150}$/.test(trace) ? trace : '',
    building: inspection && !['cadastre', 'tracings'].includes(inspection) && /^[a-z0-9-]{1,90}$/.test(building) ? building : '',
    split: Number.isFinite(split) ? Math.min(95, Math.max(5, split)) : 52,
  }
}

export function stateURL(state, href) {
  const url = new URL(href)
  const { center, zoom, pitch, bearing } = state.camera
  for (const key of ['era', 'place', 'view'])
    url.searchParams.set(key, state[key])
  url.searchParams.set(
    'cam',
    [
      ...center.map((n) => n.toFixed(5)),
      zoom.toFixed(2),
      pitch.toFixed(1),
      (((bearing % 360) + 360) % 360).toFixed(1),
    ].join(','),
  )
  if (state.view === '3d' && state.inspection) url.searchParams.set('inspect', state.inspection)
  else url.searchParams.delete('inspect')
  if (state.view === '3d' && state.inspection && state.building) url.searchParams.set('building', state.building)
  else url.searchParams.delete('building')
  if (state.view === '3d' && state.inspection === 'tracings' && state.trace) url.searchParams.set('trace', state.trace)
  else url.searchParams.delete('trace')
  if (state.view === 'split')
    url.searchParams.set('split', String(Math.round(state.split)))
  else url.searchParams.delete('split')
  return url
}

// Ray crossing on the small geographic footprint of a Venice sheet.
export function insideFootprint([lng, lat], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i],
      [x2, y2] = ring[j]
    if (
      y1 > lat !== y2 > lat &&
      lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1
    )
      inside = !inside
  }
  return inside
}
