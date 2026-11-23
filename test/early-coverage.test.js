import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { build, createServer } from 'vite'
import { districtTracingPlugin } from '../scripts/district-tracings.mjs'
import { earlyCoveragePlugin } from '../scripts/early-coverage.mjs'
import { verifyCollection, writeManifest } from '../scripts/release/collection.mjs'

const pending = { status: 'pending', reviewer: null, date: null, record: null }
const earlyPath = '/reviews/early-coverage.json'
const latePath = '/district-tracings/coverage.json'
const combinedPath = '/reviews/coverage.json'

function checkInventories(early, late, combined) {
  assert.equal(early.rows.length, 30)
  assert.equal(late.rows.length, 56)
  assert.equal(combined.rows.length, 86)
  assert.equal(new Set(combined.rows.map(({ areaId, eraId }) => areaId + '/' + eraId)).size, 86)
  assert.deepEqual(combined.sources, late.sources)
  assert.deepEqual(combined.rows.slice(0, 30), early.rows)
  for (const row of early.rows) {
    assert.deepEqual(row.review, { specialist: pending, italian: pending, archaeology: pending })
    assert.ok(row.citations.length && row.gaps.length)
  }
  for (const [index, { assets, ...row }] of combined.rows.slice(30).entries()) {
    assert.deepEqual(row, late.rows[index])
    assert.equal(assets.traceRecord, row.traceRecord ? '../district-tracings/' + row.traceRecord : null)
    assert.equal(assets.traceGeometry, row.traceGeometry ? '../district-tracings/' + row.traceGeometry : null)
  }
  assert.ok(late.rows.some(row => row.tracedFeatures.length))
}

test('Vite builds both coverage inventories and pins their contents and relative links', async t => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'venice-coverage-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'it'))
  for (const page of ['index.html', 'it/index.html']) {
    await writeFile(join(root, page), '<!doctype html><main>Venice</main>')
  }
  await build({
    configFile: false, root, publicDir: false, logLevel: 'silent',
    plugins: [districtTracingPlugin(), earlyCoveragePlugin()],
    build: { rollupOptions: { input: [join(root, 'index.html'), join(root, 'it/index.html')] } },
  })
  const out = join(root, 'dist')
  const readAsset = path => readFile(join(out, path))
  const [early, late, combined] = await Promise.all([earlyPath, latePath, combinedPath].map(readAsset))
  const inventory = JSON.parse(combined)
  checkInventories(JSON.parse(early), JSON.parse(late), inventory)
  const version = await writeManifest(out)
  assert.equal(await verifyCollection(out), version)
  const manifest = JSON.parse(await readAsset('collection-manifest.json'))
  for (const [path, asset] of [[earlyPath, early], [combinedPath, combined]]) {
    assert.equal(new Map(manifest.files).get(path.slice(1)), createHash('sha256').update(asset).digest('hex'))
  }
  const base = new URL('/releases/' + version + combinedPath, 'https://atlas.example')
  const traced = inventory.rows.find(row => row.tracedFeatures?.length)
  const trace = new URL(traced.assets.traceGeometry, base)
  assert.equal(trace.pathname, '/releases/' + version + '/district-tracings/' + traced.traceGeometry)
  assert.ok((await readAsset('district-tracings/' + traced.traceGeometry)).length)
})

test('Vite development serves the same inventories and keeps the late endpoint', async t => {
  const root = await mkdtemp(join(tmpdir(), 'venice-coverage-dev-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const server = await createServer({
    configFile: false, root, publicDir: false, logLevel: 'silent',
    plugins: [districtTracingPlugin(), earlyCoveragePlugin()],
    server: { host: '127.0.0.1', port: 0, ws: false },
  })
  t.after(() => server.close())
  await server.listen()
  const read = async path => {
    const url = new URL(path + '?download=1', server.resolvedUrls.local[0])
    const response = await fetch(url)
    assert.ok(response.ok, String(url))
    assert.match(response.headers.get('content-type'), /^application\/json/)
    return response.json()
  }
  checkInventories(...await Promise.all([earlyPath, latePath, combinedPath].map(read)))
})
