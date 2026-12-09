// Pure helpers for the research page: routes, search and the relations between entries.

const pages = ['note', 'dataset', 'source', 'place', 'ae']
export const tabs = ['sources', 'notes', 'places', 'questions', 'areas']

/** The page and filters named by a query string. */
export function parseRoute(search) {
  const params = new URLSearchParams(search)
  const page = pages.find(name => params.has(name))
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'sources'
  return {
    page: page ?? 'browse', id: page ? params.get(page) : null, tab,
    q: params.get('q') ?? '', era: params.get('era') ?? '', district: params.get('district') ?? '',
    type: params.get('type') ?? '', status: params.get('status') ?? '', show: Number(params.get('show')) || 0,
  }
}

/** A query string for the given values, leaving out empty ones. */
export function routeHref(values) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) if (value !== undefined && value !== null && value !== '' && value !== 0) params.set(key, String(value))
  const query = params.toString()
  return query ? '?' + query : '?'
}

/** Lower case without accents, so "citta" finds "città". */
export const normalized = text => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** True when every word of the query occurs in one of the fields. */
export function matchesQuery(fields, query) {
  const words = normalized(query).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const text = normalized(fields.filter(Boolean).join(' \n '))
  return words.every(word => text.includes(word))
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

/** Match a date and district on the same use, including citations from map cards. */
export function filterSources(index, route) {
  return index.sources
    .map((source, i) => ({ source, i }))
    .filter(({ source }) => {
      if (route.type && source.type !== route.type) return false
      const fields = sourceFields(source)
      const scoped = route.era || route.district
      if (matchesQuery(fields, route.q) && (!scoped || citedFiles(index, source).some(file => inScope(file, route)))) return true
      return (source.uses ?? []).some(use => inScope(useScope(use), route) && matchesQuery([...fields, ...useFields(use)], route.q))
    })
    .sort((a, b) => b.source.citedBy.length - a.source.citedBy.length || a.source.title.localeCompare(b.source.title))
}

/** Notes, then data files, that match the filters. `type` picks one kind. */
export function filterFiles(index, route) {
  const pick = (kind, list) => list.map((entry, i) => ({ kind, entry, i }))
    .filter(({ entry }) => inScope(entry, route) && matchesQuery(fileFields(entry), route.q))
  return [...(route.type !== 'dataset' ? pick('note', index.notes) : []), ...(route.type !== 'note' ? pick('dataset', index.datasets) : [])]
}

/** Open questions that match the filters. */
export function filterGaps(index, route) {
  const [district, era] = [route.district, route.era]
  return index.gaps.filter(gap => (!route.status || gap.status === route.status)
    && (!district && !era || gap.areaEditions.some(key => (!district || key.startsWith(district + '/')) && (!era || key.endsWith('/' + era))))
    && matchesQuery([gap.id, gap.text.en, gap.text.it, gap.settle.en, gap.settle.it, gap.holder, ...gap.areaEditions,
      gap.work?.result.en, gap.work?.result.it, gap.work?.next.en, gap.work?.next.it], route.q))
}

/** Places whose name, aliases or observations match the search. */
export function filterPlaces(index, route) {
  return index.places.filter(place => matchesQuery([place.name, ...place.aliases, place.district,
    ...place.observations.flatMap(item => [item.title.en, item.title.it, item.text.en, item.text.it])], route.q))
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
