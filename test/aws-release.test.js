import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { objectHeaders, pagePaths, writePages } from '../scripts/release/publish-aws.mjs'
import { pageCache, publicPage } from '../scripts/release/pages.mjs'
import { createStageServer, immutable, types } from '../scripts/release/serve.mjs'

const version = 'a'.repeat(64)
const site = 'atlas.example'
const formerSite = 'former.example'
const template = await readFile(new URL('../infra/aws/atlas.yml', import.meta.url), 'utf8')

// The CloudFront functions are inline in the template, under their resources' names.
function functionCode(resource) {
  const lines = template.split('\n')
  const start = lines.findIndex((line, i) => i > lines.indexOf(`  ${resource}:`) && line.trim() === 'FunctionCode: !Sub |')
  const indent = lines[start].search(/\S/) + 2
  const body = []
  for (const line of lines.slice(start + 1)) {
    if (line.trim() && line.search(/\S/) < indent) break
    body.push(line.slice(indent))
  }
  // CloudFormation fills in the template's own names.
  const code = body.join('\n').replaceAll('${DomainName}', site).replaceAll('${FormerDomainName}', formerSite)
  assert.doesNotMatch(code, /\$\{/)
  assert.ok(Buffer.byteLength(code) < 10_240, 'CloudFront takes functions up to 10 KB')
  return code
}

// Run the request function with a stand-in for the key value store that CloudFront provides.
function viewerRequest(values) {
  const code = functionCode('ViewerRequest')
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
  const lowered = Object.fromEntries(Object.entries({ host: site, ...headers }).map(([name, value]) => [name.toLowerCase(), { value }]))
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
  const files = Object.fromEntries([...pages, 'collection-manifest.json', 'assets/app.js', 'robots.txt', 'sitemap.xml', 'social-card.jpg', 'favicon.png', 'places/index.html', 'places/arsenale/index.html'].map(path => [path, path]))
  const release = '/releases/' + version
  const urls = [
    '/', '/index.html', '/it', '/it/', '/it/index.html', '/research', '/research/', '/research/index.html',
    '/it/research', '/it/research/index.html', '/about', '/about/', '/it/about', '/it/about/index.html', '/collection-manifest.json',
    '/?era=c1729&view=3d&cam=12.32712%2C45.43494%2C18.00%2C60.0%2C349.0', '/it/?place=san-marco&a=1&a=2',
    release, release + '/', release + '/index.html', release + '/it', release + '/it/', release + '/research',
    release + '/it/research/index.html', release + '/about', release + '/it/about/', release + '/?era=1500', release + '/assets/app.js',
    '/robots.txt', '/sitemap.xml', '/social-card.jpg', '/favicon.png', '/places', '/places/arsenale', '/places/arsenale/', release + '/places/arsenale', release + '/places/arsenale/', release + '/robots.txt',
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

const documentHTML = page => `<html lang="en" data-release=""><link rel="alternate" href="./"><a href="./?era=1500&amp;place=x#app">era</a>
<a href="${page === '/' ? './' : page === '/it/' || page === '/research/' || page === '/about/' ? '../' : '../../'}it/research/">research</a><img src="${page === '/' ? './' : '../'}vx-logo.png">
<div data-root=".."></div><a href="https://example.org/a">out</a><a href="mailto:a@example.org">mail</a><a href="#app">skip</a></html>`

test('a plain address serves its release pages without a redirect, as the staging server does', async () => {
  const handler = viewerRequest({ access: 'public', current: version, pages: version })
  const entryPages = ['/', '/it/', '/research/', '/it/research/', '/about/', '/it/about/', '/places/', '/it/dates/', '/places/ponte-di-rialto/', '/it/dates/c1200/']
  const files = Object.fromEntries(entryPages.map(page => [page.slice(1) + 'index.html', documentHTML(page)]))
  await withStage({ ...files, 'collection-manifest.json': '{}' }, async (stage, origin) => {
    const stored = join(stage, 'pages', version)
    assert.deepEqual(await writePages(join(stage, 'releases', version), stored, version, [...Object.keys(files), 'assets/app.js']), Object.keys(files))
    // The pages' own relative links need the slash, as from /it to /it/research/.
    for (const [url, target] of [['/index.html', '/'], ['/it?era=1500', '/it/?era=1500'], ['/research', '/research/'], ['/it/research/index.html', '/it/research/'], ['/it/about', '/it/about/'], ['/places/ponte-di-rialto', '/places/ponte-di-rialto/'], ['/it/dates/c1200/index.html', '/it/dates/c1200/']]) {
      const expected = await fetch(origin + url, { redirect: 'manual' })
      const result = await handler(viewerEvent(url))
      assert.deepEqual([expected.status, result.statusCode], [307, 307], url)
      assert.deepEqual([expected.headers.get('location'), result.headers.location.value], [target, target], url)
    }
    for (const url of ['/', '/?era=1500&place=x', '/it/', '/research/', '/it/research/', '/about/', '/it/about/', '/places/', '/it/dates/', '/places/ponte-di-rialto/', '/it/dates/c1200/']) {
      const expected = await fetch(origin + url, { redirect: 'manual' })
      assert.equal(expected.status, 200, url)
      assert.equal(expected.headers.get('cache-control'), pageCache, url)
      const result = await handler(viewerEvent(url))
      assert.equal(result.statusCode, undefined, url)
      assert.equal(await readFile(join(stage, result.uri), 'utf8'), await expected.text(), url)
    }
    // The release's own address still serves the verified bytes, and the manifest still names its release.
    const pinned = await handler(viewerEvent('/releases/' + version + '/it/'))
    assert.equal(await readFile(join(stage, pinned.uri), 'utf8'), files['it/index.html'])
    assert.equal((await handler(viewerEvent('/collection-manifest.json'))).headers.location.value, `/releases/${version}/collection-manifest.json`)
  })
  // After a restore of a release from before plain addresses, "pages" names another release.
  const restored = await viewerRequest({ access: 'public', current: 'b'.repeat(64), pages: version })(viewerEvent('/it/'))
  assert.equal(restored.headers.location.value, `/releases/${'b'.repeat(64)}/it/`)
})

test('a page at its plain address links its own release files and the plain addresses of other pages', () => {
  const release = '/releases/' + version
  const html = publicPage(documentHTML('/it/'), version, '/it/')
  for (const expected of [
    `data-release="${release}"`, `data-root="${release}"`, `src="${release}/vx-logo.png"`, 'rel="alternate" href="/it/"',
    'href="/it/?era=1500&amp;place=x#app"', 'href="/it/research/"', 'href="https://example.org/a"', 'href="mailto:a@example.org"', 'href="#app"',
  ]) assert.ok(html.includes(expected), expected)
  assert.equal(publicPage('<html lang="en"></html>', version, '/'), undefined)
})

test('pages at the former address move to the new one, and open tabs there keep their files', async () => {
  const handler = viewerRequest({ access: 'public', current: version, pages: version })
  const former = url => handler(viewerEvent(url, { host: formerSite }))
  const release = '/releases/' + version
  for (const [url, target] of [
    ['/', '/'], ['/it?era=1500&place=x', '/it/?era=1500&place=x'], ['/research/index.html', '/research/'],
    [release + '/?era=c1729', release + '/?era=c1729'], [release + '/it', release + '/it/'],
  ]) {
    const result = await former(url)
    assert.equal(result.statusCode, 301, url)
    assert.equal(result.headers.location.value, 'https://' + site + target, url)
  }
  // Until the first publish with plain pages, the new address may not resolve yet.
  const before = await viewerRequest({ access: 'public', current: version })(viewerEvent('/', { host: formerSite }))
  assert.equal(before.headers.location.value, release + '/')
  assert.equal((await former(release + '/city/tiles/14/1/2.pbf')).uri, release + '/city/tiles/14/1/2.pbf')
  assert.equal((await former('/collection-manifest.json')).headers.location.value, release + '/collection-manifest.json')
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
    'modern/lagoon-context.geojson', 'modern/lagoon-context.geojson.gz', 'robots.txt', 'sitemap.xml', 'social-card.jpg', 'favicon.png',
  ]
  await withStage(Object.fromEntries(paths.map(path => [path, path])), async (stage, origin) => {
    for (const path of paths) {
      const response = await fetch(`${origin}/releases/${version}/${path}`, { method: 'HEAD', headers: { 'Accept-Encoding': 'gzip' } })
      assert.equal(response.status, 200, path)
      const headers = objectHeaders(path, paths)
      assert.equal(headers.type, response.headers.get('content-type'), path)
      assert.equal(headers.encoding ?? null, response.headers.get('content-encoding'), path)
      assert.equal(headers.cache, response.headers.get('cache-control'), path)
    }
  })
  // A build from before the sidecar keeps the plain context, as serve.mjs sends it.
  assert.deepEqual(objectHeaders('modern/lagoon-context.geojson', ['modern/lagoon-context.geojson']), { type: types['.geojson'], cache: immutable })
})

test('CloudFront compresses every type the atlas sends, apart from images and fonts that are compressed already', () => {
  // The types in use from https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/ServingCompressedFiles.html
  const compressed = [
    'application/json', 'application/protobuf', 'application/xml', 'image/svg+xml',
    'text/css', 'text/csv', 'text/html', 'text/javascript', 'text/plain',
  ]
  for (const extension of Object.keys(types).filter(name => !['.jpg', '.png', '.webp', '.woff2'].includes(name)))
    assert.ok(compressed.includes(objectHeaders('sample' + extension, []).type.split(';')[0]), extension)
})

test('only the publishing workflow’s runs on main can use the deploy role, and it cannot delete a release', async () => {
  const workflow = await readFile(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8')
  const role = template.slice(template.indexOf('\n  DeployRole:'), template.indexOf('\nOutputs:'))
  assert.match(template, /Default: repo:Xpo8-veniceXplorer@\d+\/venice-over-time@\d+:ref:refs\/heads\/main\n/)
  assert.match(role, /StringEquals:\n\s+token\.actions\.githubusercontent\.com:aud: sts\.amazonaws\.com\n\s+token\.actions\.githubusercontent\.com:sub: !Ref GitHubSubject\n/)
  assert.doesNotMatch(role, /Delete|:\*[\],\n]|iam:/)
  // Only the job that publishes can sign in, and it installs no packages.
  assert.equal(workflow.match(/id-token: write/g).length, 1)
  const publish = workflow.slice(workflow.indexOf('\n  publish:'), workflow.indexOf('\n  smoke:'))
  assert.match(publish, /id-token: write/)
  assert.doesNotMatch(publish, /npm (ci|install)/)
  assert.match(workflow, new RegExp('SITE: https://' + template.match(/DomainName:\n\s+Type: String\n\s+Default: (\S+)/)[1] + '\n'))
})

test('a release’s own copy of a page names its plain address, and its files and single research entries do not', () => {
  const handler = new Function(functionCode('PinnedPageResponse') + '\nreturn handler')()
  const release = '/releases/' + version
  const link = (url, statusCode = 200) => handler({ ...viewerEvent(url), response: { statusCode, headers: {} } }).headers.link?.value
  const canonical = path => `<https://${site}${path}>; rel="canonical"`
  // The function may see the address as the visitor asked for it or as the request function rewrote it.
  for (const [url, path] of [
    ['/', '/'], ['/index.html', '/'], ['/?era=1500&place=x', '/'], ['/it/about/', '/it/about/'], ['/research/', '/research/'], ['/places/arsenale/', '/places/arsenale/'],
  ]) assert.equal(link(release + url), canonical(path), url)
  assert.equal(link(release + '/research/?place=arsenale'), undefined)
  assert.equal(link(release + '/absent/', 404), undefined)
  assert.equal(link('/pages/' + version + '/index.html'), undefined)
})

test('the pages of a release are its entry pages and its place and date pages', () => {
  const paths = ['index.html', 'it/index.html', 'places/index.html', 'it/places/arsenale/index.html', 'dates/c1200/index.html']
  assert.deepEqual(pagePaths([...paths, 'assets/app.js', 'reviews/index.html', 'places/arsenale/more/index.html', 'research/note/a.json']), paths)
})
