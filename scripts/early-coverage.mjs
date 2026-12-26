import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { URL, fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'
import { evidenceAttributes } from '../src/evidence-editions.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { churchReadings, defaultChurchReading, waterLevels } from '../src/state.js'
import { readPublishedTracings, reviewWithReportLinks, traceAssets } from './district-tracings.mjs'

const earlyPath = 'reviews/early-coverage.json'
const combinedPath = 'reviews/coverage.json'
const latePath = 'district-tracings/coverage.json'
const publicationFile = new URL('../research/data/tracing-publication.json', import.meta.url)
const districtDirectory = new URL('../research/data/district-work/', import.meta.url)

const north = 'northern-lagoon'
const edge = 'lido-mainland-edge'
const city = ['cannaregio', 'castello', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce', 'giudecca']

// Ownership follows the historical sites in research/notes/early. The production
// boundary includes San Giorgio in San Marco. Rialto spans two districts.
const siteAreas = {
  altinum: [north],
  torcello: [north],
  'lio-piccolo': [north],
  'san-lorenzo-di-ammiana': [north],
  'san-francesco-del-deserto': [north],
  'ca-foscari': ['dorsoduro'],
  malibran: ['cannaregio'],
  'vendramin-calergi': ['cannaregio'],
  'ex-cinema': ['san-marco'],
  'san-marco-cores': ['san-marco'],
  'san-lorenzo': ['castello'],
  olivolo: ['castello'],
  'san-zaccaria': ['castello'],
  // Churches of c. 840 from the pre-1000 church research. San Servolo's island lies off Castello.
  'san-moise': ['san-marco'],
  'san-severo': ['castello'],
  'san-gregorio': ['dorsoduro'],
  'san-servolo': ['castello'],
  'ducal-centre': ['san-marco'],
  // Churches and the forum of c. 1000 from the same research, by the sestiere of their parish.
  'rialto-forum': ['san-marco'],
  'san-bartolomeo': ['san-marco'],
  'san-giorgio-maggiore': ['san-marco'],
  'san-paternian': ['san-marco'],
  'san-samuele': ['san-marco'],
  'san-teodoro': ['san-marco'],
  'san-zulian': ['san-marco'],
  'santa-maria-zobenigo': ['san-marco'],
  'san-silvestro': ['san-polo'],
  'san-zan-degola': ['santa-croce'],
  'santa-maria-formosa': ['castello'],
  'santi-apostoli': ['cannaregio'],
  'murano-santa-maria': [north],
  // Churches, the market and the vineyard of c. 1100 (research/data/early-c1100-sites.json), by the sestiere of their parish.
  'san-stin': ['san-polo'],
  'san-giovanni-elemosinario': ['san-polo'],
  'san-benetto': ['san-marco'],
  'sant-agostin': ['san-polo'],
  'sant-aponal': ['san-polo'],
  'san-giacomo-di-rialto': ['san-polo'],
  'san-giacomo-dall-orio': ['santa-croce'],
  'san-cassiano': ['san-polo'],
  'santa-maria-mater-domini': ['santa-croce'],
  'sant-agata-san-boldo': ['san-polo'],
  'rialto-market': ['san-polo'],
  // Churches and the mint of c. 1120 (research/data/early-c1120-sites.json), by the sestiere of their parish. The Murano
  // churches belong to the northern lagoon.
  'san-provolo': ['castello'],
  'san-basso': ['san-marco'],
  'san-geminiano': ['san-marco'],
  'sant-angelo': ['san-marco'],
  'san-maurizio': ['san-marco'],
  'san-vidal': ['san-marco'],
  'sant-agnese': ['dorsoduro'],
  'san-trovaso': ['dorsoduro'],
  'san-barnaba': ['dorsoduro'],
  'san-basilio': ['dorsoduro'],
  'angelo-raffaele': ['dorsoduro'],
  'san-nicolo-dei-mendicoli': ['dorsoduro'],
  'san-marcuola': ['cannaregio'],
  'san-simeone-profeta': ['santa-croce'],
  'san-lio': ['castello'],
  'san-salvador': ['san-marco'],
  'santa-croce-di-luprio': ['santa-croce'],
  'san-toma': ['san-polo'],
  'san-cipriano-di-murano': [north],
  'murano-san-salvatore': [north],
  'rialto-mint': ['san-marco'],
  // Churches of c. 1160 (research/data/early-c1160-sites.json), by the sestiere of their parish, and the Rio Batario
  // filled in 1156, an alternative reading at San Marco.
  'santa-ternita': ['castello'],
  'san-stae': ['santa-croce'],
  'santa-maria-della-carita': ['dorsoduro'],
  'san-daniele': ['castello'],
  'santa-maria-in-broglio': ['san-marco'],
  'san-giovanni-grisostomo': ['cannaregio'],
  'santi-filippo-e-giacomo': ['castello'],
  'san-matteo-di-rialto': ['san-polo'],
  'san-luca': ['san-marco'],
  'murano-san-martino': [north],
  'c1160-rio-batario-filled': ['san-marco'],
  'medieval-rialto': ['san-polo', 'san-marco'],
  'medieval-rialto-market': ['san-polo'],
  'medieval-santa-croce': ['santa-croce'],
  'medieval-frari': ['san-polo'],
  'medieval-castello': ['castello'],
  'medieval-arsenale': ['castello'],
  'medieval-zanipolo': ['castello'],
  'medieval-cannaregio': ['cannaregio'],
  'medieval-dorsoduro': ['dorsoduro'],
  'medieval-giudecca': ['giudecca'],
  'medieval-san-marco-mercatoria': ['san-marco'],
  'medieval-san-polo': ['san-polo'],
  'medieval-murano-glass': [north],
  'medieval-torcello': [north],
  'medieval-burano-mazzorbo': [north],
  'medieval-lido-mainland': [edge],
}

const landscapeAreas = {
  adriatic: [edge],
  altinum: [north],
  ammiana: [north],
  'ammiana-motta': [north],
  'ammiana-gardens': [north],
  costanziaco: [north],
  'costanziaco-la-cura': [north],
  'dossa-channel': [north],
  'dorsoduro-flats': ['dorsoduro'],
  'early-church-ground': ['castello', 'dorsoduro'],
  'east-barrier': [north, edge],
  'giudecca-back-fill': ['giudecca'],
  'giudecca-back-marsh': ['giudecca'],
  'giudecca-channel': ['giudecca'],
  'giudecca-settled-core': ['giudecca'],
  'giudecca-shoals': ['giudecca'],
  'giudecca-west-church': ['giudecca'],
  'giudecca-west-convent': ['giudecca'],
  lagoon: [north, edge],
  // The 2002 channels reach the city's waters; before 900 the city areas count as Rivoalto.
  'lagoon-channels': [north, edge, 'san-marco'],
  'lagoon-marshes': [north, edge],
  'landward-marsh': [north, edge],
  'lido-barrier': [edge],
  'lio-piccolo-bank': [north],
  mainland: [north, edge],
  'malamocco-inlet': [edge],
  'medieval-grand-canal': ['cannaregio', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce'],
  'murano-flats': [north],
  'murano-salt-pans': [north],
  'northern-margin': [north],
  olivolo: ['castello'],
  'olivolo-channel': ['castello'],
  'san-pietro-canal': ['castello'],
  'rialto-east-bank': ['san-marco'],
  'rialto-west-bank': ['san-polo'],
  'rivoalto-channel': ['cannaregio', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce'],
  'rivoalto-flats': city.filter(area => area !== 'giudecca'),
  'rivoalto-creeks': city.filter(area => area !== 'giudecca'),
  'rivoalto-marsh-islands': city.filter(area => area !== 'giudecca'),
  // What c. 1000 adds to the archipelago (research/data/early-lagoon/archipelago_c1000.py).
  'rivoalto-made-ground': city.filter(area => area !== 'giudecca'),
  'rivoalto-lakes': city.filter(area => area !== 'giudecca'),
  // On the flats between Luprio and Dorsoduro.
  'rivoalto-salt-pans': ['santa-croce', 'dorsoduro'],
  // The salt pans of 1106 between the rio dell'Arsenal and the canal of San Pietro (c. 1120).
  'castello-salt-pans': ['castello'],
  'san-gregorio-marsh': ['dorsoduro'],
  'san-giorgio-ground': ['san-marco'],
  'san-giorgio-marsh': ['san-marco'],
  'san-giorgio-mill-lake': ['san-marco'],
  'san-marco-campanile-ground': ['san-marco'],
  'priuli-manfrin-marsh': ['cannaregio'],
  'priuli-manfrin-bank': ['cannaregio'],
  'san-servolo-ground': ['castello'],
  'rivoalto-north': ['cannaregio', 'santa-croce'],
  'rivoalto-south': ['san-marco', 'san-polo'],
  'san-francesco-bank': [north],
  'san-francesco-marsh': [north],
  'san-marco-basin': ['castello', 'dorsoduro', 'san-marco'],
  'san-marco-settlement-ground': ['san-marco'],
  'san-marco-tidal-basin': ['san-marco'],
  'rio-batario': ['san-marco'],
  'san-nicolo-inlet': [edge],
  'san-nicolo-shore': [edge],
  'sant-erasmo': [north],
  'sant-erasmo-inlet': [north],
  'sant-erasmo-port': [north, edge],
  'sile-inflow': [north],
  'torcello-channel': [north],
  'torcello-delta': [north],
  'torcello-occupation': [north],
  'torcello-port': [north],
  'torcello-shore': [north],
  'treporti-flats': [north],
  'western-flats': [edge],
  'torcello-cathedral-ground': [north],
  'brenta-sant-ilario': [edge],
  'brenta-southern': [edge],
  'fusina-embankment': [edge],
  ...Object.fromEntries(city.map(area => ['built-ground-' + area, [area]])),
  'san-francesco-monastery-ground': [north],
}

// These overlays have explicit bank or site ownership within the shared
// Rialto scene. The crossing and canal remain relevant to both banks.
const rialtoAreas = {
  'medieval-rialto-west-bank': ['san-polo'],
  'medieval-rialto-east-bank': ['san-marco'],
  'medieval-rialto-market-open': ['san-polo'],
  'medieval-fondaco-tedeschi': ['san-marco'],
}

// Before c. 1200 the Rivoalto row holds the ground of all seven city areas (src/early-editions.js).
const rivoaltoEras = new Set(earlyReviewRows.filter(row => row.areaId === 'rivoalto').map(row => row.eraId))

function featureAreas(era, owners, key) {
  if (!owners) throw new Error('Missing historical coverage ownership: ' + key)
  return [...new Set(owners.map(area => rivoaltoEras.has(era) && city.includes(area) ? 'rivoalto' : area))]
}

function siteAreaIds(era, id, site) {
  return featureAreas(era, rialtoAreas[id] ?? siteAreas[site], id)
}

const gradeOrder = ['A', 'B', 'C', 'D']

// Each attribute keeps the weakest grade among the row's features. N means none of them has it.
function addGrades(row, grades, key) {
  for (const attribute of evidenceAttributes) {
    const grade = grades[attribute]
    if (grade === 'N') continue
    if (!gradeOrder.includes(grade)) throw new Error(`Invalid ${attribute} grade for ${key}: ${grade}`)
    if (gradeOrder.indexOf(grade) > gradeOrder.indexOf(row.grades[attribute])) row.grades[attribute] = grade
  }
}

const periodCity = new URL('../research/data/period-city/', import.meta.url)
const readExport = file => JSON.parse(gunzipSync(readFileSync(new URL(file, periodCity))).toString('utf8'))
const blockEditions = ['c1200', 'c1346']
const medievalInputs = ['events.json', ...blockEditions.flatMap(eraId => [`blocks-${eraId}.geojson.gz`, `canals-${eraId}.geojson.gz`])]
  .map(file => fileURLToPath(new URL(file, periodCity)))

// The houses, open plots and canals that src/early-block-groups.js draws in c. 1200 and c. 1346. Houses and plots
// name their area. A canal filled after the edition takes the areas of its event in the register of dated changes.
// The 1808 canal reaches and the churches name no area. The tests hold them to C or better, as every house is.
function addMedievalBlocks(byKey) {
  const register = JSON.parse(readFileSync(new URL('events.json', periodCity), 'utf8'))
  const eventAreas = new Map(register.events.map(event => [event.id, event.area]))
  for (const eraId of blockEditions) {
    const blocks = readExport(`blocks-${eraId}.geojson.gz`)
    const canals = readExport(`canals-${eraId}.geojson.gz`)
    function rowFor(area, id) {
      const row = byKey.get(`${eraId}/${area}`)
      if (!row) throw new Error(`Unknown historical area ${area} for ${eraId}/${id}`)
      return row
    }
    for (const { properties } of blocks.features) {
      // An open plot records its events on its block group, so every record with events contributes them.
      if (properties.events) {
        rowFor(properties.area, properties.id).eventIds.push(...properties.events.map(id => 'period-city-' + id))
      }
      if (properties.kind !== 'roof-unit' && properties.kind !== 'open-plot') continue
      const profile = blocks.profiles[properties.setting]
      if (!profile) throw new Error('Missing block profile: ' + properties.id)
      addGrades(rowFor(properties.area, properties.id),
        properties.kind === 'open-plot' ? profile.plotGrades : profile.grades, properties.id)
    }
    for (const { properties } of canals.features) {
      if (!properties.event) continue
      const areas = eventAreas.get(properties.event)
      if (!areas?.length) throw new Error('Unregistered canal event: ' + properties.event)
      for (const area of areas) {
        const row = rowFor(area, properties.id)
        addGrades(row, properties.grades, properties.id)
        row.eventIds.push('period-city-' + properties.event)
      }
    }
  }
}

function citedSources(properties, sources) {
  return Object.fromEntries(properties.sourceIds.map(id => {
    if (!sources[id]?.url) throw new Error(`Missing source ${id} for ${properties.id}`)
    return [id, sources[id]]
  }))
}

export function earlyEvidence({ eraId, id, reading = defaultChurchReading, water = 'working' }) {
  if (!earlyEditionIds.includes(eraId)) throw new Error('Unknown early edition: ' + eraId)
  if (!churchReadings.some(value => value === reading)) throw new Error('Unknown church reading: ' + reading)
  const scenario = waterLevels.find(value => value === water)
  if (!scenario) throw new Error('Unknown water scenario: ' + water)
  const site = earlySiteRecord(id, eraId, reading)
  if (site) {
    const { properties, sources } = site
    return { ...properties, eraId, areaIds: siteAreaIds(eraId, properties.id, properties.site), sources: citedSources(properties, sources) }
  }
  const ground = earlyLandscape(eraId, scenario).features.find(feature => feature.id === id)
  if (!ground) throw new Error(`No early feature ${id} in ${eraId} for reading ${reading}`)
  const { properties } = ground
  return { ...properties, eraId, water, areaIds: featureAreas(eraId, landscapeAreas[properties.zone], properties.zone),
    sources: citedSources(properties, earlyLandscapeSources) }
}

export function earlyInventory() {
  const sources = {}
  const rows = earlyReviewRows.map(row => ({
    ...row,
    review: reviewWithReportLinks(row.review, './'),
    featureIds: [],
    landscapeFeatureIds: [],
    alternatives: {},
    featureSources: {},
    sourceIds: [],
    eventIds: [],
    grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, 'N'])),
  }))
  const byKey = new Map(rows.map(row => [`${row.eraId}/${row.areaId}`, row]))
  function add(eraId, properties, areaIds, records, landscape = false) {
    const refs = Object.entries(citedSources(properties, records)).map(([id, source]) => {
      // The site packets can use the same source ID for distinct annotations.
      const key = landscape ? `landscape/${id}` : `site/${properties.site}/${id}`
      if (sources[key] && JSON.stringify(sources[key]) !== JSON.stringify(source)) {
        throw new Error('Conflicting early source: ' + key)
      }
      sources[key] = source
      return key
    })
    for (const areaId of areaIds) {
      const row = byKey.get(`${eraId}/${areaId}`)
      if (!row) throw new Error(`Unknown historical area ${areaId} for ${eraId}/${properties.id}`)
      const list = landscape ? row.landscapeFeatureIds : row.featureIds
      if (list.includes(properties.id)) throw new Error('Duplicate early feature: ' + properties.id)
      list.push(properties.id)
      // Church plans in c. 840 and the c. 540 Torcello houses appear only under their selected reading.
      const alternative = properties.reading ?? properties.alternative
      if (alternative) (row.alternatives[alternative] ??= []).push(properties.id)
      row.featureSources[properties.id] = refs
      row.sourceIds.push(...refs)
      addGrades(row, properties.grades, properties.id)
    }
  }
  for (const era of earlyEditionIds) {
    for (const [index, reading] of churchReadings.entries()) {
      for (const { properties } of earlySiteFeatures(era, reading).features) {
        if (index && !properties.reading) continue
        add(era, properties, siteAreaIds(era, properties.id, properties.site), earlySiteRecord(properties.id, era, reading).sources)
      }
    }
    for (const { properties } of earlyLandscape(era).features) {
      add(era, properties, featureAreas(era, landscapeAreas[properties.zone], properties.zone), earlyLandscapeSources, true)
    }
  }
  addMedievalBlocks(byKey)
  return { sources, rows: rows.map(row => ({
    ...row, sourceIds: [...new Set(row.sourceIds)].sort(), eventIds: [...new Set(row.eventIds)].sort(),
  })) }
}

export function publishedLateInventory() {
  const publication = JSON.parse(readFileSync(publicationFile, 'utf8'))
  const districts = readPublishedTracings(publication, file => readFileSync(new URL(file, districtDirectory), 'utf8'))
  return JSON.parse(traceAssets(districts).get('coverage.json'))
}

export function combinedInventory(early, late) {
  return {
    sources: late.sources,
    earlySources: early.sources,
    assets: {
      earlyCoverage: './early-coverage.json',
      lateCoverage: '../district-tracings/coverage.json',
      tracedExtents: './traced-extents.json',
      buildingDraws: './building-draws.json',
    },
    rows: [...early.rows, ...late.rows.map(row => ({
      ...row,
      review: reviewWithReportLinks(row.review, './'),
      assets: {
        traceRecord: row.traceRecord ? '../district-tracings/' + row.traceRecord : null,
        traceGeometry: row.traceGeometry ? '../district-tracings/' + row.traceGeometry : null,
      },
    }))],
  }
}

/** @returns {import('vite').Plugin} */
export function earlyCoveragePlugin() {
  return {
    name: 'dated-coverage-inventories',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const late = bundle[latePath]
        if (late?.type !== 'asset') throw new Error('Missing generated coverage: ' + latePath)
        const early = earlyInventory()
        this.emitFile({ type: 'asset', fileName: earlyPath, source: JSON.stringify(early) })
        const combined = combinedInventory(early, JSON.parse(Buffer.from(late.source).toString('utf8')))
        this.emitFile({ type: 'asset', fileName: combinedPath, source: JSON.stringify(combined) })
      },
    },
    configureServer(server) {
      let combined, early
      server.watcher.add([districtDirectory.pathname, publicationFile.pathname, ...medievalInputs])
      server.watcher.on('all', (_event, file) => {
        // The medieval exports and the register feed the early rows, so both inventories are rebuilt.
        if (medievalInputs.includes(file)) early = combined = undefined
        else if (file.startsWith(districtDirectory.pathname) || file === publicationFile.pathname) combined = undefined
      })
      server.middlewares.use((req, res, next) => {
        const path = req.url?.slice(1).split('?')[0]
        if (path !== earlyPath && path !== combinedPath) return next()
        early ??= earlyInventory()
        res.setHeader('Content-Type', 'application/json')
        if (path === earlyPath) return res.end(JSON.stringify(early))
        if (!combined) {
          combined = JSON.stringify(combinedInventory(early, publishedLateInventory()))
        }
        res.end(combined)
      })
    },
  }
}
