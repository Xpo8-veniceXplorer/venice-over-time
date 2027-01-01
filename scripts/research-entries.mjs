// The small files that let the research page show an entry, its front page or a plain list before the whole index has loaded.
// Each is an index of the same shape as the whole one, which src/research/app.js renders with the same code. It holds the
// entries it is for in full and the ones they name in short.
import { entryFile, featuredPlaces, featuredSource, isLanding, listsShown, placeSources, routeHref, tabs } from '../src/research/model.js'

/** How many entries share a file on average. */
const perFile = 24

const pick = (entry, ...keys) => Object.fromEntries(keys.filter(key => entry[key] !== undefined).map(key => [key, entry[key]]))
const entryId = entry => entry.path ?? entry.url ?? entry.id
/** The positions in a list of the entries that pass the test. */
const positions = (list, test) => list.flatMap((entry, i) => test(entry) ? [i] : [])
const ascending = list => [...new Set(list)].filter(i => i !== undefined).sort((a, b) => a - b)

/** The index of the entries whose ids are in `ids`. */
function entryIndex(index, base, ids) {
  const own = entry => ids.has(entryId(entry))
  const files = [...index.notes, ...index.datasets].filter(own), places = index.places.filter(own)
  const namesPlace = entry => entry.places?.some(id => ids.has(id))
  const namesFile = gap => gap.notes?.some(path => ids.has(path))
  const placeGaps = index.gaps.filter(namesPlace)
  const sourceAt = url => base.sourceAt.get(url)

  // First, the positions in the whole index of everything these pages name. The page of a source or a place also reads what
  // cites each of its sources. The sources of files and questions are links alone.
  const ownSources = positions(index.sources, own)
  const cited = ascending([...ownSources, ...places.flatMap(place => [...placeSources(index, place.id).map(item => item.i), sourceAt(place.coordinateSource)])])
  const sources = ascending([...cited, ...files.flatMap(entry => entry.sources), ...placeGaps.flatMap(gap => gap.work?.sources ?? []).map(sourceAt)])
  const refs = cited.flatMap(i => index.sources[i].citedBy)
  const naming = (list, letter) => ascending([...refs.filter(ref => ref[0] === letter).map(ref => Number(ref.slice(1))),
    ...positions(list, entry => own(entry) || namesPlace(entry) || placeGaps.some(gap => gap.notes?.includes(entry.path)))])
  const notes = naming(index.notes, 'n'), datasets = naming(index.datasets, 'd')

  // Then each entry, with the positions it holds moved to this index. An entry of its own is whole, and keeps its first
  // position as `at`.
  const moved = ref => ref[0] === 'n' ? 'n' + notes.indexOf(Number(ref.slice(1))) : ref[0] === 'd' ? 'd' + datasets.indexOf(Number(ref.slice(1))) : ref
  const ownRefs = new Set(ownSources.flatMap(i => index.sources[i].citedBy))
  const file = (entry, letter, at) => own(entry) ? { ...entry, sources: entry.sources.map(i => sources.indexOf(i)), at }
    : pick(entry, 'path', 'title', ...ownRefs.has(letter + at) ? ['editions', 'areas'] : [], ...namesPlace(entry) ? ['places'] : [])
  const source = (entry, at) => own(entry) ? { ...entry, citedBy: entry.citedBy.map(moved), at }
    : !cited.includes(at) ? pick(entry, 'url', 'title', 'rights')
      : { ...pick(entry, 'url', 'title', 'creator', 'date', 'holder', 'type', 'rights'), citedBy: entry.citedBy.map(moved), uses: entry.uses?.filter(use => ids.has(use.place)) }
  const linkedPlaces = new Set([...files, ...placeGaps].flatMap(entry => entry.places ?? []).concat(ownSources.flatMap(i => index.sources[i].uses ?? []).map(use => use.place)))
  return {
    ...base.lists, areaEditions: base.areaEditions.filter(({ key }) => files.some(entry => entry.areas.includes(key.split('/')[0]))),
    gaps: index.gaps.flatMap(gap => namesPlace(gap) ? [gap] : namesFile(gap) ? [pick(gap, 'status', 'text', 'notes')] : []),
    notes: notes.map(i => file(index.notes[i], 'n', i)), datasets: datasets.map(i => file(index.datasets[i], 'd', i)), sources: sources.map(i => source(index.sources[i], i)),
    places: index.places.flatMap(place => own(place) ? [place] : linkedPlaces.has(place.id) ? [pick(place, 'id', 'name', 'district')] : []),
  }
}

/** The index of the front page or of a list without filters. The items it shows are in `lists`. */
function listIndex(index, base, search) {
  const lists = listsShown(index, search), home = isLanding(search), areaEditions = lists.areas.items
  lists.areas.items = []
  const brief = place => ({ ...pick(place, 'id', 'name', 'district', 'aliases'),
    observations: place.observations.map(item => pick(item, 'year', 'dateLabel')), forms: place.forms.map(form => pick(form, 'state')) })
  // A question on the list names its sources, notes and places.
  const named = new Set(lists.questions.items.flatMap(gap => [...gap.work?.sources ?? [], ...gap.notes ?? [], ...gap.places ?? []]))
  if (home) named.add(featuredSource)
  lists.sources.items = lists.sources.items.map(({ source, i }) => ({ source: pick(source, 'url', 'title', 'creator', 'date', 'holder', 'type', 'rights', 'note', 'citedBy'), i }))
  lists.notes.items = lists.notes.items.map(({ kind, entry, i }) => ({ kind, entry: pick(entry, 'path', 'title', 'summary', 'editions', 'licence', 'sources'), i }))
  lists.places.items = lists.places.items.map(brief)
  const urgent = index.gaps.filter(gap => gap.work?.priority).slice(0, 2)
  return {
    ...base.lists, lists, areaEditions: home ? base.areaEditions : areaEditions, datasets: [],
    notes: index.notes.filter(note => named.has(note.path)).map(note => pick(note, 'path', 'title')),
    sources: index.sources.filter(source => named.has(source.url)).map(source => pick(source, 'url', 'title', 'creator', 'date')),
    places: home ? index.places.map(place => featuredPlaces.includes(place.id) ? brief(place) : pick(place, 'id')) : index.places.filter(place => named.has(place.id)).map(place => pick(place, 'id', 'name')),
    // The front page counts the questions by status, and the table of areas by area and date.
    gaps: home ? index.gaps.map(gap => urgent.includes(gap) ? gap : pick(gap, 'status', 'places')) : areaEditions.length ? index.gaps.map(gap => pick(gap, 'areaEditions')) : [],
  }
}

/** The files of the front page, the lists and the entries, by the names src/research/app.js asks for. */
export function entryFiles(index) {
  const ids = [...index.notes, ...index.datasets, ...index.sources, ...index.places].map(entryId)
  const count = Math.ceil(ids.length / perFile)
  const groups = Array.from({ length: count }, () => new Set())
  for (const id of ids) groups[Number(entryFile(routeHref({ source: id }), count))].add(id)
  const base = {
    lists: pick(index, 'github', 'editions', 'areas', 'sampledEaves'), areaEditions: index.areaEditions.map(item => pick(item, 'key', 'status')),
    sourceAt: new Map(index.sources.map((source, i) => [source.url, i])),
  }
  const lists = ['', ...tabs.map(tab => routeHref({ tab }))].map(search => [entryFile(search, count), listIndex(index, base, search)])
  return new Map(Object.entries({ ...Object.fromEntries(lists), ...groups.map(group => entryIndex(index, base, group)) }))
}
