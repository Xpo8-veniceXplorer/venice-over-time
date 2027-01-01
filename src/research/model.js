// Pure helpers for the research page: routes, search and the relations between entries.
import { evidenceAttributes as attributes } from '../evidence-editions.js'
import { timelinePositions } from '../timeline.js'

const pages = ['note', 'dataset', 'source', 'place', 'ae']
export const tabs = ['sources', 'notes', 'places', 'questions', 'areas']
/** The tabs with dates and filters, which show `pageSize` items at a time. */
export const paged = tab => ['sources', 'notes', 'questions'].includes(tab)
export const pageSize = 50
export const featuredSource = 'https://www.clevelandart.org/art/1949.565'
export const featuredPlaces = ['ponte-di-rialto', 'campanile-di-san-marco', 'ghetto-novo', 'early-torcello', 'santa-maria-della-salute', 'arsenale']

/** The page and filters named by a query string. */
export function parseRoute(search) {
  const params = new URLSearchParams(search)
  const page = pages.find(name => params.has(name))
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'sources'
  return {
    page: page ?? 'browse', id: page ? params.get(page) : null, tab,
    q: params.get('q') ?? '', era: params.get('era') ?? '', district: params.get('district') ?? '',
    type: params.get('type') ?? '', status: params.get('status') ?? '', show: Number(params.get('show')) || 0,
    view: params.get('view') === 'trail' ? 'trail' : '', attr: attributes.includes(params.get('attr')) ? params.get('attr') : '',
    exact: params.get('exact') === '1' ? '1' : '',
  }
}

/** True for the directory's front page: no entry, tab, search or filter. */
export function isLanding(search) {
  const params = new URLSearchParams(search)
  return ![...pages, 'tab', 'q', 'era', 'district', 'type', 'status'].some(name => params.get(name))
}

/**
 * The name of the small file that holds what a view shows (scripts/research-entries.mjs): the front page, a list without
 * filters, or an entry, whose file is one of `count`. Null for a search, a filtered list or an area, which need the whole index.
 */
export function entryFile(search, count) {
  if (isLanding(search)) return 'front'
  const { page, id, tab, q, era, district, type, status, show } = parseRoute(search)
  if (page === 'browse') return q || era || district || type || status || show ? null : tab
  if (page === 'ae') return null
  let hash = 0
  for (const letter of id) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 1_000_003
  return String(hash % count)
}

/** A query string for the given values, leaving out empty ones. */
export function routeHref(values) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== null && value !== '' && value !== 0) params.set(key, String(value))
  const query = params.toString()
  return query ? '?' + query : '?'
}

/**
 * The one address for what a query string shows, for search engines: an entry without the list it was opened from or
 * its secondary view, or a tab without its filters. Null when the directory has no such entry.
 */
export function canonicalQuery(index, search) {
  if (isLanding(search)) return ''
  const { page, id, tab } = parseRoute(search)
  if (page === 'browse') return routeHref({ tab })
  const [list, key] = { note: [index.notes, 'path'], dataset: [index.datasets, 'path'], source: [index.sources, 'url'], place: [index.places, 'id'], ae: [index.areaEditions, 'key'] }[page]
  return list.some(entry => entry[key] === id) ? routeHref({ [page]: id }) : null
}

/** The start of a text, up to the length a search result shows, cut between words. */
export function excerpt(text, length = 160) {
  if (text.length <= length) return text
  return text.slice(0, length).replace(/\s+\S*$/, '').replace(/[\s.,;:–—-]+$/, '') + '…'
}

/** Lower case without accents, so "citta" finds "città". Only the characters outside plain ASCII can hold accents, and testing every character is slow. */
export const normalized = text => String(text ?? '').replace(/[^ -~]+/g, run => run.normalize('NFD').replace(/\p{M}/gu, '')).toLowerCase()

const wordsOf = query => normalized(query).split(/\s+/).filter(Boolean)
const joined = fields => normalized(fields.filter(Boolean).join(' \n '))

/** True when every word of the query occurs in one of the fields. */
export function matchesQuery(fields, query) {
  const words = wordsOf(query)
  if (!words.length) return true
  const text = joined(fields)
  return words.every(word => text.includes(word))
}

// Every keystroke searches every entry, so each entry's text is normalized once, at the first search that reads it.
const texts = new WeakMap()
function textOf(entry, fields) {
  let text = texts.get(entry)
  if (text === undefined) texts.set(entry, text = joined(fields(entry)))
  return text
}

const sourceFields = source => [source.title, source.creator, source.date, source.holder, source.url, source.note.en, source.note.it]
const fileFields = entry => [entry.path, entry.title.en, entry.title.it, entry.summary.en, entry.summary.it]

const inScope = (entry, { era, district }) =>
  (!era || entry.editions.includes(era)) && (!district || entry.areas.includes(district))

// A record with its own mapped scope can be cited inside a much broader register.
const citedFiles = (index, source) => source.citedBy.map(ref =>
  ref[0] === 'n' ? index.notes[Number(ref.slice(1))] : ref[0] === 'd' ? index.datasets[Number(ref.slice(1))] : null)
  .filter(file => file && !source.uses?.some(use => use.registers?.includes(file.path)))

const useScope = use => ({ editions: use.editions, areas: [use.area] })

/** The editions and areas of the files and feature records citing a source. */
export function sourceUse(index, source) {
  const scopes = [...citedFiles(index, source), ...(source.uses ?? []).map(useScope)]
  const editions = new Set(scopes.flatMap(scope => scope.editions))
  return { editions: index.editions.map(era => era.id).filter(id => editions.has(id)), areas: [...new Set(scopes.flatMap(scope => scope.areas))] }
}

const textFields = text => typeof text === 'string' ? [text] : [text?.en, text?.it]
const useFields = use => [use.feature, ...textFields(use.title), ...textFields(use.locator),
  ...use.findings.flatMap(item => [item.attribute, ...textFields(item.label), ...textFields(item.note)])]

/** Collect dates from matching citations only. A source can have several records in different districts. */
export function filterSources(index, route) {
  const results = []
  const words = wordsOf(route.q)
  index.sources.forEach((source, i) => {
    if (route.type && source.type !== route.type) return
    const inSource = word => textOf(source, sourceFields).includes(word)
    const direct = words.every(inSource)
    const scopes = direct ? citedFiles(index, source).filter(file => inScope(file, route)) : []
    for (const use of source.uses ?? []) {
      if (inScope(useScope(use), route) && (direct || words.every(word => inSource(word) || textOf(use, useFields).includes(word)))) scopes.push(use)
    }
    if (scopes.length || (direct && !route.era && !route.district))
      results.push({ source, i, editions: new Set(scopes.flatMap(scope => scope.editions)) })
  })
  return results.sort((a, b) => b.source.citedBy.length - a.source.citedBy.length || a.source.title.localeCompare(b.source.title))
}

/** Notes, then data files, that match the filters. `type` picks one kind. */
export function filterFiles(index, route) {
  const words = wordsOf(route.q)
  const pick = (kind, list) => list.map((entry, i) => ({ kind, entry, i }))
    .filter(({ entry }) => inScope(entry, route) && words.every(word => textOf(entry, fileFields).includes(word)))
  return [...(route.type !== 'dataset' ? pick('note', index.notes) : []), ...(route.type !== 'note' ? pick('dataset', index.datasets) : [])]
}

const gapFields = gap => [gap.id, gap.text.en, gap.text.it, gap.settle.en, gap.settle.it, gap.holder, ...gap.areaEditions,
  gap.work?.result.en, gap.work?.result.it, gap.work?.next.en, gap.work?.next.it]

/** Open questions that match the filters. */
export function filterGaps(index, route) {
  const words = wordsOf(route.q)
  const [district, era] = [route.district, route.era]
  return index.gaps.filter(gap => (!route.status || gap.status === route.status)
    && (!district && !era || gap.areaEditions.some(key => (!district || key.startsWith(district + '/')) && (!era || key.endsWith('/' + era))))
    && words.every(word => textOf(gap, gapFields).includes(word)))
}

const placeFields = place => [place.name, ...place.aliases, place.district,
  ...place.observations.flatMap(item => [item.title.en, item.title.it, item.text.en, item.text.it])]

/** Places whose name, aliases or observations match the search. */
export function filterPlaces(index, route) {
  const words = wordsOf(route.q)
  return index.places.filter(place => words.every(word => textOf(place, placeFields).includes(word)))
}

/** The timeline compares all dates under the current search. Each record counts once per date,
 * and records without dates remain available in the unfiltered list. */
export function catalogue(index, typed) {
  const route = searchRoute(index, typed)
  const { tab, q, era, district } = route
  const scope = { q, district }
  const sources = filterSources(index, { ...scope, type: tab === 'sources' && route.type })
  const files = filterFiles(index, { ...scope, type: tab === 'notes' && route.type })
  const gaps = filterGaps(index, { ...scope, status: tab === 'questions' && route.status })
  const counts = new Map(index.editions.map(item => [item.id, 0]))
  function select(name, items, dates) {
    return items.filter(item => {
      const ids = dates(item)
      if (tab === name) for (const id of ids) counts.set(id, counts.get(id) + 1)
      return !era || ids.has(era)
    })
  }
  return {
    sources: select('sources', sources, item => item.editions),
    notes: select('notes', files, item => new Set(item.entry.editions)),
    questions: select('questions', gaps, gap => new Set(gap.areaEditions
      .filter(key => !district || key.startsWith(district + '/')).map(key => key.split('/')[1]))),
    // Places has no manual date or district selector. Interpret the same text as the Places link.
    places: filterPlaces(index, searchRoute(index, { q: typed.q, exact: typed.exact })),
    areas: index.areaEditions,
    counts,
  }
}

/**
 * What a page of the lists shows: each list's length, the items of the open tab that are on the page, and its records of each date. The
 * front page shows the most cited sources and notes.
 * @returns {Record<string, any>}
 */
export function listsShown(index, search) {
  const route = parseRoute(search), home = isLanding(search)
  const { counts, ...lists } = catalogue(index, route)
  const first = { [route.tab]: paged(route.tab) ? lists[route.tab].slice(0, home ? 3 : (route.show || 1) * pageSize) : lists[route.tab] }
  if (home) first.notes = lists.notes.filter(item => item.kind === 'note').sort((a, b) => b.entry.sources.length - a.entry.sources.length).slice(0, 3)
  return { counts: [...counts], ...Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, { length: list.length, items: first[name] ?? [] }])) }
}

export { reviewStatus } from '../review-status.js'

/** Notes and data files about one area at one date, and the citywide ones for that date. */
export function coveringFiles(index, key) {
  const [area, era] = key.split('/')
  const dated = entry => !entry.editions.length || entry.editions.includes(era)
  const all = [...index.notes.map((entry, i) => ({ kind: 'note', entry, i })), ...index.datasets.map((entry, i) => ({ kind: 'dataset', entry, i }))]
  return {
    local: all.filter(({ entry }) => entry.areas.includes(area) && dated(entry)),
    citywide: all.filter(({ entry }) => !entry.areas.length && entry.editions.includes(era)),
  }
}

/** Area–editions a file covers: its areas at its dates, or at every date of those areas. */
export function fileCovers(index, entry) {
  return index.areaEditions.map(({ key }) => key).filter(key => {
    const [area, era] = key.split('/')
    return entry.areas.includes(area) && (!entry.editions.length || entry.editions.includes(era))
  })
}

/** Sources grouped by holder, largest group first. */
export function byHolder(sources) {
  const groups = new Map()
  for (const item of sources) {
    if (!groups.has(item.source.holder)) groups.set(item.source.holder, [])
    groups.get(item.source.holder).push(item)
  }
  return [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
}

/** The value as an absolute http or https URL, or null, so a query value never becomes a script link. */
export function httpUrl(value) {
  try {
    const url = new URL(String(value ?? '').trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

/** The map query that opens one area at one date: its camera, or the Lido edge's own overview. */
export function areaMapQuery(index, key, early) {
  const [area, era] = key.split('/')
  const camera = index.areas.find(item => item.id === area)?.camera
  const params = new URLSearchParams({ era, view: '3d' })
  if (camera) params.set('cam', [...camera, early ? 0 : 45, 0].join(','))
  else if (area === 'lido-mainland-edge') params.set('area', area)
  return params.toString()
}

/** The first year a source's free-text date names, such as 1000 in "c. 1000–1008; edition 1999". A century alone names none. */
export function sourceYear(date) {
  const year = Number(String(date ?? '').match(/\b(\d{3,4})\b/)?.[1])
  return year >= 400 && year <= 2100 ? year : null
}

/** Where a year falls on the timeline: at its edition's place, or in proportion between the two editions around it. */
export function yearPosition(year, editionYears, positions = timelinePositions(editionYears)) {
  if (year <= editionYears[0]) return positions[0]
  const next = editionYears.findIndex(edition => edition >= year)
  if (next < 0) return positions.at(-1)
  const span = editionYears[next] - editionYears[next - 1]
  return positions[next - 1] + (year - editionYears[next - 1]) / span * (positions[next] - positions[next - 1])
}

/**
 * The sources behind one place: those whose map records describe it, with the dates they are evidence for,
 * then those its dated observations cite. Dated sources come first, oldest first.
 */
export function placeSources(index, placeId) {
  const found = new Map()
  const add = (i, editions) => {
    if (i < 0) return
    const item = found.get(i) ?? { source: index.sources[i], i, year: sourceYear(index.sources[i].date), editions: new Set() }
    for (const id of editions) item.editions.add(id)
    found.set(i, item)
  }
  index.sources.forEach((source, i) => {
    const uses = (source.uses ?? []).filter(use => use.place === placeId)
    if (uses.length) add(i, uses.flatMap(use => use.editions))
  })
  const place = index.places.find(item => item.id === placeId)
  for (const item of place?.observations ?? [])
    for (const url of [item.url, ...(item.citations ?? []).map(cite => cite.url)]) add(index.sources.findIndex(source => source.url === url), [])
  const order = index.editions.map(era => era.id)
  return [...found.values()]
    .map(item => ({ ...item, editions: [...item.editions].sort((a, b) => order.indexOf(a) - order.indexOf(b)) }))
    .sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity) || a.source.title.localeCompare(b.source.title))
}

/**
 * The repository's issue form for a new source or a correction, pre-filled for one place
 * (.github/ISSUE_TEMPLATE/new-source.yml and correction.yml name the fields).
 */
export function submissionHref(repository, form) {
  const { kind, place, editions, attributes, title, year, reference, shows, rights, view } = form
  const url = new URL(repository + '/issues/new')
  const fields = kind === 'source'
    ? { template: 'new-source.yml', title: 'Source: ' + (title || place.name), 'source-title': title, date: year, reference, rights,
      shows: [[place.name + ' (' + place.id + ')', editions.join(', '), attributes.join(', ')].filter(Boolean).join(' · '), shows].filter(Boolean).join('\n\n') }
    : { template: 'correction.yml', title: 'Correction: ' + place.name + (editions.length ? ' · ' + editions.join(', ') : ''),
      place: place.name + ' (' + place.id + ')', edition: editions.join(', '), view,
      problem: [attributes.join(', '), shows].filter(Boolean).join('\n\n'), source: [reference, year ? '(' + year + ')' : ''].filter(Boolean).join(' ') }
  for (const [key, value] of Object.entries(fields)) if (value) url.searchParams.set(key, value)
  return url.href
}

/** The same submission as an email, for people without a GitHub account. Mail clients read `+` literally, so parts are percent-encoded. */
export function submissionMail(contact, form) {
  const { kind, place, editions, attributes, title, year, reference, shows, rights, view } = form
  const subject = (kind === 'source' ? 'Source: ' + (title || place.name) : 'Correction: ' + place.name) + (editions.length ? ' · ' + editions.join(', ') : '')
  const lines = [
    `Place · Luogo: ${place.name} (${place.id})`,
    `Dates · Date: ${editions.join(', ')}`,
    `Attributes · Attributi: ${attributes.join(', ')}`,
    title && `Title · Titolo: ${title}`,
    `Source · Fonte: ${[reference, year ? '(' + year + ')' : ''].filter(Boolean).join(' ')}`,
    rights && `Rights · Diritti: ${rights}`,
    `View · Vista: ${view}`,
  ].filter(Boolean)
  const body = [...lines, '', shows].join('\r\n')
  return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/**
 * The evidence behind one attribute of a place at one date: the map records for that date, those with a finding
 * for the attribute first, each with the sources that cite it, the notes and data files citing those sources, and
 * the place's open questions at that date or at no particular date. The first finding's sources form the picked path.
 */
export function placeTrail(index, placeId, era, attribute) {
  const byRecord = new Map()
  for (const source of index.sources)
    for (const use of source.uses ?? []) {
      if (use.place !== placeId || !use.editions.includes(era)) continue
      // A finding cited by several sources appears under each of them, but it is one finding of one map record.
      const finding = use.findings.find(item => item.attribute === attribute)
      const key = use.feature + ' ' + JSON.stringify(finding ?? null)
      const record = byRecord.get(key) ?? { use, finding, sources: [] }
      record.sources.push(source)
      byRecord.set(key, record)
    }
  const records = [...byRecord.values()].sort((a, b) => Number(!a.finding) - Number(!b.finding))
  const picked = new Set(records[0]?.finding ? records[0].sources : [])
  const files = new Map()
  for (const source of records.flatMap(record => record.sources))
    for (const ref of source.citedBy) {
      if (ref[0] !== 'n' && ref[0] !== 'd') continue
      const entry = (ref[0] === 'n' ? index.notes : index.datasets)[Number(ref.slice(1))]
      const item = files.get(entry.path) ?? { kind: ref[0] === 'n' ? 'note' : 'dataset', entry, picked: false }
      item.picked ||= picked.has(source)
      files.set(entry.path, item)
    }
  const gaps = index.gaps.filter(gap => gap.places?.includes(placeId) && (!gap.areaEditions.length || gap.areaEditions.some(key => key.endsWith('/' + era))))
  return { records, files: [...files.values()].sort((a, b) => Number(b.picked) - Number(a.picked)), gaps }
}

/**
 * How the search reads what was typed: a year that names one of the map's dates, such as "1500" or "c. 1729",
 * becomes that date, and the remaining words, other than numbers, name any places whose name or other names hold them all.
 */
export function readQuery(index, query) {
  let era = ''
  const words = String(query ?? '').replace(/(?:^|\s)(?:c\.?\s*)?(\d{3,4})(?=\s|$)/, (match, year) => {
    const found = index.editions.find(item => item.year === Number(year))
    if (!found) return match
    era = found.id
    return ' '
  }).replace(/\s+/g, ' ').trim()
  // A year that names no map date stays a search word, but it never names a place.
  const name = words.split(' ').filter(word => !/^\d+$/.test(word)).join(' ')
  const places = name ? index.places.filter(place => matchesQuery([place.name, ...place.aliases], name)) : []
  return { era, words, places }
}

/** The filters a search runs with: a typed year that names a map date becomes that date, unless a date is already chosen or the reader asked for the words alone. */
export function searchRoute(index, route) {
  if (!route.q || route.era || route.exact) return route
  const { era, words } = readQuery(index, route.q)
  return era ? { ...route, q: words, era } : route
}
