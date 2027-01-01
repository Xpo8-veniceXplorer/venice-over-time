// The public research directory at /research/ and /it/research/. It renders each view from the query string and the index that
// scripts/research-page.mjs builds from research/directory/: whole, in the parts in research/directory/, or for an entry or a
// plain list opened before those have loaded, the small file in research/entries/ that holds it.
import '@fontsource-variable/roboto'
import './research.css'
import '../analytics.js'
import { copy } from './copy.js'
import { dateArt, placeArt } from './art.js'
import { evidenceAttributes } from '../evidence-editions.js'
import { contact, contributingGuides, repository } from '../contribute.js'
import { noticesFile, noticesLabel } from '../map-credits.js'
import { icon, illustration } from '../markup.js'
import { addressTags } from '../seo.js'
import { eraBands, timelinePositions } from '../timeline.js'
import {
  areaMapQuery, byHolder, canonicalQuery, coveringFiles, entryFile, excerpt, featuredPlaces, featuredSource, fileCovers, filterSources,
  httpUrl, isLanding, listsShown, paged, pageSize, parseRoute, placeSources, routeHref, placeTrail, readQuery, searchRoute, sourceUse, submissionHref, submissionMail, tabs, yearPosition,
} from './model.js'
import { pageRoot } from '../release-path.js'

const mount = /** @type {HTMLElement} */ (document.getElementById('research'))
const locale = mount.dataset.locale === 'it' ? 'it' : 'en'
const root = mount.dataset.root ?? '..'
const t = copy[locale]
const pages = pageRoot(root)
const mapPath = pages + (locale === 'it' ? '/it/' : '/')
const early = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']
const searchIcon = '<svg class="search__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
const arrow = '<svg class="link__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const copyTexts = new Map()
const loadingText = mount.innerHTML
/** @type {any} The index the page on screen was rendered from: the whole one, or a small file. */
let index

const h = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const local = value => (value && typeof value === 'object' ? value[locale] ?? value.en : value) ?? ''
const edition = id => local(index.editions.find(era => era.id === id)?.label) || id
const area = id => local(index.areas.find(item => item.id === id)?.name) || id
const aeLabel = key => area(key.split('/')[0]) + ' · ' + edition(key.split('/')[1])
const statusFor = key => index.areaEditions.find(item => item.key === key)?.status ?? 'pending'
const noteHref = path => routeHref({ note: path })
const datasetHref = path => routeHref({ dataset: path })
const fileHref = (kind, path) => kind === 'note' ? noteHref(path) : datasetHref(path)
const github = path => index.github + path
const sourceIndex = url => index.sources.findIndex(source => source.url === url)

const tag = (text, kind = '') => `<span class="tag${kind ? ' tag--' + kind : ''}">${h(text)}</span>`
const rights = value => `<span class="rights rights--${h(value)}">${h(t.rights[value])}</span>`
const licence = value => `<span class="rights rights--${value === 'restricted' || value === 'permission' ? value : 'cleared'}">${h(t.licences[value] ?? value)}</span>`
const review = key => { const status = statusFor(key); return `<span class="status status--${status}">${h(t.review[status])}</span>` }
const gapStatus = value => `<span class="status status--gap-${h(value)}">${h(t.gapStatus[value])}</span>`
const editionTags = ids => ids.map(id => tag(edition(id), 'date')).join('')
const editionLinks = (ids, tab) => ids.map(era => `<a class="tag tag--date" href="${h(routeHref({ tab, era }))}">${h(edition(era))}</a>`).join('')
const copyButton = (label, text) => { const id = String(copyTexts.size); copyTexts.set(id, text); return `<button type="button" class="btn btn--ghost" data-copy="${id}">${h(label)}</button>` }
const citation = title => `${t.brand}, ${t.directory}, “${title}”, ${location.href}, ${t.accessed} ${new Date().toLocaleDateString(locale === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`
const crumbs = items => `<nav class="crumbs" aria-label="${h(t.breadcrumb)}">${items.map(([label, href], i) =>
  (i ? '<span aria-hidden="true">›</span>' : '') + (href ? `<a href="${h(href)}">${h(label)}</a>` : `<span>${h(label)}</span>`)).join('')}</nav>`

// The map's header (the mast in src/template.js) with the Research tab current.
function header(route) {
  const query = location.search + location.hash
  const other = locale === 'en' ? 'it' : 'en'
  const out = ' target="_blank" rel="noopener"'
  return `<header class="site-header"><div class="site-header__inner">
    <div class="brand"><a class="brand__mark" href="https://venicexplorer.com/"><picture><source media="(max-width: 1040px)" srcset="${h(root)}/vx-pin.svg"><img class="brand__logo" src="${h(root)}/vx-logo.png" alt="VeniceXplorer" width="94" height="40"></picture></a>
      <span class="brand__divider" aria-hidden="true"></span><span class="brand__text"><b>${h(t.brand)}</b><small>${h(t.releaseStatus)} · ${h(early[0])}–${h(t.today)}</small></span></div>
    <nav class="sections" aria-label="${h(t.mainNav)}"><a class="section-tab" href="${h(mapPath)}">${icon('map', root)}${h(t.mapTab)}</a><a class="section-tab" href="?" aria-current="page">${icon('book', root)}${h(t.research)}</a><a class="section-tab" href="${h(pages + (locale === 'it' ? '/it' : '') + '/about/')}">${icon('info', root)}${h(t.about)}</a></nav>
    ${route.page === 'browse' && route.tab !== 'areas' ? `<form class="search" role="search">${searchIcon}
      <input class="search__input" type="search" name="q" value="${h(route.q)}" placeholder="${h(t.search)}" aria-label="${h(t.search)}" autocomplete="off"></form>` : ''}
    <div class="site-actions"><a id="lang" class="mast-btn" href="${h(pages + (other === 'it' ? '/it' : '') + '/research/' + query)}" lang="${other}" aria-label="${other === 'it' ? 'Italiano' : 'English'}">${icon('globe', root)}${other.toUpperCase()}</a>
      <a class="mast-btn mast-btn--contribute" href="${h(contributingGuides[locale])}"${out} aria-label="${h(t.contribute)}">${icon('github', root)}<span>${h(t.contribute)}</span></a>
      <a class="mast-btn mast-btn--github" href="${h(repository)}"${out} aria-label="GitHub" title="GitHub">${icon('github', root)}</a>
      <details class="more-menu"><summary class="mast-btn"><span>${h(t.more)}</span>${icon('cd', root)}</summary><nav aria-label="${h(t.more)}">
        <a href="${h(mapPath + '#reader')}"><b>${h(t.landmarkIndex)}</b></a>
        <a href="${h(repository + '/tree/main/docs')}"${out}><b>${h(t.projectDocs)}</b><small>${h(t.projectDocsNote)}</small></a>
        <a href="${h(contributingGuides[locale])}"${out}><b>${h(t.contribute)}</b><small>${h(t.contributingGuide)}</small></a>
        <a href="${h(repository)}"${out}><b>GitHub</b><small>${h(t.githubNote)}</small></a>
        <a href="${h(root + '/' + noticesFile)}"><b>${h(noticesLabel[locale])}</b></a></nav></details></div>
  </div></header>`
}

function footer() {
  return `<footer class="site-footer"><p>${h(t.downloads)}: <a href="${h(root)}/research/directory.json">JSON</a> · <a href="${h(root)}/research/sources.csv">CSV</a></p>
    <p>${h(t.licenceLine)} · <a href="${h(github('LICENSE-RESEARCH.md'))}">${h(t.licenceTerms)}</a></p></footer>`
}

const filters = route => ({ tab: route.tab, q: route.q, era: route.era, district: route.district, type: route.type, status: route.status, exact: route.exact })
const num = n => n.toLocaleString(locale === 'it' ? 'it-IT' : 'en-GB')

function selectFilter(key, label, current, options) {
  return `<select data-filter="${key}" aria-label="${h(label)}">${options.map(([value, text]) =>
    `<option value="${h(value)}"${current === value ? ' selected' : ''}>${h(text)}</option>`).join('')}</select>`
}

function dateChart(route, counts, dateHref) {
  const max = Math.max(1, ...counts.values())
  const bar = era => {
    const n = counts.get(era.id)
    const label = `${edition(era.id)} · ${local(era.title)} · ${t.results(n)}`
    return `<a class="bar" data-era="${h(era.id)}" href="${h(dateHref(era.id))}" aria-label="${h(label)}" title="${h(label)}"${route.era === era.id ? ' aria-current="true"' : ''}>
      <span class="bar__plot"><b>${num(n)}</b><i style="height:${100 * n / max}%"></i></span>
      <span class="bar__date">${h(shortLabel(era.id))}</span>
      <span class="bar__art">${editionThumb(era.id)}</span></a>`
  }
  const group = list => `<div class="chart__group" style="--n:${list.length}">${list.map(bar).join('')}
    ${eraBands(list).map(band => `<span class="chart__period" style="grid-column:span ${band.last - band.first + 1}">${h(t.bands[band.id])}</span>`).join('')}</div>`
  return `<div class="chart" role="group" aria-label="${h(t.byDate[route.tab])}">${group(index.editions.filter(era => early.includes(era.id)))}${group(index.editions.filter(era => !early.includes(era.id)))}</div>`
}

function more(route, shown, total) {
  if (shown >= total) return ''
  return `<a class="btn more" href="${h(routeHref({ ...filters(route), show: (route.show || 1) + 1 }))}">${h(t.showMore)} (${total - shown})</a>`
}

function sourceRow({ source, i }, route) {
  const href = routeHref({ ...filters(route), source: source.url, show: route.show })
  return `<a class="result" id="source-${i}" href="${h(href)}">
    <span class="result__kind">${h(t.typeOne[source.type])}<span class="result__count">${h(t.citedCount(source.citedBy.length))}</span></span>
    <span class="result__title">${h(source.title)}</span>
    <span class="result__meta">${h([source.creator, source.date, source.holder].filter(Boolean).join(' · '))}</span>
    <span class="result__snippet">${h(local(source.note))}</span>
    <span class="result__tags">${rights(source.rights)}</span></a>`
}

function sourceEvidence(source) {
  if (!source.uses?.length) return ''
  const records = source.uses.map(use => {
    const place = use.place && index.places.find(item => item.id === use.place)
    const name = [place?.name, local(use.title)].filter(Boolean).join(' · ') || use.feature
    const dates = use.editions.map(id => edition(id)).join(', ')
    return `<li><details><summary>${h(name)} · ${h(area(use.area))} · ${h(dates)}</summary>
      ${use.locator ? `<p class="muted">${h(local(use.locator))}</p>` : ''}
      ${use.findings.map(item => `<p><strong>${h(local(item.label) || t.attributes[evidenceAttributes.indexOf(item.attribute)])} · ${h(item.grade)}</strong> ${h(local(item.note))}</p>`).join('')}
      <p class="result__meta mono">${h(use.feature)}</p>
      ${use.place ? `<a href="${h(routeHref({ place: use.place }))}">${h(t.place)}</a>` : ''}</details></li>`
  })
  return `<section class="panel__section"><h3 class="h4">${h(t.featureRecords)}</h3>
    ${source.uses.some(use => use.findings.length) ? `<p class="muted">${h(t.gradesNote)}</p>` : ''}
    <ul class="links">${records.join('')}</ul></section>`
}

function recordCrumbs(tab, id) {
  const route = parseRoute(location.search)
  const fromList = new URLSearchParams(location.search).get('tab') === tab
  const href = fromList ? routeHref({ ...filters(route), show: route.show }) + '#' + id : routeHref({ tab })
  return crumbs([[t.research, '?'], [fromList ? t.backResults : t.tabs[tab], href]])
}

function sourcePage(route) {
  const i = sourceIndex(route.id)
  const source = index.sources[i]
  const back = recordCrumbs('sources', 'source-' + (source?.at ?? i))
  if (!source) return `<main class="page">${back}<div class="panel panel--hint"><p>${h(t.uncatalogued)}</p><p class="url">${httpUrl(route.id) ? `<a class="link-out" href="${h(httpUrl(route.id))}">${h(route.id)}</a>` : h(route.id)}</p></div></main>`
  document.title = source.title + ' · ' + t.research + ' · ' + t.brand
  const use = sourceUse(index, source)
  const cited = source.citedBy.map(ref => {
    if (ref[0] === 'c') return `<li><a href="${h(github(ref.slice(1)))}">${h(t.code)}</a><small>${h(ref.slice(1))}</small></li>`
    const kind = ref[0] === 'n' ? 'note' : 'dataset'
    const entry = (kind === 'note' ? index.notes : index.datasets)[Number(ref.slice(1))]
    return `<li><a href="${h(fileHref(kind, entry.path))}">${h(local(entry.title))}</a><small>${h(entry.path)}</small></li>`
  })
  return `<main class="page">${back}<article class="panel source-page two-col" aria-label="${h(source.title)}"><div>
    <div class="panel__head">${source.url === featuredSource ? `<img class="source-print" src="${h(root)}/prints/1500-v1/10/0_0.webp" alt="">` : ''}<p class="eyebrow">${h(t.typeOne[source.type])} · ${h(t.source)}</p><h1 class="title">${h(source.title)}</h1>
      <p class="muted">${h([source.creator, source.date].filter(Boolean).join(' · '))}</p>${rights(source.rights)}
      <div class="panel__actions"><a class="btn btn--primary link-out" href="${h(source.url)}">${h(t.openOriginal)}</a>${copyButton(t.copyCitation, `${source.creator ? source.creator + ', ' : ''}${source.title}${source.date ? ', ' + source.date : ''}, ${source.holder}, ${source.url}`)}${copyButton(t.copyLink, location.href)}
      ${cited.length ? `<a class="btn" href="#cited">${h(t.sourceFiles)} (${cited.length})</a>` : ''}</div></div>
    <section class="panel__section"><h3 class="h4">${h(t.whatItShows)}</h3><p>${h(local(source.note))}</p></section>
    <section class="panel__section"><h3 class="h4">${h(t.record)}</h3><dl class="meta">
      ${source.creator ? `<dt>${h(t.creator)}</dt><dd>${h(source.creator)}</dd>` : ''}${source.date ? `<dt>${h(t.date)}</dt><dd>${h(source.date)}</dd>` : ''}
      <dt>${h(t.holder)}</dt><dd>${h(source.holder)}</dd><dt>${h(t.type)}</dt><dd>${h(t.typeOne[source.type])}</dd>
      <dt>${h(t.reuse)}</dt><dd>${source.reuse ? h(local(source.reuse)) : rights(source.rights)}</dd><dt>${h(t.link)}</dt><dd><a class="url" href="${h(source.url)}">${h(source.url)}</a></dd></dl></section>
    ${use.editions.length || use.areas.length ? `<section class="panel__section"><h3 class="h4">${h(t.usedFor)}</h3><div class="result__tags">${editionLinks(use.editions, 'sources')}${use.areas.map(id => tag(area(id), 'district')).join('')}</div></section>` : ''}
    ${sourceEvidence(source)}
  </div><aside class="rail" id="cited"><section class="panel__section"><h2 class="h4">${h(t.citedIn(cited.length))}</h2><ul class="links">${cited.join('')}</ul></section></aside></article></main>`
}

function fileRow({ kind, entry, i }, route = null) {
  const href = route ? routeHref({ ...filters(route), show: route.show, [kind]: entry.path }) : fileHref(kind, entry.path)
  return `<a class="result" id="${kind}-${i}" href="${h(href)}">
    <span class="result__kind">${h(kind === 'note' ? t.note : t.dataset)}<span class="result__count">${h(t.citedCount(entry.sources.length, true))}</span></span>
    <span class="result__title">${h(local(entry.title))}</span>
    <span class="result__meta mono">${h(entry.path)}</span>
    <span class="result__snippet">${h(local(entry.summary))}</span>
    <span class="result__tags">${editionTags(entry.editions.slice(0, 3))}${entry.editions.length > 3 ? tag('+' + (entry.editions.length - 3)) : ''}${licence(entry.licence)}</span></a>`
}

function gapCard(gap) {
  const keys = gap.areaEditions
  const shown = keys.slice(0, 4).map(key => `<a class="tag tag--date" href="${h(routeHref({ ae: key }))}">${h(aeLabel(key))}</a>`).join('')
  const places = (gap.places ?? []).map(id => index.places.find(place => place.id === id)).filter(Boolean)
    .map(place => `<a class="tag" href="${h(routeHref({ place: place.id }))}">${h(place.name)}</a>`).join('')
  const work = gap.work
  const citations = (work?.sources ?? []).map(url => {
    const source = index.sources[sourceIndex(url)]
    return `<a href="${h(routeHref({ source: url }))}">${h(source.title)}</a>`
  })
  return `<article class="gap gap--${h(gap.status)}">
    <div class="gap__head">${work?.priority ? tag(t.priority(work.priority)) : ''}${gapStatus(gap.status)}${shown}${keys.length > 4 ? tag('+' + (keys.length - 4)) : ''}${places}</div>
    <p class="gap__text">${h(local(gap.text))}</p>
    ${gap.id === 'city-east-sampled-wall-heights' ? `<p>${Object.entries(index.sampledEaves.editions).map(([era, sample]) =>
      h(t.eaves(edition(era), sample))).join('<br>')}<br><a href="${h(github('scripts/check-sampled-eaves.mjs'))}">${h(index.sampledEaves.run)}</a></p>` : ''}
    <p class="gap__settle"><b>${h(t.settle)}:</b> ${h(local(gap.settle))}</p>
    ${work ? `<dl class="meta"><dt>${h(t.checked)} · <time>${h(work.checked)}</time></dt><dd>${h(local(work.result))}</dd>
      <dt>${h(t.nextSource)}</dt><dd>${h(local(work.next))}</dd>
      ${citations.length ? `<dt>${h(t.tabs.sources)}</dt><dd>${citations.join(' · ')}</dd>` : ''}</dl>
      ${work.request ? `<a href="${h(github('docs/human-actions.md#' + work.request))}">${h(t.archiveEnquiry)}</a>` : ''}` : ''}
    <p class="gap__foot">${gap.holder ? `<span>${h(t.holder)}: ${h(gap.holder)}</span>` : ''}${(gap.notes ?? []).map(path => {
      const note = index.notes.find(entry => entry.path === path)
      return note ? `<a href="${h(noteHref(path))}">${h(local(note.title))}</a>` : ''
    }).join('')}</p></article>`
}

function matrix(eras, caption) {
  const keys = new Set(index.areaEditions.map(item => item.key))
  const rows = index.areas.filter(item => eras.some(era => keys.has(item.id + '/' + era)))
  const open = key => index.gaps.filter(gap => gap.areaEditions.includes(key)).length
  return `<section class="section"><div class="section__head"><h2>${h(caption)}</h2></div><div class="matrix-wrap"><table class="matrix">
    <thead><tr><th scope="col">${h(t.area)}</th>${eras.map(era => `<th scope="col">${h(edition(era))}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr><th scope="row">${h(local(row.name))}</th>${eras.map(era => {
      const key = row.id + '/' + era
      if (!keys.has(key)) return '<td><span class="cell cell--none">—</span></td>'
      const status = statusFor(key)
      return `<td><a class="cell cell--${status}" href="${h(routeHref({ ae: key }))}" title="${h(aeLabel(key) + ' · ' + t.review[status])}">${open(key)}<small>${h(t.review[status])}</small></a></td>`
    }).join('')}</tr>`).join('')}</tbody></table></div></section>`
}

function browse(typed) {
  const route = searchRoute(index, typed)
  const { tab } = route
  const home = isLanding(location.search)
  const lists = index.lists ?? listsShown(index, location.search)
  const nav = `<nav class="tabs" aria-label="${h(t.sections)}">${tabs.map(name => {
    const href = routeHref(name === tab ? filters(typed) : { tab: name, q: name === 'areas' ? '' : typed.q, exact: typed.exact,
      era: paged(name) ? typed.era : '', district: paged(name) ? typed.district : '' })
    return `<a class="tab" href="${h(href)}"${name === tab ? ' aria-current="page"' : ''}>${h(t.tabs[name])}<span class="tab__count">${num(lists[name].length)}</span></a>`
  }).join('')}</nav>`
  const reading = typed.q ? readQuery(index, typed.q) : null
  const eraName = id => { const era = index.editions.find(item => item.id === id); return [local(era?.label), local(era?.title)].filter(Boolean).join(' · ') }
  // Keep the words used to count the bars. Removing a date and treating the year as text are separate actions.
  const literalYear = route.q && readQuery(index, route.q).era
  const dateHref = id => routeHref({ ...filters(typed), q: route.q, era: route.era === id ? '' : id, exact: literalYear ? '1' : '' })
  const readAs = reading && (reading.era || reading.places.length || route.era) ? `<div class="read-as"><span class="read-as__label">${h(t.readAs)}</span>
    ${route.q ? `<span class="read-as__chip">${h(t.words)} <b>${h(route.q)}</b></span>` : ''}
    ${route.era ? `<a class="read-as__chip read-as__chip--on" href="${h(dateHref(route.era))}" aria-label="${h(t.removeDate)}">${h(eraName(route.era))} <span aria-hidden="true">×</span></a>` : ''}
    ${typed !== route ? `<a class="read-as__chip" href="${h(routeHref({ ...filters(typed), exact: '1' }))}">${h(t.asText)}</a>` : ''}
    ${!route.era && typed.exact && reading.era ? `<a class="read-as__chip read-as__chip--add" href="${h(routeHref({ ...filters(typed), exact: '' }))}">+ ${h(eraName(reading.era))} <small>${h(t.asDate)}</small></a>` : ''}
    ${reading.places.slice(0, 3).map(place => `<a class="read-as__chip" href="${h(routeHref({ place: place.id }))}">${h(place.name)} <small>${h(t.placeTag)}</small></a>`).join('')}</div>` : ''
  const controls = paged(tab) ? `<section class="explorer"><div class="explorer__head"><div><h2>${h(t.byDate[tab])}</h2><p>${h(t.dateGuide)}</p></div>
    <div class="filters">
      ${selectFilter('district', t.area, typed.district, [['', t.allAreas], ...index.areas.map(item => [item.id, local(item.name)])])}
      ${tab === 'questions' ? selectFilter('status', t.statusLabel, typed.status, [['', t.allStatuses], ...Object.entries(t.gapStatus)])
        : selectFilter('type', t.typeLabel, typed.type, [['', t.allTypes], ...(tab === 'notes' ? [['note', t.notesOnly], ['dataset', t.datasetsOnly]] : Object.entries(t.types))])}
      ${selectFilter('date', t.dates, route.era, [['', t.allDates], ...index.editions.map(item => [item.id, shortLabel(item.id)])])}
    </div></div>
    <a class="skip-chart" href="#results">${h(t.skipChart)}</a>${dateChart(route, new Map(lists.counts), dateHref)}</section>` : ''
  if (home) return landing(lists, nav + controls)
  const { length, items: shown } = lists[tab]
  let body = ''
  if (tab === 'areas') {
    const accepted = index.areaEditions.filter(item => item.status === 'passed').length
    const latest = index.areaEditions.flatMap(item => Object.values(item.stages).map(stage => stage.date)).filter(Boolean).sort().at(-1)
    body = `<p class="lede"><strong>${h(t.accepted(accepted, index.areaEditions.length))}</strong> · <a href="${h(datasetHref('research/data/city-reviews.json'))}">${h(t.reviewAsOf(latest))}</a></p><p>${h(t.matrixNote)}</p>${matrix(early, t.lagoonRows)}${matrix(index.editions.map(era => era.id).filter(id => !early.includes(id)), t.cityRows)}
      <p class="legend">${['passed', 'corrections', 'pending'].map(status => `<span><i class="cell--${status}"></i>${h(t.review[status])}</span>`).join('')}</p>`
  } else if (tab === 'places') {
    body = `<div class="cards">${shown.map(place => `<a class="card" href="${h(routeHref({ place: place.id }))}">
      <small>${h(place.district)}</small><h3>${h(place.name)}</h3><p>${h(t.observations(place.observations.length))}${place.forms.length ? ' · ' + h(t.modeled) : ''}</p></a>`).join('')}</div>`
  } else {
    body = (tab === 'questions' ? `<div class="gaps">${shown.map(gapCard).join('')}</div>`
      : `<div class="records">${shown.map(item => tab === 'sources' ? sourceRow(item, typed) : fileRow(item, typed)).join('')}</div>`)
      + more(typed, shown.length, length)
      + (tab === 'questions' ? `<aside class="callout"><h2>${h(t.helpTitle)}</h2><p>${h(t.helpText)}</p></aside>` : '')
  }
  const clear = typed.q || route.era || typed.district || typed.type || typed.status
  const catalogueBody = `<div id="results" tabindex="-1"><div class="list-meta"><h2 aria-live="polite">${h(t.tabs[tab])} · ${h(t.results(length))}${route.era && paged(tab) ? ' · ' + h(edition(route.era)) : ''}</h2>
    ${clear ? `<a href="${h(routeHref({ tab }))}">${h(t.clear)} ×</a>` : ''}</div>${length ? '' : `<p class="empty">${h(t.none)}</p>`}${body}</div>`
  document.title = t.tabs[tab] + ' · ' + t.brand
  return `<main class="landing"><h1 class="sr-only">${h(t.tabs[tab])}</h1><div class="landing__wrap">${nav}${tab === 'areas' ? '' : readAs}${controls}${catalogueBody}</div></main>`
}

function masthead() {
  const source = index?.sources.find(item => item.url === featuredSource)
  return `<section class="hero"><div class="landing__wrap">
    <h1>${h(t.title)}</h1><p>${h(t.intro)}</p>
    <div class="tries">${h(t.try)} ${['rialto 1500', 'de barbari', 'campanile', 'ASVE_MA_001971'].map(q => `<a href="${h(routeHref({ tab: 'sources', q }))}">${h(q)}</a>`).join('')}</div>
    ${source ? `<a class="hero__print" aria-label="${h(source.title + ' · ' + source.creator + ' · ' + source.date)}" href="${h(routeHref({ source: source.url }))}"><span>${h(source.creator)} · ${h(source.date)} ${arrow}</span></a>` : '<div class="hero__print"></div>'}
  </div></section>`
}

function landing(lists, explorer) {
  const l = t.landing
  const more = (href, label) => `<a class="link" href="${h(href)}">${h(label)}${arrow}</a>`
  const lagoon = index.editions.filter(era => early.includes(era.id)), city = index.editions.filter(era => !early.includes(era.id))
  const top = (tab, title, label, list) => `<section><div class="block-head"><h2>${h(title)}</h2>${more(routeHref({ tab }), label)}</div>
    ${list.map(({ source, entry, kind }) => `<a class="highlight" href="${h(source ? routeHref({ source: source.url }) : fileHref(kind, entry.path))}">
      <span><b>${h(source ? source.title : local(entry.title))}</b><small>${h(source ? [t.typeOne[source.type], source.creator || source.holder, source.date].filter(Boolean).join(' · ') : t.citedCount(entry.sources.length, true))}</small></span>${arrow}</a>`).join('')}</section>`
  const highlights = `<div id="results" tabindex="-1" class="highlights">${top('sources', t.mostCited, t.allSources, lists.sources.items)}${top('notes', t.notesLabel, t.allFiles, lists.notes.items)}</div>`

  const [lead, ...others] = featuredPlaces.map(id => index.places.find(place => place.id === id)).filter(Boolean)
  const dateList = place => { const list = place.observations.map(item => local(item.dateLabel) || String(item.year)); return list.length > 3 ? l.range(list[0], list.at(-1)) : list.join(', ') }
  const ticks = place => {
    const years = place.observations.map(item => item.year), first = years[0], last = years.at(-1)
    const at = year => ((year - first) / (last - first || 1) * 100).toFixed(1) + '%'
    return `<span class="ticks" aria-hidden="true">${years.map((year, k) => `<i${k ? '' : ' class="on"'} style="left:${at(year)}"></i>`).join('')}<em class="ticks__first">${first}</em>${last !== first ? `<em class="ticks__last">${last}</em>` : ''}</span>`
  }
  const places = `<section id="places"><div class="block-head"><h2>${h(l.placesTitle)}</h2>${more(routeHref({ tab: 'places' }), l.allPlaces(index.places.length))}</div>
    ${lead ? `<a class="feature" href="${h(routeHref({ place: lead.id }))}"><span class="feature__art">${placeArt[lead.id] ?? ''}</span><div>
      <small class="feature__where">${h(lead.district)}</small><h3>${h(lead.name)}</h3>${lead.aliases.length ? `<small class="feature__aka">${h(lead.aliases.join(' · '))}</small>` : ''}
      <p class="feature__facts">${h(l.featureFacts(lead.observations.length, lead.forms.filter(form => form.state !== 'absent').length, index.gaps.filter(gap => gap.places?.includes(lead.id)).length))}</p>
      ${lead.observations.length ? ticks(lead) : ''}<span class="link">${h(l.openPlace)}${arrow}</span></div></a>` : ''}
    <div class="places">${others.map(place => `<a class="pl" href="${h(routeHref({ place: place.id }))}"><span class="pl__th">${placeArt[place.id] ?? ''}</span>
      <span><b>${h(place.name)}</b><small>${h([place.district, dateList(place)].filter(Boolean).join(' · '))}</small></span></a>`).join('')}</div></section>`

  const keys = new Set(index.areaEditions.map(item => item.key))
  const rows = index.areas.map(item => ({ item, eras: index.editions.filter(era => keys.has(item.id + '/' + era.id)).map(era => era.id) })).filter(row => row.eras.length)
  const dots = (item, list) => list.map(era => `<i${keys.has(item.id + '/' + era.id) ? ' class="on"' : ''}></i>`).join('')
  const accepted = index.areaEditions.filter(item => item.status === 'passed').length
  const areas = `<section><div class="block-head"><h2>${h(l.areasTitle)}</h2><span class="muted">${h(l.areasCount(rows.length))}</span></div>
    <ul class="areas">${rows.map(({ item, eras }) => `<li><a href="${h(routeHref({ ae: item.id + '/' + eras.at(-1) }))}"><span>${h(local(item.name))}</span>
      <span class="dots" style="--lagoon:${lagoon.length};--city:${city.length}" role="img" aria-label="${h(l.range(shortLabel(eras[0]), shortLabel(eras.at(-1))))}">${dots(item, lagoon)}<i class="dots__gap"></i>${dots(item, city)}</span><span class="areas__n">${h(l.datesCount(eras.length))}</span></a></li>`).join('')}</ul>
    <p class="area-key">${h(l.areaKey(index.editions.length))} ${h(t.accepted(accepted, index.areaEditions.length))}.</p></section>`

  const statuses = ['source', 'archive', 'contested', 'rights']
  const count = status => index.gaps.filter(gap => gap.status === status).length
  const card = gap => {
    const href = routeHref({ tab: 'questions', q: gap.id })
    return `<article class="qcard"><div class="qcard__head">${tag(t.priority(gap.work.priority))}${gapStatus(gap.status)}${gap.areaEditions.slice(0, 2).map(key => `<a class="tag tag--date" href="${h(routeHref({ ae: key }))}">${h(aeLabel(key))}</a>`).join('')}${gap.areaEditions.length > 2 ? tag('+' + (gap.areaEditions.length - 2)) : ''}</div>
      <p class="qcard__text">${h(local(gap.text))}</p><p class="qcard__settle"><b>${h(t.settle)}:</b> ${h(local(gap.settle))}</p>
      <p class="qcard__foot">${gap.holder ? `<span>${h(t.holder)}: ${h(gap.holder)}</span>` : ''}<span>${h(t.checked)} · <time>${h(gap.work.checked)}</time></span>${more(href, l.readQuestion)}</p></article>`
  }
  const questions = `<section class="band" id="questions"><div class="landing__wrap"><div class="block-head"><h2>${h(t.tabs.questions)}<span class="block-head__n">${num(index.gaps.length)}</span></h2>${more(routeHref({ tab: 'questions' }), t.allQuestions)}<p>${h(l.questionsNote)}</p></div>
    <div class="qbar" role="img" aria-label="${h(statuses.map(status => count(status) + ' · ' + t.gapStatus[status]).join(', '))}">${statuses.map(status => `<i class="q--${status}" style="flex:${count(status)}"></i>`).join('')}</div>
    <div class="qtypes">${statuses.map(status => `<a class="qtype" href="${h(routeHref({ tab: 'questions', status }))}"><span class="qtype__top"><span class="qtype__dot q--${status}"></span><b>${h(t.gapStatus[status])}</b><span class="qtype__num">${num(count(status))}</span></span><p>${h(l.questionTypes[status])}</p></a>`).join('')}</div>
    <div class="qfeat">${index.gaps.filter(gap => gap.work?.priority).sort((a, b) => a.work.priority - b.work.priority).slice(0, 2).map(card).join('')}</div></div></section>`

  return `<main class="landing">${masthead()}<div class="landing__wrap">${explorer}${highlights}<div class="block duo">${places}${areas}</div></div>${questions}</main>`
}

function filePage(kind, path) {
  const list = kind === 'note' ? index.notes : index.datasets
  const entry = list.find(item => item.path === path)
  if (!entry) return missing()
  document.title = local(entry.title) + ' · ' + t.research + ' · ' + t.brand
  const sources = entry.sources.map(i => ({ source: index.sources[i], i }))
  const covers = fileCovers(index, entry)
  const gaps = index.gaps.filter(gap => (gap.notes ?? []).includes(entry.path))
  const places = (entry.places ?? []).map(id => index.places.find(place => place.id === id)).filter(Boolean)
  const sourceLinks = items => items.map(({ source }) => `<li><a href="${h(routeHref({ source: source.url }))}">${h(source.title)}</a>${rights(source.rights)}</li>`).join('')
  const headings = entry.headings?.filter(item => item.depth === 2) ?? []
  const article = entry.public === false ? `<p class="notice">${h(t.withheld)}</p>`
    : entry.rendered ? `<div class="prose" lang="en" data-note="${h(entry.path)}"><p class="muted">${h(t.loadingNote)}</p></div>`
      : ''
  return `<main class="page">${recordCrumbs('notes', kind + '-' + (entry.at ?? list.indexOf(entry)))}
    <p class="eyebrow">${h(kind === 'note' ? t.note : t.dataset)}</p><h1 class="title">${h(local(entry.title))}</h1>
    <p class="lede">${h(local(entry.summary))}</p>
    <div class="result__tags">${editionLinks(entry.editions, 'notes')}${entry.areas.map(id => tag(area(id), 'district')).join('')}${licence(entry.licence)}</div>
    <p class="file-meta"><code>${h(entry.path)}</code> · ${h(t.citedCount(entry.sources.length, true))}</p>
    ${entry.licence === 'permission' ? `<p class="notice">${h(t.permission)}</p>` : ''}
    <div class="panel__actions">${entry.public !== false ? `<a class="btn link-out" href="${h(github(entry.path))}">${h(entry.rendered ? t.github : t.openFile)}</a>` : ''}${copyButton(t.copyLink, location.href)}${copyButton(t.copyCitation, citation(local(entry.title)))}
      ${sources.length ? `<a class="btn" href="#cited">${h(t.sourcesInFile)} (${sources.length})</a>` : ''}</div>
    <div class="reader">
      ${headings.length ? `<nav class="rail rail--toc" aria-label="${h(t.contents)}"><details open><summary class="h4">${h(t.contents)}</summary><ul class="toc">${headings.map(item => `<li><a href="#${h(item.id)}">${h(item.text)}</a></li>`).join('')}</ul></details></nav>` : ''}
      ${article ? `<article class="reader__body">${t.noteLanguage && entry.rendered ? `<p class="notice notice--language" lang="it">${h(t.noteLanguage)}</p>` : ''}${article}</article>` : ''}
      <aside class="rail" id="cited">
        ${sources.length ? `<section class="panel"><div class="panel__section"><h2 class="h4">${h(t.sourcesInFile)} (${sources.length})</h2><ul class="links">${sourceLinks(sources.slice(0, 12))}</ul>
          ${sources.length > 12 ? `<details><summary>${h(t.showAll(sources.length))}</summary><ul class="links">${sourceLinks(sources.slice(12))}</ul></details>` : ''}</div></section>` : ''}
        ${covers.length ? `<section class="panel"><div class="panel__section"><h2 class="h4">${h(t.covers)}</h2><ul class="links">${covers.map(key => `<li><a href="${h(routeHref({ ae: key }))}">${h(aeLabel(key))}</a>${review(key)}</li>`).join('')}</ul></div></section>` : ''}
        ${places.length ? `<section class="panel"><div class="panel__section"><h2 class="h4">${h(t.placesLabel)}</h2><ul class="links">${places.map(place => `<li><a href="${h(routeHref({ place: place.id }))}">${h(place.name)}</a><small>${h(place.district)}</small></li>`).join('')}</ul></div></section>` : ''}
        ${gaps.length ? `<section class="panel"><div class="panel__section"><h2 class="h4">${h(t.questionsHere)} (${gaps.length})</h2>${gaps.slice(0, 6).map(gap => `<p class="mini-gap gap--${h(gap.status)}">${gapStatus(gap.status)} ${h(local(gap.text))}</p>`).join('')}
          ${gaps.length > 6 ? `<a href="${h(routeHref({ tab: 'questions', q: '' }))}">${h(t.allQuestions)}</a>` : ''}</div></section>` : ''}
      </aside></div></main>`
}

const gradeRow = grades => `<span class="grades">${[...grades].map((grade, i) =>
  `<span class="grade grade--${h(grade.toLowerCase())}" title="${h(t.attributes[i] + ' · ' + grade)}">${h(grade)}</span>`).join('')}</span>`
const editionThumb = id => {
  const era = index.editions.find(item => item.id === id)
  return era?.thumbnail ? `<img src="${h(root + era.thumbnail)}" alt="" loading="lazy">` : id === 'today' ? illustration('th-today', root) : dateArt[era?.year < 1000 ? 'lagoon' : era?.year < 1500 ? 'medieval' : 'print']
}
/** Put overlapping labels on separate rows, including the ones aligned to the right edge. */
const labelRows = (positions, gap) => {
  const rows = []
  return positions.map(position => {
    let row = rows.findIndex(list => list.every(other => Math.abs(other - position) >= gap))
    if (row < 0) row = rows.push([]) - 1
    rows[row].push(position)
    return row
  })
}
const shortLabel = id => id.startsWith('c') ? 'c. ' + id.slice(1) : edition(id).split(' · ')[0]
const section = (id, title, note, body) => `<section class="section place-section" id="${id}"><p class="eyebrow">${h(t.nav[id])}</p><h2 class="section-title">${h(title)}</h2>${note ? `<p class="section-note">${h(note)}</p>` : ''}${body}</section>`

/** Frame the relevant years with the map editions on either side, using the map's own spacing. */
function axis(dates) {
  const start = Math.min(...dates), end = Math.max(...dates)
  const first = index.editions.findLastIndex(era => era.year < start)
  const last = index.editions.findIndex(era => era.year > end)
  const eras = index.editions.slice(Math.max(0, Math.min(first, index.editions.length - 2)), last < 0 ? undefined : Math.max(2, last + 1))
  // An event older than the first edition, such as a first-century villa, starts the axis at its own year.
  const lead = start < eras[0].year ? [start] : []
  const years = [...lead, ...eras.map(era => era.year)]
  const spread = timelinePositions(years)
  const positions = spread.slice(lead.length)
  const bands = eraBands(eras)
  const edge = k => k === 0 ? 0 : k === bands.length ? 1 : (positions[bands[k - 1].last] + positions[bands[k].first]) / 2
  return { eras, positions, bands, edge, at: year => yearPosition(year, years, spread) }
}

function placeStory(place, sourceLink) {
  if (!place.observations.length) return ''
  const modelled = new Set(place.forms.filter(form => form.state !== 'absent').map(form => form.edition))
  const { eras, positions, bands, edge, at } = axis([...place.observations.map(item => item.year),
    ...index.editions.filter(era => modelled.has(era.id)).map(era => era.year)])
  const date = item => local(item.dateLabel) || item.year
  const spots = place.observations.map(item => at(item.year))
  // A long history would stack its titled flags many rows deep, so its flags show the year alone; the cards below carry the
  // full dates and titles.
  let rows = labelRows(spots.map(x => x > .8 ? x - .2 : x), .2)
  const compact = Math.max(...rows) > 2
  if (compact) rows = labelRows(spots.map(x => x > .8 ? x - .075 : x), .075)
  return section('story', t.storyTitle, t.storyNote, `<div class="axis-wrap"><div class="axis">
    <div class="axis__flags${compact ? ' axis__flags--compact' : ''}" style="--rows:${Math.max(...rows) + 1}">${place.observations.map((item, k) => `<a class="flag${spots[k] > .8 ? ' flag--end' : ''}" style="--at:${spots[k].toFixed(4)};--row:${rows[k]}" href="#event-${k}"${compact ? ` title="${h(date(item))} · ${h(local(item.title))}"` : ''}><b>${h(compact ? item.year : date(item))}</b>${compact ? '' : `<span>${h(local(item.title))}</span>`}</a>`).join('')}</div>
    <div class="axis__ticks">${eras.map((era, i) => `<span class="tick${modelled.has(era.id) ? ' tick--on' : ''}" style="--at:${positions[i].toFixed(4)}">${h(shortLabel(era.id))}</span>`).join('')}</div>
    <div class="axis__bands">${bands.map((band, k) => `<span style="--from:${edge(k).toFixed(4)};--to:${edge(k + 1).toFixed(4)}">${h(t.bands[band.id])}</span>`).join('')}</div>
  </div></div>
  <ol class="events">${place.observations.map((item, k) => `<li class="event" id="event-${k}"><span class="event__date">${h(date(item))}</span><h3>${h(local(item.title))}</h3><p>${h(local(item.text))}</p>
    <p class="event__sources">${sourceLink(item.url, local(item.source))}${item.citations.map(cite => sourceLink(cite.url, local(cite.title))).join('')}</p></li>`).join('')}</ol>`)
}

function placeForms(place, id) {
  if (!place.forms.length) return ''
  const mapAt = era => mapPath + '?view=3d&era=' + encodeURIComponent(era) + '&place=' + encodeURIComponent(id)
  return section('forms', t.formsTitle, t.gradesNote, `<div class="filmstrip">${place.forms.map(form => `<a class="frame${form.state === 'absent' ? ' frame--absent' : ''}" href="${h(mapAt(form.edition))}">
      <span class="frame__image">${editionThumb(form.edition)}</span><b>${h(edition(form.edition))}</b><span class="frame__form">${h(form.state === 'absent' ? t.absent : local(form.form))}</span>${gradeRow(form.grades)}</a>`).join('')}</div>
    <div class="table-wrap"><table class="forms"><thead><tr><th scope="col">${h(t.date)}</th><th scope="col">${h(t.form)}</th>${t.attributes.map(name => `<th scope="col">${h(name)}</th>`).join('')}<th></th></tr></thead>
      <tbody>${place.forms.map(form => `<tr><th scope="row">${h(edition(form.edition))}</th><td>${h(form.state === 'absent' ? t.absent : local(form.form))}</td>${[...form.grades].map(grade => `<td><span class="grade grade--${h(grade.toLowerCase())}">${h(grade)}</span></td>`).join('')}
        <td><a href="${h(mapAt(form.edition))}">${h(t.onMapShort)}</a></td></tr>`).join('')}</tbody></table></div>`)
}

/** Each source as a dot in the year it was made, with a line down to every map date it is evidence for. */
function placeSourceGraph(items) {
  if (!items.length) return ''
  const width = 1000, base = 196, x = fraction => 28 + fraction * (width - 56)
  const dated = items.filter(item => item.year)
  const used = new Set(dated.flatMap(item => item.editions))
  const { eras, positions, at } = axis([...dated.map(item => item.year), ...index.editions.filter(era => used.has(era.id)).map(era => era.year)])
  const positionsX = dated.map(item => x(at(item.year)))
  const rows = labelRows(positionsX, 13)
  const dots = dated.map((item, k) => ({ ...item, px: positionsX[k], py: base - 40 - rows[k] * 13 }))
  const undated = items.filter(item => !item.year)
  const editionX = new Map(eras.map((era, i) => [era.id, x(positions[i])]))
  const named = new Set([...dots].sort((a, b) => b.editions.length - a.editions.length || b.source.citedBy.length - a.source.citedBy.length).slice(0, 4).map(dot => dot.i))
  const name = source => { const text = source.creator || source.title; return text.length > 30 ? text.slice(0, 29) + '…' : text }
  const labels = dots.filter(dot => named.has(dot.i)).map(dot => ({ ...dot, tx: Math.min(width - 130, Math.max(130, dot.px)) }))
  const levels = labelRows(labels.map(dot => dot.tx), 260)
  const types = Object.entries(items.reduce((counts, { source }) => ({ ...counts, [source.type]: (counts[source.type] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const svg = `<svg class="graph" viewBox="0 0 ${width} 236" role="group" aria-label="${h(t.graphLabel)}">
    ${dots.flatMap(dot => dot.editions.map(id => `<line class="graph__link" x1="${dot.px.toFixed(1)}" y1="${dot.py}" x2="${editionX.get(id)?.toFixed(1)}" y2="${base}"/>`)).join('')}
    <line class="graph__axis" x1="28" y1="${base}" x2="${width - 28}" y2="${base}"/>
    ${eras.map((era, i) => `<line class="graph__tick" x1="${x(positions[i]).toFixed(1)}" y1="${base}" x2="${x(positions[i]).toFixed(1)}" y2="${base + 6}"/><text class="graph__year" x="${x(positions[i]).toFixed(1)}" y="${base + 22 + (i % 2) * 13}">${h(shortLabel(era.id))}</text>`).join('')}
    ${dots.map(dot => `<a href="${h(routeHref({ source: dot.source.url }))}" aria-label="${h(dot.source.title)}"><circle class="graph__dot${dot.editions.length ? '' : ' graph__dot--story'}" cx="${dot.px.toFixed(1)}" cy="${dot.py}" r="5"/><title>${h(dot.source.title)} · ${h(dot.source.date)}</title></a>`).join('')}
    ${labels.map((dot, k) => `<line class="graph__leader" x1="${dot.tx.toFixed(1)}" y1="${22 + levels[k] * 17}" x2="${dot.px.toFixed(1)}" y2="${dot.py - 7}"/>
      <a href="${h(routeHref({ source: dot.source.url }))}"><text class="graph__label" x="${dot.tx.toFixed(1)}" y="${18 + levels[k] * 17}">${h(name(dot.source))} · ${dot.year}</text></a>`).join('')}
  </svg>`
  const list = (title, records) => records.length ? `<h3 class="h4">${h(title)}</h3><ul class="source-list">${records.map(({ source }) =>
    `<li><a class="highlight" href="${h(routeHref({ source: source.url }))}"><span><b>${h(source.title)}</b><small>${h([source.date, t.typeOne[source.type], source.holder].filter(Boolean).join(' · '))}</small></span>${arrow}</a></li>`).join('')}</ul>` : ''
  return section('sources', t.sourcesTitle, t.sourcesNote(dated.length, items.length), `<div class="type-counts">${types.map(([type, n]) => `<span class="pill">${h(t.types[type] ?? type)} <b>${n}</b></span>`).join('')}</div>
    ${dots.length ? `<div class="graph-wrap">${svg}</div>` : ''}
    ${list(t.datedSources, dated)}${list(t.undated(undated.length), undated)}`)
}

function placeFiles(notes, datasets) {
  const files = [...notes.map(entry => ['note', entry]), ...datasets.map(entry => ['dataset', entry])]
  if (!files.length) return ''
  return section('notes', t.notesTitle, '', `<ul class="file-list">${files.map(([kind, entry]) => `<li><a href="${h(fileHref(kind, entry.path))}"><span class="tag">${h(kind === 'note' ? t.note : t.dataset)}</span><b>${h(local(entry.title))}</b><small class="mono">${h(entry.path)}</small></a></li>`).join('')}</ul>`)
}

function submitForm(place) {
  const kinds = Object.entries(t.kinds).map(([kind, [label, note]], i) => `<label class="choice"><input type="radio" name="kind" value="${kind}"${i ? '' : ' checked'}><span><b>${h(label)}</b><small>${h(note)}</small></span></label>`).join('')
  const check = (name, value, label) => `<label class="check"><input type="checkbox" name="${name}" value="${h(value)}"><span>${h(label)}</span></label>`
  return section('submit', t.submitTitle, t.submitIntro, `<form class="submit" data-submit="${h(place.id)}">
    <fieldset><legend>${h(t.submitKind)}</legend><div class="choices">${kinds}</div></fieldset>
    <fieldset><legend>${h(t.submitDates)}</legend><div class="checks">${(place.forms.length ? place.forms.map(form => form.edition) : index.editions.map(era => era.id)).map(id => check('edition', edition(id), edition(id))).join('')}</div></fieldset>
    <fieldset><legend>${h(t.submitAttributes)}</legend><div class="checks">${t.attributes.map(name => check('attribute', name, name)).join('')}</div></fieldset>
    <div class="fields"><label>${h(t.submitTitleField)}<input name="title" autocomplete="off"></label><label>${h(t.submitYear)}<input name="year" inputmode="numeric" autocomplete="off"></label></div>
    <label>${h(t.submitReference)}<input name="reference" autocomplete="off"></label>
    <label>${h(t.submitShows)}<textarea name="shows" rows="4" required></textarea></label>
    <label>${h(t.submitRights)}<input name="rights" autocomplete="off"></label>
    <div class="panel__actions"><button class="btn btn--primary" type="submit" value="github">${h(t.submitGithub)}</button><button class="btn" type="submit" value="email">${h(t.submitEmail)}</button></div>
    <p class="muted">${h(t.submitNote)}</p></form>`)
}

function viewToggle(id, current) {
  return `<nav class="view-toggle" aria-label="${h(t.view)}">${[['visual', routeHref({ place: id })], ['trail', routeHref({ place: id, view: 'trail' })]].map(([name, href]) =>
    `<a href="${h(href)}"${name === current ? ' aria-current="page"' : ''}>${h(t[name])}</a>`).join('')}</nav>`
}

function placeHero(place, sources, gaps, mapHref) {
  const modelled = place.forms.filter(form => form.state !== 'absent')
  const latest = modelled.at(-1)
  const sourceLink = (url, text) => sourceIndex(url) >= 0 ? `<a href="${h(routeHref({ source: url }))}">${h(text)}</a>` : `<a class="link-out" href="${h(url)}">${h(text)}</a>`
  const stat = (n, label) => `<div class="stat"><b>${n.toLocaleString(locale === 'it' ? 'it-IT' : 'en-GB')}</b><span>${h(label)}</span></div>`
  return `<section class="place-hero"><div class="place-hero__text">
      <p class="eyebrow">${h([t.place, place.district].filter(Boolean).join(' · '))}</p><h1 class="title">${h(place.name)}</h1>
      ${place.aliases.length ? `<p class="lede">${h(place.aliases.join(' · '))}</p>` : ''}
      ${place.coordinate ? `<p class="file-meta">${h(place.coordinate[0].toFixed(5))}° E, ${h(place.coordinate[1].toFixed(5))}° N${place.coordinateSource ? ' · ' + sourceLink(place.coordinateSource, t.coordinateSource) : ''}</p>` : ''}
      <div class="stat-row">${stat(place.observations.length, t.placeStats.observations)}${modelled.length ? stat(modelled.length, t.placeStats.modelled) : ''}${stat(sources.length, t.placeStats.sources)}${stat(gaps.length, t.placeStats.questions)}</div>
      <div class="panel__actions"><a class="btn btn--primary" href="${h(mapHref)}">${h(t.onMap)}</a>${copyButton(t.copyLink, location.href)}</div>
    </div>${latest ? `<aside class="glance"><span class="glance__strip">${modelled.map(form => `<span title="${h(edition(form.edition))}">${editionThumb(form.edition)}<small>${h(shortLabel(form.edition))}</small></span>`).join('')}</span><div class="glance__body"><p class="h4">${h(t.glance)} · ${h(edition(latest.edition))}</p>
      <h2>${h(local(latest.form))}</h2>${gradeRow(latest.grades)}<p class="muted">${h(t.modelledAt(modelled.length))}</p></div></aside>` : ''}</section>`
}

/** The secondary view of a place: one attribute at one date, followed from the map record to its sources and the research. */
function trailPage(id, route) {
  const place = index.places.find(item => item.id === id)
  if (!place) return missing()
  document.title = place.name + ' · ' + t.trail + ' · ' + t.brand
  const forms = place.forms.filter(form => form.state !== 'absent')
  const findingsAt = era => evidenceAttributes.reduce((n, name) => n + placeTrail(index, id, era, name).records.filter(record => record.finding).length, 0)
  const era = forms.some(form => form.edition === route.era) ? route.era
    : forms.reduce((best, form) => findingsAt(form.edition) > findingsAt(best) ? form.edition : best, forms[0]?.edition ?? '')
  const form = forms.find(item => item.edition === era)
  const counts = Object.fromEntries(evidenceAttributes.map(name => [name, placeTrail(index, id, era, name).records.filter(record => record.finding).length]))
  const attr = route.attr || evidenceAttributes.find(name => counts[name]) || evidenceAttributes[0]
  const grade = name => form?.grades[evidenceAttributes.indexOf(name)] ?? ''
  const href = values => routeHref({ place: id, view: 'trail', era, attr, ...values })
  const trail = placeTrail(index, id, era, attr)
  const found = trail.records.filter(record => record.finding), cited = trail.records.filter(record => !record.finding)
  const picked = new Set(found[0]?.sources ?? [])
  const unique = list => [...new Set(list.flatMap(record => record.sources))]
  const sources = unique(found), others = unique(cited).filter(source => !sources.includes(source))
  const node = (on, body, href = '') => href ? `<a class="node${on ? ' node--picked' : ''}" href="${h(href)}">${body}</a>` : `<div class="node${on ? ' node--picked' : ''}">${body}</div>`
  const column = (n, name, body) => `<div class="trail__column"><h3 class="trail__head"><span>${n}</span>${h(t.columns[name])}</h3>${body}</div>`
  const g = grade(attr)
  const header = `<section class="place-hero place-hero--compact"><div class="place-hero__text"><p class="eyebrow">${h([t.place, place.district].filter(Boolean).join(' · '))}</p><h1 class="title">${h(place.name)}</h1>
    ${place.aliases.length ? `<p class="lede">${h(place.aliases.join(' · '))}</p>` : ''}</div></section>
    <div class="place-bar">${viewToggle(id, 'trail')}</div>`
  if (!forms.length) return `<main class="page place">${crumbs([[t.research, '?'], [t.tabs.places, routeHref({ tab: 'places' })], [place.name, routeHref({ place: id })], [t.trail]])}${header}<p class="section-note">${h(t.noRecords)}</p></main>`
  return `<main class="page place">${crumbs([[t.research, '?'], [t.tabs.places, routeHref({ tab: 'places' })], [place.name, routeHref({ place: id })], [t.trail]])}
    ${header}
    <section class="section place-section"><h2 class="section-title">${h(t.trailTitle)}</h2><p class="section-note">${h(t.trailIntro)}</p>
      <h3 class="trail__step"><span>1</span>${h(t.pickDate)}</h3>
      <div class="filmstrip filmstrip--dates">${forms.map(item => `<a class="frame" href="${h(href({ era: item.edition, attr: '' }))}"${item.edition === era ? ' aria-current="true"' : ''}>
        <span class="frame__image">${editionThumb(item.edition)}</span><b>${h(edition(item.edition))}</b>${gradeRow(item.grades)}</a>`).join('')}</div>
      <h3 class="trail__step"><span>2</span>${h(t.pickAttribute)} · ${h(edition(era))}</h3>
      <div class="trail-attrs">${evidenceAttributes.map((name, i) => `<a class="trail-attr" href="${h(href({ attr: name }))}"${name === attr ? ' aria-current="true"' : ''}>
        <span class="grade grade--${h(grade(name).toLowerCase())}">${h(grade(name))}</span><b>${h(t.attributes[i])}</b><small>${h(t.gradeNames[grade(name)] ?? '')} · ${h(t.findings(counts[name]))}</small></a>`).join('')}</div>
      <p class="muted trail-legend">${h(t.gradesNote)}</p>
    </section>
    <section class="trail" aria-label="${h(t.trailTitle)}">
      ${column(1, 'feature', node(true, `<small>${h(edition(era))}</small><b>${h(place.name)}</b><span>${h(local(form.form))}</span><small>${h(place.district)}</small>`))}
      ${column(2, 'grade', node(true, `<span class="grade grade--${h(g.toLowerCase())}">${h(g)}</span><b>${h(t.attributes[evidenceAttributes.indexOf(attr)])}</b><span>${h(t.gradeNames[g] ?? '')}</span>`))}
      ${column(3, 'records', (found.map((record, k) => node(!k, `<small>${h(local(record.use.title))} · ${h(record.finding.grade)} · ${h(t.placeStats.sources)} ${record.sources.length}</small><p>${h(local(record.finding.note))}</p><small class="mono">${h(record.use.feature)}</small>`)).join('') || `<p class="muted">${h(t.noFinding)}</p>`)
        + (others.length ? `<p class="trail__aside">${h(t.alsoCited)} (${others.length})</p>` : ''))}
      ${column(4, 'sources', (sourceNode => (sources.map(sourceNode).join('') || (others.length ? '' : `<p class="muted">${h(t.noRecords)}</p>`))
        + (others.length ? `<details class="trail__more"><summary>${h(t.alsoCited)} (${others.length})</summary>${others.map(sourceNode).join('')}</details>` : ''))(source => node(picked.has(source), `<small>${h([t.typeOne[source.type], source.date].filter(Boolean).join(' · '))}</small><b>${h(source.title)}</b>${rights(source.rights)}`, routeHref({ source: source.url }))))}
      ${column(5, 'files', (fileNode => trail.files.slice(0, 8).map(fileNode).join('')
        + (trail.files.length > 8 ? `<details class="trail__more"><summary>${h(t.showAll(trail.files.length))}</summary>${trail.files.slice(8).map(fileNode).join('')}</details>` : '') || `<p class="muted">${h(t.noFiles)}</p>`)(
        ({ kind, entry, picked: on }) => node(on, `<small>${h(kind === 'note' ? t.note : t.dataset)}</small><b>${h(local(entry.title))}</b>`, fileHref(kind, entry.path))))}
      ${column(6, 'questions', trail.gaps.map(gap => node(false, `${gapStatus(gap.status)}<p>${h(local(gap.text))}</p>`, routeHref({ place: id }) + '#questions')).join('') || `<p class="muted">${h(t.noQuestions)}</p>`)}
    </section></main>`
}

function placePage(id) {
  const place = index.places.find(item => item.id === id)
  if (!place) return missing()
  document.title = t.placeTitle(place.name, place.aliases[0]) + ' · ' + t.brand
  const notes = index.notes.filter(entry => entry.places?.includes(id))
  const datasets = index.datasets.filter(entry => entry.places?.includes(id))
  const gaps = index.gaps.filter(gap => gap.places?.includes(id))
  const sources = placeSources(index, id)
  const sourceLink = (url, text) => sourceIndex(url) >= 0 ? `<a href="${h(routeHref({ source: url }))}">${h(text)}</a>` : `<a class="link-out" href="${h(url)}">${h(text)}</a>`
  const mapHref = mapPath + '?' + new URLSearchParams({ ...(place.era ? { era: place.era } : {}), place: id }).toString()
  const nav = [['story', place.observations.length], ['forms', place.forms.length], ['sources', sources.length], ['notes', notes.length + datasets.length], ['questions', gaps.length], ['submit', -1]].filter(([, n]) => n)
  return `<main class="page place">${crumbs([[t.research, '?'], [t.tabs.places, routeHref({ tab: 'places' })], [place.name]])}
    ${placeHero(place, sources, gaps, mapHref)}
    <div class="place-bar">${viewToggle(id, 'visual')}<nav class="section-nav" aria-label="${h(t.sections)}">${nav.map(([name, n]) => `<a href="#${name}">${h(t.nav[name])}${n > 0 ? `<span class="tab__count">${n}</span>` : ''}</a>`).join('')}</nav></div>
    ${placeStory(place, sourceLink)}${placeForms(place, id)}${placeSourceGraph(sources)}${placeFiles(notes, datasets)}
    ${gaps.length ? section('questions', t.questionsTitle, '', `<div class="gaps">${gaps.map(gapCard).join('')}</div>`) : ''}
    ${submitForm(place)}</main>`
}

function areaPage(key) {
  const item = index.areaEditions.find(entry => entry.key === key)
  if (!item) return missing()
  const [areaId, era] = key.split('/')
  document.title = aeLabel(key) + ' · ' + t.research + ' · ' + t.brand
  const { local: files, citywide } = coveringFiles(index, key)
  const gaps = index.gaps.filter(gap => gap.areaEditions.includes(key))
  const scoped = filterSources(index, { district: areaId, era })
  // The sidebar samples three sources per holder. Prefer district bibliographies
  // and mapped local features. Shared files remain available in the full list.
  const districtIds = files.filter(({ entry }) => entry.areas.length === 1).flatMap(({ entry }) => entry.sources)
  const featureIds = scoped.filter(({ source }) => source.uses?.some(use => use.area === areaId && use.editions.includes(era))).map(({ i }) => i)
  const byId = new Map(scoped.map(item => [item.i, item]))
  const localSources = [...new Set([...districtIds, ...featureIds])].map(i => byId.get(i)).filter(Boolean)
  const sidebarSources = localSources.length ? localSources : scoped
  const groups = byHolder(sidebarSources)
  const siblings = index.areaEditions.filter(entry => entry.key.startsWith(areaId + '/')).map(entry => entry.key)
    .sort((a, b) => index.editions.findIndex(e => e.id === a.split('/')[1]) - index.editions.findIndex(e => e.id === b.split('/')[1]))
  const neighbours = index.areaEditions.filter(entry => entry.key.endsWith('/' + era) && entry.key !== key).map(entry => entry.key)
  const stageRows = Object.entries(item.stages).map(([stage, record]) => `<tr><th scope="row">${h(t.stages[stage] ?? stage)}</th><td><span class="status status--${record.status === 'passed' ? 'passed' : 'corrections'}">${h(record.status === 'passed' ? t.review.passed : t.review.corrections)}</span></td>
    <td>${h(record.date ?? '')}</td><td>${h(local(record.note) || '')}
      ${record.record ? `<a href="${h(root + record.record)}">${h(t.reviewRecord)}</a>` : ''}</td></tr>`).join('')
  const mapQuery = areaMapQuery(index, key, early.includes(era))
  // An area with no camera yet, such as a pending island area, has nowhere to open on the map.
  const mapLink = /(?:^|&)(?:cam|area)=/.test(mapQuery) ? `<a class="btn btn--primary" href="${h(mapPath + '?' + mapQuery)}">${h(t.onMap)}</a>` : ''
  return `<main class="page">${crumbs([[t.research, '?'], [t.tabs.areas, routeHref({ tab: 'areas' })], [aeLabel(key)]])}
    <p class="eyebrow">${h(t.areaEdition)}</p><h1 class="title">${h(aeLabel(key))} ${review(key)}</h1>
    <div class="panel__actions">${mapLink}${copyButton(t.copyLink, location.href)}</div>
    <div class="switcher"><span class="dates__label">${h(t.otherDates)}</span><div class="dates__row">${siblings.map(other => `<a class="date-chip status-dot--${statusFor(other)}" href="${h(routeHref({ ae: other }))}" aria-pressed="${other === key}">${h(edition(other.split('/')[1]))}</a>`).join('')}</div></div>
    <div class="switcher"><span class="dates__label">${h(t.otherAreas)}</span><div class="dates__row">${neighbours.map(other => `<a class="pill" href="${h(routeHref({ ae: other }))}">${h(area(other.split('/')[0]))}</a>`).join('')}</div></div>
    <div class="stat-row"><div class="stat"><b>${files.length}</b><span>${h(t.stats.files)}</span></div><div class="stat"><b>${scoped.length}</b><span>${h(t.stats.sources)}</span></div><div class="stat"><b>${gaps.length}</b><span>${h(t.stats.questions)}</span></div></div>
    <div class="two-col"><div>
      <section class="section"><h2>${h(t.reviewLabel)}</h2><div class="table-wrap"><table class="stages"><tbody>${stageRows}</tbody></table></div></section>
      <section class="section"><h2>${h(t.questionsHere)} (${gaps.length})</h2>${gaps.length ? `<div class="gaps">${gaps.map(gapCard).join('')}</div>` : `<p class="muted">${h(t.noQuestions)}</p>`}</section>
      <section class="section"><h2>${h(t.aboutArea)} (${files.length})</h2><div class="list">${files.map(item => fileRow(item)).join('') || `<p class="muted">${h(t.none)}</p>`}</div></section>
      ${citywide.length ? `<details class="section"><summary><h2>${h(t.citywide)} (${citywide.length})</h2></summary><div class="list">${citywide.map(item => fileRow(item)).join('')}</div></details>` : ''}
    </div><aside class="rail"><section class="panel"><div class="panel__section"><h2 class="h4">${h(localSources.length ? t.districtSources : t.sharedSources)} (${sidebarSources.length})</h2>
      ${groups.slice(0, 12).map(([holder, list]) => `<h3 class="holder">${h(holder)} <span class="tab__count">${list.length}</span></h3><ul class="links">${list.slice(0, 3).map(({ source }) => `<li><a href="${h(routeHref({ source: source.url }))}">${h(source.title)}</a>${rights(source.rights)}</li>`).join('')}</ul>`).join('')}
      <a href="${h(routeHref({ tab: 'sources', district: areaId, era }))}">${h(t.showAll(scoped.length))}</a>
    </div></section></aside></div></main>`
}

function missing() {
  return `<main class="page"><p>${h(t.notFound)}</p><p><a href="?">${h(t.back)}</a></p></main>`
}

async function loadNote() {
  const holder = mount.querySelector('[data-note]')
  if (!(holder instanceof HTMLElement)) return
  const path = holder.dataset.note ?? ''
  try {
    const response = await fetch(root + '/research/note/' + path.replace(/^research\/notes\//, '').replace(/\.md$/, '').replace(/\//g, '--') + '.json')
    if (!response.ok) throw new Error(String(response.status))
    holder.innerHTML = await response.json()
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
  } catch {
    holder.innerHTML = `<p class="notice">${h(t.noteFailed)}</p>`
  }
}

const metaDescription = document.querySelector('meta[name="description"]')
const frontDescription = metaDescription?.getAttribute('content') ?? ''

/** What a search result says about the entry on the page. The front page and the tabs keep the page's own text. */
function describe({ page, id }) {
  if (page === 'place') {
    const place = index.places.find(item => item.id === id), years = place.observations.map(item => item.year)
    if (years.length) return t.placeDescription(place.name, place.district, years.length, years[0], years.at(-1), place.aliases.join(', '))
  }
  if (page === 'ae') return t.areaDescription(aeLabel(id))
  if (page === 'source') return local(index.sources[sourceIndex(id)].note)
  const file = page === 'note' ? index.notes : page === 'dataset' ? index.datasets : []
  return local(file.find(entry => entry.path === id)?.summary)
}

/** Give each entry its own address and description in the head. An entry that does not exist stays out of search. */
function updateHead(route) {
  document.head.querySelectorAll('link[rel="canonical"], link[hreflang], meta[name="robots"]').forEach(node => node.remove())
  const query = canonicalQuery(index, location.search)
  // A place's own page (src/places/page.js) holds its history as plain HTML, so search engines list that one.
  document.head.insertAdjacentHTML('beforeend', query === null ? '<meta name="robots" content="noindex" />'
    : route.page === 'place' ? addressTags(`places/${route.id}/`, locale) : addressTags('research/', locale, query))
  metaDescription?.setAttribute('content', excerpt((query === null ? '' : describe(route)) || frontDescription))
}

const searchInput = () => /** @type {HTMLInputElement | null} */ (mount.querySelector('input[name="q"]'))

/** Replace the page and keep the reader's place in the search box. */
function show(html) {
  const caret = document.activeElement === searchInput() ? searchInput()?.selectionStart : undefined
  mount.innerHTML = html
  if (caret === undefined) return
  searchInput()?.focus()
  searchInput()?.setSelectionRange(caret, caret)
}

/** What stands in while the index a view needs loads. The front page's heading and picture need no data, so they show first. */
function showLoading(message) {
  const route = parseRoute(location.search)
  document.title = t.research + ' · ' + t.brand
  show(header(route) + (isLanding(location.search) ? `<main class="landing">${masthead()}<div class="landing__wrap">${message}</div></main>` : `<main class="page">${message}</main>`))
}

function render() {
  const route = parseRoute(location.search)
  copyTexts.clear()
  document.title = t.research + ' · ' + t.brand
  const page = route.page === 'note' ? filePage('note', route.id) : route.page === 'dataset' ? filePage('dataset', route.id)
    : route.page === 'place' ? (route.view === 'trail' ? trailPage(route.id, route) : placePage(route.id)) : route.page === 'ae' ? areaPage(route.id)
      : route.page === 'source' ? sourcePage(route) : browse(route)
  show(header(route) + page + footer())
  updateHead(route)
  const contents = mount.querySelector('.rail--toc details')
  if (contents instanceof HTMLDetailsElement && matchMedia('(max-width: 1080px)').matches) contents.open = false
  // A narrow screen scrolls the place's timeline to its first event rather than to 421.
  const axisWrap = mount.querySelector('.axis-wrap'), firstFlag = mount.querySelector('.flag')
  if (axisWrap instanceof HTMLElement && firstFlag instanceof HTMLElement) axisWrap.scrollLeft = Math.max(0, firstFlag.offsetLeft - 24)
  const graph = mount.querySelector('.graph-wrap')
  const dot = graph?.querySelector('circle')
  if (graph instanceof HTMLElement && dot) graph.scrollLeft = dot.getBoundingClientRect().left - graph.getBoundingClientRect().left - 50
  if (location.hash && !mount.querySelector('[data-note]')) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    target?.scrollIntoView()
    if (target?.classList.contains('result')) target.focus({ preventScroll: true })
  }
  return loadNote()
}

async function getJson(path) {
  const response = await fetch(`${root}/research/${path}.json`)
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

/** @type {any} */
let whole
/** @type {Promise<any> | undefined} */
let loading
/** The whole index. Its parts hold successive items of its lists (indexParts in scripts/research-page.mjs). A failed load can be tried again. */
const loadWhole = () => loading ??= Promise.all(Array.from({ length: Number(mount.dataset.parts) }, (_, n) => getJson('directory/' + n))).then(parts => {
  whole = {}
  for (const part of parts) for (const [key, value] of Object.entries(part)) whole[key] = Array.isArray(value) ? [...whole[key] ?? [], ...value] : value
  return whole
}).catch(error => { loading = undefined; throw error })

const entries = new Map()
const loadEntry = async file => {
  entries.set(file, await getJson('entries/' + file))
  return entries.get(file)
}

/** How long the whole index lets what the view shows first have the connection, in milliseconds. */
const patience = 4000
let opening = 0
/** Show the current address, at once if an index that holds it is here. False when another address was opened during the wait. */
async function open() {
  const turn = ++opening
  const file = entryFile(location.search, Number(mount.dataset.entries))
  let found = whole ?? entries.get(file)
  let typed
  if (!found) {
    showLoading(loadingText)
    // The whole index takes the place of a small file that fails or stalls. A small file that only stalls still counts if the index fails.
    found = await (file ? Promise.any([loadEntry(file).catch(loadWhole), new Promise(resolve => setTimeout(resolve, patience)).then(loadWhole)]) : loadWhole()).catch(() => null)
    if (turn !== opening) return false
    if (!found) { showLoading(`<p class="loading">${h(t.loadFailed)}</p>`); return true }
    typed = searchInput()?.value
  }
  index = found
  const note = render()
  if (!whole) Promise.all([picture, note]).then(loadWhole).catch(() => {})
  // Letters typed during the wait have yet to run as a search.
  const input = searchInput()
  if (input && typed !== undefined) input.value = typed
  return true
}

function navigate(href, { replace = false, scroll = true } = {}) {
  clearTimeout(typing)
  history[replace ? 'replaceState' : 'pushState'](null, '', href)
  const opened = open()
  if (scroll && !location.hash) window.scrollTo(0, 0)
  return opened
}

/** Give what the reader used its focus back once the new page shows, unless they went to the search box during the wait. */
const refocus = (element, options) => {
  if (element instanceof HTMLElement && document.activeElement !== searchInput()) element.focus(options)
}

let typing
mount.addEventListener('change', async event => {
  const select = event.target
  if (!(select instanceof HTMLSelectElement) || !select.dataset.filter) return
  const key = select.dataset.filter
  const bar = key === 'date' && mount.querySelector(select.value ? `.bar[data-era="${select.value}"]` : '.bar[aria-current]')
  const href = key !== 'date' ? routeHref({ ...filters(parseRoute(location.search)), [key]: select.value }) : bar instanceof HTMLAnchorElement ? bar.href : null
  if (href && !await navigate(href)) return
  refocus(mount.querySelector(`select[data-filter="${key}"]`))
})
mount.addEventListener('input', event => {
  const input = event.target
  if (!(input instanceof HTMLInputElement) || input.name !== 'q') return
  clearTimeout(typing)
  typing = setTimeout(() => navigate(routeHref({ ...filters(parseRoute(location.search)), q: input.value, exact: '' }), { replace: !isLanding(location.search) }), 180)
})
mount.addEventListener('submit', event => {
  event.preventDefault()
  const form = event.target
  if (!(form instanceof HTMLFormElement) || !form.dataset.submit) return
  const place = index.places.find(item => item.id === form.dataset.submit)
  const data = new FormData(form)
  const text = name => String(data.get(name) ?? '').trim()
  const values = {
    kind: text('kind'), place: { id: place.id, name: place.name }, view: location.href,
    editions: data.getAll('edition').map(String), attributes: data.getAll('attribute').map(String),
    title: text('title'), year: text('year'), reference: text('reference'), shows: text('shows'), rights: text('rights'),
  }
  if (event.submitter instanceof HTMLButtonElement && event.submitter.value === 'email') location.href = submissionMail(contact, values)
  else window.open(submissionHref(repository, values), '_blank', 'noopener')
})
mount.addEventListener('click', async event => {
  const target = /** @type {Element} */ (event.target)
  const button = target.closest('[data-copy]')
  if (button instanceof HTMLElement) {
    await navigator.clipboard?.writeText(copyTexts.get(button.dataset.copy ?? '') ?? '').catch(() => {})
    button.textContent = t.copied
    return
  }
  const link = target.closest('a')
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const href = link.getAttribute('href') ?? ''
  if (!href.startsWith('?')) return
  event.preventDefault()
  const more = link.classList.contains('more')
  if (!await navigate(href, { scroll: !more })) return
  if (more) {
    const start = (parseRoute(href).show - 1) * pageSize
    const first = mount.querySelectorAll('#results .result, #results .gap')[start]
    if (first instanceof HTMLElement) {
      if (first.matches('.gap')) first.tabIndex = -1
      refocus(first)
    }
  } else if (link.matches('.bar, .tab')) {
    refocus(mount.querySelector(link.matches('.bar') ? `.bar[data-era="${link.dataset.era}"]` : '.tab[aria-current]'), { preventScroll: true })
  }
})
window.addEventListener('popstate', () => { clearTimeout(typing); open() })
// Close the More menu when a click lands outside it or on one of its links.
document.addEventListener('click', event => {
  const menu = mount.querySelector('.more-menu[open]')
  const target = /** @type {Element} */ (event.target)
  if (menu instanceof HTMLDetailsElement && (!menu.contains(target) || target.closest('.more-menu a'))) menu.open = false
})

// The front page's picture has the connection before the whole index does.
let picture = Promise.resolve()
if (isLanding(location.search)) {
  const image = new Image()
  picture = new Promise(resolve => { image.onload = image.onerror = () => resolve() })
  image.src = root + '/prints/1500-v1/10/0_0.webp'
}
open()
