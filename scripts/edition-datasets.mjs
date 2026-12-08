// The editions that draw from each dataset of the map credit line (src/map-credits.js). An edition
// draws from a dataset when a record of something it draws cites a source at that dataset's URL.
// The city model draws the walls and their pipeline records, the detailed sites and the city GeoJSON
// surfaces, and the early editions their terrain, sites, block groups and canals. The tracing inspector
// replaces the city model with the dated tracings, so it has its own list.
import { readFileSync, readdirSync } from 'node:fs'
import { URL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { mapDatasets } from '../src/map-credits.js'
import { detailedSiteIds, evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyBlockEditions } from '../src/early-block-groups.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { readPublishedTracings } from './district-tracings.mjs'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root))
const editionOrder = [...earlyEditionIds, ...evidenceEditionIds]

/** @param {Iterable<[string, string | undefined]>} citations [edition id, source URL] pairs
 * @returns {Record<string, string[]>} for each dataset id, the editions that cite it, in timeline order */
export function datasetEditions(citations) {
  const editions = Object.fromEntries(mapDatasets.map(({ id }) => [id, new Set()]))
  for (const [edition, url] of citations)
    for (const { id, source } of mapDatasets) if (url && source.test(url)) editions[id].add(edition)
  return Object.fromEntries(Object.entries(editions).map(([id, cited]) =>
    [id, editionOrder.filter(edition => cited.has(edition))]))
}

const recordSources = record => record ? Object.values(record.attributes).flatMap(({ sourceIds }) => sourceIds) : []

function* tileProperties(directory) {
  for (const z of readdirSync(directory)) for (const x of readdirSync(new URL(z + '/', directory)))
    for (const y of readdirSync(new URL(z + '/' + x + '/', directory))) {
      const tile = new VectorTile(new Pbf(readFileSync(new URL(`${z}/${x}/${y}`, directory))))
      for (const layer of Object.values(tile.layers))
        for (let i = 0; i < layer.length; i++) yield layer.feature(i).properties
    }
}

/** @returns {Generator<[string, string | undefined]>} */
function* cityCitations() {
  const { records, references } = JSON.parse(String(read('research/data/period-city/tile-evidence.json')))
  const url = id => evidenceSources[id]?.url ?? references[id]?.url
  const seen = new Set()
  for (const p of tileProperties(new URL('public/city/tiles/', root))) {
    const key = String(p.evidence_id ?? p.building_id) + ' ' + p.height_source
    for (let edition = Number(p.first); edition <= Number(p.last); edition++) {
      if (seen.has(edition + ' ' + key)) continue
      seen.add(edition + ' ' + key)
      const era = evidenceEditionIds[edition]
      // A wall without a pipeline record keeps the reader record of its own ID.
      const record = typeof p.evidence_id === 'string' ? records[p.evidence_id] : undefined
      const ids = record ? Object.values(record.sources).flat() : recordSources(featureEvidence(era, String(p.building_id)))
      for (const id of [p.height_source, ...ids]) yield [era, url(id)]
    }
  }
  for (const era of evidenceEditionIds) for (const id of detailedSiteIds)
    for (const source of recordSources(featureEvidence(era, id))) yield [era, url(source)]
  for (const file of ['revisions', 'railway-1846', 'giudecca-1997']) {
    for (const { properties: p } of JSON.parse(String(read(`public/city/${file}.geojson`))).features)
      for (let edition = p.first; edition <= p.last; edition++) {
        const era = evidenceEditionIds[edition]
        for (const source of recordSources(featureEvidence(era, p.id))) yield [era, url(source)]
      }
  }
}

/** @returns {Generator<[string, string | undefined]>} */
function* tracingCitations() {
  const publication = JSON.parse(String(read('research/data/tracing-publication.json')))
  for (const { sources, features } of readPublishedTracings(publication, file => String(read('research/data/district-work/' + file))))
    for (const { properties: p } of features) for (let edition = p.first; edition <= p.last; edition++)
      for (const id of p.sourceIds) yield [evidenceEditionIds[edition], sources[id]?.url]
}

/** @returns {Generator<[string, string | undefined]>} */
function* earlyCitations() {
  const canals1200 = JSON.parse(String(gunzipSync(read('research/data/period-city/canals-c1200.geojson.gz')))).sources
  for (const era of earlyEditionIds) {
    // Before 900 the Rivoalto islands derive from the c. 1200 canals, so they draw on that layer's sources too.
    for (const { properties } of earlyLandscape(era).features) {
      for (const id of properties.sourceIds) {
        yield [era, earlyLandscapeSources[id]?.url]
        if (id === 'canals1200') for (const { url } of Object.values(canals1200)) yield [era, url]
      }
    }
    for (const { properties } of earlySiteFeatures(era).features) {
      const sources = earlySiteRecord(properties.id, era)?.sources ?? {}
      for (const id of properties.sourceIds ?? []) yield [era, sources[id]?.url]
    }
    if (!earlyBlockEditions.includes(era)) continue
    for (const kind of ['blocks', 'canals']) {
      const { sources } = JSON.parse(String(gunzipSync(read(`research/data/period-city/${kind}-${era}.geojson.gz`))))
      for (const { url } of Object.values(sources)) yield [era, url]
    }
  }
}

/** @returns {{model: Record<string, string[]>, tracings: Record<string, string[]>}} for each dataset id,
 * the editions whose model, or whose tracing inspector, draws from it */
export function editionDatasets() {
  return { model: datasetEditions([...cityCitations(), ...earlyCitations()]), tracings: datasetEditions(tracingCitations()) }
}
