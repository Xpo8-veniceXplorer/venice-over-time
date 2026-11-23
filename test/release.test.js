import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { writeManifest } from '../scripts/release/collection.mjs'
import { createStageServer } from '../scripts/release/serve.mjs'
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
    await writeFile(join(build, 'index.html'), 'English')
    await writeFile(join(build, 'it/index.html'), 'Italiano')
    await writeFile(join(build, 'chunk.json.gz'), gzipSync('{"release":"first"}'))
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

    const chunkPath = prefix + '/chunk.json.gz'
    const head = await fetch(origin + chunkPath, { method: 'HEAD' })
    assert.equal(head.headers.get('cache-control'), 'public, max-age=31536000, immutable')
    assert.equal(head.headers.get('content-type'), 'application/json')
    assert.equal(head.headers.get('content-encoding'), 'gzip')
    assert.equal(await head.text(), '')
    assert.deepEqual(await (await fetch(origin + chunkPath)).json(), { release: 'first' })
    for (const path of ['/chunk.json.gz', '/current/index.html', prefix + '/absent.js'])
      assert.equal((await fetch(origin + path)).status, 404)
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(root, { recursive: true, force: true })
  }
})
