import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { objectHeaders } from '../scripts/release/publish-aws.mjs'
import { createStageServer, types } from '../scripts/release/serve.mjs'

const version = 'a'.repeat(64)
const template = await readFile(new URL('../infra/aws/atlas.yml', import.meta.url), 'utf8')

// The CloudFront function is inline in the template. Run it with a stand-in
// for the key value store that CloudFront provides.
function viewerRequest(values) {
  const lines = template.split('\n')
  const start = lines.findIndex(line => line.trim() === 'FunctionCode: |')
  const indent = lines[start].search(/\S/) + 2
  const body = []
  for (const line of lines.slice(start + 1)) {
    if (line.trim() && line.search(/\S/) < indent) break
    body.push(line.slice(indent))
  }
  const code = body.join('\n')
  assert.match(code, /^import cf from 'cloudfront'$/m)
  const cf = {
    kvs: () => ({
      get: async key => {
        if (!(key in values)) throw new Error('Key not found')
        return values[key]
      },
    }),
  }
  return new Function('cf', code.replace("import cf from 'cloudfront'", '') + '\nreturn handler')(cf)
}

// CloudFront parses the query into an object and keeps each value as sent.
function viewerEvent(url, headers = {}) {
  const [uri, query = ''] = url.split('?')
  const querystring = {}
  for (const pair of query ? query.split('&') : []) {
    const [name, value = ''] = pair.split(/=(.*)/s)
    if (querystring[name]) (querystring[name].multiValue ||= [{ value: querystring[name].value }]).push({ value })
    else querystring[name] = { value }
  }
  const lowered = Object.fromEntries(Object.entries(headers).map(([name, value]) => [name.toLowerCase(), { value }]))
  return { request: { method: 'GET', uri, querystring, headers: lowered } }
}

async function withStage(files, run) {
  const stage = await mkdtemp(join(tmpdir(), 'aws-release-test-'))
  const server = createStageServer(stage)
  try {
    for (const [path, body] of Object.entries(files)) {
      await mkdir(dirname(join(stage, 'releases', version, path)), { recursive: true })
      await writeFile(join(stage, 'releases', version, path), body)
    }
    await symlink('releases/' + version, join(stage, 'current'))
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    await run(stage, 'http://127.0.0.1:' + server.address().port)
  } finally {
    await new Promise(resolve => {
      server.close(resolve)
      server.closeAllConnections()
    })
    await rm(stage, { recursive: true, force: true })
  }
}

test('the CloudFront function redirects and serves each path as the staging server does', async () => {
  const handler = viewerRequest({ access: 'public', current: version })
  const pages = ['index.html', 'it/index.html', 'research/index.html', 'it/research/index.html', 'about/index.html', 'it/about/index.html']
  const files = Object.fromEntries([...pages, 'collection-manifest.json', 'assets/app.js'].map(path => [path, path]))
  const release = '/releases/' + version
  const urls = [
    '/', '/index.html', '/it', '/it/', '/it/index.html', '/research', '/research/', '/research/index.html',
    '/it/research', '/it/research/index.html', '/about', '/about/', '/it/about', '/it/about/index.html', '/collection-manifest.json',
    '/?era=c1729&view=3d&cam=12.32712%2C45.43494%2C18.00%2C60.0%2C349.0', '/it/?place=san-marco&a=1&a=2',
    release, release + '/', release + '/index.html', release + '/it', release + '/it/', release + '/research',
    release + '/it/research/index.html', release + '/about', release + '/it/about/', release + '/?era=1500', release + '/assets/app.js',
    '/assets/app.js', '/releases/abc/app.js', '/current/index.html',
  ]
  await withStage(files, async (stage, origin) => {
    for (const url of urls) {
      const expected = await fetch(origin + url, { redirect: 'manual' })
      const result = await handler(viewerEvent(url))
      if (result.statusCode) {
        assert.equal(result.statusCode, expected.status, url)
        assert.equal(result.headers.location?.value ?? null, expected.headers.get('location'), url)
        assert.equal(result.headers['cache-control'].value, expected.headers.get('cache-control'), url)
      } else {
        assert.equal(expected.status, 200, url)
        assert.equal((await stat(join(stage, result.uri))).isFile(), true, url)
        assert.equal(await readFile(join(stage, result.uri), 'utf8'), await expected.text(), url)
      }
    }
  })
})

test('the CloudFront function asks for the preview password until access is public', async () => {
  const credentials = Buffer.from('venice:preview').toString('base64')
  const gated = viewerRequest({ access: credentials, current: version })
  for (const authorization of [undefined, 'Basic ' + Buffer.from('venice:wrong').toString('base64')]) {
    const result = await gated(viewerEvent('/releases/' + version + '/assets/app.js', authorization ? { authorization } : {}))
    assert.equal(result.statusCode, 401)
    assert.match(result.headers['www-authenticate'].value, /^Basic realm=/)
    assert.equal(result.headers['cache-control'].value, 'no-store')
  }
  const allowed = await gated(viewerEvent('/it', { authorization: 'Basic ' + credentials }))
  assert.equal(allowed.statusCode, 307)
  assert.equal(allowed.headers.location.value, '/releases/' + version + '/it/')

  assert.equal((await viewerRequest({ current: version })(viewerEvent('/'))).statusCode, 503)
  assert.equal((await viewerRequest({ access: 'public' })(viewerEvent('/'))).statusCode, 503)
  assert.equal((await viewerRequest({ access: 'public', current: 'releases/x' })(viewerEvent('/'))).statusCode, 503)
})

test('S3 objects carry the headers the staging server sends', async () => {
  const paths = [
    ...Object.keys(types).map(extension => 'sample' + extension),
    'roofscape/0_0.json.gz', 'assets/blocks-c1200.geojson-x.gz', 'sample.bin',
    'modern/lagoon-context.geojson', 'modern/lagoon-context.geojson.gz',
  ]
  await withStage(Object.fromEntries(paths.map(path => [path, path])), async (stage, origin) => {
    for (const path of paths) {
      const response = await fetch(`${origin}/releases/${version}/${path}`, { method: 'HEAD', headers: { 'Accept-Encoding': 'gzip' } })
      assert.equal(response.status, 200, path)
      const headers = objectHeaders(path, paths)
      assert.equal(headers.type, response.headers.get('content-type'), path)
      assert.equal(headers.encoding ?? null, response.headers.get('content-encoding'), path)
    }
  })
  // A build from before the sidecar keeps the plain context, as serve.mjs sends it.
  assert.deepEqual(objectHeaders('modern/lagoon-context.geojson', ['modern/lagoon-context.geojson']), { type: types['.geojson'] })
})
