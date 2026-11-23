import { Buffer } from 'node:buffer'
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { earlyCoverageRows } from '../src/early-editions.js'
import { readPublishedTracings, traceAssets } from './district-tracings.mjs'

const earlyPath = 'reviews/early-coverage.json'
const combinedPath = 'reviews/coverage.json'
const latePath = 'district-tracings/coverage.json'
const publicationFile = new URL('../data/tracing-publication.json', import.meta.url)
const districtDirectory = new URL('../data/district-work/', import.meta.url)
const pendingReview = () => ({ status: 'pending', reviewer: null, date: null, record: null })

function earlyInventory() {
  return {
    rows: earlyCoverageRows.map(row => ({
      ...row,
      review: { specialist: pendingReview(), italian: pendingReview(), ...row.review },
    })),
  }
}

function combinedInventory(early, late) {
  return {
    sources: late.sources,
    assets: {
      earlyCoverage: './early-coverage.json',
      lateCoverage: '../district-tracings/coverage.json',
      tracedExtents: './traced-extents.json',
      buildingDraws: './building-draws.json',
    },
    rows: [...early.rows, ...late.rows.map(row => ({
      ...row,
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
      let combined
      server.watcher.add([districtDirectory.pathname, publicationFile.pathname])
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(districtDirectory.pathname) || file === publicationFile.pathname) combined = undefined
      })
      server.middlewares.use((req, res, next) => {
        const path = req.url?.slice(1).split('?')[0]
        if (path !== earlyPath && path !== combinedPath) return next()
        const early = earlyInventory()
        res.setHeader('Content-Type', 'application/json')
        if (path === earlyPath) return res.end(JSON.stringify(early))
        if (!combined) {
          const publication = JSON.parse(readFileSync(publicationFile, 'utf8'))
          const districts = readPublishedTracings(publication, file => readFileSync(new URL(file, districtDirectory), 'utf8'))
          const late = JSON.parse(traceAssets(districts).get('coverage.json'))
          combined = JSON.stringify(combinedInventory(early, late))
        }
        res.end(combined)
      })
    },
  }
}
