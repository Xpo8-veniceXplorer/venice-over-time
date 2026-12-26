import { caDaMosto, mostoSources } from './ca-da-mosto.js'
import { hasPalette, paletteFor, roofTone, trimTone, wallTone } from './city-tones.js'
import { giudeccaRoofColour } from './giudecca-roof-colour.js'
import giudeccaEarlyFrontages from '../research/data/giudecca-early-frontages.json' with { type: 'json' }
import { earlyDomesticSources } from './early-domestic-facades.js'
import domesticSources from '../research/data/domestic-facade-sources.json' with { type: 'json' }
import { cannaregioAppearanceSources } from './cannaregio-c1863-facade.js'
import { ordinaryEarlyAppearance } from './early-appearance.js'
import { palmieriHouse, palmieriTowers } from './early-palmieri-evidence.js'
import { sanNicoloAppearanceFor, sanNicoloEras, sanNicoloId, sanNicoloSurvey } from './early-san-nicolo.js'
import { donatoBlocksId, donatoBrickColour, donatoId, donatoPacket } from './murano-donato.js'
import { arcadeRecord, timberHouse } from './grand-canal-arcades.js'
import data from '../research/data/period-appearance.json' with { type: 'json' }
import facadeTypes from '../research/data/facade-types.json' with { type: 'json' }
import { rialtoFacadeEditions, rialtoWallFinish, rialtoWallPaint } from './rialto-ordinary-finishes.js'

export const periodMaterials = data.materials
export const periodAppearanceSources = {
  ...data.sources, ...domesticSources, ...cannaregioAppearanceSources, ...earlyDomesticSources, ...mostoSources,
  ...giudeccaEarlyFrontages.sources, ...facadeTypes.sources,
  'san-nicolo-survey': sanNicoloSurvey,
  'murano-donato-ruskin': {
    ...donatoPacket.sources.ruskin,
    kind: 'survey',
    scope: { buildingId: donatoId, eraIds: ['c1160', 'c1200', 'c1346'], fields: ['wall', 'trim', 'colour'] },
  },
  'murano-donato-rahtgens': {
    ...donatoPacket.sources.rahtgens,
    kind: 'survey',
    note: {
      en: 'Describes the old brick, the traces of blind arches and windows found before and during the works of 1858–1873, and roof timbers of the fourteenth or fifteenth century.',
      it: 'Descrive i laterizi antichi, le tracce di arcate cieche e finestre viste prima e durante i lavori del 1858–1873 e le capriate del XIV o XV secolo.',
    },
    scope: { buildingId: donatoId, eraIds: ['c1160', 'c1200', 'c1346'], fields: ['wall', 'trim'] },
  },
}

/** @typedef {keyof typeof periodMaterials} MaterialId */
/** @typedef {keyof typeof periodAppearanceSources} SourceId */
/** @typedef {'none' | 'lagoon-house' | 'romanesque-house' | 'gothic-house' |
 * 'veneto-byzantine-arcade' | 'early-modern-house' | 'modern-house' | 'rialto-timber-bridge' | 'rialto-stone-bridge' |
 * 'fregnan-lot-1-panels' | 'sacca-fisola-housing' | 'nineteenth-century-domestic-frontage' |
 * 'historic-domestic-frontage' | 'residential-block' | 'residential-frontage' | 'recessed-campanile-face' | 'palladian-temple-front' |
 * import('./facade-types.js').FacadeType} Facade */
/** @template T @typedef {{value: T, grade: 'A' | 'B' | 'C' | 'D', sourceIds: SourceId[], illustrative?: boolean,
 * note?: {en: string, it: string}}} AppearanceField */
/** @typedef {{
 *   wall: AppearanceField<MaterialId>,
 *   trim: AppearanceField<MaterialId>,
 *   roof: AppearanceField<MaterialId>,
 *   colour: AppearanceField<string>,
 *   facade: AppearanceField<Facade>,
 *   foundation?: AppearanceField<MaterialId>,
 *   foundationColour?: AppearanceField<string>,
 *   floor?: AppearanceField<MaterialId>,
 *   upperWall?: AppearanceField<MaterialId>,
 *   surface?: AppearanceField<MaterialId>,
 *   tread?: AppearanceField<MaterialId>,
 *   treadColour?: AppearanceField<string>,
 *   trimColour?: AppearanceField<string>,
 *   roofColour?: AppearanceField<string>,
 * }} Appearance */
/** @typedef {{eraIds: string[]} & Partial<Appearance>} AppearanceOverride */

const overrides = /** @type {Record<string, AppearanceOverride[]>} */ (data.overrides)
/** @type {(keyof Appearance)[]} */
const fields = ['wall', 'trim', 'roof', 'colour', 'facade', 'foundation', 'foundationColour', 'floor', 'upperWall', 'surface', 'tread', 'treadColour']

const dorigoBuildings = /** @type {SourceId[]} */ (['dorigo-buildings'])
/** @type {Partial<Appearance>} */
const palaceArcadeAppearance = {
  wall: { value: 'altinella-brick', grade: 'C', sourceIds: dorigoBuildings },
  trim: { value: 'marble', grade: 'C', sourceIds: dorigoBuildings },
  roof: { value: 'unspecified', grade: 'D', sourceIds: dorigoBuildings, note: {
    en: 'The palace’s covering is unknown. The plain roof cap has an illustrative profile and colour.',
    it: 'La copertura del palazzo è ignota. Il volume del tetto ha profilo e tinta indicativi.',
  } },
  facade: { value: 'veneto-byzantine-arcade', grade: 'C', sourceIds: dorigoBuildings },
}
/** @type {Partial<Appearance>} */
const palmieriAppearance = {
  ...palaceArcadeAppearance,
  /** @type {Appearance['trim']} */
  trim: {
    ...palaceArcadeAppearance.trim,
    note: {
      en: 'Pale marble is a period analogy for the modeled arcade trim. Dorigo’s reconstruction supports the two tiers. The material and finish of individual arches and columns remain uncertain.',
      it: 'Il marmo chiaro è un’analogia d’epoca per le cornici delle arcate. La ricostruzione di Dorigo sostiene la lettura dei due ordini. Restano incerti il materiale e la finitura dei singoli archi e delle colonne.',
    },
  },
}
/** @type {Partial<Appearance>} */
const palmieriTowerAppearance = {
  wall: palaceArcadeAppearance.wall,
  roof: {
    ...palaceArcadeAppearance.roof,
    note: {
      en: 'The neutral tops close the schematic tower volumes. The medieval crowns and coverings are unknown.',
      it: 'Le sommità di tinta neutra chiudono i volumi schematici delle torri. Restano ignoti i coronamenti e le coperture medievali.',
    },
  },
}
const mostoNote = (en, it) => ({ en, it })
/** @type {Partial<Appearance>} */
const mostoAppearance = {
  wall: { value: 'altinella-brick', grade: 'C', sourceIds: dorigoBuildings, note: mostoNote(
    'Small medieval brick is a period analogy for the mid-thirteenth-century core. Brick sizes, exposed finish and colour at Ca’ da Mosto in c. 1346 are uncertain.',
    'Il piccolo mattone medievale è un’analogia d’epoca per il nucleo di metà Duecento. Misure dei mattoni, finitura a vista e tinta di Ca’ da Mosto intorno al 1346 restano incerte.',
  ) },
  trim: { value: 'marble', grade: 'C', sourceIds: ['mosto-malgarotto'], note: mostoNote(
    'Malgarotto records surviving marble facing. Pale marble is an approximation for the reconstructed canal-front arcades. The stone of each arch and capital and its c. 1346 finish are uncertain.',
    'Malgarotto registra rivestimenti marmorei conservati. Il marmo chiaro è indicativo per le arcate ricostruite sul canale. Restano incerti il materiale dei singoli archi e capitelli e la loro finitura intorno al 1346.',
  ) },
  roof: { value: 'unspecified', grade: 'D', sourceIds: dorigoBuildings, note: mostoNote(
    'The plain cap closes the modeled volume. The c. 1346 roof profile and covering are unknown.',
    'La sommità piana chiude il volume indicativo. Profilo e manto del tetto intorno al 1346 sono ignoti.',
  ) },
  facade: { value: 'veneto-byzantine-arcade', grade: 'C', sourceIds: dorigoBuildings },
}

/** @type {Partial<Appearance>} */
const timberArcadeAppearance = {
  wall: { value: 'timber', grade: 'C', sourceIds: dorigoBuildings },
  roof: { value: 'shingle', grade: 'C', sourceIds: dorigoBuildings, note: {
    en: 'Documented as a period type. The covering and gable on this example are illustrative.',
    it: 'Attestata come tipologia dell’epoca. Copertura e falde di questo esempio sono indicative.',
  } },
}

// The walls behind the apse are drawn without openings. Rahtgens records early ones, but not a complete first arrangement.
/** @type {Partial<Appearance>} */
const donatoApseAppearance = {
  wall: { value: 'masonry', grade: 'B', sourceIds: ['murano-donato-ruskin', 'murano-donato-rahtgens'], note: {
    en: 'Ruskin records yellow structural brick and red decorative brick on the apse. Rahtgens found the same material in the few old, accessible surfaces of the rest of the church. The nave, aisle, choir and transept walls are drawn as plain masses in the same brick (C). Early blind arches and windows did survive on the transept, with traces of blind arcading on the aisles and north clerestory, but the full arrangement is not known, so the model draws no doors or windows there.',
    it: 'Ruskin documenta laterizi gialli strutturali e laterizi rossi decorativi nell’abside. Rahtgens trovò lo stesso materiale nelle poche superfici antiche e accessibili del resto della chiesa. I muri di navata, navatelle, coro e transetto sono resi come masse lisce dello stesso laterizio (C). Sul transetto si conservavano arcate cieche e finestre antiche, con tracce di arcate cieche sulle navatelle e sul cleristorio nord, ma la disposizione completa non è nota, perciò il modello non vi disegna porte né finestre.',
  } },
  trim: { value: 'marble', grade: 'B', sourceIds: ['murano-donato-ruskin', 'murano-donato-rahtgens'], note: {
    en: 'The apse has marble shafts and inlay. The model simplifies their colours and carving. It leaves out the small marble shafts that Rahtgens describes on the south front of the transept.',
    it: 'L’abside presenta fusti e intarsi in marmo. Il modello ne semplifica tinte e intagli. Omette le colonnine marmoree che Rahtgens descrive sulla fronte sud del transetto.',
  } },
  colour: { value: donatoBrickColour, grade: 'C', sourceIds: ['murano-donato-ruskin', 'murano-donato-rahtgens'], note: {
    en: 'The ochre, red and pale tones are approximate display colours. Rahtgens describes the old brick as mostly yellow and light red, with some red-brown, grey and greenish pieces.',
    it: 'I toni ocra, rossi e chiari sono tinte indicative. Rahtgens descrive i laterizi antichi come in prevalenza gialli e rosso chiaro, con alcuni pezzi bruno-rossi, grigi e verdastri.',
  } },
  roof: { value: 'clay-roof-tile', grade: 'C', sourceIds: ['murano-donato-rahtgens', 'dorigo-buildings', 'torcello-cathedral-iccd'], note: {
    en: 'No source read names the covering. The rent paid in curved clay tiles in 1197 that Dorigo reads establishes local supply by that year, and the heritage catalogue records such tiles on the surviving cathedral at Torcello. The apse cone, the gables of nave, choir and transept and the aisle lean-tos are therefore drawn in them, as on Torcello and San Nicolò at c. 1200, in the tile tone of the later editions of the church. The forms follow the surveys Rahtgens prints. He dates the roof timbers to the fourteenth or fifteenth century, so the pitch at c. 1200 is inferred.',
    it: 'Nessuna fonte letta nomina il manto. Il canone in coppi del 1197 letto da Dorigo attesta la disponibilità locale entro quell’anno, e il catalogo dei beni culturali registra coppi sulla cattedrale conservata di Torcello. Il cono dell’abside, i tetti a due falde di navata, coro e transetto e gli spioventi delle navatelle sono perciò resi in coppi, come a Torcello e a San Nicolò intorno al 1200, nella tinta delle edizioni successive della chiesa. Le forme seguono i rilievi pubblicati da Rahtgens. Egli data le capriate al XIV o XV secolo, perciò la pendenza intorno al 1200 è dedotta.',
  } },
  facade: { value: 'none', grade: 'C', sourceIds: ['murano-donato-ruskin', 'murano-donato-rahtgens'], note: {
    en: 'The model draws the apse arcades that Ruskin measured and leaves the other walls plain. Rahtgens records early blind arches and windows on the transept, a zigzag frieze on its south front, double blind arches on the north clerestory and pilaster strips on the aisles. The middle of the west front keeps a two-light window, now walled up, and a door with Byzantine mouldings. He could not establish the first arrangement of the south clerestory, or whether the upper middle bay of the south transept front held a window.',
    it: 'Il modello disegna le arcate dell’abside misurate da Ruskin e lascia lisci gli altri muri. Rahtgens documenta arcate cieche e finestre antiche sul transetto, un fregio a zigzag sulla sua fronte sud, doppie arcate cieche sul cleristorio nord e lesene sulle navatelle. La parte centrale della facciata ovest conserva una bifora, ora murata, e una porta con modanature bizantine. Egli non poté stabilire la disposizione originaria del cleristorio sud, né se la campata centrale superiore della fronte sud del transetto avesse una finestra.',
  } },
}

// c. 1160 draws the church of c. 1200, carried back to the building of 1141: flanged tiles by analogy, and no grade D
// on a detailed site after 900.
/** @type {Partial<Appearance>} */
const donatoApse1160 = {
  ...donatoApseAppearance,
  trim: { ...donatoApseAppearance.trim, grade: /** @type {const} */ ('C'), note: {
    en: 'The marble shafts and inlay of the standing apse are carried back to the church of 1141. The model simplifies their colours and carving. It leaves out the small marble shafts that Rahtgens describes on the south front of the transept.',
    it: 'I fusti e gli intarsi marmorei dell’abside conservata sono riportati alla chiesa del 1141. Il modello ne semplifica tinte e intagli. Omette le colonnine marmoree che Rahtgens descrive sulla fronte sud del transetto.',
  } },
  roof: { value: 'roman-flanged-roof-tile', grade: 'C',
    sourceIds: ['murano-donato-rahtgens', 'dorigo-buildings', 'altinum-late-church', 'altinum-survey-flanged-tiles'], note: {
      en: 'No source read names the covering. A rent payable in curved tiles documents supply by 1197. For this earlier date the apse cone, the gables of nave, choir and transept and the aisle lean-tos are drawn in reused Roman flanged tiles, as at Torcello and San Nicolò at c. 1160. The forms follow the surveys Rahtgens prints. He dates the roof timbers to the fourteenth or fifteenth century, so the pitch of 1141 is inferred.',
      it: 'Nessuna fonte letta nomina il manto. Un canone in coppi ne documenta la disponibilità entro il 1197. Per questa data anteriore il cono dell’abside, i tetti a due falde di navata, coro e transetto e gli spioventi delle navatelle sono resi con tegole romane ad alette di reimpiego, come a Torcello e a San Nicolò intorno al 1160. Le forme seguono i rilievi pubblicati da Rahtgens. Egli data le capriate al XIV o XV secolo, perciò la pendenza del 1141 è dedotta.',
    } },
}

// c. 1346 draws the church of c. 1200 (early-donato.js), with the same evidence carried to its date.
const donatoArchiveLimit = {
  en: ' The church archive holds no building records before the sixteenth century, so any change by 1346 is unknown.',
  it: ' L’archivio della chiesa non conserva notizie di lavori anteriori al XVI secolo, perciò eventuali modifiche entro il 1346 restano ignote.',
}
/** @param {AppearanceField<unknown> | undefined} field */
const until1346 = field => ({ en: field?.note?.en + donatoArchiveLimit.en, it: field?.note?.it + donatoArchiveLimit.it })
/** @type {Partial<Appearance>} */
const donatoApse1346 = {
  ...donatoApseAppearance,
  wall: { ...donatoApseAppearance.wall, note: until1346(donatoApseAppearance.wall) },
  roof: { ...donatoApseAppearance.roof, note: {
    en: 'No source read names the covering. The rent paid in curved clay tiles in 1197 that Dorigo reads establishes local supply by that year, and the heritage catalogue records such tiles on the surviving cathedral at Torcello. The apse cone, the gables of nave, choir and transept and the aisle lean-tos are therefore drawn in them, as on Torcello and San Nicolò at c. 1346, in the tile tone of the later editions of the church. The forms follow the surveys Rahtgens prints. He dates the roof timbers to the fourteenth or fifteenth century, so they may be later than 1346 and the pitch is inferred.',
    it: 'Nessuna fonte letta nomina il manto. Il canone in coppi del 1197 letto da Dorigo attesta la disponibilità locale entro quell’anno, e il catalogo dei beni culturali registra coppi sulla cattedrale conservata di Torcello. Il cono dell’abside, i tetti a due falde di navata, coro e transetto e gli spioventi delle navatelle sono perciò resi in coppi, come a Torcello e a San Nicolò intorno al 1346, nella tinta delle edizioni successive della chiesa. Le forme seguono i rilievi pubblicati da Rahtgens. Egli data le capriate al XIV o XV secolo, perciò possono essere posteriori al 1346 e la pendenza è dedotta.',
  } },
  facade: { ...donatoApseAppearance.facade, note: until1346(donatoApseAppearance.facade) },
}

/** @type {Partial<Appearance>} */
const donatoBlocksDetails = {
  trim: { value: 'unspecified', grade: 'D', sourceIds: ['medieval-murano-appearance'] },
  facade: { value: 'none', grade: 'D', sourceIds: ['medieval-murano-appearance'], note: {
    en: 'The blank faces represent volumes with unknown doors and windows.',
    it: 'Le facce lisce rappresentano volumi di cui restano ignote porte e finestre.',
  } },
}

/** @param {string} eraId @param {string} [buildingId] */
function overrideFor(eraId, buildingId) {
  if (buildingId === sanNicoloId && sanNicoloEras.includes(eraId)) return sanNicoloAppearanceFor(eraId)
  if (eraId === 'c1346' && buildingId === caDaMosto) return mostoAppearance
  if (eraId === 'c1346' && buildingId === palmieriHouse) return palmieriAppearance
  if (eraId === 'c1346' && buildingId === palmieriTowers) return palmieriTowerAppearance
  if (eraId === 'c1200' && arcadeRecord(buildingId, eraId))
    return buildingId === timberHouse ? timberArcadeAppearance : palaceArcadeAppearance
  if (eraId === 'c1200' && buildingId === donatoId) return donatoApseAppearance
  if (eraId === 'c1160' && buildingId === donatoId) return donatoApse1160
  if (eraId === 'c1346' && buildingId === donatoId) return donatoApse1346
  const observed = buildingId && Object.hasOwn(overrides, buildingId)
    ? overrides[buildingId].find(record => record.eraIds.includes(eraId))
    : undefined
  if (eraId === 'c1200' && buildingId === donatoBlocksId) return { ...observed, ...donatoBlocksDetails }
  return observed ?? ordinaryEarlyAppearance(eraId, buildingId)
}

/**
 * Fields assigned to a specific feature, including inferred wall colour when the
 * source records a wall material. Readers can omit the ordinary house defaults.
 *
 * @param {string} eraId
 * @param {string} buildingId
 * @returns {(keyof Appearance)[]}
 */
export function appearanceFieldsFor(eraId, buildingId) {
  const record = overrideFor(eraId, buildingId)
  return fields.filter(field => record?.[field] || (field === 'colour' && record?.wall))
}

/**
 * Ordinary house types are inferred for an edition. An exact feature and edition
 * can replace individual fields. A wall material observation leaves the wall colour
 * at grade C unless there is separate colour evidence.
 *
 * @param {string} eraId
 * @param {string} [buildingId]
 * @param {Record<string, unknown>} [properties] Original wall attributes, when available.
 * @returns {Appearance}
 */
export function appearanceFor(eraId, buildingId, properties) {
  if (!Object.hasOwn(data.editions, eraId)) throw new RangeError('Unknown appearance edition: ' + eraId)

  const type = data.profiles[data.editions[eraId]]
  const observed = overrideFor(eraId, buildingId)
  const finish = observed ? undefined : rialtoWallFinish(eraId, buildingId, properties)
  // From 1500 each edition has a sampled palette. Without the wall's own attributes the
  // edition default is the tone for an empty ID.
  const palette = hasPalette(eraId)
  const toneId = properties ? buildingId : undefined
  const wallTint = palette && !observed?.wall && !finish ? wallTone(eraId, toneId) : undefined
  const wall = observed?.wall ?? finish?.wall ?? {
    value: /** @type {MaterialId} */ (wallTint?.material ?? type.wall), grade: 'C', sourceIds: [type.wallSource],
  }
  const paletteSources = (/** @type {'wall' | 'trim' | 'roof'} */ part) =>
    /** @type {SourceId[]} */ (['period-palette-samples', ...paletteFor(eraId, part).sourceIds])

  return {
    wall,
    trim: observed?.trim ?? {
      value: /** @type {MaterialId} */ (palette ? trimTone(eraId, toneId).material : type.trim), grade: 'C', sourceIds: [type.trimSource],
    },
    roof: observed?.roof ?? (palette ? {
      value: /** @type {MaterialId} */ (roofTone(eraId).material), grade: 'C',
      sourceIds: [type.roofSource, ...paletteSources('roof')], note: paletteNote(eraId, 'roof'),
    } : { value: type.roof, grade: 'C', sourceIds: [type.roofSource] }),
    colour: observed?.colour ?? finish?.colour ?? (wallTint ? {
      value: wallTint.colour, grade: 'C', sourceIds: paletteSources('wall'), note: paletteNote(eraId, 'wall'),
    } : { value: periodMaterials[wall.value].baseColor, grade: 'C', sourceIds: [type.colourSource] }),
    facade: observed?.facade ?? { value: type.facade, grade: 'C', sourceIds: [type.facadeSource] },
    ...(observed?.foundation && { foundation: observed.foundation }),
    ...(observed?.foundationColour && { foundationColour: observed.foundationColour }),
    ...(observed?.floor && { floor: observed.floor }),
    ...(observed?.upperWall && { upperWall: observed.upperWall }),
    ...(observed?.surface && { surface: observed.surface }),
    ...(observed?.tread && { tread: observed.tread }),
    ...(observed?.treadColour && { treadColour: observed.treadColour }),
    // The palette tones the façades and roofs draw for this building, when its attributes are known.
    ...(palette && properties && !observed?.trim && { trimColour: {
      value: trimTone(eraId, buildingId).colour, grade: 'C', sourceIds: paletteSources('trim'),
    } }),
    ...(palette && typeof properties?.tone === 'number' && !observed?.roof && !giudeccaRoofColour(eraId, buildingId) && { roofColour: {
      value: roofTone(eraId, properties.tone).colour, grade: 'C', sourceIds: paletteSources('roof'), note: paletteNote(eraId, 'roof'),
    } }),
  }
}

/** @param {string} eraId @param {'wall' | 'roof'} part @returns {{en: string, it: string}} */
function paletteNote(eraId, part) {
  const { basis } = paletteFor(eraId, part)
  const monochrome = ['1846', 'c1863', 'c1886'].includes(eraId)
  const pick = part === 'roof'
    ? { en: 'The roof’s tone bin selects its tone from this palette.', it: 'La classe di tono del tetto ne seleziona la tinta da questa tavolozza.' }
    : { en: 'The building ID selects this tone.', it: 'L’identificativo dell’edificio seleziona questa tinta.' }
  const source = {
    sampled: {
      en: 'The edition palette comes from lit surfaces in dated paintings or colour photographs.',
      it: 'La tavolozza dell’edizione deriva da superfici in luce in dipinti o fotografie a colori datati.',
    },
    orthophoto: {
      en: 'The edition palette comes from roofs sampled in the dated colour orthophoto.',
      it: 'La tavolozza dell’edizione deriva dai tetti campionati nell’ortofoto a colori datata.',
    },
    carried: part === 'roof' ? {
      en: 'Dated views show roofs at an angle, mostly in shade, under darkened varnish or through haze, so they do not measure roof colour. The roofs take the palette of the earliest colour orthophoto, flown in July 1998.',
      it: 'Le vedute datate mostrano i tetti di scorcio, per lo più in ombra, sotto vernici scurite o nella foschia, perciò non ne misurano il colore. I tetti prendono la tavolozza della prima ortofoto a colori, ripresa nel luglio 1998.',
    } : {
      en: `No colour source of this date has been sampled.${monochrome ? ' Black-and-white photographs show form, not colour.' : ''} The palette joins the nearest sampled editions, weighted by year.`,
      it: `Nessuna fonte a colori di questa data è stata campionata.${monochrome ? ' Le fotografie in bianco e nero mostrano la forma, non il colore.' : ''} La tavolozza unisce le edizioni campionate più vicine, pesate per anno.`,
    },
  }[basis]
  return {
    en: `${source.en} ${pick.en} This building’s own colour remains unverified.`,
    it: `${source.it} ${pick.it} Il colore proprio di questo edificio resta da verificare.`,
  }
}

/** @param {string} eraId @param {string} fallback */
export function ordinaryWallColour(eraId, fallback) {
  if (!Object.hasOwn(rialtoFacadeEditions, eraId)) return fallback
  const exactIds = Object.keys(overrides).filter(id => overrideFor(eraId, id))
  return rialtoWallPaint(eraId, fallback, exactIds)
}
