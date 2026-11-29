/* global fetch, AbortSignal */
// Release gap 8: open every external source URL the atlas cites and report the ones that do not open.
// It needs the network, so it is not part of npm test. Run `npm run check:links`, optionally with an output path.
// It writes docs/link-check.md by default.
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { argv, stdout } from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import { gunzipSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(argv[2] ?? join(root, 'docs/link-check.md'))
const perHostDelay = 1000
const hostsAtOnce = 8
const timeout = 30000
const userAgent = 'Mozilla/5.0 (compatible; source-link-check/1.0)'
const ownRepository = /^https:\/\/github\.com\/AuvreyDurelle\/vx-interactive-old-map(?:[/#?]|$)/i
// Modules resolve paths against the page location.
globalThis.location ??= new URL('https://example.org/')

/** @type {Map<string, Set<string>>} URL to the files and modules that cite it. */
const cited = new Map()
/** @type {Set<string>} URL templates the atlas fills in when it runs, which this check cannot open. */
const templates = new Set()
const unloaded = []

const files = (dir, test) => readdirSync(join(root, dir)).flatMap(name => {
  const path = join(dir, name)
  return statSync(join(root, path)).isDirectory() ? files(path, test) : test(path) ? [path] : []
})

/** Trim the punctuation that ends a sentence, and a closing bracket the URL did not open. */
function trim(url) {
  let value = url.replace(/[.,;:!?]+$/, '')
  while (value.endsWith(')') && value.split('(').length < value.split(')').length) value = value.slice(0, -1).replace(/[.,;:!?]+$/, '')
  return value
}

function cite(text, where) {
  for (const { 0: match, index } of text.matchAll(/https?:\/\/[^\s"'`<>\\]+/g)) {
    const url = trim(match.replaceAll('&amp;', '&'))
    if (/[{}]/.test(url)) {
      templates.add(url)
      continue
    }
    // A string the code completes, as in 'https://www.openstreetmap.org/way/' + way.
    if (/^['"`]\s*\+/.test(text.slice(index + match.length))) {
      templates.add(url + '…')
      continue
    }
    const { hostname } = new URL(url)
    if (['localhost', '127.0.0.1', 'example.org', 'example.com', 'www.w3.org'].includes(hostname)) continue
    if (!cited.has(url)) cited.set(url, new Set())
    cited.get(url).add(where)
  }
}

// Modules share their registries, so each object is read once.
const seen = new WeakSet()

/** Every string in a value, however deeply nested. @param {unknown} value @param {(text: string) => void} visit */
function strings(value, visit) {
  if (typeof value === 'string') return visit(value)
  if (!value || typeof value !== 'object' || seen.has(value) || ArrayBuffer.isView(value)) return
  seen.add(value)
  const children = value instanceof Map || value instanceof Set ? [...value.values()] : Object.values(value)
  for (const child of children) strings(child, visit)
}

// Source text keeps the URLs written out, including those inside functions.
for (const path of [...files('src', path => path.endsWith('.js')), 'index.html']) cite(readFileSync(join(root, path), 'utf8'), path)
// Data and published records cite most sources. Tiles and roof meshes carry none.
const dataFile = path => /\.(geo)?json(\.gz)?$/.test(path) && !/^public\/(city\/tiles|roofscape)\//.test(path)
for (const path of [...files('data', dataFile), ...files('public', dataFile)]) {
  const bytes = readFileSync(join(root, path))
  strings(JSON.parse((path.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString()), text => cite(text, path))
}
// Some modules build their URLs, so read each module's exported values too.
for (const path of files('src', path => path.endsWith('.js'))) {
  try {
    const module = await import(pathToFileURL(join(root, path)).href)
    strings(module, text => cite(text, path))
  } catch (error) {
    unloaded.push(`${path} (${error.code ?? error.name})`)
  }
}
stdout.write(`${cited.size} URLs from ${new Set([...cited.values()].flatMap(where => [...where])).size} files and modules. ` +
  `${unloaded.length} modules did not load in Node.\n`)

/** @typedef {{ url: string, status?: number, error?: string, final?: string }} Result */

/** Open a URL and read only its status. @returns {Promise<Result>} */
async function open(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow', signal: AbortSignal.timeout(timeout), headers: { 'user-agent': userAgent, accept: '*/*' },
    })
    await response.body?.cancel()
    return { url, status: response.status, ...(response.url !== url && { final: response.url }) }
  } catch (error) {
    const cause = error.cause?.code ?? error.cause?.message ?? error.name
    return { url, error: String(cause) }
  }
}

/** @param {Result} result */
function classify({ url, status, error }) {
  if (ownRepository.test(url)) return 'own'
  if (status >= 200 && status < 400) return 'ok'
  if (status === 404 || status === 410 || error === 'ENOTFOUND') return 'broken'
  if ([401, 403, 429].includes(status)) return 'refused'
  return 'failed'
}

const byHost = new Map()
for (const url of [...cited.keys()].sort()) {
  const host = new URL(url).host
  if (!byHost.has(host)) byHost.set(host, [])
  byHost.get(host).push(url)
}
// The largest hosts start first, so they set the length of the run.
const queue = [...byHost.values()].sort((a, b) => b.length - a.length)
/** @type {Result[]} */
const results = []
let done = 0
await Promise.all(Array.from({ length: hostsAtOnce }, async () => {
  for (let urls = queue.shift(); urls; urls = queue.shift()) {
    for (const [index, url] of urls.entries()) {
      if (index) await sleep(perHostDelay)
      let result = await open(url)
      // A busy server or a dropped connection gets one more try.
      if (classify(result) === 'failed' || result.status === 429) {
        await sleep(5000)
        result = await open(url)
      }
      results.push(result)
      if (++done % 100 === 0) stdout.write(`${done} of ${cited.size} checked\n`)
    }
  }
}))

const groups = Object.groupBy(results.sort((a, b) => a.url.localeCompare(b.url)), classify)
const cell = text => text.replaceAll('|', '\\|')
const where = url => {
  const list = [...cited.get(url)].sort()
  return list.slice(0, 2).map(path => '`' + path + '`').join(', ') + (list.length > 2 ? ` and ${list.length - 2} more` : '')
}
const outcome = ({ status, error, final }) => (error ?? String(status)) + (final ? ` after a redirect to ${final}` : '')
const table = rows => rows?.length
  ? ['| URL | Result | Cited in |', '| --- | --- | --- |', ...rows.map(row => `| ${cell(row.url)} | ${cell(outcome(row))} | ${where(row.url)} |`)].join('\n')
  : 'None.'
const count = name => groups[name]?.length ?? 0
const ownStatuses = Object.entries(Object.groupBy(groups.own ?? [], ({ status, error }) => error ?? String(status)))
  .map(([result, rows]) => `${rows.length} returned ${result}`)
const git = (...args) => execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
// A main commit outlives a rebased branch, so name the one this checkout is based on.
let base
try { base = git('merge-base', 'HEAD', 'origin/main') } catch { base = git('rev-parse', 'HEAD') }

writeFileSync(output, `# Source link check

This page is written by \`scripts/check-links.mjs\` (\`npm run check:links\`). Run the script again rather than editing the page. It needs the network, so it is not part of \`npm test\`.

The script collects every external URL in \`src/\`, \`index.html\`, \`data/\` and the published records in \`public/\`, including the URLs that modules build when they load. It opens each one with a GET request, reads only the status and follows redirects. It waits ${perHostDelay / 1000} s between requests to the same host and checks at most ${hostsAtOnce} hosts at once. A server error, a timeout or a 429 gets one more try after 5 s. A page that answers 200 for a missing record counts as opened.

Last run: ${new Date().toISOString().slice(0, 10)}, on a checkout based on \`${base.slice(0, 8)}\`. ${cited.size} URLs on ${byHost.size} hosts.

| Result | URLs |
| --- | --- |
| Opened | ${count('ok')} |
| Broken: 404, 410 or an unknown host | ${count('broken')} |
| Refused the automated request: 401, 403 or 429. Check these in a browser | ${count('refused')} |
| Other failures: another status, a server error, a timeout or a certificate error | ${count('failed')} |
| The atlas's own GitHub repository, private until [row 26](human-actions.md#actions) | ${count('own')} |

## Broken

${table(groups.broken)}

## Refused the automated request

${table(groups.refused)}

## Other failures

Node does not fetch a missing intermediate certificate, as browsers do, so a page that fails with UNABLE_TO_VERIFY_LEAF_SIGNATURE may still open in a browser.

${table(groups.failed)}

## The atlas's own repository

These links point into this repository, which is private, so they are counted apart from the others. ${ownStatuses.join(', ') || 'None were found'}. Owner action [row 26](human-actions.md#actions) makes them public.

## Not checked

The atlas fills in ${templates.size} URL templates when it runs, such as an OpenStreetMap way and version or a map tile, so the script cannot open them:

${[...templates].sort().map(url => `- \`${url}\``).join('\n') || '- None.'}

${unloaded.length ? `These modules did not load in Node, so only the URLs written out in their source were collected:\n\n${unloaded.map(line => `- \`${line}\``).join('\n')}` : 'Every module loaded in Node.'}
`)
stdout.write(`Wrote ${relative(root, output)}: ${count('ok')} opened, ${count('broken')} broken, ${count('refused')} refused, ` +
  `${count('failed')} other failures, ${count('own')} in the atlas's own repository.\n`)
