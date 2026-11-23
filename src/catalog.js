import surveys from '../data/surveys.json' with { type: 'json' }
import places from '../data/places.json' with { type: 'json' }
import { copy } from './copy.js'
import { earlyEditionIds, earlyEditions, earlyPlaces } from './early-editions.js'

export { earlyEditionIds, places }
export const allPlaces = [...places, ...earlyPlaces]

const earlyCityAnchors = {
  421: ['ponte-di-rialto', 'piazza-san-marco', 'san-pietro-di-castello'],
  c540: ['ponte-di-rialto', 'piazza-san-marco', 'san-pietro-di-castello'],
  c700: ['ponte-di-rialto', 'teatro-malibran', 'basilica-di-san-marco', 'san-pietro-di-castello'],
  c840: ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'san-pietro-di-castello'],
  c1200: ['ponte-di-rialto', 'arsenale', 'piazza-san-marco', 'palazzo-ducale', 'basilica-di-san-marco',
    'campanile-di-san-marco', 'santi-apostoli', 'san-pietro-di-castello', 'san-stae', 'san-giovanni-decollato'],
  c1346: ['ponte-di-rialto', 'arsenale', 'piazza-san-marco', 'palazzo-ducale', 'basilica-di-san-marco',
    'campanile-di-san-marco', 'basilica-dei-frari', 'fondaco-dei-turchi', 'santi-apostoli',
    'san-pietro-di-castello', 'san-stae', 'santi-giovanni-e-paolo', 'san-giovanni-decollato'],
}

/** @param {string | {id: string}} era */
export function placesForEra(era) {
  const id = typeof era === 'string' ? era : era.id
  if (!earlyEditionIds.includes(id)) return places
  return [...earlyPlaces, ...places.filter((place) => earlyCityAnchors[id].includes(place.id))]
}

/** @typedef {{id:string, year:number, mode:string, label:string, title:string,
 * credit:string, url:string, rights:string, thumbnail?:string,
 * accuracy?:string, accuracyIt?:string, depiction?:string, depictionIt?:string,
 * publication?:string, publicationIt?:string, rightsIt?:string,
 * registration?:{checkpoints:number, p90Meters:number}}} Edition */
// Tile and tracing feature ranges use the index in this list.
/** @returns {Edition[]} */
export function legacyEditions(locale) {
  const t = copy[locale]
  return [
    {
      id: '1500',
      year: 1500,
      mode: 'print',
      label: '1500',
      title: t.woodcut,
      credit: t.printCredit,
      url: 'https://www.clevelandart.org/art/1949.565',
      rights: 'CC0',
      thumbnail: '/prints/venice-1500-thumb.webp',
    },
    ...surveys.map((era) => ({ ...era, mode: 'survey' })),
    {
      id: 'today',
      mode: 'today',
      year: 2026,
      label: t.today,
      title: t.modern,
      credit: 'OpenStreetMap · OpenMapTiles · OpenFreeMap',
      rights: 'Open Database License 1.0',
      url: 'https://www.openstreetmap.org/copyright',
    },
  ]
}

/** @returns {Edition[]} */
export function editions(locale) {
  return [...earlyEditions(locale), ...legacyEditions(locale)]
}

export function nearestObservation(place, year) {
  return place.observations.reduce((nearest, item) =>
    Math.abs(item.year - year) < Math.abs(nearest.year - year) ? item : nearest,
  )
}
export function normalized(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/[’']/g, '')
}
