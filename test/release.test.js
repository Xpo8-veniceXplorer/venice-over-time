import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { request } from 'node:http'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { writeManifest } from '../scripts/release/collection.mjs'
import { createStageServer, stableFolders } from '../scripts/release/serve.mjs'
import { pageFolders } from '../scripts/release/pages.mjs'
import { stageCollection } from '../scripts/release/stage.mjs'

test('publish two collections, reject damaged assets and restore both language pages together', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  try {
    await mkdir(join(build, 'it'), { recursive: true })
    const versions = []
    for (const edition of ['first', 'second']) {
      for (const page of ['index.html', 'it/index.html']) await writeFile(join(build, page), edition)
      const version = await writeManifest(build)
      versions.push(version)
      assert.equal(await stageCollection(build, stage), version)
    }
    await writeFile(join(build, 'index.html'), 'damaged')
    await assert.rejects(stageCollection(build, stage), /differ/)
    assert.equal(await readFile(join(stage, 'current/index.html'), 'utf8'), 'second')
    await stageCollection(versions[0], stage)
    for (const page of ['index.html', 'it/index.html'])
      assert.equal(await readFile(join(stage, 'current', page), 'utf8'), 'first')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('serve verified release bytes and keep only entry point redirects mutable', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  const server = createStageServer(stage)
  try {
    await mkdir(join(build, 'it'), { recursive: true })
    await mkdir(join(build, 'roofscape'))
    await writeFile(join(build, 'index.html'), 'English')
    await writeFile(join(build, 'it/index.html'), 'Italiano')
    await writeFile(join(build, 'roofscape/index.json'), '{"release":"first"}')
    await writeFile(join(build, 'roofscape/chunk.json.gz'), gzipSync('{"release":"first"}'))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    assert.equal((await fetch(origin)).status, 503)

    const version = await writeManifest(build)
    await stageCollection(build, stage)
    const prefix = '/releases/' + version
    const alias = await fetch(origin + '/it?view=3d', { redirect: 'manual' })
    assert.equal(alias.status, 307)
    assert.equal(alias.headers.get('location'), prefix + '/it/?view=3d')
    assert.equal(alias.headers.get('cache-control'), 'no-store')
    assert.equal(await (await fetch(origin + alias.headers.get('location'))).text(), 'Italiano')
    const manifest = await fetch(origin + '/collection-manifest.json')
    assert.equal(manifest.url, origin + prefix + '/collection-manifest.json')
    assert.equal(await manifest.text(), await readFile(join(build, 'collection-manifest.json'), 'utf8'))

    const roofIndex = await fetch(origin + prefix + '/roofscape/index.json')
    assert.equal(roofIndex.headers.get('content-encoding'), null)
    assert.deepEqual(await roofIndex.json(), { release: 'first' })
    const chunkPath = prefix + '/roofscape/chunk.json.gz'
    const headers = { 'Accept-Encoding': 'identity' }
    const head = await fetch(origin + chunkPath, { method: 'HEAD', headers })
    assert.equal(head.headers.get('cache-control'), 'public, max-age=31536000, immutable')
    assert.equal(head.headers.get('content-type'), 'application/json')
    assert.equal(head.headers.get('content-encoding'), 'gzip')
    assert.equal(await head.text(), '')
    assert.equal(head.headers.get('vary'), null)
    assert.deepEqual(await (await fetch(origin + chunkPath, { headers })).json(), { release: 'first' })
    for (const path of ['/roofscape/chunk.json.gz', '/current/index.html', prefix + '/absent.js'])
      assert.equal((await fetch(origin + path)).status, 404)
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(root, { recursive: true, force: true })
  }
})

test('staged releases share the address of a folder that did not change, and each keeps its own copy', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  const server = createStageServer(stage)
  try {
    for (const directory of ['it', 'city', 'roofscape']) await mkdir(join(build, directory), { recursive: true })
    for (const page of ['index.html', 'it/index.html']) await writeFile(join(build, page), '<html data-release="">')
    await writeFile(join(build, 'city/a.json'), 'city')
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    const seen = []
    for (const roofs of ['first', 'second']) {
      await writeFile(join(build, 'roofscape/index.json'), roofs)
      const version = await writeManifest(build)
      await stageCollection(build, stage)
      const folders = pageFolders(await (await fetch(origin + '/it/')).text())
      assert.deepEqual(folders, stableFolders(JSON.parse(await readFile(join(build, 'collection-manifest.json'), 'utf8')).files))
      assert.equal(await (await fetch(`${origin}/releases/${version}/city/a.json`)).text(), 'city')
      // As in the bucket, a folder's address holds that folder alone.
      assert.equal((await fetch(`${origin}/releases/${folders.city}/roofscape/index.json`)).status, 404)
      seen.push({ version, folders })
    }
    const [first, second] = seen
    assert.equal(first.folders.city, second.folders.city)
    for (const [{ folders }, roofs] of [[first, 'first'], [second, 'second']]) {
      assert.equal(await (await fetch(`${origin}/releases/${folders.city}/city/a.json`)).text(), 'city')
      assert.equal(await (await fetch(`${origin}/releases/${folders.roofscape}/roofscape/index.json`)).text(), roofs)
    }
    await stageCollection(first.version, stage)
    assert.deepEqual(pageFolders(await (await fetch(origin)).text()), first.folders)
    await assert.rejects(stageCollection(first.folders.city, stage), 'a folder is not a release')
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(root, { recursive: true, force: true })
  }
})

async function transfer(url, method, acceptEncoding) {
  const headers = acceptEncoding === undefined ? {} : { 'Accept-Encoding': acceptEncoding }
  const response = await new Promise((resolve, reject) => {
    request(url, { method, headers }, resolve).once('error', reject).end()
  })
  const chunks = []
  for await (const chunk of response) chunks.push(chunk)
  return { status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }
}

test('negotiate manifested lagoon gzip on GET and HEAD while older releases still serve identity', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  const server = createStageServer(stage)
  const lagoon = 'modern/lagoon-context.geojson'
  const source = Buffer.from('{"type":"FeatureCollection","features":[]}\n')
  const gzip = gzipSync(source, { level: 9 })
  try {
    await mkdir(join(build, 'it'), { recursive: true })
    await mkdir(join(build, 'modern'))
    await writeFile(join(build, 'index.html'), 'English')
    await writeFile(join(build, 'it/index.html'), 'Italiano')
    await writeFile(join(build, lagoon), source)
    const prior = await writeManifest(build)
    await stageCollection(build, stage)

    const sidecarPath = join(build, lagoon + '.gz')
    await writeFile(sidecarPath, gzip)
    await assert.rejects(stageCollection(build, stage), /differ/)
    const version = await writeManifest(build)
    assert.notEqual(version, prior)
    const { files } = JSON.parse(await readFile(join(build, 'collection-manifest.json'), 'utf8'))
    const expectedHashes = [source, gzip].map(bytes => createHash('sha256').update(bytes).digest('hex'))
    const inventory = new Map(files)
    assert.deepEqual([inventory.get(lagoon), inventory.get(lagoon + '.gz')], expectedHashes)
    await writeFile(sidecarPath, 'damaged')
    await assert.rejects(stageCollection(build, stage), /differ/)
    await writeFile(sidecarPath, gzip)
    assert.equal(await stageCollection(build, stage), version)

    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const releases = 'http://127.0.0.1:' + server.address().port + '/releases/'
    const url = releases + version + '/' + lagoon
    const encoded = await transfer(url, 'GET', 'gzip, deflate, br, zstd')
    assert.equal(encoded.status, 200)
    assert.equal(encoded.headers['cache-control'], 'public, max-age=31536000, immutable')
    assert.equal(encoded.headers['content-type'], 'application/geo+json')
    assert.equal(encoded.headers['content-encoding'], 'gzip')
    assert.equal(encoded.headers['content-length'], String(gzip.length))
    assert.equal(encoded.headers.vary, 'Accept-Encoding')
    assert.deepEqual(encoded.body, gzip)
    assert.deepEqual(gunzipSync(encoded.body), source)

    for (const acceptEncoding of ['GZip; q=0.5', 'br, *;q=0.25']) {
      const head = await transfer(url, 'HEAD', acceptEncoding)
      assert.equal(head.status, 200)
      for (const header of ['content-type', 'content-encoding', 'content-length', 'vary'])
        assert.equal(head.headers[header], encoded.headers[header])
      assert.equal(head.body.length, 0)
    }

    for (const acceptEncoding of [undefined, '', 'identity', 'br', 'gzip;q=0, *;q=1', '*;q=0.0']) {
      const identity = await transfer(url, 'GET', acceptEncoding)
      assert.equal(identity.status, 200)
      assert.equal(identity.headers['content-type'], 'application/geo+json')
      assert.equal(identity.headers['content-encoding'], undefined)
      assert.equal(identity.headers['content-length'], String(source.length))
      assert.equal(identity.headers.vary, 'Accept-Encoding')
      assert.deepEqual(identity.body, source)
    }

    const older = await transfer(releases + prior + '/' + lagoon, 'GET', 'gzip')
    assert.equal(older.status, 200)
    assert.equal(older.headers['content-encoding'], undefined)
    assert.equal(older.headers.vary, undefined)
    assert.deepEqual(older.body, source)
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(root, { recursive: true, force: true })
  }
})

test('the research pages redirect into the current release and keep their query', async () => {
  const root = await mkdtemp('.release-test-')
  const build = join(root, 'build')
  const stage = join(root, 'staging')
  const server = createStageServer(stage)
  try {
    await mkdir(join(build, 'it/research'), { recursive: true })
    await mkdir(join(build, 'research'))
    await writeFile(join(build, 'index.html'), 'English')
    await writeFile(join(build, 'it/index.html'), 'Italiano')
    await writeFile(join(build, 'research/index.html'), 'Research')
    await writeFile(join(build, 'it/research/index.html'), 'Ricerca')
    await writeFile(join(build, 'research/sources.csv'), 'url,title\n')
    await writeFile(join(build, 'robots.txt'), 'User-agent: *\n')
    const version = await writeManifest(build)
    await stageCollection(build, stage)
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const origin = 'http://127.0.0.1:' + server.address().port
    const prefix = '/releases/' + version
    for (const [path, target, text] of [
      ['/research/?place=ponte-di-rialto', '/research/?place=ponte-di-rialto', 'Research'],
      ['/it/research?ae=giudecca%2F1846', '/it/research/?ae=giudecca%2F1846', 'Ricerca'],
    ]) {
      const alias = await fetch(origin + path, { redirect: 'manual' })
      assert.equal(alias.status, 307)
      assert.equal(alias.headers.get('location'), prefix + target)
      assert.equal(await (await fetch(origin + alias.headers.get('location'))).text(), text)
    }
    const bare = await fetch(origin + prefix + '/research?source=x', { redirect: 'manual' })
    assert.equal(bare.status, 308)
    assert.equal(bare.headers.get('location'), prefix + '/research/?source=x')
    const robots = await fetch(origin + '/robots.txt', { redirect: 'manual' })
    assert.equal(robots.status, 200)
    assert.equal(robots.headers.get('cache-control'), 'public, max-age=3600')
    assert.equal(await robots.text(), 'User-agent: *\n')
    assert.equal((await fetch(origin + '/sitemap.xml')).status, 404, 'a release from before the sitemap')
    assert.equal((await fetch(origin + prefix + '/research/sources.csv')).headers.get('content-type'), 'text/csv; charset=utf-8')
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(root, { recursive: true, force: true })
  }
})
