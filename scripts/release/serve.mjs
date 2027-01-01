import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, readlink, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { argv, stdout } from 'node:process'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL, URL } from 'node:url'
import { documentPage, lasting, pageCache, publicPage } from './pages.mjs'

const manifest = '/collection-manifest.json'
export const lagoon = '/modern/lagoon-context.geojson'
// CloudFront compresses only the types on its list, which lacks application/geo+json and application/x-protobuf.
export const types = {
  '.css': 'text/css; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.geojson': 'application/json',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.pbf': 'application/protobuf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
}
export const immutable = 'public, max-age=31536000, immutable'
/** @param {string} asset the file's path in its release, from the slash */
export const cacheControl = asset => lasting.includes(asset) ? 'public, max-age=3600' : immutable

// The headers this server sends for each file to a browser that accepts gzip.
// CloudFront cannot negotiate the lagoon context's sidecar, so where the build
// has one, its gzipped bytes are stored in the context's place.
export function objectHeaders(path, paths) {
  const cache = cacheControl('/' + path)
  if ('/' + path === lagoon && paths.includes(path + '.gz')) return { type: types['.geojson'], cache, encoding: 'gzip' }
  if (path.endsWith('.json.gz')) return { type: types['.json'], cache, encoding: 'gzip' }
  return { type: types[extname(path)] || 'application/octet-stream', cache }
}

/**
 * The large data folders that most releases leave as they are, each with the address that holds it: its files are
 * stored again as releases/<id>/<folder>/..., beside the releases, and plain pages load them from there. The id is a
 * hash of the files and the headers they are stored with, so an address never changes what it answers.
 * @param {[string, string][]} files the manifest's paths and hashes
 */
export function stableFolders(files) {
  const folders = {}
  for (const folder of ['city', 'modern', 'roofscape']) {
    const held = files.filter(([path]) => path.startsWith(folder + '/'))
    const paths = held.map(([path]) => path)
    if (held.length) folders[folder] = createHash('sha256')
      .update(JSON.stringify(held.map(([path, hash]) => [path, hash, objectHeaders(path, paths)]))).digest('hex')
  }
  return folders
}

function reply(response, status, headers = {}) {
  response.writeHead(status, { 'Cache-Control': 'no-store', ...headers }).end()
}

function acceptsGzip(header = '') {
  let wildcard = false
  for (const entry of header.split(',')) {
    const match = entry.trim().match(/^(gzip|\*)\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?$/i)
    if (!match) continue
    const [, coding, quality = '1'] = match
    const accepted = Number(quality) > 0
    if (coding !== '*') return accepted
    wildcard = accepted
  }
  return wildcard
}

export function createStageServer(directory) {
  const stage = resolve(directory)
  return createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method))
      return reply(response, 405, { Allow: 'GET, HEAD' })
    let path, search
    try {
      const url = new URL(request.url, 'http://localhost')
      path = decodeURIComponent(url.pathname)
      search = url.search
      if (/[\\\0]/.test(path) || path.split('/').some(part => part === '.' || part === '..'))
        return reply(response, 400)
    } catch {
      return reply(response, 400)
    }

    try {
      const current = documentPage(path) || (path === manifest && manifest)
      if (current || lasting.includes(path)) {
        const target = await readlink(join(stage, 'current')).catch(error => {
          if (error.code !== 'ENOENT') throw error
          return ''
        })
        if (!/^releases\/[a-f0-9]{64}$/.test(target)) return reply(response, 503)
        if (current) {
          const page = current !== manifest &&
            publicPage(await readFile(join(stage, target, current, 'index.html'), 'utf8'), target.slice('releases/'.length), current,
              stableFolders(JSON.parse(await readFile(join(stage, target, manifest), 'utf8')).files))
          if (!page) return reply(response, 307, { Location: '/' + target + current + search })
          // The pages build some links from their own address, so it needs its slash.
          if (path !== current) return reply(response, 307, { Location: current + search })
          response.writeHead(200, {
            'Cache-Control': pageCache,
            'Content-Length': Buffer.byteLength(page),
            'Content-Type': types['.html'],
          })
          return response.end(request.method === 'HEAD' ? undefined : page)
        }
        path = '/' + target + path
      }

      const release = path.match(/^\/releases\/([a-f0-9]{64})(\/.*)?$/)
      if (!release) return reply(response, 404)
      const [, version, asset = ''] = release
      const document = documentPage(asset || '/')
      if (document && asset !== document)
        return reply(response, 308, { Location: '/releases/' + version + document + search, 'Cache-Control': immutable })
      const file = join(stage, 'releases', version, document ? document + 'index.html' : asset)
      const info = await stat(file)
      if (!info.isFile()) return reply(response, 404)
      const sidecar = asset === lagoon && await stat(file + '.gz').catch(error => {
        if (error.code !== 'ENOENT') throw error
      })
      const varies = sidecar && sidecar.isFile()
      const compressed = varies && acceptsGzip(request.headers['accept-encoding'])
      const explicitGzip = file.endsWith('.json.gz')
      response.writeHead(200, {
        'Cache-Control': cacheControl(asset),
        'Content-Length': compressed ? sidecar.size : info.size,
        'Content-Type': types[explicitGzip ? '.json' : extname(file)] || 'application/octet-stream',
        ...(compressed || explicitGzip ? { 'Content-Encoding': 'gzip' } : {}),
        ...(varies ? { Vary: 'Accept-Encoding' } : {}),
      })
      if (request.method === 'HEAD') return response.end()
      await pipeline(createReadStream(compressed ? file + '.gz' : file), response)
    } catch (error) {
      if (response.headersSent) response.destroy(error)
      else reply(response, ['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500)
    }
  })
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const port = Number(argv[3] || 4189)
  if (!argv[2] || argv.length > 4 || !Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Usage: node scripts/release/serve.mjs <staging-dir> [port]')
  createStageServer(argv[2]).listen(port, '127.0.0.1', () => {
    stdout.write(`Atlas staging is listening at http://127.0.0.1:${port}/\n`)
  })
}
