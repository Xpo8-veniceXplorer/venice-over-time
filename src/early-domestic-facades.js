import data from '../data/early-domestic-facades.json' with { type: 'json' }
import { santaCroceFrontageSources } from './santa-croce-c1729-frontage.js'

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {import('./period-materials.js').SourceId} SourceId */
/** @typedef {{ en: string, it: string }} Bilingual */
/** @typedef {'historic' | 'block'} Variant */
/** @typedef {[buildingId: string, parcels: string, variant: Variant, swatch: keyof typeof data.swatches]} Wall */
// Exterior edge endpoints in the canonical z16 tile grid, ordered by x then y.
/** @typedef {[ax: number, ay: number, bx: number, by: number]} GridEdge */
/** @typedef {{ edition: '1500' | 'c1729', area: string, title: Bilingual, context: Bilingual,
 *   map: SourceId, view: SourceId, walls: Wall[], windowPair?: { buildingId: string, parcel: string, edge: GridEdge } }} Group */

export const earlyDomesticSources = { ...data.sources, ...santaCroceFrontageSources }
export const earlyDomesticGroups = /** @type {Group[]} */ (/** @type {unknown} */ (data.groups))

const records = new Map(earlyDomesticGroups.map(({ edition }) => [edition, new Map()]))
for (const group of earlyDomesticGroups) {
  const walls = records.get(group.edition)
  for (const wall of group.walls) walls.set(wall[0], { group, wall })
}

/** @param {string} edition */
export function earlyDomesticIds(edition) {
  return [...(records.get(/** @type {Group['edition']} */ (edition))?.keys() ?? [])]
}

/** @param {string} edition @param {string} id @returns {{variant: Variant, appearance: Partial<Appearance>, pairedWindows?: GridEdge} | undefined} */
export function earlyDomesticFacade(edition, id) {
  const entry = records.get(/** @type {Group['edition']} */ (edition))?.get(id)
  if (!entry) return
  const { group, wall: [, parcels, variant, swatch] } = entry
  const { colour, wall, study } = data.swatches[swatch]
  const form = /** @type {Appearance['facade']['value']} */ (variant === 'block' ? 'residential-block'
    : edition === '1500' ? 'gothic-house' : 'early-modern-house')
  const pointControl = edition === 'c1729' ? ['domestic-1740-study'] : []
  const evidence = /** @type {SourceId[]} */ ([group.map, 'domestic-1808-sommarioni', ...pointControl, 'domestic-morse', group.view])
  const windowPair = group.windowPair?.buildingId === id ? group.windowPair : undefined
  const openings = windowPair ? {
    en: `The west-facing atlas edge runs beside the 1808 canal frontage of parcel ${windowPair.parcel}. The paired pointed upper windows use Mansueti’s Campo San Lio painting as a comparison. The window dimensions and spacing, doorway position, storey count and date of this individual elevation remain unverified.`,
    it: `Il lato occidentale della sagoma dell’atlante corre accanto al fronte sul rio della particella ${windowPair.parcel} del 1808. La coppia di finestre a sesto acuto al piano superiore si ispira al dipinto di Mansueti ambientato in Campo San Lio. Restano da verificare le misure e la distanza tra le finestre, la posizione dell’ingresso, il numero di piani e la data del singolo prospetto.`,
  } : {
    en: 'The openings and storeys are illustrative, and the building’s elevation and date remain unverified.',
    it: 'Aperture e piani sono indicativi. Restano da verificare il prospetto e la data del singolo edificio.',
  }
  const roofLimits = windowPair ? {
    en: ' Carpaccio’s Rialto painting shows flared chimneys and a raised terrace. The presence, form and position of any chimney or altana on this roof remain unknown.',
    it: ' La veduta di Rialto dipinta da Carpaccio mostra comignoli svasati e una terrazza rialzata. Restano ignote la presenza, la forma e la posizione di eventuali comignoli o altane su questo tetto.',
  } : { en: '', it: '' }
  const grade = /** @type {const} */ ('C')
  return {
    variant,
    ...(windowPair && { pairedWindows: windowPair.edge }),
    appearance: {
      facade: {
        value: form, grade, sourceIds: evidence,
        note: {
          en: `${group.title.en}. ${group.context.en} The 1808 housing parcels ${parcels} support a domestic reading of the stock wall. ${openings.en}`,
          it: `${group.title.it}. ${group.context.it} Le particelle abitative ${parcels} del 1808 sostengono la lettura residenziale della sagoma di base. ${openings.it}`,
        },
      },
      wall: { value: /** @type {Appearance['wall']['value']} */ (wall), grade, sourceIds: [study], note: {
        en: 'A plausible wall finish for the house type. The historic coating and masonry of this wall remain unverified.',
        it: 'Finitura plausibile per questa tipologia abitativa. Il rivestimento storico e la muratura di questo edificio restano da verificare.',
      } },
      colour: { value: colour, grade, sourceIds: [group.view, study], note: {
        en: 'Illustrative colour drawn from the range of the comparative painting and finish study. The original pigment remains unknown.',
        it: 'Tinta indicativa dedotta dalla gamma del dipinto di confronto e dallo studio delle finiture. Il pigmento originale resta ignoto.',
      } },
      roof: { value: 'clay-roof-tile', grade, sourceIds: windowPair
        ? ['dorigo-buildings', group.view, 'rialto-carpaccio-frontages'] : ['dorigo-buildings', group.view], note: {
        en: `Clay tiles are an inferred covering. The atlas retains the stock roof profile.${roofLimits.en}`,
        it: `La copertura in coppi è ipotetica. L’atlante conserva il profilo del tetto di base.${roofLimits.it}`,
      } },
      ...(variant === 'historic' && { trim: {
        value: /** @type {const} */ ('istrian-stone'), grade, sourceIds: ['lazzarini-istrian-stone'], note: {
          en: 'Pale window surrounds are an inferred treatment for the ordinary house type.',
          it: 'Le cornici chiare delle finestre sono ipotizzate per la tipologia abitativa ordinaria.',
        },
      } }),
    },
  }
}

/** @param {string} edition @param {string} id */
export function earlyDomesticColour(edition, id) {
  const entry = records.get(/** @type {Group['edition']} */ (edition))?.get(id)
  return entry && data.swatches[entry.wall[3]].colour
}
