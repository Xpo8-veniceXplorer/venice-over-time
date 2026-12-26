// Conjectural houses of c. 700, c. 840, c. 1000, c. 1050, c. 1100, c. 1120 and c. 1160, from the working values in
// research/data/early-settlement.json (and, for c. 1050, research/data/early-settlement-1050.json, for c. 1100,
// research/data/early-settlement-1100.json, and for c. 1120 that
// file and research/data/early-settlement-1120.json), the terrain in research/data/early-lagoon/geometry.json
// (geometry-c1100.json and geometry-c1120.json for those editions) and the site footprints of src/early-sites.js.
// Writes research/data/early-settlement-<edition>.geojson for each edition and prints the placed count against
// the target for each nucleus, with the boats, fish fences, gardens and pens placed round the houses. Re-run after
// any of those inputs changes:
//
//   node scripts/early-settlement.mjs
//
// See research/notes/early/settlement-700-840.md, research/notes/early/settlement-1000.md,
// research/notes/early/settlement-1100.md and research/notes/early/settlement-1120.md.
// src/early-settlement-placement.js places the houses and src/early-settlement-water.js the boats, fences, gardens
// and pens.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { argv, stdout } from 'node:process'
import { URL, fileURLToPath, pathToFileURL } from 'node:url'
import { earlySiteFeatures } from '../src/early-sites.js'
import { bounds, corners, heldGround, localPolygons, placeBankStalls, placeSettlement, placeStalls, polygonContains, polygonMeetsQuad, region, solid, toLngLat, toLocal } from '../src/early-settlement-placement.js'
import { hullOutline, placeWaterAndYards } from '../src/early-settlement-water.js'
import { churchReadings } from '../src/state.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = path => readFileSync(root + path, 'utf8')
const settlementPath = 'research/data/early-settlement.json'
const terrainPath = 'research/data/early-lagoon/geometry.json'
export const editions = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
// An edition whose entries live in a file of their own, so that adding it leaves the packet, which the outputs of the
// earlier editions hash, as it was. The file adds the edition's parameters, nucleus entries, nuclei, sources and
// water-and-yards entries to the packet. A file that names an edition it inherits from (c. 1120 from c. 1100) is read
// after that edition's own: the edition takes every entry of that edition it does not give itself.
const editionPackets = { c1050: 'research/data/early-settlement-1050.json', c1100: 'research/data/early-settlement-1100.json',
  c1120: 'research/data/early-settlement-1120.json',
  c1160: 'research/data/early-settlement-1160.json' }
// Corrections to c. 840, c. 1000 and c. 1100, whose packets the outputs of later editions hash (corrections B).
const correctionsPath = 'research/data/early-settlement-corrections.json'
export const outputPath = (/** @type {string} */ edition) => `research/data/early-settlement-${edition}.geojson`
const repoPage = 'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/main/'
const water = ['channel', 'mudflat']
// The c. 1000 made ground (research/data/early-lagoon/archipelago_c1000.py).
const madeGround = new Set(['rivoalto-made-ground'])

const bi = (en, it) => ({ en, it })
const join = (...parts) => bi(parts.map(part => part.en).filter(Boolean).join(' '), parts.map(part => part.it).filter(Boolean).join(' '))
const number = (value, locale) => new Intl.NumberFormat(locale === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: 2 }).format(value)
const range = ([low, high], locale) => `${number(low, locale)}–${number(high, locale)}`

/** Reader sources: links as they are, repository notes and the terrain as their page on GitHub. Other repository files are left out. */
function readerSource(source) {
  if (/^https?:\/\//.test(source.url)) return { title: source.title, url: source.url }
  if (source.url.endsWith('.md') || source.url === terrainPath) return { title: source.title, url: repoPage + source.url }
}

/** Footprints a nucleus must keep clear of, by id: the drawn sites of every reading and the named detailed-site features. */
function siteFootprints(edition, data) {
  const footprints = new Map()
  for (const reading of churchReadings) {
    for (const { geometry, properties } of earlySiteFeatures(edition, reading).features) {
      // A settled ground, such as the Murano bank carried back to c. 1160, keeps no house off.
      if ((geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') && !properties.settled) footprints.set(properties.id, geometry)
    }
  }
  for (const nucleus of data.nuclei) {
    for (const reference of [nucleus.detailedSite, nucleus.excludeFootprints].filter(Boolean)) {
      const packet = JSON.parse(read(reference.file))
      for (const id of reference.featureIds) {
        const feature = packet.features.find(({ properties }) => properties.id === id)
        if (!feature) throw new Error(`${nucleus.id}: ${id} is not in ${reference.file}`)
        footprints.set(id, feature.geometry)
      }
    }
  }
  return footprints
}

/** The edition's nuclei with houses, in the order of the packet. An edition may place a nucleus from anchors of its own. */
function drawnNuclei(edition, data) {
  return data.nuclei.filter(nucleus => nucleus.editions[edition]?.massing === 'default-on').map(nucleus => {
    const entry = nucleus.editions[edition]
    return { nucleus, entry, anchors: entry.anchors ?? nucleus.anchors }
  })
}

/** A nucleus's range of households: its packet's, or for a hamlet counted from its ground, 8–20 per ha of that ground. */
const rangeOf = (entry, row) => entry.yields?.perHa ? [Math.round(row.discGroundHa * 8), Math.round(row.discGroundHa * 20)]
  : entry.households?.range ?? [0, 0]

/** How many of a nucleus's households have a two-level house: its own count, or the edition's share of them. */
const eliteCount = (entry, E) => entry.elite ?? (E.elite?.sharePct ? Math.round((entry.households?.value ?? 0) * E.elite.sharePct.value / 100) : 0)

/** A polygon of 48 sides round a disc, which it wholly covers, in WGS84. @param {number[]} centre @param {number} radius metres */
function disc(centre, radius) {
  const [x, y] = toLocal(centre)
  const reach = radius / Math.cos(Math.PI / 48)
  const ring = Array.from({ length: 48 }, (_, i) => toLngLat([x + reach * Math.cos(i * Math.PI / 24), y + reach * Math.sin(i * Math.PI / 24)]))
  return [...ring, ring[0]]
}

function profileFor(edition, { nucleus, entry, anchors }, data, sources, row) {
  const P = data.parameters
  const E = P[edition]
  const known = ids => [...new Set(ids)].filter(id => Object.hasOwn(sources, id))
  const list = (locale, and) => {
    const names = anchors.map(({ name }) => name[locale])
    return names.length > 1 ? names.slice(0, -1).join(', ') + ` ${and} ` + names.at(-1) : names[0]
  }
  const households = entry.households
  const elite = eliteCount(entry, E) ? E.elite : undefined
  const rows = entry.rows ? E.plannedRows : undefined
  const large = entry.large ? E.largeBuilding : undefined
  // A date of A or B belongs to the settlement or its works, not to the conjectural buildings drawn there.
  const dated = entry.dateGrade ?? nucleus.grades.date
  const inferred = ['A', 'B'].includes(dated)
  const huts = entry.huts ? bi(
    `${entry.huts} work ${entry.huts === 1 ? 'hut' : 'huts'} beside the dated reclamation patch.`,
    `${entry.huts} ${entry.huts === 1 ? 'capanna' : 'capanne'} da lavoro accanto all’area di bonifica datata.`) : bi('', '')
  const bank = nucleus.area === 'rivoalto' ? bi(
    'Each plot belongs to the nearest settlement on its own side of the Grand Canal.',
    'Il modello assegna ogni terreno all’abitato più vicino sulla stessa riva del Canal Grande.') : bi('', '')
  const reasoning = {
    position: join(bi(
      `The model uses ${list('en', 'and')} to locate the settlement (C). It places buildings first along banks facing water or marsh, then farther inland. Individual positions are illustrative.`,
      `Per localizzare l’abitato il modello usa ${list('it', 'e')} (C). Dispone gli edifici prima lungo le rive, di fronte all’acqua o alla barena, poi più all’interno. La posizione dei singoli edifici è indicativa.`), bank, rows?.reason ?? bi('', '')),
    footprint: join(P.houseFootprintM.reason, P.secondaryBuilding.reason, large?.reason ?? bi('', ''), bi(
      'Grade D under the rule for conjectural massing before 1500.', 'Grado D secondo la regola per i volumi congetturali anteriori al 1500.')),
    height: join(P.storeys.reason, elite?.reason ?? bi('', '')),
    roof: join(P.roof.reason, E.shingleSharePct?.reason ?? bi('', '')),
    appearance: join(P.walls.reason, E.masonry?.reason ?? bi('', '')),
    date: join(nucleus.firstSecureDate.text, entry.text, inferred ? bi(
      `The settlement or its works are dated (${dated}); the individual buildings drawn are inferred, so their date is C.`,
      `L’insediamento o le sue opere sono datati (${dated}); i singoli edifici disegnati sono dedotti, perciò la loro data ha grado C.`) : bi('', '')),
  }
  const grades = {
    position: nucleus.grades.position, footprint: 'D', height: 'D', roof: 'D', appearance: P.walls.grade.colour,
    date: inferred ? 'C' : dated,
  }
  const nucleusSources = [...nucleus.sourceIds, ...anchors.map(({ sourceId }) => sourceId)]
  // A market's stalls take the stall's own reasoning and grades: Dorigo's deeds give their size, nothing their height or roof.
  const market = entry.market
  if (market) {
    const stallGrades = { ...grades, ...market.stall.grades }
    return {
      label: nucleus.name,
      note: join(entry.text, market.note),
      grades: { ...stallGrades, material: market.stall.grades.appearance, colour: market.stall.grades.colour ?? 'D' },
      reasoning: { ...reasoning, ...market.stall.reason, date: market.stall.reason.date ?? reasoning.date },
      sources: {
        position: known(nucleusSources), footprint: known(market.stall.sourceIds), height: known(market.stall.sourceIds),
        roof: known(market.stall.sourceIds), appearance: known(market.stall.sourceIds), date: known(nucleusSources),
        count: known([...market.stall.sourceIds, 'settlement-note']),
      },
    }
  }
  return {
    label: nucleus.name,
    note: join(entry.text, entry.yields?.perHa ? bi(
      `The model finds ${number(row.discGroundHa, 'en')} ha available within ${entry.yields.discM} m of the church site. At ${entry.yields.perHa} households per hectare this gives an estimate of ${row.households.target}.`,
      `Il modello individua ${number(row.discGroundHa, 'it')} ha disponibili entro ${entry.yields.discM} m dal sito della chiesa. Con ${entry.yields.perHa} nuclei familiari per ettaro si ottiene una stima di ${row.households.target} nuclei.`
    ) : households?.basis ?? entry.hutBasis, huts),
    grades: { ...grades, material: P.walls.grade.material, colour: P.walls.grade.colour },
    reasoning,
    // A house a deed records keeps the grades and reasoning the deed gives it; its modelled form keeps the nucleus's.
    ...(entry.fixedBuildings && { fixed: Object.fromEntries(entry.fixedBuildings.map(building => [building.id, {
      grades: { ...grades, material: P.walls.grade.material, colour: P.walls.grade.colour, ...building.grades },
      reasoning: building.reasoning,
      sources: known(building.sourceIds),
    }])) }),
    landingGrades: { ...grades, footprint: P.landing.grade.size, height: P.landing.grade.size, roof: 'N', appearance: P.walls.grade.material },
    landingReasoning: { ...reasoning, footprint: P.landing.reason, height: P.landing.reason, appearance: P.walls.reason },
    sources: {
      position: known([...nucleusSources, ...P.rows.sourceIds, ...P.firmGround.sourceIds, ...(rows?.sourceIds ?? [])]),
      footprint: known([...P.houseFootprintM.sourceIds, ...P.secondaryBuilding.sourceIds, ...(large?.sourceIds ?? [])]),
      height: known([...P.storeys.sourceIds, ...(elite?.sourceIds ?? [])]),
      roof: known([...P.roof.sourceIds, ...(E.shingleSharePct?.sourceIds ?? [])]),
      appearance: known(P.walls.sourceIds),
      date: known(nucleusSources),
      count: known([...(households?.sourceIds ?? []), ...E.buildingsPerHousehold.sourceIds, ...E.nucleusExtentHa.sourceIds, 'settlement-note']),
      landing: known(P.landing.sourceIds),
    },
  }
}

/** Grades, reasoning, note and sources of the boats, ships, fences, gardens, vineyard and pens, which share them across nuclei. */
function waterYardRecords(edition, data, sources) {
  const W = data.waterAndYards
  const known = ids => [...new Set(ids)].filter(id => Object.hasOwn(sources, id))
  const none = bi('', '')
  const record = (grade, reasoning, note, ids) => ({
    note,
    grades: { position: grade.position, footprint: grade.footprint, height: grade.height ?? 'N', roof: 'N', appearance: grade.colour,
      date: grade.date, material: grade.material, colour: grade.colour },
    reasoning: { roof: none, ...reasoning },
    sources: known(ids),
  })
  const boatSize = join(W.boats.reason.kinds, ...W.boats.types.map(({ reason }) => reason))
  const boatIds = [...W.boats.sourceIds, ...W.boats.types.flatMap(({ sourceIds }) => sourceIds)]
  const boat = position => ({ position, footprint: boatSize, height: W.boats.reason.height, appearance: W.boats.reason.appearance,
    date: W.boats.reason.date })
  const plot = (reason, height) => ({ position: reason.position, footprint: reason.size, height, appearance: reason.appearance, date: reason.date })
  return {
    boat: record(W.boats.grade, boat(W.boats.mooring.reason), W.boats.householdsPerBoat.reason,
      [...boatIds, ...W.boats.mooring.sourceIds, ...W.boats.householdsPerBoat.sourceIds]),
    'boat-under-way': record(W.boats.grade, boat(W.underWay.placement.reason), join(...underWayGroups(W, edition).map(({ reason }) => reason)),
      [...boatIds, ...W.underWay.sourceIds]),
    ship: record(W.ships.grade, { ...W.ships.reason, footprint: W.ships.reason.size }, W.ships[edition]?.reason ?? none, W.ships.sourceIds),
    fence: record(W.fishFences.grade, plot(W.fishFences.reason, W.fishFences.reason.height), W.fishFences.householdsPerFence.reason,
      [...W.fishFences.sourceIds, ...W.fishFences.householdsPerFence.sourceIds]),
    garden: record(W.gardens.grade, plot(W.gardens.reason, W.gardens.reason.height), W.gardens.perHousehold.reason,
      [...W.gardens.sourceIds, ...W.gardens.perHousehold.sourceIds]),
    vineyard: record(W.vineyard.grade, plot(W.vineyard.reason, W.vineyard.reason.height), W.vineyard.reason.date, W.vineyard.sourceIds),
    pen: record(W.pens.grade, plot(W.pens.reason, W.pens.reason.height), W.pens.householdsPerPen.reason,
      [...W.pens.sourceIds, ...W.pens.householdsPerPen.sourceIds]),
    // The gardens and pen of a bank without houses take its place and date, and the size, fence and ground of their kind.
    ...(W.bankYards[edition] && Object.fromEntries([['garden', W.gardens], ['pen', W.pens]].map(([use, kind]) => ['bank-' + use,
      record({ ...kind.grade, ...W.bankYards.grade }, { ...plot(kind.reason, kind.reason.height), ...W.bankYards.reason }, W.bankYards.note,
        [...W.bankYards.sourceIds, ...kind.sourceIds])]))),
  }
}

const sha256 = text => createHash('sha256').update(text).digest('hex')

/** The packet as an edition reads it: the shared packet with the entries of the edition's own file, if it has one.
 * An edition that inherits from another first takes that edition's parameters and its entry in every nucleus and
 * water-and-yards record, under its own. */
function editionData(data, own, edition) {
  if (!own) return data
  const from = own.inherits
  /** @param {Record<string, any>} entries */
  const carry = entries => from && entries && Object.hasOwn(entries, from) && !Object.hasOwn(entries, edition)
    ? { ...entries, [edition]: entries[from] } : entries
  const W = data.waterAndYards
  // The later packet replaces the five pre-fire estimates with its own counts and church records.
  const nuclei = data.nuclei.filter(nucleus => !own.newNuclei.some(next => next.id === nucleus.id))
    .map(nucleus => ({ ...nucleus, editions: carry(nucleus.editions) }))
  return {
    ...data,
    sources: { ...data.sources, ...own.sources },
    // The edition's own house dimensions and storeys, where its packet gives them, replace the shared ones.
    parameters: { ...data.parameters, ...own.sharedParameters, ...own.parameters,
      ...(from && { [edition]: { ...data.parameters[from],
        neverZones: data.parameters[from].neverZones.filter(zone => !zone.only || zone.only === edition),
        ...own.parameters[edition] } }) },
    // Each new nucleus remembers the edition that brought it, so that the hamlets of each edition that yield are placed in
    // turn (placeYielding).
    nuclei: [...(from ? nuclei : data.nuclei).map(nucleus => own.nuclei[nucleus.id]
      ? { ...nucleus, editions: { ...nucleus.editions, ...own.nuclei[nucleus.id] } } : nucleus),
    ...own.newNuclei.map(nucleus => ({ ...nucleus, introducedIn: edition }))],
    waterAndYards: { ...W, ...Object.fromEntries(Object.keys(W).map(key => [key, carry(W[key])])),
      ...Object.fromEntries(Object.entries(own.waterAndYards).map(([key, entries]) => [key, { ...carry(W[key]), ...entries }])) },
  }
}

/** A site footprint of four corners as a rectangle in local metres, its length along its longer sides. */
function rectOf(geometry) {
  const [a, b, c] = geometry.coordinates[0].map(toLocal)
  const [ab, bc] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]]
  const [along, across] = Math.hypot(...ab) >= Math.hypot(...bc) ? [ab, bc] : [bc, ab]
  const length = Math.hypot(...along)
  return { centre: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], u: [along[0] / length, along[1] / length],
    halfLength: length / 2, halfWidth: Math.hypot(...across) / 2 }
}

// The least water at the low level under a boat under way (D). Inferred: src/boat-forms.js gives a flat hull a draught of
// 0.3 of its freeboard, so 0.09 m for the logboat and 0.12 m for the plank boat, and no source gives either laden. The
// terrain has one surface for each zone, so this keeps boats off the flats left with a few centimetres.
export const underWayDepthM = 0.1
// How far past a cell's edge to look for the next cell. Joined cells share an edge, so this only clears the rounding of
// their coordinates. Any wider strip of marsh or land parts two waters: under a metre of made ground closes a Rialto pond.
const joinM = 0.1
// Diked salt pans and the mill lake are closed basins: no hull enters or crosses one, though a flat may touch their edge.
const closedBasin = (/** @type {string} */ zone) => /-(salt-pans|mill-lake)$/.test(zone)

/**
 * The polygons of the cells that pass a test and that a hull can reach from the Adriatic through such cells, in cell order.
 * @param {any[]} cells Terrain cells, the Adriatic among them. @param {(cell: any) => boolean} passable
 */
export function reachedFromSea(cells, passable) {
  const items = cells.filter(passable).flatMap(cell => localPolygons(cell.geometry).map(polygon => ({ cell, polygon, box: bounds(polygon[0]) })))
  const reached = new Set(items.filter(({ cell }) => cell.zone === 'adriatic'))
  const queue = [...reached]
  let left = items.filter(item => !reached.has(item))
  while (queue.length && left.length) {
    for (const ring of queue.pop().polygon) {
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = [ring[i - 1], ring[i]]
        const [w, s, e, n] = bounds([a, b])
        const near = left.filter(({ box }) => box[0] <= e + joinM && w - joinM <= box[2] && box[1] <= n + joinM && s - joinM <= box[3])
        const length = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (!near.length || !length) continue
        const normal = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length]
        // A point in every metre of the edge, so the mouth of a narrow creek counts.
        const steps = Math.ceil(length)
        for (let k = 0; k < steps; k++) {
          const at = (k + 0.5) / steps
          for (const off of [joinM, -joinM]) {
            const point = [a[0] + (b[0] - a[0]) * at + normal[0] * off, a[1] + (b[1] - a[1]) * at + normal[1] * off]
            for (const item of near) {
              if (reached.has(item) || !polygonContains(point, item.polygon)) continue
              reached.add(item)
              queue.push(item)
            }
          }
        }
        left = left.filter(item => !reached.has(item))
      }
    }
  }
  return items.filter(item => reached.has(item))
}

/**
 * The water where ships and boats under way may lie. Ships keep to channels joined to the sea by channels, outside the
 * excluded zones. A boat under way may cross the flats at the working level, so any water joined to the sea then is open
 * to it, but it is drawn only where the low level leaves it `underWayDepthM`. Moored and drawn-up boats use neither.
 * @param {any[]} cells @param {{low: number}} levels @param {Set<string>} excludeShips
 */
export function navigableWater(cells, levels, excludeShips) {
  // The levels and surfaces are whole centimetres.
  const depthCm = (/** @type {{surfaceM: number}} */ { surfaceM }) => Math.round((levels.low - surfaceM) * 100)
  return {
    ships: reachedFromSea(cells, ({ classes, zone }) => classes[1] === 'channel' && !closedBasin(zone) && !excludeShips.has(zone)).map(({ polygon }) => polygon),
    underWay: reachedFromSea(cells, ({ classes, zone }) => water.includes(classes[1]) && !closedBasin(zone))
      .filter(({ cell }) => water.includes(cell.classes[0]) && depthCm(cell) >= underWayDepthM * 100).map(({ polygon }) => polygon),
  }
}

/** The groups of boats under way in an edition: one, or one for each place the land-and-water theme counts them. */
const underWayGroups = (W, edition) => [W.underWay[edition] ?? []].flat()

/**
 * Build every edition from the current inputs.
 * @returns {Record<string, {collection: any, report: any[]}>}
 */
/**
 * The packet and terrain an edition reads, with the texts its output hashes.
 * @param {string} edition
 */
export function editionInputs(edition) {
  const settlementText = read(settlementPath)
  // The edition's own file, after the files of the editions it inherits from.
  /** @type {{edition: string, path: string, text: string}[]} */
  const own = []
  for (let at = edition; editionPackets[at];) {
    const text = read(editionPackets[at])
    own.unshift({ edition: at, path: editionPackets[at], text })
    at = JSON.parse(text).inherits
  }
  const packet = own.reduce((packet, { edition: at, text }) => editionData(packet, JSON.parse(text), at), JSON.parse(settlementText))
  // Corrections to an edition whose packet the outputs of later editions hash: the edition reads its entry last, no
  // edition inherits it, and the output hashes only that entry, so the later outputs stay as they were.
  const fix = JSON.parse(read(correctionsPath)).editions[edition]
  if (fix) own.push({ edition, path: `${correctionsPath}#${edition}`, text: JSON.stringify(fix) })
  const data = fix ? {
    ...packet, sources: { ...packet.sources, ...fix.sources },
    parameters: { ...packet.parameters, [edition]: { ...packet.parameters[edition], ...fix.parameters } },
    nuclei: [...packet.nuclei, ...(fix.newNuclei ?? []).map(nucleus => ({ ...nucleus, introducedIn: edition }))],
  } : packet
  const terrainFile = data.parameters[edition].terrain ?? terrainPath
  const terrainText = read(terrainFile)
  return { data, terrain: JSON.parse(terrainText), settlementText, own, terrainFile, terrainText }
}

export function buildEditions() {
  const axisPath = 'research/data/early-lagoon/rivoalto-archipelago.json'
  const archipelago = read(axisPath)
  const canalAxis = JSON.parse(archipelago).grandCanalAxis.map(toLocal)
  const result = {}
  for (const edition of editions) {
    const { data, terrain, settlementText, own, terrainFile, terrainText } = editionInputs(edition)
    const P = data.parameters
    const W = data.waterAndYards
    const sources = Object.fromEntries(Object.entries({ ...data.sources, ...W.sources }).flatMap(([id, source]) => {
      const shown = readerSource(source)
      return shown ? [[id, shown]] : []
    }))
    sources['settlement-note'] = { title: data.title.en, url: repoPage + data.method }
    const E = P[edition]
    // An edition with a method note of its own cites it as the settlement note.
    const method = E.method ?? data.method
    const editionSources = E.method ? { ...sources, 'settlement-note': { title: E.title.en, url: repoPage + E.method } } : sources
    // The market's stalls stand in rows inside its block, so the houses' placement leaves it out.
    const nuclei = drawnNuclei(edition, data).filter(({ entry }) => !entry.market)
    const markets = drawnNuclei(edition, data).filter(({ entry }) => entry.market)
    const cells = terrain.editions[edition].features
    // A polygon union can rotate an unchanged ring. Preserve the published starts of bank rows away from
    // San Samuele, so the new fill there does not move houses on the other islands.
    if (E.madeGroundBankStarts) {
      const starts = new Set(E.madeGroundBankStarts.map(String))
      const ground = cells.find(({ zone }) => zone === 'rivoalto-made-ground')
      for (const polygon of ground.geometry.coordinates) {
        const ring = polygon[0]
        const start = ring.findIndex(point => starts.has(String(point)))
        if (start > 0) polygon[0] = [...ring.slice(start, -1), ...ring.slice(0, start + 1)]
      }
    }
    const anchorsLocal = nuclei.flatMap(({ anchors }) => anchors.map(({ coordinate }) => toLocal(coordinate)))
    const margin = P.placement.maxReachM + 100
    const near = polygon => {
      const xs = polygon[0].map(([x]) => x), ys = polygon[0].map(([, y]) => y)
      return anchorsLocal.some(([x, y]) => x >= Math.min(...xs) - margin && x <= Math.max(...xs) + margin &&
        y >= Math.min(...ys) - margin && y <= Math.max(...ys) + margin)
    }
    const polygonsOf = test => cells.filter(test).flatMap(({ geometry }) => localPolygons(geometry)).filter(near)
    const land = polygonsOf(({ classes }) => classes[1] === 'land')
    // Made ground was raised and kept by its builders, so, like the built ground of c. 1200, its houses stand at every
    // water level, though the model classes it as marsh at the high level.
    // A settled site ground, such as the Murano bank carried back to c. 1160, is drawn dry at every water level, and so are
    // the houses on it.
    const highLand = [...polygonsOf(({ classes, zone }) => classes[2] === 'land' || (classes[1] === 'land' && madeGround.has(zone))),
      ...earlySiteFeatures(edition).features.filter(({ properties }) => properties.settled).flatMap(({ geometry }) => localPolygons(geometry))]
    const waterPolygons = polygonsOf(({ classes }) => water.includes(classes[1]))
    const excludedZones = new Set(nuclei.flatMap(({ nucleus }) => nucleus.excludeTerrainZones ?? []))
    // Leave the pre-Ziani square clear of domestic buildings, plots and landings.
    excludedZones.add('san-marco-campanile-ground')
    const footprints = siteFootprints(edition, data)
    // The discs where the lagoon model puts no house before 1000, read from the file that drew its made ground round them.
    const discsText = E.neverBefore1000 && read(E.neverBefore1000.file)
    const discs = discsText ? JSON.parse(discsText)[E.neverBefore1000.key] : []
    const laterLand = E.laterLand ? JSON.parse(read(E.laterLand.file)).zones.filter(({ kind }) => kind === E.laterLand.kind) : []
    const exclusions = [
      // A site's court is part of the site, so only the outer ring counts: no shed or garden in the castrum's court.
      ...[...footprints].flatMap(([id, geometry]) => localPolygons(geometry).map(([outer]) => ({ id, polygon: [outer] }))),
      // The shared zones without houses before 1000, less those the edition lets lapse.
      ...P.neverZones.filter(({ id }) => !E.lapsedZones?.ids.includes(id)).map(({ id, polygon }) => ({ id, polygon: [polygon.map(toLocal)] })),
      ...(E.neverZones ?? []).map(({ id, polygon }) => ({ id, polygon: [polygon.map(toLocal)] })),
      ...discs.map(([id, centre, radius]) => ({ id, polygon: [disc(centre, radius).map(toLocal)] })),
      ...cells.filter(({ zone }) => excludedZones.has(zone)).flatMap(({ id, geometry }) => localPolygons(geometry).map(polygon => ({ id, polygon }))),
      // The later land of the c. 1200 and c. 1346 edges, water or marsh at both dates, where the edition keeps houses off.
      ...laterLand.flatMap(({ id, geometry }) => localPolygons(geometry).map(([outer]) => ({ id, polygon: [outer] }))),
    ]
    // A market row on a bank, such as the Gradenigo stalls of 1051 on the Grand Canal at c. 1120, claims its stalls and
    // their frontage to the water before the houses are placed, so nothing stands between the row and the water. It
    // starts at the mouth of the rio that bounds one end of its block (`bank.mouth`: the end along the block, -1 or 1,
    // and the side across it the rio runs out to), where that end's line, carried on past the corner, meets the bank's
    // water, and runs along the bank towards the block's other end.
    const bankRows = new Map(markets.filter(({ entry }) => entry.market.bank).map(({ nucleus, entry: { market } }) => {
      const block = rectOf(footprints.get(market.blockId))
      const [ux, uy] = block.u
      const across = [uy, -ux]
      const { end, side } = market.bank.mouth
      const corner = [0, 1].map(axis => block.centre[axis] + block.u[axis] * end * block.halfLength + across[axis] * side * block.halfWidth)
      const bankWater = region(polygonsOf(({ zone, classes }) => zone === market.bank.zone && water.includes(classes[1])))
      let out = 0
      while (out < 200 && !bankWater.contains([corner[0] + across[0] * side * out, corner[1] + across[1] * side * out])) out += 0.25
      const start = [corner[0] + across[0] * side * out, corner[1] + across[1] * side * out]
      const row = placeBankStalls({
        edition, nucleus: nucleus.id, start, along: [-ux * end, -uy * end], land: region(land), highLand: region(highLand),
        water: bankWater,
        exclusions: exclusions.filter(({ id }) => id !== market.blockId), siteMarginM: P.placement.siteMarginM,
        count: market.bank.stalls, setbackM: market.bank.setbackM, clearM: market.bank.clearM, groundCheckM: E.groundCheck?.spacingM,
        stall: { widthM: market.stall.widthM, depthM: market.stall.depthM, eavesM: market.stall.eavesM, wall: market.stall.wall,
          roof: market.stall.roof, pitch: market.stall.pitchDeg, ...(market.stall.storeys && { storeys: market.stall.storeys }) },
      })
      exclusions.push(...row.claims.map(quad => ({ id: nucleus.id, polygon: [[...quad, quad[0]]] })))
      return [nucleus.id, row]
    }))
    const types = {
      house: { type: 'house', width: P.houseFootprintM.type[0], length: P.houseFootprintM.type[1], eaves: P.storeys.drawnEavesM[1], storeys: 1, wall: P.walls.house },
      shed: { type: 'shed', width: P.secondaryBuilding.footprintM[0], length: P.secondaryBuilding.footprintM[1], eaves: P.secondaryBuilding.eavesM, storeys: 1, wall: P.walls.secondary },
      hut: { type: 'hut', width: P.secondaryBuilding.footprintM[0], length: P.secondaryBuilding.footprintM[1], eaves: P.secondaryBuilding.eavesM, storeys: 1, wall: P.walls.secondary },
      ...(E.elite && { elite: { type: 'elite', width: E.elite.footprintM[0], length: E.elite.footprintM[1], eaves: E.elite.drawnEavesM, storeys: E.elite.storeys, wall: P.walls.house } }),
      ...(E.largeBuilding && { large: { type: 'large', width: E.largeBuilding.footprintM[0], length: E.largeBuilding.footprintM[1], eaves: E.largeBuilding.eavesM, storeys: 1, wall: P.walls.house } }),
      // The masonry houses of an edition that has them take the domus maior's footprint, two storeys high.
      ...(E.masonry && { masonry: { type: 'elite', width: E.masonry.footprintM[0], length: E.masonry.footprintM[1], eaves: E.masonry.drawnEavesM, storeys: E.masonry.storeys, wall: P.walls.house } }),
    }
    // An excavated large building with a place of its own, such as the Olivolo building of c. 700, takes its nucleus's first
    // household. It claims its ground before the houses are placed, and every other building keeps the site margin from it.
    const excavated = nuclei.flatMap(({ nucleus, entry }) => (entry.fixedBuildings ?? []).filter(({ centre }) => centre).map(record => {
      if (record.count !== 1 || entry.large !== 1 || eliteCount(entry, E) || entry.yields) {
        throw new Error(`${nucleus.id}: ${record.id} must be the one large building of a nucleus without two-level houses that does not yield`)
      }
      const turn = record.bearingDeg * Math.PI / 180
      const { width, length, eaves, storeys } = types.large
      const rect = { centre: toLocal(record.centre), u: [Math.sin(turn), Math.cos(turn)], halfLength: length / 2, halfWidth: width / 2 }
      const quad = corners(rect)
      const margin = corners(rect, P.placement.siteMarginM)
      const [ground, high] = [region(land), region(highLand)]
      if (!ground.containsQuad(quad) || !solid(ground, rect, E.groundCheck?.spacingM) ||
        exclusions.some(({ polygon }) => polygonMeetsQuad(polygon, margin))) {
        throw new Error(`${nucleus.id}: ${record.id} is not wholly on free land in ${edition}`)
      }
      exclusions.push({ id: record.id, polygon: [[...quad, quad[0]]] })
      return { record, building: {
        id: `${edition}-${nucleus.id}-large-001`, nucleus: nucleus.id, type: 'large', household: 0, quad, rect, eaves, storeys,
        wall: record.walls, roof: 'reed-thatch', pitch: P.roof.pitchDeg.thatch, row: 0,
        marshAtHigh: !high.containsQuad(quad) || !solid(high, rect, E.groundCheck?.spacingM),
        slot: { point: [rect.centre[0] - rect.u[0] * length / 2, rect.centre[1] - rect.u[1] * length / 2], inward: rect.u, setback: 0 },
      } }
    }))
    const plannedRows = E.plannedRows && { frontageM: E.plannedRows.frontageM.value, setbacksM: E.plannedRows.setbacksM, periodM: E.plannedRows.periodM }
    const targetOf = ({ nucleus, entry, anchors }) => ({
      id: nucleus.id, anchors: anchors.map(({ coordinate }) => toLocal(coordinate)),
      households: entry.households?.value ?? 0, huts: entry.huts ?? 0, elite: eliteCount(entry, E), large: entry.large ?? 0,
      // A nucleus may give its own count, as San Stin's one masonry house of 1038 at c. 1050, which the share would round away.
      ...(E.masonry && { masonry: entry.masonry ?? Math.round((entry.households?.value ?? 0) * E.masonry.sharePct.value / 100) }),
      extentHa: entry.extentHa.value, extentMaxHa: entry.extentHa.range[1], radiusM: entry.radiusM ?? nucleus.radiusM,
      densityMaxPerHa: entry.densityMaxPerHa ?? E.densityPerHa.range[1],
      ...(entry.rows && { rows: plannedRows }),
      ...(entry.yields && { discM: entry.yields.discM }),
      // A hamlet that counts its households from the free ground of its disc (c. 1160).
      ...(entry.yields?.perHa && { perHa: entry.yields.perHa, eliteShare: (E.elite?.sharePct.value ?? 0) / 100,
        masonryShare: (E.masonry?.sharePct.value ?? 0) / 100 }),
    })
    const rules = {
      frontageM: E.frontageM.value, setbacksM: P.rows.setbacksM, rowPenaltyM: P.placement.rowPenaltyM, gapM: P.placement.gapM,
      siteMarginM: P.placement.siteMarginM, sampleM: P.placement.sampleM, maxReachM: P.placement.maxReachM, maxDepthM: P.placement.maxDepthM,
      ...(E.groundCheck && { groundCheckM: E.groundCheck.spacingM }),
      // The metre grid can miss a narrow strip of marsh between two made-ground cells.
      slivers: Boolean(E.groundCheck || E.firmGround),
      buildingsPerHousehold: E.buildingsPerHousehold.value,
      landing: { widthM: P.landing.widthM.value, reachM: P.landing.reachM },
      types, houseWidthsM: P.houseFootprintM.drawnWidths, houseLengthsM: P.houseFootprintM.drawnLengths,
      eavesM: P.storeys.drawnEavesM, shingleShare: (E.shingleSharePct ?? P.roof.shingleSharePct).value / 100,
      pitch: { thatch: P.roof.pitchDeg.thatch, shingle: P.roof.pitchDeg.shingle },
      ...(E.masonry && { masonryWalls: E.masonry.walls }),
      ...(E.masonry?.atBank && { masonryAtBank: true }),
    }
    // A hamlet that yields, such as a church hamlet new at c. 1120, takes only the ground the other nuclei leave: they
    // are placed first, as if it were not there, and it is placed after them on the ground they do not hold, clear of
    // their buildings and landings. The hamlets that yield are placed edition by edition, in the order the editions
    // inherit, each edition's after those of the editions before it, on the ground none of those holds: at c. 1160 the
    // hamlets of c. 1120 claim their ground before the churches new at c. 1160 take theirs.
    const later = nuclei.filter(({ entry }) => entry.yields)
    const first = nuclei.filter(({ entry }) => !entry.yields).map(targetOf)
    // The generated houses are the households after an excavated building's.
    for (const { building } of excavated) {
      const target = first.find(({ id }) => id === building.nucleus)
      target.households--
      target.large--
    }
    const placement = placeSettlement({ edition, land, highLand, canalAxis, water: waterPolygons, exclusions, rules, nuclei: first })
    for (const { building } of excavated) {
      for (const other of placement.buildings) if (other.nucleus === building.nucleus && other.household !== null) other.household++
      placement.buildings.splice(placement.buildings.findIndex(({ nucleus }) => nucleus === building.nucleus), 0, building)
      const row = placement.report.find(({ id }) => id === building.nucleus)
      for (const count of [row.households, row.buildings]) {
        count.placed++
        count.target++
      }
      row.roofedM2 += Math.round(4 * building.rect.halfLength * building.rect.halfWidth)
      row.roofedSharePct = Math.round(row.roofedM2 / (row.extentHa * 1e4) * 1000) / 10
      row.densityPerHa = Math.round(row.households.placed / row.extentHa * 10) / 10
      if (building.marshAtHigh) row.marshAtHigh++
    }
    const passes = editions.filter(at => later.some(({ nucleus }) => nucleus.introducedIn === at))
    /** @type {((point: number[]) => boolean)[]} */
    const holds = [heldGround({ land, canalAxis, nuclei: first, report: placement.report })]
    for (const at of passes) {
      const group = later.filter(({ nucleus }) => nucleus.introducedIn === at).map(targetOf)
      const standing = [...placement.buildings, ...placement.landings].map(({ id, quad }) => ({ id, polygon: [[...quad, quad[0]]] }))
      // A new hamlet yields to every other older church disc. San Daniele has a church before it
      // has a hamlet, so its own disc is available when we first place its houses in c. 1160.
      const counted = group.some(({ perHa }) => perHa) && E.olderDiscs
      const older = counted ? JSON.parse(read(E.olderDiscs.file)).method.discs.filter(disc => !disc[4] && !group.some(nucleus => nucleus.id === disc[0]))
        .map(([, centre, radius]) => [toLocal(centre), radius]) : []
      const held = counted ? (/** @type {number[]} */ point) => older.some(([[x, y], radius]) => Math.hypot(point[0] - x, point[1] - y) <= radius)
        : holds.length === 1 ? holds[0] : (/** @type {number[]} */ point) => holds.some(holdsPoint => holdsPoint(point))
      const after = placeSettlement({
        edition, land, highLand, canalAxis, water: waterPolygons, exclusions: [...exclusions, ...standing], rules, nuclei: group, held,
      })
      placement.buildings.push(...after.buildings)
      placement.landings.push(...after.landings)
      placement.report.push(...after.report)
      holds.push(heldGround({ land, canalAxis, nuclei: group, report: after.report }))
    }
    // The stalls of a market, in rows inside its block, clear of the churches and every other site.
    for (const { nucleus, entry } of markets) {
      const block = rectOf(footprints.get(entry.market.blockId))
      const { market } = entry
      if (bankRows.has(nucleus.id)) {
        placement.buildings.push(...bankRows.get(nucleus.id).stalls)
        placement.report.push(bankRows.get(nucleus.id).report)
        continue
      }
      const { stalls, report } = placeStalls({
        edition, nucleus: nucleus.id, block, rows: market.rowsM, land: region(land), highLand: region(highLand),
        exclusions: exclusions.filter(({ id }) => id !== market.blockId), siteMarginM: P.placement.siteMarginM,
        stall: { widthM: market.stall.widthM, depthM: market.stall.depthM, eavesM: market.stall.eavesM,
          wall: market.stall.wall, roof: market.stall.roof, pitch: market.stall.pitchDeg, edgeM: market.edgeM },
        groundCheckM: E.groundCheck?.spacingM,
      })
      placement.buildings.push(...stalls)
      placement.report.push(report)
    }
    const navigable = navigableWater(cells, terrain.editions[edition].levels, new Set(W.ships.excludeZones))
    const underWay = underWayGroups(W, edition)
    const yards = placeWaterAndYards({
      edition, land, highLand, canalAxis, water: waterPolygons,
      shipWater: navigable.ships.filter(near),
      mudflat: polygonsOf(({ classes }) => classes[1] === 'mudflat'),
      marsh: polygonsOf(({ classes }) => classes[1] === 'marsh'),
      lowWater: navigable.underWay.filter(near),
      shore: polygonsOf(({ classes }) => ['land', 'marsh'].includes(classes[1])),
      exclusions,
      nuclei: nuclei.map(({ nucleus, anchors }) => {
        const row = placement.report.find(({ id }) => id === nucleus.id)
        return { id: nucleus.id, anchors: anchors.map(({ coordinate }) => toLocal(coordinate)), households: row.households.placed, reachM: row.reachM }
      }),
      buildings: placement.buildings,
      landings: placement.landings,
      rules: {
        siteMarginM: P.placement.siteMarginM,
        ...(E.groundCheck && { groundCheckM: E.groundCheck.spacingM, boatClearM: E.groundCheck.boatClearM }),
        boats: { householdsPerBoat: W.boats.householdsPerBoat.value, perLandingMax: W.boats.perLandingMax, offBankM: W.boats.mooring.offBankM,
          gapM: W.boats.mooring.gapM, types: W.boats.types },
        ships: { count: W.ships[edition]?.at ?? {}, types: W.ships.types, ...W.ships.placement },
        underWay: underWay.map(({ value, nuclei: listed, area }) => ({ count: value, nuclei: listed ?? nuclei.filter(({ nucleus }) => nucleus.area === area)
          .map(({ nucleus }) => nucleus.id), ...W.underWay.placement })),
        // The boats under way the later land displaces stay with their own nucleus, where the edition asks (corrections B).
        ...(E.laterLand?.keepsUnderWay && { underWayLaterLand: laterLand.map(({ id }) => id) }),
        fences: { householdsPerFence: W.fishFences.householdsPerFence.value, lengthsM: W.fishFences.lengthsM, offshoreM: W.fishFences.offshoreM,
          ...W.fishFences.placement },
        gardens: { perHousehold: W.gardens.perHousehold.value, widthsM: W.gardens.widthsM, lengthsM: W.gardens.lengthsM },
        pens: { householdsPerPen: W.pens.householdsPerPen.value, footprintM: W.pens.footprintM },
        ...(W.vineyard[edition] && { vineyard: { nucleus: W.vineyard[edition].nucleus, footprintM: W.vineyard.footprintM } }),
        yards: W.yardPlacement,
      },
    })
    const ring = quad => [...quad, quad[0]].map(toLngLat)
    const bearing = ([ux, uy]) => Math.round(((Math.atan2(ux, uy) * 180 / Math.PI) % 180 + 180) % 180 * 10) / 10
    const group = id => `${edition}-settlement-${id}`
    // The block groups and profiles follow the packet's order of the nuclei, markets among them.
    const ordered = drawnNuclei(edition, data)
    const profiles = Object.fromEntries(ordered.map(entry => [entry.nucleus.id,
      profileFor(edition, entry, data, editionSources, placement.report.find(row => row.id === entry.nucleus.id))]))
    const features = []
    for (const { nucleus, entry, anchors } of ordered) {
      const row = placement.report.find(({ id }) => id === nucleus.id)
      features.push({
        type: 'Feature', geometry: { type: 'Point', coordinates: anchors[0].coordinate },
        properties: {
          id: group(nucleus.id), kind: 'block-group', setting: nucleus.id, area: nucleus.area, conjectural: true,
          households: row.households.placed, households_target: row.households.target, households_range: rangeOf(entry, row),
          huts: entry.huts ?? 0, buildings: row.buildings.placed, buildings_target: row.buildings.target, landings: row.landings,
          ...(entry.yields?.perHa ? {
            extent_ha: row.extentHa, extent_target_ha: Math.max(Math.round(row.discGroundHa * 10) / 10, 0.1),
            extent_range_ha: [Math.ceil(row.households.target / 20 * 10) / 10, 8],
          } : { extent_ha: row.extentHa, extent_target_ha: entry.extentHa.value, extent_range_ha: entry.extentHa.range }),
          density_per_ha: row.densityPerHa, roofed_share_pct: row.roofedSharePct, reach_m: row.reachM,
          facing_marsh: row.facingMarsh, inland: row.inland, marsh_at_high: row.marshAtHigh, ...(entry.rows && { planned_rows: true }),
          ...(entry.market && { stalls: row.buildings.placed, stalls_target: row.buildings.target }),
          ...(entry.market?.bank && { on_bank: true }),
          ...(row.discGroundHa !== undefined && { disc_ground_ha: row.discGroundHa }),
          ...waterCounts(yards.report.find(({ id }) => id === nucleus.id)),
        },
      })
    }
    // A house a deed records is the first of its nucleus's two-level houses with the deed's walls.
    const fixed = new Map(excavated.map(({ record, building }) => [building.id, record.id]))
    for (const { nucleus, entry } of ordered) {
      for (const record of (entry.fixedBuildings ?? []).filter(({ centre }) => !centre)) {
        const houses = placement.buildings.filter(building => building.nucleus === nucleus.id && building.type === 'elite' &&
          building.wall === record.walls && !fixed.has(building.id)).slice(0, record.count)
        if (houses.length < record.count) throw new Error(`${nucleus.id}: no two-level house of ${record.walls} for ${record.id}`)
        for (const house of houses) fixed.set(house.id, record.id)
      }
    }
    for (const building of placement.buildings) {
      features.push({
        type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(building.quad)] },
        properties: {
          id: building.id, kind: 'roof-unit', block_id: group(building.nucleus), setting: building.nucleus, building: building.type,
          ...(fixed.has(building.id) && { fixed: fixed.get(building.id) }),
          ...(building.household !== null && { household: building.household + 1 }),
          wall: building.wall, roof: building.roof, pitch: building.pitch, overhang: P.roof.overhangM, storeys: building.storeys, height: building.eaves,
          ridge: bearing(building.rect.u), width: Math.round(building.rect.halfWidth * 20) / 10,
          length: Math.round(building.rect.halfLength * 20) / 10, row: building.row + 1, conjectural: true,
          ...(building.marshAtHigh && { marsh_at_high: true }),
        },
      })
    }
    for (const landing of placement.landings) {
      const house = placement.buildings.find(({ id }) => id === landing.house)
      features.push({
        type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(landing.quad)] },
        properties: {
          id: landing.id, kind: 'landing', block_id: group(landing.nucleus), setting: landing.nucleus, house: landing.house,
          wall: P.landing.wall, height: P.landing.heightM, ridge: bearing(landing.rect.u), conjectural: true,
          ...(house.marshAtHigh && { marsh_at_high: true }),
        },
      })
    }
    const round = value => Math.round(value * 100) / 100
    for (const plot of yards.plots) {
      const fence = plot.use === 'vineyard' ? W.vineyard.wall : (plot.use === 'pen' ? W.pens : W.gardens).fence
      features.push({
        type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(corners(plot.rect))] },
        properties: {
          id: plot.id, kind: 'open-plot', item: plot.use, use: plot.use, block_id: group(plot.nucleus), setting: plot.nucleus,
          ...(plot.household !== null && { household: plot.household + 1 }),
          width: round(plot.rect.halfWidth * 2), length: round(plot.rect.halfLength * 2), wall: fence.material, height: fence.heightM,
          conjectural: true, ...(plot.marshAtHigh && { marsh_at_high: true }),
        },
      })
    }
    // Gardens and pens on a bank where no house stood, such as the Priuli Manfrin plot of c. 1000, where the packet places
    // them: wholly on the land of their terrain cell at the working water, in a zone that keeps the houses out.
    // The house-free banks' gardens and pens, counted into the edition's totals.
    const bankPlots = { gardens: 0, pens: 0 }
    for (const { setting, terrainZone, plots } of W.bankYards[edition] ?? []) {
      const zone = [...P.neverZones, ...(E.neverZones ?? [])].find(({ id }) => id === setting)
      const cell = cells.find(({ zone }) => zone === terrainZone)
      if (!zone || !cell) throw new Error(`${setting}: no house-free zone or no ${terrainZone} cell in ${edition}`)
      const bank = region(localPolygons(cell.geometry))
      const count = { garden: 0, pen: 0 }
      for (const { use, centre, bearingDeg, sizeM: [width, length] } of plots) {
        const turn = bearingDeg * Math.PI / 180
        const rect = { centre: toLocal(centre), u: [Math.sin(turn), Math.cos(turn)], halfLength: length / 2, halfWidth: width / 2 }
        if (cell.classes[1] !== 'land' || !bank.containsQuad(corners(rect)) || !solid(bank, rect, E.groundCheck?.spacingM)) {
          throw new Error(`${setting}: the ${use} at ${centre} is not wholly on the land of ${terrainZone}`)
        }
        const fence = (use === 'pen' ? W.pens : W.gardens).fence
        features.push({
          type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(corners(rect))] },
          properties: {
            id: `${edition}-${setting}-${use}-${String(++count[use]).padStart(3, '0')}`, kind: 'open-plot', item: 'bank-' + use, use, setting,
            width, length, wall: fence.material, height: fence.heightM, conjectural: true, ...(cell.classes[2] !== 'land' && { marsh_at_high: true }),
          },
        })
      }
      bankPlots.gardens += count.garden
      bankPlots.pens += count.pen
      profiles[setting] = { label: zone.label, note: W.bankYards.note, sources: {} }
    }
    for (const boat of yards.boats) {
      features.push({
        type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(hullOutline(boat.rect))] },
        properties: {
          id: boat.id, kind: boat.kind, item: boat.mooring === 'under-way' ? 'boat-under-way' : boat.kind, block_id: group(boat.nucleus),
          setting: boat.nucleus, boat: boat.type.id, ...(boat.landing && { landing: boat.landing }),
          length: boat.type.lengthM, beam: boat.type.beamM, height: boat.type.freeboardM, ...(boat.type.mastM && { mast: boat.type.mastM }),
          ridge: bearing(boat.rect.u), wall: 'timber', conjectural: true, ...(boat.drawnUp && { drawn_up: true }),
          ...(boat.marshAtHigh && { marsh_at_high: true }),
        },
      })
    }
    for (const fence of yards.fences) {
      features.push({
        type: 'Feature', geometry: { type: 'LineString', coordinates: fence.points.map(toLngLat) },
        properties: {
          id: fence.id, kind: 'fence', item: 'fence', block_id: group(fence.nucleus), setting: fence.nucleus, length: fence.length,
          height: W.fishFences.drawnAboveWaterM, wall: W.fishFences.material, conjectural: true,
        },
      })
    }
    const waterYards = waterYardRecords(edition, data, editionSources)
    const used = new Set([...Object.values(profiles), ...Object.values(waterYards)].flatMap(profile => Object.values(profile.sources).flat()))
    const total = key => placement.report.reduce((sum, row) => sum + row[key].placed, 0)
    const target = key => placement.report.reduce((sum, row) => sum + row[key].target, 0)
    const rivoalto = placement.report.filter(({ id }) => [...nuclei, ...markets].find(({ nucleus }) => nucleus.id === id).nucleus.area === 'rivoalto')
    result[edition] = {
      report: placement.report,
      collection: {
        type: 'FeatureCollection',
        edition,
        method,
        generator: 'scripts/early-settlement.mjs',
        inputs: {
          [settlementPath]: sha256(settlementText),
          ...Object.fromEntries(own.map(({ path, text }) => [path, sha256(text)])),
          [terrainFile]: sha256(terrainText),
          ...(discsText && { [E.neverBefore1000.file]: sha256(discsText) }),
          [axisPath]: sha256(archipelago),
          earlySites: sha256(JSON.stringify([...footprints])),
        },
        summary: {
          households: { placed: total('households'), target: target('households') },
          buildings: { placed: total('buildings'), target: target('buildings') },
          landings: placement.landings.length,
          rivoaltoHouseholds: {
            placed: rivoalto.reduce((sum, row) => sum + row.households.placed, 0),
            target: rivoalto.reduce((sum, row) => sum + row.households.target, 0),
            // An edition whose hamlets count their households from their ground takes the working value from the nuclei.
            ...(E.archipelagoHouseholds.fromNuclei ? {
              workingValue: rivoalto.reduce((sum, row) => sum + row.households.target, 0),
              range: [0, 1].map(i => rivoalto.reduce((sum, row) => sum + rangeOf(ordered.find(({ nucleus }) => nucleus.id === row.id).entry, row)[i], 0)),
            } : { workingValue: E.archipelagoHouseholds.value, range: E.archipelagoHouseholds.range }),
          },
          waterAndYards: {
            ...Object.fromEntries(['boats', 'ships', 'fences', 'gardens', 'vineyards', 'pens'].map(key => [key, {
              placed: yards.report.reduce((sum, row) => sum + row[key].placed, 0) + (bankPlots[key] ?? 0),
              target: yards.report.reduce((sum, row) => sum + row[key].target, 0) + (bankPlots[key] ?? 0),
            }])),
            shipsRange: W.ships[edition]?.range ?? [0, 0],
            underWay: { ...yards.underWay, range: [0, 1].map(end => underWay.reduce((sum, { range }) => sum + range[end], 0)) },
            // The salt-pan complexes the edition's terrain draws: none before c. 1000.
            saltPans: cells.filter(({ zone }) => zone.endsWith('-salt-pans')).flatMap(({ geometry }) => localPolygons(geometry)).length,
          },
        },
        profiles,
        waterYards,
        sources: Object.fromEntries(Object.keys(editionSources).sort().filter(id => used.has(id)).map(id => [id, editionSources[id]])),
        documented: {},
        features,
      },
    }
  }
  return result
}

/** The counts of boats, fences, gardens and pens a nucleus record carries: none for a market, which has no households. */
const none = { placed: 0, target: 0 }
function waterCounts(row = { boats: none, ships: none, fences: none, gardens: none, vineyards: none, pens: none, underWay: 0 }) {
  return {
    boats: row.boats.placed, boats_target: row.boats.target, ships: row.ships.placed, ships_target: row.ships.target, under_way: row.underWay,
    fences: row.fences.placed, fences_target: row.fences.target, gardens: row.gardens.placed, gardens_target: row.gardens.target,
    vineyards: row.vineyards.placed, vineyards_target: row.vineyards.target, pens: row.pens.placed, pens_target: row.pens.target,
  }
}

/** One feature per line, so a change to one house shows as one line. */
export function serialise(collection) {
  const { features, ...head } = collection
  const text = JSON.stringify({ ...head, features: '\u0000' }, null, 2)
  return text.replace('"\\u0000"', '[\n' + features.map(feature => '    ' + JSON.stringify(feature)).join(',\n') + '\n  ]') + '\n'
}

/** The placed count against the target for each nucleus and the edition, as the generator prints it. */
export function reportText(edition, { collection, report }) {
  const lines = [`${edition}`]
  const groups = new Map(collection.features.filter(({ properties }) => properties.kind === 'block-group')
    .map(({ properties }) => [properties.setting, properties]))
  const keys = ['boats', 'ships', 'fences', 'gardens', 'vineyards', 'pens']
  for (const row of report) {
    const short = row.households.target - row.households.placed
    const missing = row.buildings.target - row.buildings.placed
    lines.push(`  ${row.id.padEnd(22)} households ${String(row.households.placed).padStart(3)}/${String(row.households.target).padEnd(3)} ` +
      `buildings ${String(row.buildings.placed).padStart(3)}/${String(row.buildings.target).padEnd(3)} landings ${String(row.landings).padStart(3)} ` +
      `extent ${row.extentHa.toFixed(2).padStart(5)} ha density ${row.densityPerHa.toFixed(1).padStart(5)}/ha roofed ${row.roofedSharePct.toFixed(1).padStart(4)}%` +
      (row.facingMarsh ? ` facing marsh ${row.facingMarsh}` : '') + (row.inland ? ` inland rows ${row.inland}` : '') +
      (row.marshAtHigh ? ` hidden at high water ${row.marshAtHigh}` : '') +
      (row.discGroundHa !== undefined ? ` free disc ground ${row.discGroundHa.toFixed(2)} ha` : '') +
      (short > 0 || missing > 0 ? `  SHORTFALL ${short} households, ${missing} buildings` : ''))
    // Boats, fences, gardens and pens on a line of their own, counted from the households drawn.
    const g = groups.get(row.id)
    const lacking = keys.filter(key => g[key] < g[key + '_target']).map(key => `${g[key + '_target'] - g[key]} ${key}`)
    lines.push(`    ${keys.filter(key => g[key + '_target']).map(key => `${key} ${g[key]}/${g[key + '_target']}`).join(', ') || 'no boats or yards'}` +
      (g.under_way ? `, under way ${g.under_way}` : '') + (lacking.length ? `  NOT PLACED ${lacking.join(', ')}` : ''))
  }
  const bank = collection.features.filter(({ properties }) => properties.item?.startsWith('bank-')).map(({ properties }) => properties)
  for (const setting of new Set(bank.map(({ setting }) => setting))) {
    const mine = use => bank.filter(plot => plot.setting === setting && plot.use === use).length
    lines.push(`  ${setting.padEnd(22)} no houses, gardens ${mine('garden')}, pens ${mine('pen')}`)
  }
  const { households, buildings, landings, rivoaltoHouseholds } = collection.summary
  lines.push(`  total households ${households.placed}/${households.target}, buildings ${buildings.placed}/${buildings.target}, landings ${landings}`)
  lines.push(`  Rialto archipelago households ${rivoaltoHouseholds.placed}/${rivoaltoHouseholds.target} ` +
    `(working value ${rivoaltoHouseholds.workingValue}, range ${range(rivoaltoHouseholds.range, 'en')})`)
  const W = collection.summary.waterAndYards
  lines.push(`  ${keys.map(key => `${key} ${W[key].placed}/${W[key].target}`).join(', ')}, ships range ${range(W.shipsRange, 'en')}, ` +
    `under way ${W.underWay.placed}/${W.underWay.target} (range ${range(W.underWay.range, 'en')})` +
    (W.underWay.dropped ? `, ${W.underWay.dropped} dropped off the later land` : '') + `, salt pans ${W.saltPans}`)
  return lines.join('\n') + '\n'
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  const built = buildEditions()
  for (const edition of editions) {
    writeFileSync(root + outputPath(edition), serialise(built[edition].collection))
    stdout.write(reportText(edition, built[edition]))
  }
}
