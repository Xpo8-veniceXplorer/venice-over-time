import { modernBounds } from './modern.js'
export const defaultCamera = {
  center: [12.3359, 45.438],
  zoom: 14.7,
  pitch: 45,
  bearing: -60,
}
export const homePlace = 'ponte-di-rialto'

export function readState(search, eras, places) {
  const params = new URLSearchParams(search)
  const fallback =
    eras.find((era) => era.year > 1500 && era.mode === 'survey') || eras.at(-1)
  const era = eras.find((era) => era.id === params.get('era')) || fallback
  const place =
    places.find((place) => place.id === params.get('place')) ||
    places.find((place) => place.id === homePlace) ||
    places[0]
  const requested = params.get('view')
  const view =
    era.mode === 'survey' && ['historic', 'today'].includes(requested)
      ? requested
      : era.mode === 'survey'
        ? 'split'
        : era.mode
  const raw = params.get('cam')?.split(',')
  let camera = { ...defaultCamera, center: place.coordinate }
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
  const split = Number(params.get('split') || 52)
  return {
    era: era.id,
    place: place.id,
    view,
    camera,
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
