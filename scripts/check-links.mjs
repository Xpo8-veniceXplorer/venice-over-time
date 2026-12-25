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
// The dated records cite the address before the move of 25 December 2026, which GitHub redirects.
const ownRepository = /^https:\/\/github\.com\/(?:Xpo8-veniceXplorer\/venice-over-time|AuvreyDurelle\/vx-interactive-old-map)(?:[/#?]|$)/i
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

/** Record a URL, or a template the atlas fills in, such as a string the code completes with `+`. */
function record(url, where, completed = false) {
  if (completed || /[{}]/.test(url)) {
    templates.add(completed ? url + '…' : url)
    return
  }
  let hostname
  try { ({ hostname } = new URL(url)) } catch { return }
  if (['localhost', '127.0.0.1', 'example.org', 'example.com', 'www.w3.org'].includes(hostname)) return
  if (!cited.has(url)) cited.set(url, new Set())
  cited.get(url).add(where)
}

/** The URLs in a text. A text that is one URL is cited whole, apostrophes included. Elsewhere a URL ends at a space,
 * or at the quote that opened it, or at any quote if none did. */
function cite(text, where) {
  if (/^https?:\/\/\S+$/.test(text)) return record(text, where)
  let previous = 0
  for (const { index } of text.matchAll(/https?:\/\//g)) {
    if (index < previous) continue
    const opener = index ? text[index - 1] : ''
    const quoted = opener !== '' && '\'"`'.includes(opener)
    let end = index
    while (end < text.length && !/[\s<>\\]/.test(text[end]) && (quoted ? text[end] !== opener : !'\'"`'.includes(text[end]))) end++
    previous = end
    // As in 'https://www.openstreetmap.org/way/' + way.
    const completed = quoted && text[end] === opener && /^\s*\+/.test(text.slice(end + 1))
    record(trim(text.slice(index, end).replaceAll('&amp;', '&')), where, completed)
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
for (const path of [...files('research/data', dataFile), ...files('public', dataFile)]) {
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

/** @typedef {{ url: string, status?: number, error?: string, final?: string, retryAfter?: string }} Result */

const headers = { 'user-agent': userAgent, accept: '*/*' }
/** @type {Map<string, number>} The time each host may next be asked. */
const nextTurn = new Map()
/** @type {Map<string, number>} The time a host asked, with Retry-After, to be left alone until. */
const heldUntil = new Map()

/** Wait for a host's turn. Every request waits, each redirect included, and a host's turns are perHostDelay apart. */
async function turn(host) {
  for (;;) {
    const now = Date.now()
    const at = Math.max(now, nextTurn.get(host) ?? 0, heldUntil.get(host) ?? 0)
    nextTurn.set(host, at + perHostDelay)
    if (at > now) await sleep(at - now)
    // A hold that began while this request waited sends it to the back, behind the hold.
    if ((heldUntil.get(host) ?? 0) <= Date.now()) return
  }
}

/** Open a URL and read only its status, following up to ten redirects. @returns {Promise<Result>} */
async function open(url) {
  let current = url
  try {
    for (let hop = 0; hop <= 10; hop++) {
      await turn(new URL(current).host)
      const response = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(timeout), headers })
      await response.body?.cancel()
      const location = response.headers.get('location')
      if (response.status >= 300 && response.status < 400 && location) {
        current = new URL(location, current).href
        continue
      }
      return { url, status: response.status, retryAfter: response.headers.get('retry-after') ?? undefined,
        ...(current !== url && { final: current }) }
    }
    return { url, error: 'too many redirects', final: current }
  } catch (error) {
    const cause = error.cause?.code ?? error.cause?.message ?? error.name
    return { url, error: String(cause), ...(current !== url && { final: current }) }
  }
}

/** A 429, a server error or a dropped connection gets one more try. @param {Result} result */
const retryable = ({ status, error }) => status === 429 || status >= 500 || (error !== undefined && error !== 'ENOTFOUND')

/** The wait before the retry: 5 s, or the server's Retry-After in seconds or as a date if longer. */
function retryDelay(header) {
  const seconds = Number(header)
  const ms = header === undefined ? 0 : Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now()
  return Math.max(5000, Number.isFinite(ms) ? ms : 0)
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
    for (const url of urls) {
      let result = await open(url)
      const wait = retryable(result) ? retryDelay(result.retryAfter) : Infinity
      // The host that answered is held for the wait. A server that asks for more than two minutes is not asked again.
      if (wait <= 120000) {
        const host = new URL(result.final ?? url).host
        heldUntil.set(host, Math.max(heldUntil.get(host) ?? 0, Date.now() + wait))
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
// What each URL did when opened in Google Chrome. The file sits beside the script so the check does not count it as citing them.
const browserCheck = JSON.parse(readFileSync(join(root, 'scripts/link-check-browser.json'), 'utf8'))
const inBrowser = url => {
  const entry = browserCheck.results[url]
  if (!entry) return 'Not checked'
  return { opens: 'Opens', moved: `Moved to ${entry.to}`, broken: 'Broken', unconfirmed: 'Not confirmed' }[entry.result] + (entry.note ? `. ${entry.note}` : '')
}
const table = rows => rows?.length
  ? ['| URL | Result | In a browser | Cited in |', '| --- | --- | --- | --- |',
      ...rows.map(row => `| ${cell(row.url)} | ${cell(outcome(row))} | ${cell(inBrowser(row.url))} | ${where(row.url)} |`)].join('\n')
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

The script collects every external URL in \`src/\`, \`index.html\`, \`research/data/\` and the published records in \`public/\`, including the URLs that modules build when they load. It opens each one with a GET request, reads only the status and follows up to ten redirects. Every request, each redirect included, waits ${perHostDelay / 1000} s after the previous request to the same host, and the script checks at most ${hostsAtOnce} hosts at once. A 429, a server error or a dropped connection gets one more try after 5 s, or after the server's Retry-After if that is longer, up to two minutes. A page that answers 200 for a missing record counts as opened.

The In a browser column comes from \`scripts/link-check-browser.json\`. ${browserCheck.how}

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
