import surveys from '../data/surveys.json' with { type: 'json' }
import places from '../data/places.json' with { type: 'json' }
import { copy } from './copy.js'

export { places }
/** @typedef {{id:string, year:number, mode:string, label:string, title:string,
 * credit:string, url:string, rights:string, thumbnail?:string,
 * accuracy?:string, accuracyIt?:string, depiction?:string, depictionIt?:string,
 * publication?:string, publicationIt?:string, rightsIt?:string,
 * registration?:{checkpoints:number, p90Meters:number}}} Edition */
/** @returns {Edition[]} */
export function editions(locale) {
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
