// Builds the data behind the public research page (/research/ and /it/research/) from the hand-written
// directory: one JSON index, a CSV of the sources and an HTML fragment for each public research note.
import { readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { Marked } from 'marked'
import { allPlaces, editions, placesForEra, withHistory } from '../src/catalog.js'
import { detailedSiteIds, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { reviewStatus } from '../src/review-status.js'
import { lagoonBounds } from '../src/lagoon-coverage.js'
import { islandAreas } from '../src/island-evidence.js'
import { citations, readDirectory, repoRoot, researchFiles } from './research-directory.mjs'
import { inspectorLinks } from './research-inspector-links.mjs'
import { sampledEavesSummary } from './check-sampled-eaves.mjs'
import { indexSourceUses } from './research-source-uses.mjs'
import { sitemap, sitemapFile } from './sitemap.mjs'

export const githubBase = 'https://github.com/Xpo8-veniceXplorer/venice-over-time/blob/main/'
export const indexFile = 'research/directory.json'
export const sourcesFile = 'research/sources.csv'
// The map's place panel reads this small file rather than the whole index or the evidence code behind it.
export const placeFormsFile = 'research/place-forms.json'
// Each place's dated history, which the research page lays on its timeline and the map's place card loads, one file a
// place, when that place first opens. It stays out of the map's startup script and out of the detailed sites' evidence records.
export const placeHistoryFile = id => `research/place-histories/${id}.json`
const historiesData = 'research/data/place-histories.json'
export const noteFile = path => 'research/note/' + path.replace(/^research\/notes\//, '').replace(/\.md$/, '').replace(/\//g, '--') + '.html'

const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']

/** GitHub's heading anchor, so links written for GitHub land on the same heading. */
export function headingSlug(html, seen) {
  const text = html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z]+;|&#\d+;/g, '')
  const slug = text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')
  const count = seen.get(slug) ?? 0
  seen.set(slug, count + 1)
  return count ? slug + '-' + count : slug
}

let rendering = { path: '', seen: new Map(), headings: [] }
const markdown = new Marked({
  gfm: true,
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens)
      const id = headingSlug(text, rendering.seen)
      if (depth === 2 || depth === 3) rendering.headings.push({ id, depth, text: text.replace(/<[^>]+>/g, '') })
      return `<h${depth} id="${id}">${text}</h${depth}>\n`
    },
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens)
      return `<a href="${escapeAttribute(noteLink(href, rendering.path))}">${text}</a>`
    },
  },
})

const escapeAttribute = text => text.replace(/&(?!amp;)/g, '&amp;').replace(/"/g, '&quot;')

/**
 * Where a link in a note should go on the research page. Notes and research data open in the directory,
 * folders and other repository files on GitHub, and outside links stay as they are.
 */
export function noteLink(href, notePath) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#')) return href
  const [path, fragment = ''] = href.split('#')
  const target = posix.normalize(posix.join(posix.dirname(notePath), path)).replace(/\/$/, '')
  const hash = fragment ? '#' + fragment : ''
  if (path.endsWith('/')) return githubBase.replace('/blob/', '/tree/') + target + '/' + hash
  if (target.startsWith('research/notes/')) return '?note=' + encodeURIComponent(target) + hash
  if (target.startsWith('research/data/')) return '?dataset=' + encodeURIComponent(target) + hash
  return githubBase + target + hash
}

/** One note as HTML, with its contents list. */
export function renderNote(path, text) {
  rendering = { path, seen: new Map(), headings: [] }
  const html = /** @type {string} */ (markdown.parse(text.replace(/^# .*\n+/, ''))).replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>')
  return { html, headings: rendering.headings }
}

const placeRecord = (place, history = []) => {
  const observations = new Map()
  let era
  if (place.id.startsWith('early-')) {
    for (const edition of editions('en').filter(item => item.mode === 'early'))
      for (const early of placesForEra(edition, 'en')) if (early.id === place.id) {
        era ??= edition.id
        for (const item of early.observations) observations.set(item.year + item.title.en, item)
      }
  } else for (const item of place.observations) observations.set(item.year + item.title.en, item)
  return {
    id: place.id, name: place.name, aliases: place.aliases ?? [], district: place.district, era,
    coordinate: place.coordinate, coordinateSource: place.coordinateSource,
    observations: withHistory([...observations.values()], history).map(item => ({
      year: item.year, dateLabel: item.dateLabel, title: item.title, text: item.text, source: item.source, url: item.url,
      citations: (item.citations ?? []).map(({ title, url }) => ({ title, url })),
    })),
    forms: detailedSiteIds.includes(place.id) ? evidenceEditionIds.map(edition => {
      const record = featureEvidence(edition, place.id)
      return { edition, state: record.state, form: record.form, grades: attributes.map(name => record.attributes[name]?.grade ?? '').join('') }
    }) : [],
  }
}

/**
 * A map camera [lng, lat, zoom] that frames each area: a city district by its production area, Rivoalto by the
 * whole city it became, and an early area by its places. The Lido edge opens with its own `area` overview instead.
 */
export function areaCameras(root = repoRoot, areaNames = new Map()) {
  const districts = new Map()
  for (const { properties, geometry } of JSON.parse(readFileSync(join(root, 'research/data/production-areas.geojson'), 'utf8')).features) {
    const points = geometry.coordinates.flat(geometry.type === 'MultiPolygon' ? 2 : 1)
    districts.set(properties.areaId, [...(districts.get(properties.areaId) ?? []), ...points])
  }
  const frame = points => {
    const [west, south, east, north] = points.reduce(([w, s, e, n], [x, y]) => [Math.min(w, x), Math.min(s, y), Math.max(e, x), Math.max(n, y)], [Infinity, Infinity, -Infinity, -Infinity])
    const zoom = Math.min(16, Math.max(11, Math.log2(360 / Math.max(east - west, (north - south) * 1.4)) + 0.8))
    const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
    return [clamp((west + east) / 2, lagoonBounds[0], lagoonBounds[2]), clamp((south + north) / 2, lagoonBounds[1], lagoonBounds[3]), zoom].map(value => Math.round(value * 1e5) / 1e5)
  }
  const cameras = Object.fromEntries([...districts].map(([id, points]) => [id, frame(points)]))
  cameras.rivoalto = frame([...districts.values()].flat())
  for (const [id, name] of areaNames) {
    const points = allPlaces.filter(place => place.district === name?.en && place.coordinate).map(place => place.coordinate)
    if (!cameras[id] && id !== 'lido-mainland-edge' && points.length) cameras[id] = frame(points)
  }
  return cameras
}

/** The index the research page reads. Entries refer to each other by position in their lists. */
export function buildIndex(root = repoRoot) {
  const directory = readDirectory(root)
  const files = researchFiles(root)
  const cited = citations(root, files.cited, inspectorLinks())
  const reviews = JSON.parse(readFileSync(join(root, 'research/data/city-reviews.json'), 'utf8'))
  const histories = JSON.parse(readFileSync(join(root, historiesData), 'utf8'))
  const [english, italian] = [editions('en'), editions('it')]
  const areaNames = new Map(earlyCoverageRows.map(row => [row.areaId, row.name]))
  for (const [id, { label }] of Object.entries(islandAreas)) areaNames.set(id, label)
  const strip = entry => Object.fromEntries(Object.entries(entry).filter(([key]) => key !== 'file'))
  const notes = directory.notes.map(strip).sort((a, b) => a.path.localeCompare(b.path))
  const datasets = directory.datasets.map(strip).sort((a, b) => a.path.localeCompare(b.path))
  const eventPath = 'research/data/period-city/events.json'
  const { events } = JSON.parse(readFileSync(join(root, eventPath), 'utf8'))
  const grades = ['A', 'B', 'C'].map(grade => grade + ' ' + events.filter(event => event.dateGrade === grade).length).join(' · ')
  const register = datasets.find(entry => entry.path === eventPath)
  register.summary.en += ` This edition contains ${events.length} events. Date grades: ${grades}.`
  register.summary.it += ` Questa edizione comprende ${events.length} eventi. Gradi di datazione: ${grades}.`
  const sources = directory.sources.map(strip).sort((a, b) => a.url.localeCompare(b.url))
  indexSourceUses(sources, events)
  const noteIndex = new Map(notes.map((entry, i) => [entry.path, i]))
  const datasetIndex = new Map(datasets.map((entry, i) => [entry.path, i]))
  const sourceIndex = new Map(sources.map((entry, i) => [entry.url, i]))
  const citing = path => noteIndex.has(path) ? 'n' + noteIndex.get(path) : datasetIndex.has(path) ? 'd' + datasetIndex.get(path) : 'c' + path
  for (const entry of [...notes, ...datasets]) entry.sources = []
  for (const source of sources) {
    source.citedBy = (cited.get(source.url) ?? []).map(citing)
    for (const ref of source.citedBy) {
      const list = ref[0] === 'n' ? notes : ref[0] === 'd' ? datasets : null
      if (list) list[Number(ref.slice(1))].sources.push(sourceIndex.get(source.url))
    }
  }
  for (const entry of [...notes, ...datasets]) entry.rendered = entry.path.endsWith('.md') && entry.public !== false
  // A file tied only to places, such as an island register, has no areas, and a file about no one date has no
  // editions; the page reads an empty list for each.
  for (const entry of [...notes, ...datasets]) {
    entry.areas ??= []
    entry.editions ??= []
  }
  // A question tied only to places has no area–editions; the page reads an empty list for it.
  for (const gap of directory.gaps) gap.areaEditions ??= []
  return {
    github: githubBase,
    editions: english.map((era, i) => ({ id: era.id, year: era.year, thumbnail: era.thumbnail, label: { en: era.label, it: italian[i].label }, title: { en: era.title, it: italian[i].title } })),
    areas: (cameras => [...new Set(Object.keys(reviews).map(key => key.split('/')[0]))].map(id => ({ id, name: areaNames.get(id) ?? { en: id, it: id }, camera: cameras[id] })))(areaCameras(root, areaNames)),
    areaEditions: Object.entries(reviews).map(([key, stages]) => ({ key, stages, status: reviewStatus(stages, key.split('/')[1]) })),
    notes, datasets, sources,
    sampledEaves: sampledEavesSummary(join(root, 'public'), root),
    gaps: directory.gaps.map(strip).sort((a, b) => (a.work?.priority ?? Infinity) - (b.work?.priority ?? Infinity) || a.id.localeCompare(b.id)),
    places: allPlaces.map(place => placeRecord(place, histories[place.id])),
  }
}

const csvCell = value => /[",\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value

/** Every catalogued source as CSV, for spreadsheets. */
export function sourcesCsv(index) {
  const header = ['url', 'title', 'creator', 'date', 'holder', 'type', 'rights', 'note_en', 'note_it', 'cited_in']
  const rows = index.sources.map(source => [source.url, source.title, source.creator ?? '', source.date ?? '', source.holder, source.type,
    source.rights, source.note.en, source.note.it, String(source.citedBy.length)])
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\n') + '\n'
}

/** Everything the page serves: the index, the CSV and every public Markdown note or data file, rendered. The sitemap lists its entries, so it is written here too. */
export function researchAssets(root = repoRoot) {
  const index = buildIndex(root)
  const assets = new Map([[indexFile, JSON.stringify(index)], [sourcesFile, sourcesCsv(index)]])
  for (const note of [...index.notes, ...index.datasets]) {
    if (!note.rendered) continue
    const { html, headings } = renderNote(note.path, readFileSync(join(root, note.path), 'utf8'))
    note.headings = headings
    assets.set(noteFile(note.path), html)
  }
  assets.set(indexFile, JSON.stringify(index))
  for (const [id, history] of Object.entries(JSON.parse(readFileSync(join(root, historiesData), 'utf8'))))
    assets.set(placeHistoryFile(id), JSON.stringify(history))
  assets.set(placeFormsFile, JSON.stringify(Object.fromEntries(index.places.filter(place => place.forms.length).map(place => [place.id, place.forms]))))
  assets.set(sitemapFile, sitemap(index))
  return assets
}

/** @returns {import('vite').Plugin} */
export function researchPagePlugin() {
  let assets
  return {
    name: 'research-directory-page',
    generateBundle() {
      for (const [fileName, source] of researchAssets()) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      const research = join(repoRoot, 'research')
      server.watcher.add(research)
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(research)) assets = undefined
      })
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent(req.url?.slice(1).split('?')[0] ?? '')
        if (path !== indexFile && path !== sourcesFile && path !== placeFormsFile && !path.startsWith('research/place-histories/') && !path.startsWith('research/note/')) return next()
        assets ??= researchAssets()
        if (!assets.has(path)) return next()
        res.setHeader('Content-Type', path.endsWith('.json') ? 'application/json' : path.endsWith('.csv') ? 'text/csv; charset=utf-8' : 'text/html; charset=utf-8')
        res.end(assets.get(path))
      })
    },
  }
}
