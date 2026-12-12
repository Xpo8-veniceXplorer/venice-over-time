import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { URL } from 'node:url'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import { districtTraceBounds as bounds } from '../src/district-tracings.js'
import { productionAreas, evidenceAttributes, coverageRows, evidenceSources } from '../src/city-evidence.js'
import { editionSlot } from '../src/evidence-editions.js'

const sourceDir = new URL('../research/data/district-work/', import.meta.url)
const world = [-180, -85, 180, 85]
const signed = text => typeof text === 'string' && text.trim().length > 0
const translated = value => value && signed(value.en) && signed(value.it)
const project = (lng, lat, z) => [
  Math.floor((lng + 180) / 360 * 2 ** z),
  Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 2 ** (z - 1)),
]

export function reviewWithReportLinks(review, reviewsDirectory) {
  // Keep the original citation and add a link relative to the coverage file.
  return Object.fromEntries(Object.entries(review).map(([stage, decision]) => {
    const report = decision.record?.match(/^\/reviews\/([a-z0-9/-]+\.json)$/)?.[1]
    return [stage, report ? { ...decision, recordHref: reviewsDirectory + report } : decision]
  }))
}

export function traceAssets(districts) {
  const assets = new Map(), ids = new Set(), index = [], features = []
  const catalogs = new Map()
  for (const { area, sources, features: traces } of districts) {
    if (!Object.hasOwn(productionAreas, area))
      throw new Error('Unknown production area: ' + area)
    const catalog = catalogs.get(area) ?? { sources:{}, records:{} }
    for (const [key, source] of Object.entries(sources)) {
      if (catalog.sources[key] && JSON.stringify(catalog.sources[key]) !== JSON.stringify(source)) throw new Error('Conflicting source: ' + key)
      catalog.sources[key] = source
    }
    const records = catalog.records
    for (const { properties: p, geometry } of traces) {
      const boundsOfFeature = [world[2], world[3], world[0], world[1]]
      if (!p.id.startsWith(area + '-') || ids.has(p.id) || !translated(p.label) || !translated(p.note) ||
          !Number.isInteger(p.first) || !Number.isInteger(p.last) || p.first < 0 || p.last > 7 || p.first > p.last ||
          !['land','water','block','building','shoreline'].includes(p.kind) || !Number.isFinite(p.height) || p.height < 0 ||
          !p.sourceIds?.length || !p.sourceIds.every(id => sources[id]?.url?.startsWith('https://') && signed(sources[id].rights)) ||
          !evidenceAttributes.every(attr => /^[ABCD]$/.test(p.grades[attr])))
        throw new Error('Invalid district trace or evidence: ' + p.id)
      if (p.grades.height === 'D' && p.height > 0)
        throw new Error('Unsupported tracing height: ' + p.id)
      const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : []
      const line = p.kind === 'shoreline' && geometry.type === 'LineString' && p.height === 0
      if (line) {
        if (geometry.coordinates.length < 2) throw new Error('Short shoreline: ' + p.id)
        for (const point of geometry.coordinates) extendBounds(point)
      } else if (p.kind === 'shoreline' || !polygons.length) throw new Error('Invalid trace geometry: ' + p.id)
      for (const polygon of polygons) {
        if (!polygon.length) throw new Error('Empty polygon: ' + p.id)
        for (const ring of polygon) {
          if (ring.length < 4 || ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1])
            throw new Error('Open ring: ' + p.id)
          for (const point of ring) extendBounds(point)
        }
      }
      function extendBounds([x,y]) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || x < bounds[0] || x > bounds[2] || y < bounds[1] || y > bounds[3])
          throw new Error('Out-of-bounds coordinate: ' + p.id)
        boundsOfFeature[0] = Math.min(boundsOfFeature[0],x)
        boundsOfFeature[1] = Math.min(boundsOfFeature[1],y)
        boundsOfFeature[2] = Math.max(boundsOfFeature[2],x)
        boundsOfFeature[3] = Math.max(boundsOfFeature[3],y)
      }
      const { id, kind, height, first, last, label } = p
      ids.add(id)
      records[id] = p
      index.push({ area, id, first, last, label, bounds: boundsOfFeature })
      features.push({ type: 'Feature', properties: { area, id, kind, height, first, last }, geometry })
    }
    catalogs.set(area, catalog)
  }
  for (const [area, catalog] of catalogs) {
    assets.set(area + '.json', JSON.stringify(catalog))
    const local = features.filter(f => f.properties.area === area)
    assets.set(area + '.geojson', JSON.stringify({type:'FeatureCollection', sources:catalog.sources,
      features:local.map(f => ({type:'Feature', properties:catalog.records[f.properties.id], geometry:f.geometry}))}))
  }
  assets.set('index.json', JSON.stringify(index))
  const rows = coverageRows.map(row => {
    const edition = editionSlot(row.eraId)
    const traces = index.filter(f => f.area === row.areaId && f.first <= edition && edition <= f.last)
    return {
      ...row,
      review: reviewWithReportLinks(row.review, '../reviews/'),
      ...(row.fixedPacketAudit && {
        fixedPacketAudit: { ...row.fixedPacketAudit, recordHref: '..' + row.fixedPacketAudit.record },
      }),
      ...(row.fixedAudit && {
        fixedAudit: { ...row.fixedAudit, recordHref: '..' + row.fixedAudit.record },
      }),
      traceRecord: traces.length ? row.areaId + '.json' : null,
      traceGeometry: traces.length ? row.areaId + '.geojson' : null,
      tracedFeatures: traces.map(f => f.id),
    }
  })
  assets.set('coverage.json', JSON.stringify({sources:evidenceSources, rows}))
  const tiles = new GeoJSONVT({type: 'FeatureCollection', features}, { maxZoom: 15, extent: 4096, tolerance: 0.5 })
  for (let z = 11; z <= 15; z++) {
    const [left, bottom] = project(bounds[0], bounds[1], z)
    const [right, top] = project(bounds[2], bounds[3], z)
    for (let x = left; x <= right; x++) for (let y = top; y <= bottom; y++) {
      const tile = tiles.getTile(z,x,y)
      assets.set(`tiles/${z}/${x}/${y}.pbf`, fromGeojsonVt(tile ? {traces:tile} : {}, {extent:4096, version:2}))
    }
  }
  return assets
}

const publicationFile = new URL('../research/data/tracing-publication.json', import.meta.url)
const geometryTerms = new Set(['Public domain','CC0 1.0','No known restrictions','CC BY 4.0','CC BY 3.0','ODbL 1.0','IODL 2.0'])

export function readPublishedTracings(publication, readPacket) {
  return Object.entries(publication).map(([file, { sha256, geometrySources }]) => {
    if (!/^[a-z0-9-]+\.json$/.test(file)) throw new Error('Invalid tracing filename: ' + file)
    const bytes = readPacket(file)
    if (createHash('sha256').update(bytes).digest('hex') !== sha256)
      throw new Error('Tracing packet changed since its publication check: ' + file)
    const packet = JSON.parse(bytes)
    for (const [id, terms] of Object.entries(geometrySources)) {
      if (!packet.sources[id] || !geometryTerms.has(terms))
        throw new Error('Missing geometry reuse terms: ' + file + ' / ' + id)
      packet.sources[id].geometryLicense = terms
    }
    for (const feature of packet.features) {
      const record = feature.properties
      const primary = record.geometrySourceIds ?? [record.sourceIds[0]]
      if (!primary.length || !primary.every(id => record.sourceIds.includes(id) && Object.hasOwn(geometrySources, id)))
        throw new Error('Missing cited geometry source: ' + record.id)
      record.geometrySourceIds = primary
    }
    return packet
  })
}

function loadDistricts() {
  return readPublishedTracings(JSON.parse(readFileSync(publicationFile, 'utf8')),
    file => readFileSync(new URL(file, sourceDir), 'utf8'))
}

export function districtTracingPlugin() {
  const prefix = 'district-tracings/'
  return {
    name: 'dated-district-tracings',
    generateBundle() {
      for (const [name, source] of traceAssets(loadDistricts()))
        this.emitFile({type:'asset', fileName:prefix + name, source})
    },
    configureServer(server) {
      let assets
      server.watcher.add([sourceDir.pathname, publicationFile.pathname])
      server.watcher.on('all', (_event, file) => {
        if (file.includes('/data/district-work/') || file === publicationFile.pathname) assets = undefined
      })
      server.middlewares.use('/district-tracings', (req, res, next) => {
        assets ??= traceAssets(loadDistricts())
        const name = req.url.slice(1).split('?')[0]
        if (!assets.has(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.geojson') ? 'application/geo+json' : name.endsWith('.json') ? 'application/json' : 'application/x-protobuf')
        res.end(assets.get(name))
      })
    },
  }
}
