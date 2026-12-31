// The small files that let the research page show an entry, or its front page, before the whole index has loaded. Each is
// an index of the same shape as the whole one, which src/research/app.js renders with the same code. It holds the entries
// of its own in full and the ones they name in short.
import { entryFile, featuredPlaces, featuredSource, frontLists, placeSources, routeHref } from '../src/research/model.js'

/** How many entries share a file on average. */
const perFile = 24

const pick = (entry, ...keys) => Object.fromEntries(keys.filter(key => entry[key] !== undefined).map(key => [key, entry[key]]))
const ascending = set => [...set].sort((a, b) => a - b)
const entryId = entry => entry.path ?? entry.url ?? entry.id
const name = place => pick(place, 'id', 'name', 'district')

/**
 * The lists every page reads, with the entries that `own` picks out by id. An entry found by its position in a list of
 * the whole index keeps that position as `at`.
 */
function entryIndex(index, base, byUrl, own) {
  const at = list => new Map(list.flatMap((entry, i) => own(entryId(entry)) ? [[i, entry]] : []))
  const mine = { notes: at(index.notes), datasets: at(index.datasets), sources: at(index.sources) }
  const files = [...mine.notes.values(), ...mine.datasets.values()], paths = new Set(files.map(entry => entry.path))
  const places = index.places.filter(place => own(place.id)), placeIds = new Set(places.map(place => place.id))
  const about = entry => (entry.places ?? []).some(id => placeIds.has(id))

  const gaps = index.gaps.flatMap(gap => about(gap) ? [gap] : gap.notes?.some(path => paths.has(path)) ? [pick(gap, 'status', 'text', 'notes')] : [])
  const placeGaps = gaps.filter(about)
  // The page of a source or a place reads each of these sources' citations; the others are links alone.
  const cited = new Set([...mine.sources.keys(), ...places.flatMap(place => [...placeSources(index, place.id).map(item => item.i), byUrl.get(place.coordinateSource)])])
  cited.delete(undefined)
  const linked = new Set([...cited, ...files.flatMap(entry => entry.sources), ...placeGaps.flatMap(gap => gap.work?.sources ?? []).map(url => byUrl.get(url))])
  const citing = [...cited].flatMap(i => index.sources[i].citedBy), noted = new Set(placeGaps.flatMap(gap => gap.notes ?? []))
  const kept = (list, letter) => ascending(new Set([...citing.filter(ref => ref[0] === letter).map(ref => Number(ref.slice(1))),
    ...list.flatMap((entry, i) => paths.has(entry.path) || noted.has(entry.path) || about(entry) ? [i] : [])]))
  const [notes, datasets, sources] = [kept(index.notes, 'n'), kept(index.datasets, 'd'), ascending(linked)]
  const moved = Object.fromEntries(Object.entries({ n: notes, d: datasets, s: sources }).map(([letter, list]) => [letter, new Map(list.map((i, k) => [i, k]))]))
  const reference = ref => moved[ref[0]] ? ref[0] + moved[ref[0]].get(Number(ref.slice(1))) : ref

  const file = (list, i, full) => full.has(i) ? { ...list[i], sources: list[i].sources.map(id => moved.s.get(id)), at: i }
    : pick(list[i], 'path', 'title', 'editions', 'areas', 'places')
  const source = i => {
    const entry = index.sources[i]
    if (!cited.has(i)) return { ...pick(entry, 'url', 'title', 'rights'), citedBy: [] }
    const citedBy = entry.citedBy.map(reference)
    if (mine.sources.has(i)) return { ...entry, citedBy, at: i }
    return { ...pick(entry, 'url', 'title', 'creator', 'date', 'holder', 'type', 'rights'), citedBy, uses: (entry.uses ?? []).filter(use => placeIds.has(use.place)) }
  }
  const named = new Set([...files, ...placeGaps].flatMap(entry => entry.places ?? []).concat([...mine.sources.values()].flatMap(entry => (entry.uses ?? []).map(use => use.place))))
  return {
    ...base, gaps,
    notes: notes.map(i => file(index.notes, i, mine.notes)), datasets: datasets.map(i => file(index.datasets, i, mine.datasets)), sources: sources.map(source),
    places: index.places.filter(place => placeIds.has(place.id) || named.has(place.id)).map(place => placeIds.has(place.id) ? place : name(place)),
  }
}

function frontIndex(index, base) {
  const front = frontLists(index)
  const urgent = index.gaps.filter(gap => gap.work?.priority).slice(0, 2)
  return {
    ...base, notes: [], datasets: [], sources: index.sources.filter(source => source.url === featuredSource).map(source => pick(source, 'url', 'title', 'creator', 'date')),
    front: { ...front, counts: [...front.counts],
      sources: { ...front.sources, top: front.sources.top.map(({ source }) => ({ source: pick(source, 'url', 'title', 'creator', 'date', 'holder', 'type') })) },
      notes: { ...front.notes, top: front.notes.top.map(({ kind, entry }) => ({ kind, entry: pick(entry, 'path', 'title', 'sources') })) } },
    gaps: index.gaps.map(gap => urgent.includes(gap) ? gap : pick(gap, 'status', 'places')),
    places: index.places.map(place => featuredPlaces.includes(place.id) ? { ...name(place), aliases: place.aliases,
      observations: place.observations.map(item => pick(item, 'year', 'dateLabel')), forms: place.forms.map(form => pick(form, 'state')) } : pick(place, 'id')),
  }
}

/** The front page's file, then every entry's, by the names src/research/app.js asks for. */
export function entryFiles(index) {
  const ids = [...index.notes, ...index.datasets, ...index.sources, ...index.places].map(entryId)
  const count = Math.ceil(ids.length / perFile)
  const base = { ...pick(index, 'github', 'editions', 'areas', 'sampledEaves'), areaEditions: index.areaEditions.map(item => pick(item, 'key', 'status')) }
  const byUrl = new Map(index.sources.map((source, i) => [source.url, i]))
  const groups = new Map(Array.from({ length: count }, (_, n) => [String(n), new Set()]))
  for (const id of ids) groups.get(entryFile(routeHref({ source: id }), count)).add(id)
  return new Map([['front', frontIndex(index, base)], ...[...groups].map(([file, group]) => /** @type {[string, any]} */ ([file, entryIndex(index, base, byUrl, id => group.has(id))]))])
}
