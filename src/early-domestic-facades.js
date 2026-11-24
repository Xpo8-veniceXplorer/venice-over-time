import data from '../data/early-domestic-facades.json' with { type: 'json' }

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {import('./period-materials.js').SourceId} SourceId */
/** @typedef {{ en: string, it: string }} Bilingual */
/** @typedef {'historic' | 'block'} Variant */
/** @typedef {[buildingId: string, parcels: string, variant: Variant, swatch: keyof typeof data.swatches]} Wall */
/** @typedef {{ edition: '1500' | 'c1729', area: string, title: Bilingual, context: Bilingual,
 *   map: SourceId, view: SourceId, walls: Wall[] }} Group */

export const earlyDomesticSources = data.sources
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

/** @param {string} edition @param {string} id @returns {{variant: Variant, appearance: Partial<Appearance>} | undefined} */
export function earlyDomesticFacade(edition, id) {
  const entry = records.get(/** @type {Group['edition']} */ (edition))?.get(id)
  if (!entry) return
  const { group, wall: [, parcels, variant, swatch] } = entry
  const { colour, wall, study } = data.swatches[swatch]
  const form = /** @type {Appearance['facade']['value']} */ (variant === 'block' ? 'residential-block'
    : edition === '1500' ? 'gothic-house' : 'early-modern-house')
  const pointControl = edition === 'c1729' ? ['domestic-1740-study'] : []
  const evidence = /** @type {SourceId[]} */ ([group.map, 'domestic-1808-sommarioni', ...pointControl, 'domestic-morse', group.view])
  const grade = /** @type {const} */ ('C')
  return {
    variant,
    appearance: {
      facade: {
        value: form, grade, sourceIds: evidence,
        note: {
          en: `${group.title.en}. ${group.context.en} The 1808 housing parcels ${parcels} support a domestic reading of the stock wall. The openings and storeys are illustrative, and the building’s elevation and date remain unverified.`,
          it: `${group.title.it}. ${group.context.it} Le particelle abitative ${parcels} del 1808 sostengono la lettura residenziale della sagoma di base. Aperture e piani sono indicativi. Restano da verificare il prospetto e la data del singolo edificio.`,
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
      roof: { value: 'clay-roof-tile', grade, sourceIds: ['dorigo-buildings', group.view], note: {
        en: 'Clay tiles are an inferred covering. The atlas retains the stock roof profile.',
        it: 'La copertura in coppi è ipotetica. L’atlante conserva il profilo del tetto di base.',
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
