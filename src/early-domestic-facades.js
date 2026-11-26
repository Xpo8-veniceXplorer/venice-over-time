import data from '../data/early-domestic-facades.json' with { type: 'json' }
import { santaCroceFrontageSources } from './santa-croce-c1729-frontage.js'
import { sanLucaFrontage, sanLucaSources } from './san-luca-frontage.js'

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {import('./period-materials.js').SourceId} SourceId */
/** @typedef {{ en: string, it: string }} Bilingual */
/** @typedef {'historic' | 'block'} Variant */
/** @typedef {'pointed-window-pairs' | 'stone-window-sills'} OpeningDetail */
/** @typedef {[buildingId: string, parcels: string, variant: Variant, swatch: keyof typeof data.swatches]} Wall */
// Exterior edge endpoints in the canonical z16 tile grid (extent 4096), ordered by x then y.
/** @typedef {[ax: number, ay: number, bx: number, by: number]} GridEdge */
/** @typedef {[[number, number], [number, number]]} FrontageEdge */
/** @typedef {{ buildingId: string, edge: FrontageEdge, source: SourceId, note: Bilingual, sillsAndShutters?: true }} Frontage */
/** @typedef {{ buildingId: string, edge: GridEdge } & ({ parcel: string } | { comparison: SourceId })} WindowPair */
/** @typedef {{ edition: '1500' | 'c1729', area: string, title: Bilingual, context: Bilingual,
 *   map: SourceId, view: SourceId, walls: Wall[], windowPair?: WindowPair, frontage?: Frontage }} Group */

/** @type {Record<string, {edition: Group['edition'], opening: OpeningDetail, source: SourceId, facade: Bilingual, trim: Bilingual}>} */
const sanPoloOpenings = {
  'osm-20223010-43d4ed3fa41ff253': {
    edition: '1500',
    opening: 'pointed-window-pairs',
    source: 'domestic-mansueti',
    facade: {
      en: 'Paired pointed windows on the principal row follow Mansueti’s c. 1496 Campo San Lio painting as a comparison. The window count, placement and storeys are illustrative. The individual elevations and construction dates remain unverified.',
      it: 'Le coppie di finestre a sesto acuto del piano principale riprendono per confronto la veduta di Campo San Lio dipinta da Mansueti nel 1496 circa. Il numero e la posizione delle finestre e i piani sono indicativi. Restano da verificare i singoli prospetti e le date di costruzione.',
    },
    trim: {
      en: 'The pale surrounds take their form from Mansueti’s fronts. Istrian stone is a material analogy for this group.',
      it: 'Le cornici chiare riprendono la forma di quelle dipinte da Mansueti. Per questo gruppo la pietra d’Istria è ipotizzata per analogia.',
    },
  },
  'osm-66393180-ac9f027d075e5f18': {
    edition: 'c1729',
    opening: 'stone-window-sills',
    source: 'domestic-canaletto',
    facade: {
      en: 'Single rectangular windows with pale sills follow Canaletto’s c. 1729–30 Grand Canal view as a comparison. The lane elevation, opening positions and building date remain unknown.',
      it: 'Le finestre rettangolari singole con davanzali chiari riprendono per confronto la veduta del Canal Grande dipinta da Canaletto nel 1729–30 circa. Restano ignoti il prospetto sulla calle, la posizione delle aperture e la data di costruzione.',
    },
    trim: {
      en: 'Pale horizontal sills and fine surrounds use Istrian stone by analogy. The original stone and sill dimensions remain unknown.',
      it: 'Per i davanzali chiari e le cornici sottili si ipotizza la pietra d’Istria per analogia. Restano ignoti la pietra originale e le dimensioni dei davanzali.',
    },
  },
}

export const earlyDomesticSources = { ...data.sources, ...santaCroceFrontageSources, ...sanLucaSources }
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

/** @typedef {{edge: number[], pointed: boolean}} LaneFrontage */

/**
 * @param {string} edition
 * @param {string} id
 * @param {boolean} [includeLane]
 * @param {boolean} [selectedFrontage]
 * @returns {{variant: Variant, appearance: Partial<Appearance>, pairedWindows?: GridEdge, frontageEdge?: FrontageEdge, sillsAndShutters?: true, laneFrontage?: LaneFrontage, openingDetail?: OpeningDetail} | undefined}
 */
export function earlyDomesticFacade(edition, id, includeLane = true, selectedFrontage = false) {
  const entry = records.get(/** @type {Group['edition']} */ (edition))?.get(id)
  if (!entry) return
  const { group, wall: [, parcels, variant, swatch] } = entry
  const sanPolo = sanPoloOpenings[id]?.edition === edition ? sanPoloOpenings[id] : undefined
  const { colour, wall, study } = data.swatches[swatch]
  const lane = includeLane && id === sanLucaFrontage.wallId ? sanLucaFrontage.editions[group.edition] : undefined
  const form = /** @type {Appearance['facade']['value']} */ (variant === 'block' && !lane ? 'residential-block'
    : edition === '1500' ? 'gothic-house' : 'early-modern-house')
  const pointControl = edition === 'c1729' ? ['domestic-1740-study'] : []
  const evidence = /** @type {SourceId[]} */ ([group.map, 'domestic-1808-sommarioni', ...pointControl, 'domestic-morse', group.view])
  if (lane) evidence.push('san-luca-calle-dei-fabbri')
  const frontage = group.frontage?.buildingId === id ? group.frontage : undefined
  const detail = selectedFrontage ? frontage : undefined
  const sillComparison = detail?.sillsAndShutters ? detail.source : undefined
  if (detail) evidence.push(detail.source)
  if (sanPolo && !evidence.includes(sanPolo.source)) evidence.push(sanPolo.source)
  const windowPair = group.windowPair?.buildingId === id ? group.windowPair : undefined
  const parcel = windowPair && 'parcel' in windowPair ? windowPair.parcel : undefined
  const comparison = windowPair && 'comparison' in windowPair ? windowPair.comparison : undefined
  if (comparison) evidence.push(comparison)
  const openings = parcel ? {
    en: `The west-facing atlas edge runs beside the 1808 canal frontage of parcel ${parcel}. The paired pointed upper windows use Mansueti’s Campo San Lio painting as a comparison. The window dimensions and spacing, doorway position, storey count and date of this individual elevation remain unverified.`,
    it: `Il lato occidentale della sagoma dell’atlante corre accanto al fronte sul rio della particella ${parcel} del 1808. La coppia di finestre a sesto acuto al piano superiore si ispira al dipinto di Mansueti ambientato in Campo San Lio. Restano da verificare le misure e la distanza tra le finestre, la posizione dell’ingresso, il numero di piani e la data del singolo prospetto.`,
  } : detail?.note ?? {
    en: 'The openings and storeys are illustrative, and the building’s elevation and date remain unverified.',
    it: 'Aperture e piani sono indicativi. Restano da verificare il prospetto e la data del singolo edificio.',
  }
  const roofLimits = parcel ? {
    en: ' Carpaccio’s Rialto painting shows flared chimneys and a raised terrace. The presence, form and position of any chimney or altana on this roof remain unknown.',
    it: ' La veduta di Rialto dipinta da Carpaccio mostra comignoli svasati e una terrazza rialzata. Restano ignote la presenza, la forma e la posizione di eventuali comignoli o altane su questo tetto.',
  } : { en: '', it: '' }
  const grade = /** @type {const} */ ('C')
  const limit = sanPolo?.facade ?? (lane ? {
    en: `${lane.note.en} The positions, storeys and pale stonework are inferred by analogy. The elevation and date of this individual house remain unverified.`,
    it: `${lane.note.it} La disposizione, i piani e le finiture in pietra chiara sono ipotizzati per analogia. Restano da verificare il prospetto e la data del singolo edificio.`,
  } : openings)
  return {
    variant,
    ...(windowPair && { pairedWindows: windowPair.edge }),
    ...(lane && { laneFrontage: { edge: sanLucaFrontage.edge, pointed: lane.pointed } }),
    ...(frontage && { frontageEdge: frontage.edge, sillsAndShutters: frontage.sillsAndShutters }),
    openingDetail: sanPolo?.opening,
    appearance: {
      facade: {
        value: form, grade, sourceIds: evidence,
        note: {
          en: `${group.title.en}. ${group.context.en} The 1808 housing parcels ${parcels} support a domestic reading of the stock wall. ${limit.en}`,
          it: `${group.title.it}. ${group.context.it} Le particelle abitative ${parcels} del 1808 sostengono la lettura residenziale della sagoma di base. ${limit.it}`,
        },
      },
      wall: { value: /** @type {Appearance['wall']['value']} */ (wall), grade, sourceIds: [study], note: {
        en: 'A plausible wall finish for the house type. The historic coating and masonry of this wall remain unverified.',
        it: 'Finitura plausibile per questa tipologia abitativa. Il rivestimento storico e la muratura di questo edificio restano da verificare.',
      } },
      colour: { value: colour, grade, sourceIds: [sillComparison ?? group.view, study], note: {
        en: 'Illustrative colour drawn from the range of the comparative painting and finish study. The original pigment remains unknown.',
        it: 'Tinta indicativa dedotta dalla gamma del dipinto di confronto e dallo studio delle finiture. Il pigmento originale resta ignoto.',
      } },
      ...(!comparison && { roof: { value: /** @type {const} */ ('clay-roof-tile'), grade, sourceIds: parcel
        ? ['dorigo-buildings', group.view, 'rialto-carpaccio-frontages'] : ['dorigo-buildings', group.view], note: {
        en: `Clay tiles are an inferred covering. The atlas retains the stock roof profile.${roofLimits.en}`,
        it: `La copertura in coppi è ipotetica. L’atlante conserva il profilo del tetto di base.${roofLimits.it}`,
      } } }),
      ...((variant === 'historic' || lane || sanPolo) && { trim: {
        value: /** @type {const} */ ('istrian-stone'), grade,
        sourceIds: sillComparison ? ['lazzarini-istrian-stone', sillComparison]
          : sanPolo ? ['lazzarini-istrian-stone', sanPolo.source] : ['lazzarini-istrian-stone'],
        note: sillComparison ? {
          en: 'The painted sills are pale. The model suggests Istrian stone by analogy with Venetian building practice. The sill material and dimensions at Corte Contarina remain unknown.',
          it: 'I davanzali dipinti sono chiari. Il modello ipotizza la pietra d’Istria per analogia con la pratica edilizia veneziana. Restano ignoti il materiale e le misure dei davanzali di Corte Contarina.',
        } : sanPolo?.trim ?? (lane ? {
          en: 'Pale stone frames the windows and doorway and forms the low threshold. Istrian stone is inferred from regional building practice.',
          it: 'La pietra chiara incornicia finestre e porta e forma la bassa soglia. L’uso della pietra d’Istria è ipotizzato dalla pratica edilizia locale.',
        } : {
          en: 'Pale window surrounds are an inferred treatment for the ordinary house type.',
          it: 'Le cornici chiare delle finestre sono ipotizzate per la tipologia abitativa ordinaria.',
        }),
      } }),
    },
  }
}

/** @param {string} edition @param {string} id */
export function earlyDomesticColour(edition, id) {
  const entry = records.get(/** @type {Group['edition']} */ (edition))?.get(id)
  return entry && data.swatches[entry.wall[3]].colour
}
