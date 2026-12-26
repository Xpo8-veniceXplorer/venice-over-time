import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { evidenceAttributes } from '../src/city-evidence.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeBounds, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { churchReadings, defaultChurchReading, waterLevels } from '../src/state.js'
import { earlyEvidence, earlyInventory } from './early-coverage.mjs'

const auditPath = 'reviews/early-polygon-audit.json'
const siteEditions = ['421', 'c540', 'c700', 'c840']
const [west, south, east, north] = earlyLandscapeBounds
const metresPerDegree = Math.PI * 6371008.8 / 180
const areaScale = metresPerDegree ** 2 * Math.cos((south + north) * Math.PI / 360)
const extentAreaM2 = (east - west) * (north - south) * areaScale
const coordinateKey = point => point.join(',')
const rounded = value => Math.round(value * 100) / 100
const classes = ['channel', 'mudflat', 'marsh', 'land']

// Use the same local area reference as the landform generator. The result is
// an engineering consistency check on model polygons, not a land survey.
function polygonArea(rings) {
  return rings.reduce((total, ring, index) => {
    const twiceArea = ring.slice(1).reduce((area, [x, y], i) => {
      const [prevX, prevY] = ring[i]
      return area + (prevX - west) * (y - south) - (x - west) * (prevY - south)
    }, 0)
    return total + (index === 0 ? 1 : -1) * Math.abs(twiceArea) * areaScale / 2
  }, 0)
}

function checkParts(geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates]
    : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
  return polygons.map((rings, index) => {
    const errors = []
    if (!rings.length) errors.push('missing-exterior-ring')
    for (const ring of rings) {
      if (ring.length < 4 || coordinateKey(ring[0]) !== coordinateKey(ring.at(-1))) {
        errors.push('open-or-short-ring')
      }
      if (ring.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y) || x < west || x > east || y < south || y > north)) {
        errors.push('coordinate-outside-extent')
      }
    }
    const areaM2 = polygonArea(rings)
    if (!(areaM2 > 0)) errors.push('nonpositive-area')
    const bounds = rings.flat().reduce(([left, bottom, right, top], [x, y]) =>
      [Math.min(left, x), Math.min(bottom, y), Math.max(right, x), Math.max(top, y)],
    [Infinity, Infinity, -Infinity, -Infinity])
    return {
      part: index + 1, ringCount: rings.length, vertexCount: rings.reduce((count, ring) => count + ring.length, 0),
      bounds, areaM2, errors: [...new Set(errors)],
    }
  })
}

// A site marker stands where the evidence gives a position but no plan. It is one point at ground level, and it
// grades only its position and date.
function locatorErrors({ geometry, properties: { height, base = 0, grades } }) {
  const errors = []
  const point = geometry.type === 'Point' ? geometry.coordinates : []
  const [x, y] = point
  if (point.length !== 2 || !point.every(Number.isFinite) || x < west || x > east || y < south || y > north) {
    errors.push('invalid-locator-point')
  }
  if (height !== 0 || base !== 0) errors.push('locator-with-height')
  if (evidenceAttributes.some(attribute =>
    !(attribute === 'position' || attribute === 'date' ? /^[ACD]$/ : /^N$/).test(grades[attribute]))) {
    errors.push('invalid-locator-grade')
  }
  return errors
}

function checkRecord(feature, era, rowSet, sources, { reading = defaultChurchReading, landscape = false }) {
  const { id, grades, label, note } = feature.properties
  const evidence = earlyEvidence({ eraId: era, id, reading })
  const owningRows = rowSet.filter(row => (landscape ? row.landscapeFeatureIds : row.featureIds).includes(id))
  const areaIds = owningRows.map(row => row.areaId)
  const sourceIds = [...new Set(owningRows.flatMap(row => row.featureSources[id] ?? []))]
  const errors = []
  if (!areaIds.length || JSON.stringify([...areaIds].sort()) !== JSON.stringify([...evidence.areaIds].sort())) {
    errors.push('coverage-owner-mismatch')
  }
  if (!sourceIds.length || sourceIds.some(id => !sources[id]?.url) ||
    Object.keys(evidence.sources).length !== evidence.sourceIds.length ||
    Object.values(evidence.sources).some(source => !sourceIds.some(id => sources[id] === source))) {
    errors.push('missing-or-different-source')
  }
  if (!label?.en || !label.it || (!landscape && (!note?.en || !note.it))) errors.push('missing-translation')
  const polygons = checkParts(feature.geometry)
  if (!landscape && feature.properties.kind === 'locator') {
    errors.push(...locatorErrors(feature))
  } else {
    const invalidGrade = evidenceAttributes.some(attribute =>
      !(attribute === 'roof' && grades.roof === 'N') && !/^[ACD]$/.test(grades[attribute]))
    if (invalidGrade) errors.push(landscape ? 'invalid-terrain-grade' : 'invalid-pre-900-grade')
    if (!polygons.length) errors.push('missing-polygon')
  }
  const placeholderAttributes = evidenceAttributes.filter(attribute => grades[attribute] === 'D')
  return {
    id, label, areaIds, sourceIds, grades, placeholderAttributes,
    polygons, errors,
  }
}

function sourcesFor(ids, sources) {
  return Object.fromEntries(ids.map(id => [id, sources[id]]))
}

function classify(surface, water) {
  const relative = Math.round((surface - water) * 10000) / 10000
  if (relative >= 0.3) return 'land'
  if (relative >= 0) return 'marsh'
  if (relative >= -0.5) return 'mudflat'
  return 'channel'
}

function pointInPolygon([x, y], rings) {
  const insideRing = ring => ring.slice(1).reduce((inside, [x2, y2], index) => {
    const [x1, y1] = ring[index]
    return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !inside : inside
  }, false)
  return insideRing(rings[0]) && !rings.slice(1).some(insideRing)
}

export function checkSite(feature, era, rows, sources, reading = defaultChurchReading) {
  const { properties } = feature
  const record = checkRecord(feature, era, rows, sources, { reading })
  // Before 900 a building may show schematic massing with height D (owner's rule, 27 Nov).
  // Any other record with height D stays flat.
  if (!Number.isFinite(properties.height) || properties.height < (properties.base ?? 0) ||
      !Number.isFinite(properties.base ?? 0) ||
      (properties.grades.height === 'D' && properties.height !== 0 && properties.kind !== 'building')) {
    record.errors.push('inconsistent-extrusion')
  }
  return {
    ...record, site: properties.site, reading: properties.reading ?? properties.alternative ?? null, kind: properties.kind,
    baseM: properties.base ?? 0, heightM: properties.height, note: properties.note,
  }
}

function siteRecords(era, rows, sources) {
  const records = []
  for (const [index, reading] of churchReadings.entries()) {
    for (const feature of earlySiteFeatures(era, reading).features) {
      if (index && !feature.properties.reading) continue
      records.push(checkSite(feature, era, rows, sources, reading))
    }
  }
  return records
}

function terrainRecords(era, rows, sources) {
  const levels = earlySeaLevels[era]
  const working = earlyLandscape(era).features
  const byScenario = Object.fromEntries(waterLevels.map(water => [
    water, new Map(earlyLandscape(era, water).features.map(feature => [feature.id, feature])),
  ]))
  const records = working.map(feature => {
    const { id, geometry, properties } = feature
    const record = checkRecord(feature, era, rows, sources, { landscape: true })
    const scenarios = Object.fromEntries(waterLevels.map(water => {
      const actual = byScenario[water].get(id)
      const observed = actual?.properties.classification
      const expected = classify(properties.surfaceM, levels[water])
      if (observed !== expected || !Number.isFinite(properties.surfaceM)) record.errors.push('water-class-mismatch:' + water)
      if (JSON.stringify(actual?.geometry) !== JSON.stringify(geometry) ||
          actual?.properties.surfaceM !== properties.surfaceM) record.errors.push('scenario-terrain-mismatch:' + water)
      return [water, { waterM: levels[water], classification: observed ?? null, expected }]
    }))
    const sensitive = scenarios.low.classification !== scenarios.high.classification
    if (sensitive !== properties.uncertain || properties.kind !== (sensitive ? 'uncertain' : scenarios.working.classification)) {
      record.errors.push('sensitivity-display-mismatch')
    }
    return {
      ...record, zone: properties.zone, basis: properties.basis, surfaceM: properties.surfaceM,
      scenarios, sensitive,
    }
  })
  return { records, working, byScenario }
}

function checkAbsences(era, rows, sites, working) {
  const unbuiltAreas = rows.filter(row => !row.featureIds.length).map(({ areaId, gaps }) => ({ areaId, gaps }))
  const checks = []
  for (const areaId of ['rivoalto', 'lido-mainland-edge']) {
    if (areaId === 'rivoalto' && era !== '421' && era !== 'c540') continue
    const modeledSites = sites.filter(record => record.areaIds.includes(areaId)).length
    checks.push({ id: areaId, modeledSites, expectedSiteCount: 0, passed: modeledSites === 0 })
  }
  if (era !== 'c840') {
    const modeledSites = sites.filter(record => record.site === 'ducal-centre').length
    checks.push({ id: 'ducal-centre', modeledSites, expectedSiteCount: 0, passed: modeledSites === 0 })
  }
  if (era === '421' || era === 'c540') {
    // Before 900 each terrain zone is one multipolygon record.
    const cells = working.filter(({ geometry }) => (geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates])
      .some(rings => pointInPolygon([12.33594, 45.43805], rings)))
    const cell = cells[0]
    checks.push({
      id: 'rialto-anchor', coordinate: [12.33594, 45.43805], terrainId: cell?.id ?? null,
      classification: cell?.properties.classification ?? null,
      passed: cells.length === 1 && cell.properties.classification === 'channel',
    })
  }
  return { unbuiltAreas, checks }
}

export function auditEarlyPolygons() {
  const inventory = earlyInventory()
  const allSourceIds = new Set()
  const results = earlyEditionIds.map(eraId => {
    const rows = inventory.rows.filter(row => row.eraId === eraId)
    const siteAudit = siteEditions.includes(eraId)
    const sites = siteAudit ? siteRecords(eraId, rows, inventory.sources) : []
    const { records: terrain, working, byScenario } = terrainRecords(eraId, rows, inventory.sources)
    const records = [...sites, ...terrain]
    records.flatMap(record => record.sourceIds).forEach(id => allSourceIds.add(id))
    const water = earlySeaLevels[eraId]
    const waterSourceIds = water.sourceIds.map(id => 'landscape/' + id)
    waterSourceIds.forEach(id => allSourceIds.add(id))
    const terrainArea = terrain.reduce((sum, record) => sum + record.polygons.reduce((m2, part) => m2 + part.areaM2, 0), 0)
    const sensitivityArea = terrain.filter(record => record.sensitive)
      .reduce((sum, record) => sum + record.polygons.reduce((m2, part) => m2 + part.areaM2, 0), 0)
    const areaError = terrainArea - extentAreaM2
    const sensitivityError = sensitivityArea - water.uncertaintyAreaM2
    const absence = siteAudit ? checkAbsences(eraId, rows, sites, working) : { unbuiltAreas: [], checks: [] }
    const errors = []
    if (!(water.low < water.working && water.working < water.high)) errors.push('water-scenario-order')
    if (Math.abs(areaError) >= 1) errors.push('terrain-area-total')
    if (Math.abs(sensitivityError) >= 1) errors.push('sensitivity-area-total')
    if (waterSourceIds.some(id => !earlyLandscapeSources[id.slice('landscape/'.length)]?.url)) errors.push('missing-water-source')
    if (waterLevels.some(water => byScenario[water].size !== working.length) ||
        new Set(working.map(feature => feature.id)).size !== working.length) errors.push('terrain-id-count')
    if (new Set(sites.map(record => record.id)).size !== sites.length) errors.push('site-id-count')
    if (absence.checks.some(check => !check.passed)) errors.push('absence-check')
    const placeholderSites = sites.filter(record => record.placeholderAttributes.length)
    const geometryErrors = records.filter(record => record.errors.length || record.polygons.some(part => part.errors.length)).length
    return {
      eraId, siteAudit, errors, water: { ...water, sourceIds: waterSourceIds },
      review: Object.fromEntries(rows.map(row => [row.areaId, row.review])),
      totals: {
        sites: sites.length,
        sitePolygons: sites.reduce((sum, record) => sum + record.polygons.length, 0),
        alternativeFeatures: sites.filter(record => record.reading).length,
        sitesWithPlaceholderAttributes: placeholderSites.length,
        terrainPolygons: terrain.length,
        sensitivityPolygons: terrain.filter(record => record.sensitive).length,
        terrainAreaM2: rounded(terrainArea), areaErrorM2: rounded(areaError),
        sensitivityAreaM2: rounded(sensitivityArea), sensitivityErrorM2: rounded(sensitivityError),
        geometryErrors,
        waterClasses: Object.fromEntries(waterLevels.map(water => [water, Object.fromEntries(classes
          .map(kind => [kind, terrain.filter(record => record.scenarios[water].classification === kind).length]))])),
      },
      ...absence, sites, terrain,
    }
  })
  const waterSources = Object.fromEntries(Object.entries(earlyLandscapeSources).map(([id, record]) => ['landscape/' + id, record]))
  return {
    format: 1,
    purpose: 'Engineering consistency and source attribution. Historical and archaeology review are separate.',
    gradeInterpretation: {
      A: 'Measurement cited for this attribute; measurement acceptance is outside this audit.',
      B: 'Period depiction; unavailable for these editions.',
      C: 'Inferred or approximate attribute.',
      D: 'Unresolved or schematic attribute.',
      N: 'Not applicable to this feature.',
    },
    extent: earlyLandscapeBounds, extentAreaM2: rounded(extentAreaM2),
    sources: sourcesFor([...allSourceIds].sort(), { ...inventory.sources, ...waterSources }),
    editions: results,
  }
}

/** @returns {import('vite').Plugin} */
export function earlyPolygonAuditPlugin() {
  return {
    name: 'early-polygon-audit',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: auditPath, source: JSON.stringify(auditEarlyPolygons()) })
    },
    configureServer(server) {
      let report
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/' + auditPath) return next()
        report ??= JSON.stringify(auditEarlyPolygons())
        res.setHeader('Content-Type', 'application/json')
        res.end(report)
      })
    },
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const audit = auditEarlyPolygons()
  process.stdout.write(JSON.stringify(audit, null, 2) + '\n')
  if (audit.editions.some(edition => edition.errors.length || edition.totals.geometryErrors)) process.exitCode = 1
}
