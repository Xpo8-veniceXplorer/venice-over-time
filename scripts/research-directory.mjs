// The research directory: hand-written entries for every research note, data file, cited source and open
// question, checked against the files and links they describe. The entries live in research/directory/{notes,datasets,sources,gaps}/.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { URL, fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

export const repoRoot = fileURLToPath(new URL('..', import.meta.url))

export const editionIds = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346', '1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
export const sourceTypes = ['map', 'archive', 'book', 'article', 'view', 'photo', 'dataset', 'map-feature', 'image', 'encyclopedia', 'web']
export const sourceRights = ['cleared', 'holder', 'own', 'permission', 'unverified', 'restricted']
export const licences = ['CC-BY-4.0', 'ODbL-1.0', 'CC-BY-3.0', 'CC-BY-NC-SA-3.0-IT', 'CC0-1.0', 'MIT', 'permission', 'restricted']
export const gapStatuses = ['archive', 'rights', 'source', 'contested']

const binary = /\.(gz|png|jpe?g|pbf|woff2?)$/
const gzippedJson = /\.(geo)?json\.gz$/
// Checkout links on the About page (src/about/support.js) are payments, not sources, and src/seo.js names the atlas's
// own address and the vocabulary of its structured data. src/analytics.js names PostHog's address for events.
const ignoredLinks = /^https?:\/\/(?:venicethroughtime\.venicexplorer\.com(?:\/|$)|schema\.org(?:\/|$)|www\.w3\.org\/|localhost[:/]|127\.0\.0\.1[:/]|buy\.stripe\.com\/|us\.i\.posthog\.com(?:\/|$))/

const walk = (root, dir) => {
  const full = join(root, dir)
  return readdirSync(full).filter(name => !name.startsWith('.') && name !== '__pycache__').sort().flatMap(name => {
    const path = join(dir, name)
    return statSync(join(root, path)).isDirectory() ? walk(root, path) : [path]
  })
}

/**
 * Files every note entry must cover, every dataset entry must cover, and the files whose links the catalogue covers.
 * Gzipped JSON is read unzipped; other binary files cite nothing.
 */
export function researchFiles(root = repoRoot) {
  const notes = walk(root, 'research/notes')
  const datasets = walk(root, 'research/data')
  const cited = [...notes, ...datasets, ...walk(root, 'src')].filter(path => !binary.test(path) || gzippedJson.test(path))
  return { notes, datasets, cited }
}

/** Trim the punctuation that prose and Markdown leave on a link, and unescape `&amp;`. */
export function cleanLink(link) {
  let url = link.replace(/&amp;/g, '&')
  for (;;) {
    const last = url.at(-1)
    if (".,;:!?*_'".includes(last)) url = url.slice(0, -1)
    else if (last === ')' && (url.match(/\(/g) ?? []).length < (url.match(/\)/g) ?? []).length) url = url.slice(0, -1)
    else return url
  }
}

/**
 * Every distinct link in a text. A link that code finishes at run time, by a template literal or by joining
 * strings, is skipped. In CSV a comma ends the field, so it ends the link. Only in code does an apostrophe
 * end a link: elsewhere it belongs to it, as in `Pietra_d'Istria`.
 */
export function extractLinks(text, { csv = false, code = false } = {}) {
  const links = new Set()
  const pattern = new RegExp('https?://[^\\s"<>`\\]\\\\{}|^' + (code ? "'" : '') + (csv ? ',' : '') + ']+', 'g')
  for (const match of text.matchAll(pattern)) {
    const rest = text.slice(match.index + match[0].length, match.index + match[0].length + 8)
    if (/^[${]|^['"`]\s*\+/.test(rest)) continue
    const url = cleanLink(match[0])
    if (!ignoredLinks.test(url) && /^https?:\/\/[^/]+\.[^/]+/.test(url)) links.add(url)
  }
  return [...links]
}

/**
 * Map of each cited link to the files that cite it. `extra` adds links that code assembles at run time, such as
 * those the map's inspector emits (scripts/research-inspector-links.mjs), with the file that emits them.
 * @param {Map<string, string[]>} [extra]
 */
export function citations(root = repoRoot, files = researchFiles(root).cited, extra = new Map()) {
  const cited = new Map()
  const options = path => ({ csv: path.endsWith('.csv'), code: /\.(m?js|py)$/.test(path) })
  const read = path => gzippedJson.test(path) ? gunzipSync(readFileSync(join(root, path))).toString('utf8') : readFileSync(join(root, path), 'utf8')
  const add = (url, path) => {
    if (!cited.has(url)) cited.set(url, [])
    if (!cited.get(url).includes(path)) cited.get(url).push(path)
  }
  for (const path of files) for (const url of extractLinks(read(path), options(path))) add(url, path)
  for (const [url, paths] of extra) for (const path of paths) add(url, path)
  return cited
}

const readJson = (root, path, fallback) => {
  try {
    return JSON.parse(readFileSync(join(root, path), 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return fallback
    throw new Error(path + ': ' + error.message)
  }
}

/** The hand-written entries. Each kind is a folder of JSON arrays in research/directory/, so agents can fill it in parallel. */
export function readDirectory(root = repoRoot) {
  const kind = name => {
    const dir = 'research/directory/' + name
    let files = []
    try {
      files = readdirSync(join(root, dir)).filter(file => file.endsWith('.json')).sort()
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
    return files.flatMap(file => readJson(root, join(dir, file), []).map(entry => ({ ...entry, file: name + '/' + file })))
  }
  return { notes: kind('notes'), datasets: kind('datasets'), sources: kind('sources'), gaps: kind('gaps') }
}

/** The area–edition keys of the review register, such as `giudecca/1846`. */
export function areaEditions(root = repoRoot) {
  return Object.keys(readJson(root, 'research/data/city-reviews.json', {}))
}

const isText = value => typeof value === 'string' && value.trim() !== ''
const bilingual = value => value && isText(value.en) && isText(value.it)

/**
 * Check each entry's fields. `context` gives the valid area–edition keys and place ids.
 * @returns {string[]} one message for each problem
 */
export function checkEntries(directory, { areaEditionKeys, placeIds }) {
  const problems = []
  const areas = new Set(areaEditionKeys.map(key => key.split('/')[0]))
  const places = new Set(placeIds)
  const keys = new Set(areaEditionKeys)
  const notePaths = new Set(directory.notes.map(entry => entry.path))
  const filed = (kind, entries) => {
    const seen = new Set()
    for (const entry of entries) {
      const name = kind + ' ' + (entry.path ?? '(no path)')
      if (!isText(entry.path)) problems.push(name + ': path is missing')
      if (seen.has(entry.path)) problems.push(name + ': listed twice')
      seen.add(entry.path)
      if (!bilingual(entry.title)) problems.push(name + ': title needs en and it')
      if (!bilingual(entry.summary)) problems.push(name + ': summary needs en and it')
      for (const id of entry.editions ?? []) if (!editionIds.includes(id)) problems.push(name + ': unknown edition ' + id)
      for (const id of entry.areas ?? []) if (!areas.has(id)) problems.push(name + ': unknown area ' + id)
      for (const id of entry.places ?? []) if (!places.has(id)) problems.push(name + ': unknown place ' + id)
      if (!licences.includes(entry.licence)) problems.push(name + ': licence must be one of ' + licences.join(', '))
      if (entry.licence === 'restricted' && entry.public !== false) problems.push(name + ': a restricted file needs public: false')
      if (entry.public !== undefined && typeof entry.public !== 'boolean') problems.push(name + ': public must be true or false')
    }
  }
  filed('note', directory.notes)
  filed('dataset', directory.datasets)
  const urls = new Set()
  for (const entry of directory.sources) {
    const name = 'source ' + (entry.url ?? '(no url)') + ' in ' + entry.file
    if (!isText(entry.url)) problems.push(name + ': url is missing')
    if (urls.has(entry.url)) problems.push(name + ': listed twice')
    urls.add(entry.url)
    if (!isText(entry.title)) problems.push(name + ': title is missing')
    if (!isText(entry.holder)) problems.push(name + ': holder is missing')
    if (!sourceTypes.includes(entry.type)) problems.push(name + ': type must be one of ' + sourceTypes.join(', '))
    if (!sourceRights.includes(entry.rights)) problems.push(name + ': rights must be one of ' + sourceRights.join(', '))
    if (entry.reuse !== undefined && !bilingual(entry.reuse)) problems.push(name + ': reuse needs en and it')
    if (!bilingual(entry.note)) problems.push(name + ': note needs en and it')
    for (const field of ['creator', 'date']) if (entry[field] !== undefined && !isText(entry[field])) problems.push(name + ': ' + field + ' must be text')
  }
  const ids = new Set()
  const priorities = new Set()
  for (const gap of directory.gaps) {
    const name = 'gap ' + (gap.id ?? '(no id)')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gap.id ?? '')) problems.push(name + ': id must be a lower-case slug')
    if (ids.has(gap.id)) problems.push(name + ': listed twice')
    ids.add(gap.id)
    if (!gapStatuses.includes(gap.status)) problems.push(name + ': status must be one of ' + gapStatuses.join(', '))
    if (!bilingual(gap.text)) problems.push(name + ': text needs en and it')
    if (!bilingual(gap.settle)) problems.push(name + ': settle needs en and it')
    if (!(gap.areaEditions?.length || gap.places?.length)) problems.push(name + ': needs an area–edition or a place')
    for (const key of gap.areaEditions ?? []) if (!keys.has(key)) problems.push(name + ': unknown area–edition ' + key)
    for (const id of gap.places ?? []) if (!places.has(id)) problems.push(name + ': unknown place ' + id)
    for (const path of gap.notes ?? []) if (!notePaths.has(path)) problems.push(name + ': no note entry for ' + path)
    if (gap.work) {
      const { priority, checked, result, next, request, sources } = gap.work
      if (priority !== undefined) {
        if (!Number.isInteger(priority) || priority < 1 || priorities.has(priority)) problems.push(name + ': work priority must be a unique positive integer')
        priorities.add(priority)
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(checked ?? '') || !Number.isFinite(Date.parse(checked)) ||
        new Date(checked).toISOString().slice(0, 10) !== checked) problems.push(name + ': work needs a valid check date')
      if (!bilingual(result) || !bilingual(next)) problems.push(name + ': work needs a result and next source in en and it')
      if (sources !== undefined && (!Array.isArray(sources) || sources.some(url => !urls.has(url)))) {
        problems.push(name + ': work sources must name registered source URLs')
      }
      if (request !== undefined && !/^\d+-[a-z0-9-]+$/.test(request)) problems.push(name + ': invalid archive request anchor')
    }
    if (gap.holder !== undefined && !isText(gap.holder)) problems.push(name + ': holder must be text')
  }
  return problems
}

/**
 * Check that the entries cover exactly the research files and the cited links.
 * @returns {string[]} one message for each missing or stale entry
 */
export function checkCompleteness(directory, { files, cited }) {
  const problems = []
  const compare = (kind, entries, expected) => {
    const listed = new Set(entries)
    const wanted = new Set(expected)
    for (const item of wanted) if (!listed.has(item)) problems.push(kind + ' has no entry: ' + item)
    for (const item of listed) if (!wanted.has(item)) problems.push(kind + ' entry matches nothing: ' + item)
  }
  compare('note', directory.notes.map(entry => entry.path), files.notes)
  compare('dataset', directory.datasets.map(entry => entry.path), files.datasets)
  compare('source', directory.sources.map(entry => entry.url), cited.keys())
  return problems
}

/** Repo-relative path from an absolute one, with forward slashes. */
export const repoPath = (path, root = repoRoot) => relative(root, path).split('\\').join('/')
