// One page for each place, map date and public research note, and a list of each, in English and Italian. scripts/place-pages.mjs renders
// them at build time from the research index, so search engines and readers without JavaScript get the whole text at an
// address of its own. The research page's place view adds the sources' timeline, notes and open questions.
import { header } from '../about/page.js'
import { allPlaces, editions } from '../catalog.js'
import { contact, repository } from '../contribute.js'
import { noticesFile, noticesLabel } from '../map-credits.js'
import { escape as h } from '../markup.js'
import { copy as researchCopy } from '../research/copy.js'
import { excerpt, notePage, routeHref } from '../research/model.js'
import { copy } from './copy.js'

/** @typedef {{ page: string, title: string, description: string, trail: [string, string][], body: string }} Rendered */

const placePath = id => `places/${id}/`
const datePath = id => `dates/${id}/`

/**
 * Every page of the set in one language. `root` leads from a page's address to the site's root.
 * @param {Record<string, any>} index @param {string} locale @param {Map<string, string>} bodies each public note as HTML, by its path
 * @returns {Rendered[]}
 */
export function placePages(index, locale, bodies) {
  const t = copy[locale], r = researchCopy[locale]
  const eras = editions(locale)
  const local = value => (value && typeof value === 'object' ? value[locale] ?? value.en : value) ?? ''
  const home = locale === 'it' ? 'it/' : ''
  const districts = new Map(allPlaces.map(place => [place.id, (locale === 'it' && 'districtIt' in place && place.districtIt) || place.district]))
  const shortLabel = era => era.label.split(' · ')[0]
  const dateName = era => t.dateName[era.id] ?? (/^\d+$/.test(era.label) ? t.inYear(era.label) : t.around(era.label))
  const when = item => local(item.dateLabel) || item.year
  const latest = Math.max(...eras.map(era => era.year))
  const link = (url, text) => `<a href="${h(url)}">${h(text)}</a>`

  /** @param {string} page @param {[string, string][]} trail @param {string} main */
  const layout = (page, trail, main) => {
    const root = '../'.repeat((home + page).split('/').length - 1).slice(0, -1)
    const crumbs = trail.map(([name, path], i) => (i ? '<span aria-hidden="true">›</span>' : '') +
      (i < trail.length - 1 ? link(`${root}/${home}${path}`, name) : `<span>${h(name)}</span>`)).join('')
    // The main text writes ~/ for its language's root.
    return `${header(locale, root, page)}
<main class="page place-doc"><nav class="crumbs" aria-label="${h(t.breadcrumb)}">${crumbs}</nav>
${main.replaceAll('href="~/', `href="${root}/${home}`).replaceAll('src="~/', `src="${root}/`)}</main>
<footer class="site-footer"><p>${h(r.licenceLine)}</p><p>${link(repository, 'GitHub')} · ${link('mailto:' + contact, contact)} · ${link(root + '/' + noticesFile, noticesLabel[locale])}</p></footer>`
  }
  const top = /** @type {[string, string]} */ ([r.mapTab, ''])
  const render = (page, name, title, description, parents, main) => {
    const trail = /** @type {[string, string][]} */ ([top, ...parents, [name, page]])
    return { page, title: `${title} · ${r.brand}`, description: excerpt(description), trail, body: layout(page, trail, main) }
  }
  const hero = (eyebrow, title, rest) => `<p class="eyebrow">${h(eyebrow)}</p><h1 class="title">${h(title)}</h1>${rest}`
  const section = (title, body) => body ? `<section class="section"><h2>${h(title)}</h2>${body}</section>` : ''
  const list = (items, kind = '') => items.length ? `<ul class="places-list${kind}">${items.map(item => `<li>${item}</li>`).join('')}</ul>` : ''
  const years = place => {
    const [first, last] = [place.observations[0], place.observations.at(-1)].map(item => item.year)
    return first === last ? String(first) : `${first}–${last}`
  }
  const placeItem = place => `${link('~/' + placePath(place.id), place.name)}<small>${h(t.events(place.observations.length))} · ${h(years(place))}</small>`

  const placePage = place => {
    const district = districts.get(place.id)
    const events = place.observations.map(item => `<li class="event"><span class="event__date">${h(when(item))}</span><h3>${h(local(item.title))}</h3><p>${h(local(item.text))}</p>
      <p class="event__sources">${[link(item.url, local(item.source)), ...item.citations.map(cite => link(cite.url, local(cite.title)))].join(' ')}</p></li>`).join('')
    const forms = place.forms.filter(form => form.state !== 'absent').map(form =>
      `${link('~/' + datePath(form.edition), shortLabel(eras.find(era => era.id === form.edition)))}<span>${h(local(form.form))}</span>`)
    const near = index.places.filter(other => other !== place && districts.get(other.id) === district)
    return render(placePath(place.id), place.name, r.placeTitle(place.name, place.aliases[0]),
      r.placeDescription(place.name, district, place.observations.length, place.observations[0].year, place.observations.at(-1).year, place.aliases.join(', ')),
      [[t.places, 'places/']],
      hero(district, place.name, `${place.aliases.length ? `<p class="lede">${h(place.aliases.join(' · '))}</p>` : ''}
        <div class="panel__actions"><a class="btn btn--primary" href="~/?${place.era ? `era=${h(place.era)}&amp;` : ''}place=${h(place.id)}">${h(t.onMap)}</a><a class="btn" href="~/research/?place=${h(place.id)}">${h(t.research)}</a></div>`)
      + section(t.history, `<ol class="events">${events}</ol>`)
      + section(t.forms, list(forms, ' places-list--dated'))
      + section(t.nearby(district), list(near.map(placeItem))))
  }

  const datePage = (era, i) => {
    const previous = eras[i - 1], next = eras[i + 1]
    const name = dateName(era)
    // The last date takes every later event too.
    const events = index.places.flatMap(place => place.observations
      .filter(item => (!previous || item.year > previous.year) && (item.year <= era.year || era.year === latest)).map(item => ({ place, item })))
      .sort((a, b) => a.item.year - b.item.year)
    const forms = index.places.flatMap(place => place.forms.filter(form => form.edition === era.id && form.state !== 'absent')
      .map(form => `${link('~/' + placePath(place.id), place.name)}<small>${h(local(form.form))}</small>`))
    const text = key => (locale === 'it' && era[key + 'It']) || era[key]
    const step = (other, label) => other ? `<a class="btn" href="~/${datePath(other.id)}">${h(label)}: ${h(shortLabel(other))}</a>` : '<span></span>'
    return render(datePath(era.id), name, `${name}: ${era.title}`, t.dateDescription(name, era.title, events.length), [[t.dates, 'dates/']],
      hero(era.title, name, `<div class="places-lede">${[text('depiction') ?? era.credit, text('accuracy')].filter(Boolean).map(line => `<p>${h(line)}</p>`).join('')}</div>
        ${era.thumbnail ? `<img class="places-thumb" src="~${h(era.thumbnail)}" alt="${h(t.thumb(era.title))}">` : ''}
        <div class="panel__actions"><a class="btn btn--primary" href="~/?era=${h(era.id)}">${h(t.onMap)}</a><a class="btn" href="~/research/?tab=sources&amp;era=${h(era.id)}">${h(t.researchDate)}</a></div>`)
      + section(t.formsHere, list(forms))
      + section(previous ? t.since(shortLabel(previous)) : t.upTo, list(events.map(({ place, item }) =>
        `<b>${h(when(item))}</b><span>${h(local(item.title))}<small>${link('~/' + placePath(place.id), place.name)}</small></span>`), ' places-list--dated'))
      + section(t.sources, list([link(era.url, era.credit), ...(era.citations ?? []).filter(cite => cite.url !== era.url).map(cite => link(cite.url, local(cite.title)))]))
      + `<nav class="places-next" aria-label="${h(t.dates)}">${step(previous, t.earlier)}${step(next, t.later)}</nav>`)
  }

  // A note's own links are written for the research page: a query alone opens another entry there.
  const noteLinks = html => html.replace(/href="\?note=([^"#]*)/g, (match, path) =>
    bodies.has(decodeURIComponent(path)) ? 'href="~/' + notePage(decodeURIComponent(path)) : match).replaceAll('href="?', 'href="~/research/?')
  const noteDocument = note => {
    const title = local(note.title), summary = local(note.summary)
    const notePlaces = (note.places ?? []).map(id => index.places.find(place => place.id === id)).filter(Boolean)
    return render(notePage(note.path), title, title, summary, [[t.notes, 'notes/']],
      hero(r.note, title, `<p class="lede">${h(summary)}</p>
        <div class="panel__actions"><a class="btn btn--primary" href="~/research/${h(routeHref({ note: note.path }))}">${h(t.researchNote)}</a><a class="btn" href="${h(index.github + note.path)}">${h(r.github)}</a></div>
        ${note.licence === 'permission' ? `<p class="notice">${h(r.permission)}</p>` : ''}${r.noteLanguage ? `<p class="notice notice--language">${h(r.noteLanguage)}</p>` : ''}`)
      + `<article class="section prose" lang="en">${noteLinks(bodies.get(note.path))}</article>`
      + section(r.sourcesInFile, list(note.sources.map(i => link('~/research/' + routeHref({ source: index.sources[i].url }), index.sources[i].title))))
      + section(t.places, list(notePlaces.map(placeItem)))
      + section(t.dates, list(eras.filter(era => note.editions.includes(era.id)).map(era => link('~/' + datePath(era.id), dateName(era))))))
  }

  const groups = [...new Set(districts.values())]
  const publicNotes = index.notes.filter(note => bodies.has(note.path))
  const placesDescription = t.placesDescription(index.places.length), datesDescription = t.datesDescription(eras[0].year, eras.length)
  return [
    render('places/', t.places, t.placesTitle, placesDescription, [], hero(r.brand, t.placesTitle, `<p class="lede">${h(placesDescription)} ${link('~/dates/', t.datesTitle)}.</p>`)
      + groups.map(district => section(district, list(index.places.filter(place => districts.get(place.id) === district).map(placeItem)))).join('')),
    render('dates/', t.dates, t.datesTitle, datesDescription, [], hero(r.brand, t.datesTitle, `<p class="lede">${h(datesDescription)} ${link('~/places/', t.placesTitle)}.</p>`)
      + section(t.dates, list(eras.map(era => `${link('~/' + datePath(era.id), dateName(era))}<small>${h(era.title)}</small>`)))),
    render('notes/', t.notes, t.notesTitle, t.notesDescription(publicNotes.length), [], hero(r.brand, t.notesTitle, `<p class="lede">${h(t.notesDescription(publicNotes.length))}</p>`)
      + section(t.notes, list(publicNotes.map(note => `${link('~/' + notePage(note.path), local(note.title))}<small>${h(excerpt(local(note.summary)))}</small>`)))),
    ...index.places.map(placePage), ...eras.map(datePage), ...publicNotes.map(noteDocument),
  ]
}
