// Conjectural houses of c. 700 and c. 840, from the working values in research/data/early-settlement.json,
// the terrain in research/data/early-lagoon/geometry.json and the site footprints of src/early-sites.js.
// Writes research/data/early-settlement-c700.geojson and research/data/early-settlement-c840.geojson and
// prints the placed count against the target for each nucleus. Re-run after any of those inputs changes:
//
//   node scripts/early-settlement.mjs
//
// See research/notes/early/settlement-700-840.md. src/early-settlement-placement.js holds the placement.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { argv, stdout } from 'node:process'
import { URL, fileURLToPath, pathToFileURL } from 'node:url'
import { earlySiteFeatures } from '../src/early-sites.js'
import { localPolygons, placeSettlement, toLngLat, toLocal } from '../src/early-settlement-placement.js'
import { churchReadings } from '../src/state.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = path => readFileSync(root + path, 'utf8')
const settlementPath = 'research/data/early-settlement.json'
const terrainPath = 'research/data/early-lagoon/geometry.json'
export const editions = ['c700', 'c840']
export const outputPath = (/** @type {string} */ edition) => `research/data/early-settlement-${edition}.geojson`
const repoPage = 'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/main/'
const water = ['channel', 'mudflat']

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
      if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') footprints.set(properties.id, geometry)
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

/** The edition's nuclei with houses, in the order of the packet. */
function drawnNuclei(edition, data) {
  return data.nuclei.filter(nucleus => nucleus.editions[edition]?.massing === 'default-on').map(nucleus => {
    const entry = nucleus.editions[edition]
    return { nucleus, entry, anchors: nucleus.anchors }
  })
}

function profileFor(edition, { nucleus, entry, anchors }, data, sources) {
  const P = data.parameters
  const E = P[edition]
  const known = ids => [...new Set(ids)].filter(id => Object.hasOwn(sources, id))
  const list = (locale, and) => {
    const names = anchors.map(({ name }) => name[locale])
    return names.length > 1 ? names.slice(0, -1).join(', ') + ` ${and} ` + names.at(-1) : names[0]
  }
  const households = entry.households
  const elite = entry.elite ? E.elite : undefined
  const large = entry.large ? E.largeBuilding : undefined
  const huts = entry.huts ? bi(
    `${entry.huts} work ${entry.huts === 1 ? 'hut' : 'huts'} beside the dated reclamation patch.`,
    `${entry.huts} ${entry.huts === 1 ? 'capanna' : 'capanne'} da lavoro accanto all’area di bonifica datata.`) : bi('', '')
  const reasoning = {
    position: bi(
      `The nucleus is located by ${list('en', 'and')} (C). Each building takes a slot on a water bank of the edition’s firm ground nearest those points, so its place within the nucleus is illustrative.`,
      `Il nucleo è localizzato da ${list('it', 'e')} (C). Ogni edificio occupa un posto lungo una riva sul terreno solido dell’edizione, il più vicino a quei punti, perciò la sua posizione nel nucleo è indicativa.`),
    footprint: join(P.houseFootprintM.reason, P.secondaryBuilding.reason, large?.reason ?? bi('', ''), bi(
      'Grade D under the rule for conjectural massing before 1500.', 'Grado D secondo la regola per i volumi congetturali anteriori al 1500.')),
    height: join(P.storeys.reason, elite?.reason ?? bi('', '')),
    roof: P.roof.reason,
    appearance: P.walls.reason,
    date: join(nucleus.firstSecureDate.text, entry.text),
  }
  const grades = {
    position: nucleus.grades.position, footprint: 'D', height: 'D', roof: 'D', appearance: P.walls.grade.colour,
    date: entry.dateGrade ?? nucleus.grades.date,
  }
  const nucleusSources = [...nucleus.sourceIds, ...anchors.map(({ sourceId }) => sourceId)]
  return {
    label: nucleus.name,
    note: join(entry.text, households?.basis ?? entry.hutBasis, huts),
    grades: { ...grades, material: P.walls.grade.material, colour: P.walls.grade.colour },
    reasoning,
    landingGrades: { ...grades, footprint: P.landing.grade.size, height: P.landing.grade.size, roof: 'N', appearance: P.walls.grade.material },
    landingReasoning: { ...reasoning, footprint: P.landing.reason, height: P.landing.reason, appearance: P.walls.reason },
    sources: {
      position: known([...nucleusSources, ...P.rows.sourceIds, ...P.firmGround.sourceIds]),
      footprint: known([...P.houseFootprintM.sourceIds, ...P.secondaryBuilding.sourceIds, ...(large?.sourceIds ?? [])]),
      height: known([...P.storeys.sourceIds, ...(elite?.sourceIds ?? [])]),
      roof: known(P.roof.sourceIds),
      appearance: known(P.walls.sourceIds),
      date: known(nucleusSources),
      count: known([...(households?.sourceIds ?? []), ...E.buildingsPerHousehold.sourceIds, ...E.nucleusExtentHa.sourceIds, 'settlement-note']),
      landing: known(P.landing.sourceIds),
    },
  }
}

const sha256 = text => createHash('sha256').update(text).digest('hex')

/**
 * Build both editions from the current inputs.
 * @returns {Record<string, {collection: any, report: any[]}>}
 */
export function buildEditions() {
  const settlementText = read(settlementPath)
  const terrainText = read(terrainPath)
  const data = JSON.parse(settlementText)
  const terrain = JSON.parse(terrainText)
  const P = data.parameters
  const sources = Object.fromEntries(Object.entries(data.sources).flatMap(([id, source]) => {
    const shown = readerSource(source)
    return shown ? [[id, shown]] : []
  }))
  sources['settlement-note'] = { title: data.title.en, url: repoPage + data.method }
  const result = {}
  for (const edition of editions) {
    const E = P[edition]
    const nuclei = drawnNuclei(edition, data)
    const cells = terrain.editions[edition].features
    const anchorsLocal = nuclei.flatMap(({ anchors }) => anchors.map(({ coordinate }) => toLocal(coordinate)))
    const margin = P.placement.maxReachM + 100
    const near = polygon => {
      const xs = polygon[0].map(([x]) => x), ys = polygon[0].map(([, y]) => y)
      return anchorsLocal.some(([x, y]) => x >= Math.min(...xs) - margin && x <= Math.max(...xs) + margin &&
        y >= Math.min(...ys) - margin && y <= Math.max(...ys) + margin)
    }
    const polygonsOf = test => cells.filter(test).flatMap(({ geometry }) => localPolygons(geometry)).filter(near)
    const excludedZones = new Set(nuclei.flatMap(({ nucleus }) => nucleus.excludeTerrainZones ?? []))
    const footprints = siteFootprints(edition, data)
    const exclusions = [
      ...[...footprints].flatMap(([id, geometry]) => localPolygons(geometry).map(polygon => ({ id, polygon }))),
      ...P.neverZones.map(({ id, polygon }) => ({ id, polygon: [polygon.map(toLocal)] })),
      ...cells.filter(({ zone }) => excludedZones.has(zone)).flatMap(({ id, geometry }) => localPolygons(geometry).map(polygon => ({ id, polygon }))),
    ]
    const types = {
      house: { type: 'house', width: P.houseFootprintM.type[0], length: P.houseFootprintM.type[1], eaves: P.storeys.drawnEavesM[1], storeys: 1, wall: P.walls.house },
      shed: { type: 'shed', width: P.secondaryBuilding.footprintM[0], length: P.secondaryBuilding.footprintM[1], eaves: P.secondaryBuilding.eavesM, storeys: 1, wall: P.walls.secondary },
      hut: { type: 'hut', width: P.secondaryBuilding.footprintM[0], length: P.secondaryBuilding.footprintM[1], eaves: P.secondaryBuilding.eavesM, storeys: 1, wall: P.walls.secondary },
      ...(E.elite && { elite: { type: 'elite', width: E.elite.footprintM[0], length: E.elite.footprintM[1], eaves: E.elite.drawnEavesM, storeys: E.elite.storeys, wall: P.walls.house } }),
      ...(E.largeBuilding && { large: { type: 'large', width: E.largeBuilding.footprintM[0], length: E.largeBuilding.footprintM[1], eaves: E.largeBuilding.eavesM, storeys: 1, wall: P.walls.house } }),
    }
    const placement = placeSettlement({
      edition,
      land: polygonsOf(({ classes }) => classes[1] === 'land'),
      highLand: polygonsOf(({ classes }) => classes[2] === 'land'),
      water: polygonsOf(({ classes }) => water.includes(classes[1])),
      exclusions,
      nuclei: nuclei.map(({ nucleus, entry, anchors }) => ({
        id: nucleus.id, anchors: anchors.map(({ coordinate }) => toLocal(coordinate)),
        households: entry.households?.value ?? 0, huts: entry.huts ?? 0, elite: entry.elite ?? 0, large: entry.large ?? 0,
        extentHa: entry.extentHa.value, extentMaxHa: entry.extentHa.range[1], radiusM: nucleus.radiusM,
        densityMaxPerHa: entry.densityMaxPerHa ?? E.densityPerHa.range[1],
      })),
      rules: {
        frontageM: E.frontageM.value, setbacksM: P.rows.setbacksM, rowPenaltyM: P.placement.rowPenaltyM, gapM: P.placement.gapM,
        siteMarginM: P.placement.siteMarginM, sampleM: P.placement.sampleM, maxReachM: P.placement.maxReachM, maxDepthM: P.placement.maxDepthM,
        buildingsPerHousehold: E.buildingsPerHousehold.value,
        landing: { widthM: P.landing.widthM.value, reachM: P.landing.reachM },
        types, houseWidthsM: P.houseFootprintM.drawnWidths, houseLengthsM: P.houseFootprintM.drawnLengths,
        eavesM: P.storeys.drawnEavesM, shingleShare: P.roof.shingleSharePct.value / 100,
        pitch: { thatch: P.roof.pitchDeg.thatch, shingle: P.roof.pitchDeg.shingle },
      },
    })
    const ring = quad => [...quad, quad[0]].map(toLngLat)
    const bearing = ([ux, uy]) => Math.round(((Math.atan2(ux, uy) * 180 / Math.PI) % 180 + 180) % 180 * 10) / 10
    const group = id => `${edition}-settlement-${id}`
    const profiles = Object.fromEntries(nuclei.map(entry => [entry.nucleus.id, profileFor(edition, entry, data, sources)]))
    const features = []
    for (const { nucleus, entry, anchors } of nuclei) {
      const row = placement.report.find(({ id }) => id === nucleus.id)
      features.push({
        type: 'Feature', geometry: { type: 'Point', coordinates: anchors[0].coordinate },
        properties: {
          id: group(nucleus.id), kind: 'block-group', setting: nucleus.id, area: nucleus.area, conjectural: true,
          households: row.households.placed, households_target: row.households.target, households_range: entry.households?.range ?? [0, 0],
          huts: entry.huts ?? 0, buildings: row.buildings.placed, buildings_target: row.buildings.target, landings: row.landings,
          extent_ha: row.extentHa, extent_target_ha: entry.extentHa.value, extent_range_ha: entry.extentHa.range,
          density_per_ha: row.densityPerHa, roofed_share_pct: row.roofedSharePct, reach_m: row.reachM,
          facing_marsh: row.facingMarsh, inland: row.inland, marsh_at_high: row.marshAtHigh,
        },
      })
    }
    for (const building of placement.buildings) {
      features.push({
        type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(building.quad)] },
        properties: {
          id: building.id, kind: 'roof-unit', block_id: group(building.nucleus), setting: building.nucleus, building: building.type,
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
    const used = new Set(Object.values(profiles).flatMap(profile => Object.values(profile.sources).flat()))
    const total = key => placement.report.reduce((sum, row) => sum + row[key].placed, 0)
    const target = key => placement.report.reduce((sum, row) => sum + row[key].target, 0)
    const rivoalto = placement.report.filter(({ id }) => nuclei.find(({ nucleus }) => nucleus.id === id).nucleus.area === 'rivoalto')
    result[edition] = {
      report: placement.report,
      collection: {
        type: 'FeatureCollection',
        edition,
        method: data.method,
        generator: 'scripts/early-settlement.mjs',
        inputs: {
          [settlementPath]: sha256(settlementText),
          [terrainPath]: sha256(terrainText),
          earlySites: sha256(JSON.stringify([...footprints])),
        },
        summary: {
          households: { placed: total('households'), target: target('households') },
          buildings: { placed: total('buildings'), target: target('buildings') },
          landings: placement.landings.length,
          rivoaltoHouseholds: {
            placed: rivoalto.reduce((sum, row) => sum + row.households.placed, 0),
            target: rivoalto.reduce((sum, row) => sum + row.households.target, 0),
            workingValue: E.archipelagoHouseholds.value, range: E.archipelagoHouseholds.range,
          },
        },
        profiles,
        sources: Object.fromEntries(Object.keys(sources).sort().filter(id => used.has(id)).map(id => [id, sources[id]])),
        documented: {},
        features,
      },
    }
  }
  return result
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
  for (const row of report) {
    const short = row.households.target - row.households.placed
    const missing = row.buildings.target - row.buildings.placed
    lines.push(`  ${row.id.padEnd(22)} households ${String(row.households.placed).padStart(3)}/${String(row.households.target).padEnd(3)} ` +
      `buildings ${String(row.buildings.placed).padStart(3)}/${String(row.buildings.target).padEnd(3)} landings ${String(row.landings).padStart(3)} ` +
      `extent ${row.extentHa.toFixed(2).padStart(5)} ha density ${row.densityPerHa.toFixed(1).padStart(5)}/ha roofed ${row.roofedSharePct.toFixed(1).padStart(4)}%` +
      (row.facingMarsh ? ` facing marsh ${row.facingMarsh}` : '') + (row.inland ? ` inland rows ${row.inland}` : '') +
      (row.marshAtHigh ? ` hidden at high water ${row.marshAtHigh}` : '') +
      (short > 0 || missing > 0 ? `  SHORTFALL ${short} households, ${missing} buildings` : ''))
  }
  const { households, buildings, landings, rivoaltoHouseholds } = collection.summary
  lines.push(`  total households ${households.placed}/${households.target}, buildings ${buildings.placed}/${buildings.target}, landings ${landings}`)
  lines.push(`  Rialto archipelago households ${rivoaltoHouseholds.placed}/${rivoaltoHouseholds.target} ` +
    `(working value ${rivoaltoHouseholds.workingValue}, range ${range(rivoaltoHouseholds.range, 'en')})`)
  return lines.join('\n') + '\n'
}

if (import.meta.url === pathToFileURL(argv[1]).href) {
  const built = buildEditions()
  for (const edition of editions) {
    writeFileSync(root + outputPath(edition), serialise(built[edition].collection))
    stdout.write(reportText(edition, built[edition]))
  }
}
