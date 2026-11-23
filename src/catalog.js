import surveys from '../data/surveys.json' with { type: 'json' }
import places from '../data/places.json' with { type: 'json' }
import { copy } from './copy.js'
import { earlyEditionIds, earlyEditions, earlyPlaces } from './early-editions.js'

export { earlyEditionIds, places }
export const allPlaces = [...places, ...earlyPlaces]

/** @typedef {'site' | 'edge' | 'locator' | 'future-site' | 'structure'} PlaceType */
/** @typedef {(typeof places)[number] & {type?: PlaceType, positionGrade?: 'C' | 'D'}} Place */

/** @param {PlaceType} type */
function anchor(en, it, type, observation = undefined) {
  return { name: { en, it }, type, observation }
}

const tidalRialto = anchor('Rialto tidal flats', 'Piane di marea di Rialto', 'locator')
const rivoalto = anchor('Rivoalto banks', 'Rive di Rivoalto', 'locator')
const futurePiazza = anchor('Future site of Piazza San Marco', 'Sito della futura Piazza San Marco', 'future-site', {
  text: {
    en: 'The marker locates the area of the later square on the lagoon shore. The local shoreline is approximate.',
    it: 'Il punto indica l’area della futura piazza sulla riva lagunare. La linea di riva è approssimativa.',
  },
})
const medievalBridge = {
  source: 'Giovanni Malgarotto · Conoscere Venezia',
  url: 'https://www.conoscerevenezia.it/?p=22584',
}
const earlyCityAnchors = {
  421: { 'ponte-di-rialto': tidalRialto, 'piazza-san-marco': futurePiazza },
  c540: { 'ponte-di-rialto': tidalRialto, 'piazza-san-marco': futurePiazza },
  c700: {
    'ponte-di-rialto': rivoalto,
    'teatro-malibran': anchor('Timber remains at Rialto', 'Resti lignei a Rialto', 'site', {
      text: {
        en: 'Excavation beneath the present theatre identified a timber structure associated with reclamation. Its date comes from comparison with a floating regional oak chronology.',
        it: 'Lo scavo sotto il teatro attuale ha individuato una struttura lignea legata alle colmate. La datazione deriva dal confronto con una cronologia regionale fluttuante delle querce.',
      },
      source: 'Meadows, Martinelli and Fozzati · Supplement',
      url: 'https://static.cambridge.org/content/id/urn:cambridge.org:id:article:S0003598X1800159X/resource/name/S0003598X1800159Xsup001.pdf',
    }),
  },
  c840: {
    'ponte-di-rialto': rivoalto,
    'palazzo-ducale': anchor('Ducal enclosure', 'Recinto ducale', 'structure'),
    'basilica-di-san-marco': anchor('First church of San Marco', 'Prima chiesa di San Marco', 'structure'),
  },
  c1200: {
    'ponte-di-rialto': anchor('Rialto crossing on boats', 'Passaggio di Rialto su barche', 'structure', {
      ...medievalBridge,
      text: {
        en: 'The early crossing is shown as a low deck on boats. Accounts differ on its date and the use of piles.',
        it: 'Il primo passaggio è rappresentato come un impalcato basso su barche. Le fonti divergono sulla data e sull’uso di pali.',
      },
    }),
  },
  c1346: {
    'ponte-di-rialto': anchor('Rialto bridge on piles', 'Ponte di Rialto su pali', 'structure', {
      ...medievalBridge,
      text: {
        en: 'The 1255 rebuild stood on piles. The bridge was broken in 1310 and subsequently rebuilt.',
        it: 'La ricostruzione del 1255 poggiava su pali. Il ponte fu interrotto nel 1310 e poi ricostruito.',
      },
    }),
  },
}

const medievalCityPlaces = ['arsenale', 'piazza-san-marco', 'palazzo-ducale', 'basilica-di-san-marco',
  'campanile-di-san-marco', 'santi-apostoli', 'san-pietro-di-castello', 'san-stae', 'san-giovanni-decollato']
const gothicCityPlaces = ['basilica-dei-frari', 'fondaco-dei-turchi', 'santi-giovanni-e-paolo']

// These names identify the geographic or archaeological reference carried by the record.
const lagoonLabels = {
  'early-ammiana': { en: 'Ammiana', it: 'Ammiana' },
  'early-san-francesco-del-deserto': { en: 'Tidal bank at San Francesco del Deserto', it: 'Riva di marea a San Francesco del Deserto' },
  'early-malamocco': { en: 'Present-day Malamocco', it: 'Malamocco attuale' },
}

const torcelloBeforePort = {
  year: 421,
  title: { en: 'Torcello before the port quarter', it: 'Torcello prima del quartiere portuale' },
  text: {
    en: 'The marker locates the island. The evidence for activity around 421 is sparse. The excavated port quarter belongs to a later phase.',
    it: 'Il punto indica l’isola. Le testimonianze di attività intorno al 421 sono scarse. Il quartiere portuale rinvenuto negli scavi appartiene a una fase successiva.',
  },
  source: 'Lellia Cracco Ruggini · Treccani',
  url: 'https://www.treccani.it/enciclopedia/acque-e-lagune-da-periferia-del-mondo-a-fulcro-di-una-nuova-civilitas_(Storia-di-Venezia)/',
}

function buildPlaceLists(locale) {
  return Object.fromEntries(earlyEditions('en').map((era) => {
    const anchors = earlyCityAnchors[era.id]
    const medieval = era.year >= 1200
    const city = places.flatMap((place) => {
      const entry = anchors[place.id]
      if (!entry) return medieval && (medievalCityPlaces.includes(place.id) ||
        (era.id === 'c1346' && gothicCityPlaces.includes(place.id))) ? [place] : []

      const { name, type, observation } = entry
      return [{
        ...place, name: name[locale], type, aliases: [],
        district: medieval ? place.district : 'Rivoalto',
        observations: [{
          year: era.year, title: name, text: { en: era.depiction, it: era.depictionIt },
          source: era.credit, url: era.url, ...observation,
        }],
      }]
    })
    const lagoon = earlyPlaces.flatMap((place) => {
      if (era.id === '421' && place.id === 'early-torcello') {
        return [{ ...place, type: 'locator', observations: [torcelloBeforePort] }]
      }
      // The medieval atlas uses its own cathedral record at this coordinate.
      if (medieval && place.id === 'early-olivolo') return []
      if (!place.observations.some(({ year }) => year <= era.year)) return []

      const name = lagoonLabels[place.id]
      const locator = (era.year > 540 && ['early-altinum', 'early-lio-piccolo', 'early-san-francesco-del-deserto'].includes(place.id)) ||
        place.id === 'early-malamocco'
      if (!name && !locator) return [place]
      return [{ ...place, name: name?.[locale] ?? place.name, type: locator ? 'locator' : place.type }]
    })
    return [era.id, [...lagoon, ...city]]
  }))
}

const earlyPlaceLists = { en: buildPlaceLists('en'), it: buildPlaceLists('it') }

/** @param {string | {id: string}} era @returns {Place[]} */
export function placesForEra(era, locale = 'en') {
  const id = typeof era === 'string' ? era : era.id
  return earlyEditionIds.includes(id) ? earlyPlaceLists[locale][id] : places
}

/** @param {string | {id: string}} era @returns {Place | undefined} */
export function placeForEra(era, placeId, locale = 'en', compareFrom = '') {
  const id = typeof era === 'string' ? era : era.id
  const active = placesForEra(id, locale).find((place) => place.id === placeId)
  if (active || id !== 'today' || !earlyEditionIds.includes(compareFrom)) return active
  return placesForEra(compareFrom, locale).find((place) => place.id === placeId)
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
