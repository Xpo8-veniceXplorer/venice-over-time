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

// c. 1160 keeps this note on the apse's walls.
const donatoApseWall = /** @type {Appearance['wall']} */ ({ value: 'masonry', grade: 'B', sourceIds: ['murano-donato-ruskin'], note: {
  en: 'Ruskin records yellow structural brick and red decorative brick on the apse. The modeled nave walls are schematic.',
  it: 'Ruskin documenta laterizi gialli strutturali e laterizi rossi decorativi nell’abside. I muri della navata nel modello sono schematici.',
} })

/** @type {Partial<Appearance>} */
const donatoApseAppearance = {
  wall: { ...donatoApseWall, note: {
    en: 'Ruskin records yellow structural brick and red decorative brick on the apse. The nave and aisle walls behind it are plain masses in the same brick, inferred from the apse, since no record gives their doors and windows in 1141 or by 1200 (C).',
    it: 'Ruskin documenta laterizi gialli strutturali e laterizi rossi decorativi nell’abside. I muri della navata e delle navatelle alle sue spalle sono masse lisce dello stesso laterizio, dedotto dall’abside, perché nessuna fonte ne dà porte e finestre nel 1141 o entro il 1200 (C).',
  } },
  trim: { value: 'marble', grade: 'B', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'The apse has marble shafts and inlay. The model simplifies their colours and carving.',
    it: 'L’abside presenta fusti e intarsi in marmo. Il modello ne semplifica tinte e intagli.',
  } },
  colour: { value: donatoBrickColour, grade: 'C', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'The ochre, red and pale tones are approximate display colours for the apse.',
    it: 'I toni ocra, rossi e chiari sono tinte indicative per rappresentare l’abside.',
  } },
  roof: { value: 'clay-roof-tile', grade: 'C', sourceIds: ['murano-donato-ruskin', 'dorigo-buildings', 'torcello-cathedral-iccd'], note: {
    en: 'No source read names the covering. The rent paid in curved clay tiles in 1197 that Dorigo reads shows local supply from that year, and the surviving medieval churches of the lagoon carry such tiles, as the heritage catalogue records at Torcello, so the apse cone, the nave gable and the aisle lean-tos are taken as tiled in them, as on Torcello and San Nicolò at c. 1200. They are drawn in the tile tone of the later editions of the church.',
    it: 'Nessuna fonte letta nomina il manto. Il canone in coppi del 1197 letto da Dorigo documenta la disponibilità locale da quell’anno, e le chiese medievali superstiti della laguna portano coppi, come il catalogo dei beni culturali registra a Torcello, perciò il cono dell’abside, il tetto a due falde della navata e gli spioventi delle navatelle sono considerati coperti di coppi, come a Torcello e a San Nicolò intorno al 1200. Sono resi nella tinta dei coppi delle edizioni successive della chiesa.',
  } },
  facade: { value: 'none', grade: 'C', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'Ruskin measured the apse and its arcades, which the model draws; the nave and aisles behind it are plain masses, since no record gives their doors and windows in 1141 or by 1200.',
    it: 'Ruskin misurò l’abside e le sue arcate, che il modello disegna; navata e navatelle alle sue spalle sono masse lisce, perché nessuna fonte ne dà porte e finestre nel 1141 o entro il 1200.',
  } },
}

// c. 1160 draws the apse of c. 1200, carried back to the church of 1141: no curved tile before 1197, and no grade D on a
// detailed site after 900.
/** @type {Partial<Appearance>} */
const donatoApse1160 = {
  ...donatoApseAppearance,
  wall: donatoApseWall,
  trim: { ...donatoApseAppearance.trim, grade: /** @type {const} */ ('C'), note: {
    en: 'The marble shafts and inlay of the standing apse are carried back to the church of 1141. The model simplifies their colours and carving.',
    it: 'I fusti e gli intarsi marmorei dell’abside conservata sono riportati alla chiesa del 1141. Il modello ne semplifica tinte e intagli.',
  } },
  roof: { value: 'roman-flanged-roof-tile', grade: 'C', sourceIds: ['murano-donato-ruskin', 'altinum-late-church'], note: {
    en: 'The atlas dates the lagoon’s curved tiles from 1197, so the low roofs of 1141, the apse cone, the nave gable and the aisle lean-tos, are drawn in reused Roman flanged tiles, as at Torcello and San Nicolò at c. 1120.',
    it: 'L’atlante data i coppi della laguna dal 1197, perciò i bassi tetti del 1141, il cono dell’abside, il tetto a due falde della navata e gli spioventi delle navatelle, sono resi con tegole romane ad alette di reimpiego, come a Torcello e a San Nicolò intorno al 1120.',
  } },
  facade: { value: 'none', grade: 'C', sourceIds: ['murano-donato-ruskin'], note: {
    en: 'Ruskin measured the apse and its arcades, which the model draws; the nave and aisles behind it are plain masses, since no record gives their doors and windows in 1141.',
    it: 'Ruskin misurò l’abside e le sue arcate, che il modello disegna; navata e navatelle alle sue spalle sono masse lisce, perché nessuna fonte ne dà porte e finestre nel 1141.',
  } },
}

// c. 1346 draws the church of c. 1200 (early-donato.js), with the same evidence carried to its date.
/** @type {Partial<Appearance>} */
const donatoApse1346 = {
  ...donatoApseAppearance,
  wall: { ...donatoApseWall, note: {
    en: 'Ruskin records yellow structural brick and red decorative brick on the apse. The nave and aisle walls behind it are plain masses in the same brick, inferred from the apse, since no record gives their doors and windows in 1141 or by 1346 (C).',
    it: 'Ruskin documenta laterizi gialli strutturali e laterizi rossi decorativi nell’abside. I muri della navata e delle navatelle alle sue spalle sono masse lisce dello stesso laterizio, dedotto dall’abside, perché nessuna fonte ne dà porte e finestre nel 1141 o entro il 1346 (C).',
  } },
  roof: { ...donatoApseAppearance.roof, note: {
    en: 'No source read names the covering. The rent paid in curved clay tiles in 1197 that Dorigo reads shows local supply from that year, and the surviving medieval churches of the lagoon carry such tiles, as the heritage catalogue records at Torcello, so the apse cone, the nave gable and the aisle lean-tos are taken as tiled in them, as on Torcello and San Nicolò at c. 1346. They are drawn in the tile tone of the later editions of the church.',
    it: 'Nessuna fonte letta nomina il manto. Il canone in coppi del 1197 letto da Dorigo documenta la disponibilità locale da quell’anno, e le chiese medievali superstiti della laguna portano coppi, come il catalogo dei beni culturali registra a Torcello, perciò il cono dell’abside, il tetto a due falde della navata e gli spioventi delle navatelle sono considerati coperti di coppi, come a Torcello e a San Nicolò intorno al 1346. Sono resi nella tinta dei coppi delle edizioni successive della chiesa.',
  } },
  facade: { ...donatoApseAppearance.facade, note: {
    en: 'Ruskin measured the apse and its arcades, which the model draws; the nave and aisles behind it are plain masses, since no record gives their doors and windows in 1141 or by 1346.',
    it: 'Ruskin misurò l’abside e le sue arcate, che il modello disegna; navata e navatelle alle sue spalle sono masse lisce, perché nessuna fonte ne dà porte e finestre nel 1141 o entro il 1346.',
  } },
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
