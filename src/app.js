import '@fontsource-variable/roboto'
import './style.css'
import { hasStoredSession } from './account-common.js'
import { mapEvents, onScreen, track } from './analytics.js'
import { contact, suggestEditMail, suggestEditURL } from './contribute.js'
import { copy } from './copy.js'
import { coveredMap } from './covered-map.js'
import { allPlaces, centuryLabel, editions, places, placeForEra, placesForEra, nearestObservation, normalized, withHistory } from './catalog.js'
import { escape as h, icon, illustration, placeIcon } from './markup.js'
import { alternativeReading, arrivalPlace, boatBridgeReading, c1050Readings, c1120Readings, c1160Readings, chooseHarbour, chooseTorcello, churchReadings, defaultChurchReading, defaultSurveySplit, earlyBounds, editionView, hiddenSettlement, inscriptionReading, lidoMainlandAreaEditions, lidoMainlandOverview, northernLagoonOverview, readState, restoreChoices, savedChoices, stateURL, torcelloHouseReading, waterLevels, zoomLimit } from './state.js'
import { hasPeople, showPeople } from './people-switch.js'
import { earlyWorkView } from './early-work-views.js'
import { reconstructionNotes } from './reconstruction-notes.js'
import { roofTerraceNotes } from './roof-terrace-notes.js'
import { attributeName, cadastreCredit, gradeLegend, reviewWords } from './review-common.js'
import { bovolo } from './bovolo.js'
import { giudecca1913Disposition, giudecca1913DispositionLabel, giudecca1913Target } from './giudecca-1913-audit.js'
import { zeccaCourt } from './zecca-c1886.js'
import { findEditionTrace, loadTraceRecord, traceFromHits, traceInEdition } from './district-tracings.js'
import { editionSlot, evidenceAttributes } from './evidence-editions.js'
import { districtCamera, isComparisonCamera, nearestPlace, reviewCamera } from './review-cameras.js'
import { sceneLocation } from './scene-location.js'
import { insideModel } from './lagoon-coverage.js'
import { earlyCoverageRows, reliefEditions, reliefExaggeration } from './early-editions.js'
import { pagePath, releasePath } from './release-path.js'
import { camerlenghiSource, camerlenghiView, hasCamerlenghiView } from './camerlenghi-1913.js'
import { arcadeReading } from './grand-canal-arcades.js'
import { grandCanalMouthView, hasGrandCanalMouthView } from './grand-canal-mouth.js'
import { rialtoComparisonView } from './rialto-comparison-views.js'
import { sanPoloMarket1997 } from './san-polo-market-1997.js'
import { researchHref, researchLink } from './research-links.js'
import { nearestStop, timelinePositions } from './timeline.js'
import { ordinaryBuildingLayers, uniformGrade } from './grade-uniformity.js'

performance.setResourceTimingBufferSize(5000)
const locale = document.documentElement.lang
const t = copy[locale]
const rt = reviewWords(locale)
const eras = editions(locale)
const $ = (id) => document.getElementById(id)
const nextControl = /** @type {HTMLButtonElement} */ ($('next'))
const prevControl = /** @type {HTMLButtonElement} */ ($('prev'))
const infoControl = /** @type {HTMLDialogElement} */ ($('info'))
const docsMenu = /** @type {HTMLDetailsElement} */ ($('docs-menu'))
const queryControl = /** @type {HTMLInputElement} */ ($('query'))
const scrubControl = /** @type {HTMLInputElement} */ ($('scrub'))
const dateControl = /** @type {HTMLSelectElement} */ ($('date'))
const findEra = () => eras.find((era) => era.id === state.era)
const findPlace = () => placeForEra(state.era, state.place, locale, state.compareFrom)
function activePlaces() {
  const list = placesForEra(state.era, locale)
  if (state.compareFrom && !list.some(p => p.id === state.place)) return [findPlace(), ...list]
  return list
}
const linkedState = readState(location.search, eras, allPlaces)
let state = restoreChoices(linkedState, history.state)
let earlyReader, earlyReaderLoad
function loadEarlyReader() {
  return earlyReaderLoad ??= import('./early-reader.js').then(
    module => (earlyReader = module),
    () => (earlyReader = null),
  )
}
// The forms and grades of the detailed places, built with the research directory, load when a place first opens.
let placeForms, placeFormsLoad
function loadPlaceForms() {
  placeFormsLoad ??= fetch(releasePath('/research/place-forms.json'))
    .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.json() })
    .then(data => (placeForms = data), () => (placeForms = {}))
    .then(() => renderStory())
  return placeFormsLoad
}
// Each place's dated history, one file a place built with the research directory, loads when the place first opens and
// redraws its card on arrival. A place without a history, or a failed request, gets an empty one.
/** @type {Map<string, any[] | undefined>} */
const placeHistories = new Map()
function loadPlaceHistory(id) {
  placeHistories.set(id, undefined)
  fetch(releasePath(`/research/place-histories/${id}.json`))
    .then(response => response.ok ? response.json() : [])
    .catch(() => [])
    .then(history => {
      placeHistories.set(id, Array.isArray(history) ? history : [])
      if (findPlace()?.id === id) renderStory()
    })
}
// The city inspector, its evidence cards and their dependencies load on first use.
let inspector, inspectorLoad
function loadInspector() {
  inspectorLoad ??= import('./review-reader.js').then(module => (inspector = module), error => {
    inspectorLoad = undefined
    throw error
  })
  return inspectorLoad
}
// A click made while the chunk loads is dropped if the view has changed since.
function withInspector(run) {
  if (inspector) return run(inspector)
  const token = revision
  loadInspector().then(module => token === revision && run(module), error => {
    console.error(error)
    $('notice').textContent = rt.inspectorUnavailable
  })
}
function earlyReaderFallback() {
  return `<p><a href="#reader" data-reader-fallback>${h(t.reader)}</a>
    <button class="notes" data-retry-reader>${h(t.retry)}</button></p>`
}
let map,
  print,
  mapIsCity = false,
  revision = 0,
  ignoreMove = false
const covered = coveredMap()
let geography, earlyRenderer, earlyReconstruction, reconstruction
let earlyReaderAction = 0
let traceAction = 0
let pendingTrace
let traceDialog = false
let measuring
let listOpen = false,
  expanded = false,
  scrubbing = false,
  detailOpen = true
let detailBeforeSplit
const small = matchMedia('(max-width: 760px)')
// The slider places each edition by its year (src/timeline.js), on a 0–1000 track.
const stops = timelinePositions(eras.map(era => era.year)).map(stop => Math.round(stop * 1000))
// On desktop the place list folds to its search box. Focus in the search opens it for the moment,
// and the Places toggle opens or closes it for later visits too.
const placesKey = 'vx-places-open'
let placesPinned = false,
  placesPeek = false
try {
  placesPinned = localStorage.getItem(placesKey) === '1'
} catch {
  // Without storage the list starts folded.
}
// A link that sets a reading, sea level, terrain reference or hidden conjectural houses other than the default opens Evidence and readings,
// on load and on Back or Forward. Early links always carry the sea level and reading, so their presence alone does not.
// Opening or closing it holds across editions.
const setsReading = ({ water, reading, inscription, arcades, crossing, houses, harbour, narthex, fosca, torcello, batario, cathedral, settlement, terrainReference }) =>
  water !== 'working' || reading !== defaultChurchReading || inscription !== inscriptionReading('') ||
  Boolean(arcades || crossing || houses || harbour || narthex || fosca || torcello || batario || cathedral || settlement || terrainReference)
let readingsOpen = setsReading(linkedState)
const heading = () => Math.round(((state.camera.bearing % 360) + 360) % 360)
function cameraReadout() {
  const comparison = hasGrandCanalMouthView(state.era, state.place)
    ? grandCanalMouthView : rialtoComparisonView(state.era, state.place)
  $('app').classList.toggle('appearance-comparison', state.view === '3d' && !state.inspection &&
    Boolean(comparison && isComparisonCamera(state.camera, comparison.camera)))
  const angles = Math.round(state.camera.pitch) + '° / ' + heading() + '°'
  const text = $('angles').firstChild
  // Replacing the text node on every move would restyle the whole page through body:has(#reader:target).
  if (text?.nodeType === 3) text.nodeValue = angles
  else $('angles').textContent = angles
  $('angles').setAttribute(
    'aria-label',
    t.tilt +
      ' ' +
      Math.round(state.camera.pitch) +
      '°, ' +
      t.heading +
      ' ' +
      heading() +
      '°',
  )
  const needle = document.querySelector('.compass').querySelector('i')
  needle.style.transform = 'rotate(' + -state.camera.bearing + 'deg)'
}
function url() {
  return stateURL(state, location.href)
}
function terrainLink() {
  return stateURL({ ...state, terrainReference: !state.terrainReference }, location.href).href
}
let recorded
function record(push) {
  for (const [event, properties] of mapEvents(recorded, state)) track(event, properties)
  recorded = { ...state }
  const link = url()
  const saved = savedChoices(state)
  if (link.href !== location.href)
    history[push ? 'pushState' : 'replaceState'](saved, '', link)
  else if (JSON.stringify(saved) !== JSON.stringify(history.state)) history.replaceState(saved, '', link)
  link.pathname = pagePath(locale === 'en' ? '/it/' : '/')
  $('lang').setAttribute('href', link.href)
  const terrain = $('story').querySelector('[data-early-reference]')
  if (terrain) terrain.setAttribute('href', terrainLink())
  const correction = $('story').querySelector('[data-suggest-edit]')
  if (correction) correction.setAttribute('href', suggestEditHref())
  const mail = $('story').querySelector('[data-suggest-mail]')
  if (mail) mail.setAttribute('href', suggestEditHref(suggestEditMail))
}
function setList(open) {
  listOpen = open
  $('app').classList.toggle('list-open', open)
  $('places-toggle').setAttribute('aria-expanded', String(open))
  if (open) queryControl.focus()
}
function showPlaces() {
  const open = placesPinned || placesPeek
  $('app').classList.toggle('places-open', open)
  $('places-expand').setAttribute('aria-expanded', String(open))
}
function setSheet(open) {
  expanded = open
  $('app').classList.toggle('sheet-open', open)
  $('peek').setAttribute('aria-expanded', String(small.matches ? open : detailOpen))
}
// On desktop the place card folds to its name, and opens again when a place is chosen.
function setDetail(open) {
  detailOpen = open
  $('app').classList.toggle('detail-min', !open)
  setSheet(expanded)
}
function placeList() {
  const term = normalized(queryControl.value.trim())
  // A place card can lead to work nearby, such as the garden at San Zaccaria on the c. 840 castle card.
  const matches = activePlaces().map(place => ({ place, work: earlyWorkView(state.era, place.id) }))
    .filter(({ place, work }) => {
      const words = [place.name, place.district, ...place.aliases]
      if (work) words.push(t.people, work.label.en, work.label.it)
      return normalized(words.join(' ')).includes(term)
    })
  $('count').textContent = String(matches.length)
  $('place-list').innerHTML = matches.map(({ place: p, work }) => {
    const scene = work ? `<small class="place-work">${icon('people')}${h(work.label[locale])}</small>` : ''
    return `<button data-place="${h(p.id)}" aria-pressed="${p.id === state.place}"><span class="place-icon">${icon(placeIcon(p))}</span><span><b>${h(p.name)}</b><small>${h(p.district)}</small>${scene}</span></button>`
  }).join('') || '<p>' + t.empty + '</p>'
}
function citations(observation) {
  const sources = [{ url: observation.url, title: locale === 'it' ? observation.sourceIt ?? observation.source : observation.source },
    ...(observation.citations ?? []).map(source => ({ url: source.url, title: source.title[locale] }))]
  return sources.map(({ url, title }) =>
    `<a class="citation" href="${h(url)}" target="_blank" rel="noopener">${icon('book')}<span>${h(title)}</span><span aria-hidden="true">↗</span></a>`)
}
// A place's dated entries under century headings. Each opens to its picture, account and sources and the basis of its
// date. The entry the card leads with is marked, and the entries a reader opened (`opened`, by year) stay open.
function acrossTime(place, timeline, current, opened) {
  let century = ''
  return `<section class="across" data-place="${h(place.id)}"><h3>${t.across}</h3>${timeline.map(o => {
    const heading = centuryLabel(o.year, locale)
    const head = heading === century ? '' : `<h4>${h(century = heading)}</h4>`
    const grade = o.grade ? `<i class="grade-${h(o.grade.toLowerCase())}" title="${h(t.dateBasis[o.basis])}">${h(o.grade)}</i>` : ''
    const basis = o.grade ? `<p class="date-basis"><b>${h(t.dateGrade)} ${h(o.grade)}</b> · ${h(t.dateBasis[o.basis])}${o.pending ? `. ${h(t.datePending)} ${h(o.pending[locale])}` : ''}</p>` : ''
    return `${head}<details data-year="${o.year}"${o === current ? ' class="current"' : ''}${opened.has(String(o.year)) ? ' open' : ''}><summary><b>${h(o.dateLabel?.[locale] ?? o.year)}</b><span>${h(o.title[locale])}</span>${grade}</summary>${historyPicture(o.picture)}<p>${h(o.text[locale])}</p>${citations(o).join('')}${basis}</details>`
  }).join('')}</section>`
}
// A dated picture of the place, served with the build, with its caption, its credit linked to its Commons page and,
// for a CC BY or CC BY-SA picture, its licence and the note that the build resized it.
function historyPicture(picture) {
  if (!picture?.src) return ''
  const licence = picture.licenceUrl ? ` · <a href="${h(picture.licenceUrl)}" target="_blank" rel="noopener">${h(picture.licence)}</a>, ${h(t.pictureResized)}` : ''
  return `<figure class="history-picture"><img src="${h(releasePath('/' + picture.src))}" width="${picture.width}" height="${picture.height}" alt="${h(picture.caption[locale])}" loading="lazy" decoding="async"><figcaption>${h(picture.caption[locale])} <a href="${h(picture.page)}" target="_blank" rel="noopener">${h(picture.attribution)}</a>${licence}</figcaption></figure>`
}
// Every place card ends with the way to correct it: a pre-filled GitHub issue that links the current view,
// or the same as an email. record() keeps both links in step with the camera and divider.
function suggestEditHref(build = suggestEditURL) {
  const place = findPlace()
  return place ? build({ place, edition: findEra(), link: url().href }) : ''
}
function fixSection() {
  return `<section class="fix"><h3>${h(t.fixTitle)}</h3><p>${h(t.fixNote)}</p>
    <a class="notes" data-suggest-edit href="${h(suggestEditHref())}" target="_blank" rel="noopener">${icon('edit')}${h(t.suggestEdit)}</a>
    <p>${h(t.suggestMail)} <a data-suggest-mail href="${h(suggestEditHref(suggestEditMail))}">${h(contact)}</a></p></section>`
}
function positionReviewButton() {
  const story = $('story')
  const review = story.querySelector('[data-review]')
  const source = story.querySelector('.story-actions [data-source]')
  if (!review || !source) return
  if (small.matches) source.before(review)
  else story.querySelector('header').append(review)
}
function renderStory() {
  // Read the section's state before the card is replaced: its toggle event can arrive after a re-render.
  const shown = /** @type {HTMLDetailsElement | null} */ ($('story').querySelector('details.readings'))
  if (shown) readingsOpen = Boolean(shown.open)
  const p = findPlace(),
    era = findEra()
  // The entries a reader opened stay open while the card redraws for the same place, as it does when each file arrives.
  const across = /** @type {HTMLElement | null} */ ($('story').querySelector('.across[data-place]'))
  const opened = new Set(p && across?.dataset.place === p.id ? [...across.querySelectorAll('details[open]')].map(item => /** @type {HTMLElement} */ (item).dataset.year) : [])
  const area = state.area ? earlyCoverageRows.find(row => row.eraId === era.id && row.areaId === state.area) : undefined
  // A place's card lists its own dated entries with its history once that has loaded. At an early date the place shows
  // only that edition's entry, so the list takes the place's entries from the catalogue. At dates from 1500 the card
  // leads with the entry nearest the edition.
  if (p && !placeHistories.has(p.id)) loadPlaceHistory(p.id)
  const own = p && era.mode === 'early' ? allPlaces.find(place => place.id === p.id)?.observations ?? p.observations : p?.observations
  const timeline = p ? withHistory(own, placeHistories.get(p.id)) : []
  const closest = p && nearestObservation(era.mode === 'early' ? p : { observations: timeline }, era.year)
  // The headline keeps a card entry's own short text; its long account opens in the list below.
  const lead = p && (p.observations.find(item => item.year === closest.year) ?? closest)
  const title = state.terrainReference ? t.early.terrainReference : area?.name[locale] ?? p.name
  const context = state.terrainReference || area ? era.label : p.district
  $('peek').innerHTML =
    `<span class="grab"></span><span class="place-icon">${icon(state.terrainReference ? 'swap' : area ? 'cols' : placeIcon(p))}</span><span><b>${h(title)}</b><small>${h(context)}</small></span>${icon(expanded || !small.matches ? 'cd' : 'cu')}`
  const header = `<header><p>${h(context)}</p><h2>${h(title)}</h2><button class="detail-hide" data-detail-hide aria-label="${h(t.hideDetails)}" title="${h(t.hideDetails)}">${icon('cu')}</button></header>`
  if (era.mode === 'early') {
    $('story').innerHTML = header + (earlyReader
      ? earlyReader.earlyStory(era, p, closest, state, locale, terrainLink(), area) +
        (p ? (timeline.length > 1 ? acrossTime(p, timeline, undefined, opened) : '') + fixSection() : '')
      : earlyReader === null ? earlyReaderFallback() : '')
    keepReadings()
    if (!earlyReaderLoad) loadEarlyReader().then(() => {
      if (findEra().mode === 'early') renderStory()
    })
    return
  }
  if (state.compareFrom) {
    const historic = eras.find(item => item.id === state.compareFrom)
    const [lng, lat] = p.coordinate
    $('story').innerHTML = header + `<section class="story-card"><div class="story-copy">
      <p class="evidence"><span>${h(t.today)}</span>${h(t.early.todayFrom)}</p>
      <h3>${h(historic.label)} · ${h(historic.title)}</h3>
      <a class="citation" href="https://www.openstreetmap.org/#map=16/${lat}/${lng}" target="_blank" rel="noopener">${icon('near')}<span>${h(t.early.openTodayMap)}</span><span aria-hidden="true">↗</span></a>
      <button class="notes" data-era="${h(historic.id)}">${h(t.early.backToEdition)}</button>
      </div></section>${fixSection()}`
    return
  }
  const exact = closest.year === era.year
  const model = state.view === '3d' ? reconstructionNotes(era.id, p.id, locale) : null
  const mouthView = hasGrandCanalMouthView(era.id, p.id)
    ? `<button class="notes" data-approach="grand-canal-mouth">${h(grandCanalMouthView.label[locale])}</button>` : ''
  const rialtoView = model && rialtoComparisonView(era.id, p.id)
  const rialto = rialtoView ? `<section class="model-note">
    <h3>${h(rialtoView.label[locale])}</h3>
    ${rialtoView.sources.map(source => `<p><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])} · ${h(source.credit[locale])}</a></p>`).join('')}
    <p>${h(rialtoView.note[locale])}</p>
    </section>` : ''
  const camerlenghi = model && hasCamerlenghiView(era.id, p.id)
    ? `<details class="model-note" data-camerlenghi-evidence><summary>${h(camerlenghiView.title[locale])}</summary>
      <p>${h(camerlenghiView.note[locale])}</p>
      <a href="${h(camerlenghiSource.url)}" target="_blank" rel="noopener">${h(camerlenghiSource.title)} · ${h(camerlenghiView.taken[locale])} · ${h(camerlenghiSource.inventory)} · ${h(camerlenghiSource.rights)}</a>
      <div class="model-actions"><button class="notes" data-approach="camerlenghi-1913">${h(camerlenghiView.label[locale])}</button></div>
    </details>` : ''
  const hero =
    p.id === 'ponte-di-rialto' && closest.year >= 1591
      ? '<div class="engraving">' + illustration('ill-rialto') + '</div>'
      : ''
  // The form the map draws at this date and its six grades, for a detailed place.
  if (!placeForms) loadPlaceForms()
  const form = placeForms?.[p.id]?.find(item => item.edition === era.id && item.state !== 'absent')
  const formCard = form ? `<section class="form-card"><p class="evidence"><span>${h(era.label)}</span>${h(t.formAtDate)}</p><h3>${h(form.form[locale])}</h3>
    <ol class="grade-cards">${evidenceAttributes.map((name, i) => `<li class="grade-${h((form.grades[i] ?? 'n').toLowerCase())}"><a href="${h(researchHref({ place: p.id, view: 'trail', era: era.id, attr: name }))}"><b>${h(form.grades[i] ?? '')}</b><small>${h(attributeName(name, locale))}</small></a></li>`).join('')}</ol>
    <p class="grade-legend">${gradeLegend(locale)}</p></section>` : ''
  // The dated observation and its first source lead, then the actions. Its further sources, and the reconstruction's
  // notes and alternative views, wait in Evidence and readings.
  const [source, ...moreSources] = citations(lead)
  const readings = (moreSources.length ? `<section class="model-note"><h3>${h(t.otherSources)}</h3><div>${moreSources.join('')}</div></section>` : '') +
    (model ? `${rialto}<section class="model-note"><h3>${t.modelNotes}</h3><p>${h(model.place)}</p><a href="${h(model.url)}" target="_blank" rel="noopener">${h(model.credit)}</a>
      <div class="how-sure"><h4>${h(t.howSure)}</h4><p>${h(t.howSureNote)}</p><p class="grade-legend">${gradeLegend(locale)}</p></div></section>${camerlenghi}` : '')
  $('story').innerHTML =
    header + `<section class="story-card">${hero}<div class="story-copy"><p class="evidence"><span>${h(lead.dateLabel?.[locale] ?? lead.year)}</span>${exact ? t.evidence : t.nearest}</p>
    <h3>${h(lead.title[locale])}</h3><p>${h(lead.text[locale])}</p>${source}</div></section>${formCard}
    ${model ? `<div class="model-actions story-actions">${mouthView}${rialtoView ? `<button class="notes" data-approach="${h(rialtoView.approach)}">${h(rialtoView.label[locale])}</button>` : ''}<button class="notes" data-review>${h(rt.title)}</button><button class="notes" data-source>${icon('book')}${t.openSource}</button>${era.id === 'today' ? '' : `<button class="notes" data-compare-today>${icon('swap')}${t.compareToday}</button>`}</div>` : ''}
    ${readings ? `<details class="readings"><summary>${h(t.readings)}</summary>${readings}</details>` : ''}
    ${acrossTime(p, timeline, closest, opened)}
    <p class="research-place">${researchLink('place', { place: p.id }, locale)}${form ? researchLink('trail', { place: p.id, view: 'trail', era: era.id }, locale) : ''}</p>
    <button class="notes" data-info>${icon('info')}${t.notes}</button>${fixSection()}`
  keepReadings()
  positionReviewButton()
}
function keepReadings() {
  const readings = /** @type {HTMLDetailsElement | null} */ ($('story').querySelector('details.readings'))
  if (readings) readings.open = readingsOpen
}
// Only the visible divider travels in the URL. Keep each view's last position while switching views.
let surveySplit = defaultSurveySplit
let citySplit = 50
function divider(value) {
  state.split = Math.max(5, Math.min(95, value))
  if (state.view === 'split') surveySplit = state.split
  $('divider').style.left = state.split + '%'
  const percent = Math.round(state.split)
  $('divider').setAttribute('aria-valuenow', String(percent))
  if (state.view === '3d' && state.todaySplit) {
    citySplit = state.split
    $('divider').setAttribute('aria-valuetext', `${findEra().label} ${percent}%, ${t.today} ${100 - percent}%`)
  } else $('divider').removeAttribute('aria-valuetext')
  map?.applySplit(state.split)
}
function mapStatus(code) {
  const fallback = code === 'failed'
  let sourceAction = ''
  const era = findEra()
  if (code === 'cityFailed' && era.mode !== 'early') {
    const [lng, lat] = state.camera.center
    const source = era.id === 'today' ? `https://www.openstreetmap.org/#map=16/${lat}/${lng}` : era.url
    sourceAction = era.mode === 'print'
      ? ' <button data-source>' + t.openSource + '</button>'
      : ` <a href="${h(source)}" target="_blank" rel="noopener">${t.openSource}</a>`
  }
  const todaySplit = state.view === '3d' && state.todaySplit && era.id !== 'today'
  $('divider').hidden = (state.view !== 'split' && !todaySplit) || fallback
  $('historic-tag').hidden =
    !['3d', 'flat', 'split', 'historic'].includes(state.view) || fallback
  $('today-tag').hidden = !['today', 'split'].includes(state.view) && !todaySplit && !fallback
  $('map-status').hidden = !code
  $('map-status').innerHTML = code
    ? h(era.mode === 'early' && ['baseFailed', 'cityFailed'].includes(code) ? t.early.mapFailed : t[code]) +
      sourceAction +
      (['outside', 'outsideModel', 'outsideToday'].includes(code)
        ? ''
        : ' <button data-retry>' +
          t.retry +
          '</button> <a href="#reader">' +
          t.reader +
          '</a>')
    : ''
}
async function restoreTrace() {
  const saved = state
  const { trace, era } = saved
  pendingTrace = trace ? saved : undefined
  if (!trace) return
  try {
    const feature = await findEditionTrace(trace, editionSlot(era))
    if (pendingTrace !== saved || state.trace !== trace || state.era !== era) return
    pendingTrace = undefined
    if (!feature) {
      state.trace = ''
      record(false)
    }
    renderReviewKey()
  } catch {
    // Keep the link retryable if the index is temporarily unavailable.
  }
}
async function showTrace(target, opener) {
  const eraId = state.era
  const edition = editionSlot(eraId)
  const token = revision
  const action = ++traceAction
  try {
    const { id, area } = await target
    const [{ records, sources }, { traceCard }] = await Promise.all([loadTraceRecord(area), loadInspector()])
    if (token !== revision || action !== traceAction) return
    const f = records[id]
    if (!traceInEdition(f, edition)) throw new Error('Tracing outside edition')
    if (state.trace !== id || pendingTrace === state) {
      pendingTrace = undefined
      state.trace = id
      renderReviewKey()
      record(false)
    }
    $('dialog-content').innerHTML = traceCard(eraId, f, sources, locale)
  } catch {
    if (token !== revision || action !== traceAction) return
    $('dialog-content').innerHTML = '<p>' + h(rt.unavailable) + '</p>'
  }
  traceDialog = true
  if (!infoControl.open) {
    opener?.focus({ preventScroll: true })
    infoControl.showModal()
  }
}
function closeSplit() {
  if (!state.todaySplit) return
  state.todaySplit = false
  $('notice').textContent = t.splitLost
  record(false)
  refresh()
}
async function renderMap() {
  const currentRevision = ++revision
  const era = findEra()
  const pictorial = state.view === 'print'
  const city = state.view === '3d'
  const host = $('geography')
  const visiblePlaces = activePlaces()
  $('print').hidden = !pictorial
  host.hidden = pictorial
  $('tools').hidden = pictorial
  $('app').classList.toggle('pictorial', pictorial)
  $('app').classList.toggle('reconstruction', city)
  $('scene-loading').hidden = !city || (era.id !== 'today' && !state.todaySplit)
  mapStatus('')
  try {
    const kept = covered.take(era, city)
    if (pictorial) {
      if (map) covered.cover(map, era, state.view)
      map = undefined
      if (print) {
        print.update(findPlace())
        return
      }
      const { mountPrint } = await import('./print.js')
      if (currentRevision !== revision) return
      print = mountPrint($('print'), {
        place: findPlace(),
        locale,
        onSelect: selectPlace,
      })
    } else {
      print?.destroy()
      print = undefined
      if (kept) {
        map?.destroy()
        map = kept
        mapIsCity = true
        ignoreMove = true
        map.uncover(state)
        ignoreMove = false
      }
      if (map && mapIsCity !== city) {
        covered.cover(map, era, state.view)
        map = undefined
      }
      const early = era.mode === 'early' || state.terrainReference
      const legacyCity = city && !early
      const todaySplit = city && state.todaySplit && era.id !== 'today'
      const earlyDetails = city && !state.terrainReference && ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346'].includes(era.id)
      if (!geography || (early && !earlyRenderer) || ((legacyCity || todaySplit) && !reconstruction) ||
          (earlyDetails && !earlyReconstruction)) {
        if (city) host.setAttribute('data-scene-loading', '')
        if (map) map.waitForScene()
        else if (city || early) host.setAttribute('aria-busy', 'true')
        await Promise.all([
          geography ?? import('./geography.js').then(module => (geography = module)),
          // The editions before 900 stand their ground on relief in the 3D view.
          early && (earlyRenderer ?? Promise.all([import('./early-style.js'), import('./early-relief.js')]).then(
            ([module, { withRelief }]) => (earlyRenderer = {
              ...module, earlyStyle: (eraId, options) => withRelief(module.earlyStyle(eraId, options), eraId, options),
            }))),
          legacyCity && (reconstruction ?? import('./reconstruction.js').then(module => (reconstruction = module))),
          // An early edition needs the city renderer only for the split, so a failed load closes the split and keeps its map.
          todaySplit && !legacyCity && !reconstruction &&
            import('./reconstruction.js').then(module => (reconstruction = module), error => {
              console.error(error)
              if (currentRevision === revision) closeSplit()
            }),
          // Building picks in the 3D city open evidence records, so load the inspector with the scene.
          // A failed load leaves the map usable and each record entry point retries.
          legacyCity && !inspector && loadInspector().catch(error => console.error(error)),
          earlyDetails && (earlyReconstruction ?? import('./early-reconstruction.js').then(module => (earlyReconstruction = module))),
        ])
        if (currentRevision !== revision) return
      }
      const renderers = {
        earlyStyle: early ? earlyRenderer.earlyStyle : undefined,
        attachEarlyBlocks: early && !state.terrainReference ? earlyRenderer.attachEarlyBlocks : undefined,
        northernLagoonSiteBounds: early ? earlyRenderer.northernLagoonSiteBounds : undefined,
        cityStyle: legacyCity ? reconstruction.cityStyle : undefined,
        createPeriodSceneLayer: legacyCity ? reconstruction.createPeriodSceneLayer
          : earlyDetails ? earlyReconstruction.createPeriodSceneLayer : undefined,
        today: todaySplit
          ? { cityStyle: reconstruction.cityStyle, createPeriodSceneLayer: reconstruction.createPeriodSceneLayer } : undefined,
      }
      if (map) {
        map.update(state, era, visiblePlaces, renderers)
        return
      }
      mapIsCity = city
      map = geography.mountMap(host, {
        state,
        era,
        places: visiblePlaces,
        locale,
        renderers,
        onSelect: selectPlace,
        onStatus: mapStatus,
        onSplitLost: closeSplit,
        onInspect(layer, properties, opener) {
          if (layer === 'bovolo-courtyard') return openBovolo()
          if (layer === 'early-site') return openEarlyReview(properties.id)
          if (layer === 'early-block') return showEarlyReader(reader => reader.earlyBlockCard(properties.id, findEra(), locale))
          if (layer === 'early-landscape') return openEarlyTerrain(properties.id)
          if (layer === 'district-traces') return showTrace(traceFromHits(properties), opener)
          const recordId = properties.building_id || properties.id
          if (['c1886', '1913'].includes(state.era) &&
              typeof recordId === 'string' && recordId.startsWith('san-polo-pescaria-'))
            return showTrace({ id: recordId, area: 'san-polo' }, opener)
          if (layer === 'city-buildings' && recordId === 'castello-arsenale-corderie-c1886')
            return showTrace({ id: recordId, area: 'castello' }, opener)
          const featureId = layer === 'city-buildings' ? 'ordinary-building' :
            layer === 'city-water' ? 'modern-water' : properties.id
          if (layer !== 'cadastre-fill') return openFeatureRecord(featureId, properties)
          $('dialog-content').innerHTML = `<h2>${h(rt.cadastre)}</h2><p>${h(rt.parcel)} · ${h(properties.parcel || properties.id)}</p><p>${h(properties.parish || '')}</p><p>${cadastreCredit()}</p>`
          infoControl.showModal()
        },
        onCamera(camera, end, fit) {
          if (ignoreMove && !fit) return
          state.camera = fit ? { ...camera, fit } : camera
          cameraReadout()
          if (end && !scrubbing && !ignoreMove) record(false)
        },
      })
    }
  } catch (err) {
    console.error(err)
    if (currentRevision === revision) {
      if (!pictorial) {
        map?.destroy()
        map = undefined
        if (city || era.mode === 'early') host.setAttribute('aria-busy', 'false')
      }
      mapStatus(city ? 'cityFailed' : 'baseFailed')
    }
  }
}
function retryMap() {
  if (map?.retrySurvey()) return
  map?.destroy()
  map = undefined
  renderMap()
}
window.addEventListener('online', () => {
  if (!$('map-status').hidden && $('map-status').querySelector('[data-retry]')) retryMap()
})
function openFeatureRecord(featureId, properties = {}) {
  const era = state.era
  withInspector(module => showFeatureRecord(module, era, featureId, properties))
}
function showFeatureRecord({ featureCard, santaCroce1913SampleCard, santaCroce1913SamplePath }, era, featureId, properties) {
  const id = properties.building_id ?? featureId
  const auditPath = santaCroce1913SamplePath(era, id)
  const host = $('dialog-content')
  const render = card => {
    host.innerHTML = `<div class="review-panel"${auditPath ? ' data-santa-croce-sample' : ''}><h2>${h(rt.record)}</h2>${card}</div>`
  }
  render(auditPath ? `<p role="status">${h(rt.loadingSample)}</p>` : featureCard(era, featureId, locale, properties))
  infoControl.showModal()
  if (!auditPath) return
  const panel = host.firstElementChild
  const update = card => {
    if (infoControl.open && host.firstElementChild === panel && state.era === era) render(card)
  }
  fetch(auditPath).then(async response => {
    if (!response.ok) throw new Error()
    const card = santaCroce1913SampleCard(await response.json(), id, locale)
    if (!card) throw new Error()
    update(card)
  }).catch(() => update(`<p role="status">${h(rt.sampleUnavailable)}</p>`))
}
function sampleOmission(eraId, id) {
  if (eraId === zeccaCourt.edition && id === zeccaCourt.id)
    return { title: zeccaCourt.title[locale], notice: zeccaCourt.omission[locale] }
  const disposition = inspector.fixedSampleDisposition(eraId, id)
  if (disposition) return { title: disposition.title[locale], notice: rt.sampleOmitted(eraId) }
}
function renderReviewKey() {
  const city = state.view === '3d'
  const early = findEra().mode === 'early'
  const inspect = (city || early) && !state.terrainReference && state.inspection
  const waterKey = city && !early && inspect === 'appearance' ? `<span>${h(rt.waterAppearance)}</span>` : ''
  $('review-key').hidden = !inspect
  if (inspect) $('review-key').innerHTML = inspect === 'cadastre'
    ? `<b>${h(rt.cadastre)}</b><span>${h(rt.inspector)}</span><small>${cadastreCredit()}</small>`
    : inspect === 'tracings' ? `<b>${h(rt.tracings)}</b><span>${h(rt.traceNote)}</span>`
    : `<b>${h(attributeName(inspect, locale))}</b><div class="grade-legend">${gradeLegend(locale)}</div>${waterKey}<span data-uniform-grade hidden></span>`
  // Read the view once refresh() has handed the map its state: a new style marks the map busy until it has drawn.
  if (evidenceAttributes.includes(inspect)) queueMicrotask(noteUniformGrade)
  if (inspect && state.building && !early && !inspector) loadInspector().then(renderReviewKey, error => console.error(error))
  else if (inspect && state.building && !early) {
    const disposition = sampleOmission(state.era, state.building)
    const giudeccaSite = giudecca1913Disposition(state.era, state.building)
    const label = disposition?.title ??
      (giudeccaSite ? giudecca1913DispositionLabel(giudeccaSite, locale) : state.building)
    $('review-key').insertAdjacentHTML('beforeend',
      `${disposition ? `<span>${h(disposition.notice)}</span>` : ''}
      <button class="notes" data-open-building>${h(rt.record)} · ${h(label)}</button>`)
  }
  if (inspect === 'tracings' && state.trace && pendingTrace !== state) $('review-key').insertAdjacentHTML('beforeend',
    `<button class="notes" data-open-trace>${h(rt.record)} · ${h(state.trace)}</button>`)
}
// When (nearly) every ordinary building in view shows one grade, the legend says why, so a single colour does not read as a fault.
// Only the inspector knows which walls in the 3D city have a record of their own, so without it the line stays hidden.
function noteUniformGrade() {
  const attribute = state.inspection
  const line = /** @type {HTMLElement | null} */ ($('review-key').querySelector('[data-uniform-grade]'))
  if (!line || $('review-key').hidden || !evidenceAttributes.includes(attribute)) return
  const early = findEra().mode === 'early'
  const prevailing = $('geography').getAttribute('aria-busy') === 'false' && (early || inspector)
    ? uniformGrade(map?.renderedPieces?.(ordinaryBuildingLayers) ?? [],
      early ? [] : [...inspector.inspectedBuildingIds(state.era), ...inspector.giudecca1997ChurchIds])
    : undefined
  line.hidden = !prevailing
  if (!prevailing) return
  const { grade, all } = prevailing
  const ordinary = early ? undefined : inspector?.ordinaryGrade(state.era, attribute, locale)
  line.textContent = t.uniformGrade(attributeName(attribute, locale), grade, rt.grades['ABCD'.indexOf(grade)], all) +
    (ordinary?.grade === grade ? ' ' + ordinary.note : '')
}
function refresh() {
  if (measuring) {
    measuring.abort()
    measuring = undefined
    $('notice').textContent = ''
  }
  const era = findEra(),
    i = eras.indexOf(era)
  for (const button of document.querySelectorAll('[data-mode]')) {
    const mode = button.getAttribute('data-mode')
    const visible = (mode === '3d' && !state.compareFrom) || (era.mode === 'early' ? mode === 'flat'
      : era.mode === 'survey' ? ['historic', 'split', 'today'].includes(mode) : mode === era.mode)
    button.toggleAttribute('hidden', !visible)
    button.setAttribute(
      'aria-pressed',
      String(button.getAttribute('data-mode') === state.view),
    )
  }
  for (const chip of $('chips').children)
    chip.setAttribute(
      'aria-pressed',
      String(chip.getAttribute('data-era') === era.id),
    )
  const todaySplit = state.view === '3d' && state.todaySplit && era.id !== 'today'
  // Fold the story once on entry so the handle can travel across Today's side.
  if (todaySplit && detailBeforeSplit === undefined) {
    detailBeforeSplit = detailOpen
    setDetail(false)
    setSheet(false)
  } else if (!todaySplit && detailBeforeSplit !== undefined) {
    setDetail(detailBeforeSplit)
    detailBeforeSplit = undefined
  }
  $('app').classList.toggle('comparing', todaySplit)
  $('split-today').hidden = state.view !== '3d' || era.id === 'today'
  $('split-today').setAttribute('aria-pressed', String(todaySplit))
  // The people at work stand in the 3D scenes, and the switch hides or shows them in place.
  $('people-toggle').hidden = state.view !== '3d' || !hasPeople(era.id) || state.terrainReference
  $('people-toggle').setAttribute('aria-pressed', String(state.people))
  showPeople(state.people)
  const strip = $('chips'),
    chip = /** @type {HTMLButtonElement} */ (strip.children[i])
  strip.scrollLeft =
    chip.offsetLeft -
    strip.offsetLeft -
    (strip.clientWidth - chip.offsetWidth) / 2
  dateControl.value = era.id
  scrubControl.value = String(stops[i])
  scrubControl.setAttribute('aria-valuetext', era.label)
  prevControl.disabled = !i
  nextControl.disabled = i === eras.length - 1
  const city = state.view === '3d'
  // Show the terrain scale for the lagoon editions.
  const relief = city && !state.inspection && reliefEditions.includes(era.id) ? ' · ' + t.early.reliefTag(reliefExaggeration) : ''
  $('historic-tag').textContent = state.terrainReference ? t.early.terrainReference : city && state.inspection === 'cadastre'
    ? rt.cadastre : city && state.inspection === 'tracings' ? rt.tracings : era.label + ' · ' + (city ? t.reconstruction + relief : era.title)
  $('survey-credit').hidden = state.view === 'today' || state.view === 'print'
  // Today's side of the split draws OpenStreetMap data, so its credit joins the edition's.
  const todayCredit = todaySplit ? ' | ' + t.today + ': ' + eras.find(item => item.id === 'today').credit : ''
  $('survey-credit').innerHTML =
    icon('info') + '<span>' + h((state.terrainReference ? t.early.terrainCredit : era.credit) + todayCredit) + '</span>'
  if (era.mode !== 'early' && (city || era.mode === 'survey')) {
    const scale = document.createElement('strong')
    scale.textContent =
      city ? t.districtModel : locale === 'it' ? 'Scala di quartiere' : 'District scale'
    $('survey-credit').prepend(scale)
  }
  $('survey-credit').title =
    state.terrainReference ? t.early.terrainNote : (locale === 'it' ? era.accuracyIt : era.accuracy) || era.title
  renderReviewKey()
  divider(state.split)
  renderStory()
  placeList()
  cameraReadout()
  setSheet(expanded)
  return renderMap()
}
function clearFrame() {
  state.frame = ''
  delete state.camera.fit
}
function setView(view) {
  state.view = view
  // The URL is recorded before the map switches editions and applies its new zoom limit.
  const limit = zoomLimit(state.era, view)
  if (state.camera.zoom > limit) state.camera = { ...state.camera, zoom: limit }
  if (view !== '3d') state.todaySplit = false
  if (view === 'split') state.split = surveySplit
}
function chooseEra(id, preview = false, compareFrom = '') {
  const era = eras.find(item => item.id === id)
  if (!era) return
  const prior = state.view
  const nextView = prior === 'flat' && era.mode !== 'early' ? '3d' : prior === 'today' ? 'split' : prior
  const returningView = state.compareFrom === id ? state.compareView : ''
  if (state.era !== id) clearFrame()
  if (id === 'today') state.todaySplit = false
  state.era = id
  if (!lidoMainlandAreaEditions.includes(id)) state.area = ''
  state.compareFrom = compareFrom
  state.compareView = compareFrom ? prior : ''
  state.terrainReference = false
  state.trace = ''
  state.building = ''
  if (compareFrom || (era.mode === 'early' && ['cadastre', 'tracings'].includes(state.inspection)))
    state.inspection = ''
  const list = placesForEra(era, locale)
  if (!state.area && !compareFrom)
    Object.assign(state, arrivalPlace(state, list, () => nearestPlace(list, state.camera.center)))
  setView(editionView(era, compareFrom ? 'today' : returningView || nextView))
  if (!preview) record(true)
  refresh()
}
function selectPlace(id) {
  const p = placeForEra(state.era, id, locale, state.compareFrom)
  if (!p) return
  if (state.compareFrom && id !== state.place) {
    state.compareFrom = ''
    state.compareView = ''
  }
  clearFrame()
  state.place = id
  state.chosenPlace = ''
  state.area = ''
  state.trace = ''
  state.building = ''
  let center = ['3d', 'print'].includes(state.view) ? sceneLocation(p) : p.coordinate
  if (findEra().mode === 'early' || state.compareFrom) {
    const [west, south, east, north] = earlyBounds
    center = [Math.min(east, Math.max(west, center[0])), Math.min(north, Math.max(south, center[1]))]
  }
  state.camera = { ...state.camera, zoom: Math.min(18, state.camera.zoom), ...(state.view === '3d' && p.camera), center }
  record(true)
  ignoreMove = true
  map?.move(state.camera, state.frame)
  ignoreMove = false
  setList(false)
  setSheet(false)
  setDetail(true)
  refresh()
}
async function showEarlyReader(render, focusSelector = undefined) {
  if (findEra().mode !== 'early') return
  const currentRevision = revision
  const action = ++earlyReaderAction
  const reader = await loadEarlyReader()
  if (currentRevision !== revision || action !== earlyReaderAction) return
  $('dialog-content').innerHTML = reader ? render(reader) : earlyReaderFallback()
  if (!infoControl.open) infoControl.showModal()
  if (focusSelector) {
    const heading = /** @type {HTMLElement | null} */ ($('dialog-content').querySelector(focusSelector))
    heading?.focus()
  }
}
function openEarlyTerrain(id, focus = false) {
  return showEarlyReader(reader => reader.earlyLandscapeCard(id, findEra(), state, locale),
    focus ? '.review-panel > h2' : undefined)
}
function info() {
  const era = findEra()
  if (era.mode === 'early') {
    return showEarlyReader(reader =>
      state.terrainReference ? reader.earlyLandscapeCard('', era, state, locale) : reader.earlyEditionNotes(era, locale),
    )
  }
  const model = state.view === '3d' ? reconstructionNotes(era.id, state.place, locale) : null
  $('dialog-content').innerHTML =
    `<h2 data-edition-notes>${t.notes}</h2><p class="date-pill">${h(era.label)}</p><h3>${h(era.title)}</h3>
    <p>${h((locale === 'it' ? era.depictionIt : era.depiction) || era.depiction || '')} · ${h((locale === 'it' ? era.publicationIt : era.publication) || era.publication || era.label)}</p>
    <p><a href="${h(era.url)}">${h(era.credit)}</a></p>
    ${model ? '<h4>' + t.modelNotes + '</h4><p>' + h(model.edition) + '</p>' + roofTerraceNotes(era.id, locale, state.place) : ''}
    ${era.accuracy ? '<h4>' + t.registration + '</h4><p>' + h(locale === 'it' ? era.accuracyIt || era.accuracy : era.accuracy) + ' ' + t.coverage + '</p>' : ''}
    <h4>${t.rights}</h4><p>${h((locale === 'it' && era.rightsIt) || era.rights)}</p><h4>${t.osm}</h4><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>`
  infoControl.showModal()
}
function openBovolo() {
  if (state.era !== bovolo.edition || state.view !== '3d') return
  withInspector(({ bovoloCard }) => {
    $('dialog-content').innerHTML = `<div class="review-panel"><h2>${h(rt.record)}</h2>${bovoloCard(locale)}</div>`
    if (!infoControl.open) infoControl.showModal()
    $('bovolo-card-title').focus()
  })
}

async function openWorkRecord(action) {
  const token = revision
  const request = ++earlyReaderAction
  try {
    const response = await fetch(releasePath(`/city/people/${state.era}.json`))
    if (!response.ok) throw new Error(response.statusText)
    const data = await response.json()
    if (token !== revision || request !== earlyReaderAction || infoControl.open) return
    $('dialog-content').innerHTML = earlyReader.earlyWorkRecord(data, action, locale)
    infoControl.showModal()
  } catch {
    if (token === revision && request === earlyReaderAction) $('notice').textContent = rt.inspectorUnavailable
  }
}

function openEarlyReview(featureId = '', focus = false) {
  if (state.terrainReference) return
  return showEarlyReader(reader => reader.earlyReview(findEra(), state, locale, featureId),
    focus ? '#early-feature-record h3' : undefined)
}
document.addEventListener('change', (event) => {
  const field = event.target
  if (!(field instanceof HTMLSelectElement)) return
  if (field.matches('[data-work-person]')) {
    for (const card of infoControl.querySelectorAll('[data-participant]')) {
      card.toggleAttribute('hidden', card.getAttribute('data-participant') !== field.value)
    }
    return
  }
  if (field.matches('[data-early-feature]')) {
    $('early-feature-record').innerHTML = earlyReader.earlyFeatureCard(field.value, state.era, state.reading, locale, alternativeReading(state.era, state), state.inscription)
    return
  }
  if (field.matches('[data-early-water]')) state.water = waterLevels.find(level => level === field.value) ?? state.water
  else if (field.matches('[data-arcade-reading]')) state.arcades = field.value === arcadeReading ? arcadeReading : ''
  else if (field.matches('[data-rialto-crossing]')) state.crossing = field.value === boatBridgeReading ? boatBridgeReading : ''
  else if (field.matches('[data-torcello-houses]')) state.houses = field.value === torcelloHouseReading ? torcelloHouseReading : ''
  else if (field.matches('[data-torcello-harbour]')) state.harbour = chooseHarbour(state.era, state.harbour, field.value)
  else if (field.matches('[data-c1100-narthex], [data-c1120-narthex]')) state.narthex = field.value === c1120Readings.narthex.value ? field.value : ''
  else if (field.matches('[data-c1100-fosca], [data-c1120-fosca]')) state.fosca = field.value === c1120Readings.fosca.value ? field.value : ''
  else if (field.matches('[data-c1160-torcello]')) Object.assign(state, chooseTorcello(field.value, state.fosca))
  else if (field.matches('[data-c1160-narthex]')) state.narthex = field.value === c1160Readings.narthex.value ? field.value : ''
  else if (field.matches('[data-c1160-batario]')) state.batario = field.value === c1160Readings.batario.value ? field.value : ''
  else if (field.matches('[data-c1050-cathedral]')) state.cathedral = field.value === c1050Readings.cathedral.value ? field.value : ''
  else if (field.matches('[data-early-settlement]')) state.settlement = field.value === hiddenSettlement ? hiddenSettlement : ''
  else if (field.matches('[data-early-reading]')) state.reading = churchReadings.find(reading => reading === field.value) ?? state.reading
  else if (field.matches('[data-early-inscription]')) state.inscription = inscriptionReading(field.value)
  else return
  record(true)
  refresh()
  $(field.id).focus({ preventScroll: true })
})
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return
  // The research menu closes on a click outside it or on one of its links.
  if (docsMenu.open && (event.target.closest('#docs-menu a') || !event.target.closest('#docs-menu'))) docsMenu.open = false
  // A grade strip segment opens its attribute's row in the list that follows the strip.
  const jump = event.target.closest('[data-grade-jump]')
  if (jump) {
    let list = jump.parentElement?.nextElementSibling
    while (list && !list.matches('dl.attribute-grades')) list = list.nextElementSibling
    const row = list?.querySelector(`[data-grade-attr="${jump.getAttribute('data-grade-jump')}"] details`)
    if (row instanceof HTMLDetailsElement) {
      row.open = true
      row.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      row.querySelector('summary')?.focus({ preventScroll: true })
    }
    return
  }
  if (event.target.closest('#info [data-reader-fallback]')) infoControl.close()
  const terrain = event.target.closest('[data-early-reference]')
  if (terrain && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    state.terrainReference = !state.terrainReference
    record(true)
    refresh()
    const link = $('story').querySelector('[data-early-reference]')
    if (link instanceof HTMLElement) link.focus({ preventScroll: true })
    return
  }
  const button = event.target.closest('button')
  if (!button) return
  if (button.dataset.place && button.closest('#place-list')) {
    const keyboard = event.detail === 0
    selectPlace(button.dataset.place)
    if (keyboard) {
      const target = small.matches
        ? $('peek')
        : $('place-list').querySelector('button[aria-pressed="true"]')
      if (target instanceof HTMLElement) target.focus()
    }
    return
  }
  const comparePlace = button.hasAttribute('data-compare-today')
  // The place card still opens Today's map beyond the model and from the early flat view.
  if (comparePlace && (state.view !== '3d' || !insideModel(state.camera.center))) {
    if (findEra().mode === 'early') return chooseEra('today', false, state.era)
    if (['cadastre','tracings'].includes(state.inspection)) state.inspection = ''
    return chooseEra('today')
  }
  if (button.id === 'split-today' || comparePlace) {
    if (!state.todaySplit) state.split = citySplit
    state.todaySplit = comparePlace || !state.todaySplit
    record(true)
    refresh()
    if (state.todaySplit) drag.focus({ preventScroll: true })
    return
  }
  if (button.id === 'people-toggle') {
    state.people = !state.people
    record(true)
    return refresh()
  }
  if (button.dataset.era) return chooseEra(button.dataset.era)
  if (button.dataset.mode || button.hasAttribute('data-source')) {
    if (state.compareFrom && button.dataset.mode === '3d') return
    const era = findEra()
    setView(button.dataset.mode || (era.mode === 'survey' ? 'historic' : era.mode === 'reconstruction' ? '3d' : era.mode))
    if (state.view === 'flat') state.camera = { ...state.camera, pitch: 0, bearing: 0 }
    record(true)
    refresh()
    return
  }
  if (button.hasAttribute('data-detail-hide')) {
    setDetail(false)
    $('peek').focus()
    return
  }
  // Reset view returns to the camera a link to this place and edition opens on.
  if (button.dataset.camera === 'reset') {
    const link = url()
    link.searchParams.delete('cam')
    const opening = readState(link.search, eras, allPlaces).camera
    return map?.move(opening, state.frame)
  }
  if (button.dataset.camera === 'fit') {
    if (state.frame) return map?.move(northernLagoonOverview, state.frame)
    if (state.area) return map?.move(lidoMainlandOverview)
    const place = findPlace()
    return map?.move({ center: state.view === '3d' ? sceneLocation(place) : place.coordinate })
  }
  if (button.dataset.camera) return map?.control(button.dataset.camera)
  if (button.hasAttribute('data-bovolo-entry')) return openBovolo()
  if (button.hasAttribute('data-bovolo-locate') && state.era === bovolo.edition && state.view === '3d') {
    state.inspection = ''
    const rendered = showApproach(nearestPlace(places, bovolo.camera.center), 'route', bovolo.camera)
    const locateRevision = revision
    const focusBeforeRender = document.activeElement
    return rendered.then(() => {
      if (revision === locateRevision && document.activeElement === focusBeforeRender) {
        $('bovolo-courtyard')?.focus({ preventScroll: true })
      }
    })
  }
  if (button.dataset.district) {
    const camera = districtCamera(button.dataset.district, button.dataset.approach)
    showApproach(nearestPlace(places, camera.center), 'route', camera)
    return
  }
  if (button.hasAttribute('data-open-trace'))
    return showTrace(findEditionTrace(state.trace, editionSlot(state.era)), button)
  if (button.hasAttribute('data-open-building')) return withInspector(({ santaCroce1913SamplePath }) => {
    if (sampleOmission(state.era, state.building) || giudecca1913Disposition(state.era, state.building) ||
        santaCroce1913SamplePath(state.era, state.building))
      return openFeatureRecord(state.building)
    if (!map?.inspectBuilding()) $('notice').textContent = rt.buildingOffscreen
  })
  if (button.dataset.earlyTerrain) return openEarlyTerrain(button.dataset.earlyTerrain, true)
  if (button.dataset.workRecord) return openWorkRecord(button.dataset.workRecord)
  if (button.dataset.reviewFeature) return openEarlyReview(button.dataset.reviewFeature, Boolean(button.closest('#info')))
  if (button.dataset.earlyBlock) return showEarlyReader(reader => reader.earlyBlockCard(button.dataset.earlyBlock, findEra(), locale), '.review-panel h3')
  if (button.hasAttribute('data-review')) {
    if (findEra().mode === 'early') return openEarlyReview()
    return withInspector(({ reviewPanel }) => {
      $('dialog-content').innerHTML = reviewPanel(findEra(), findPlace(), places, state.inspection, locale)
      const coverage = /** @type {HTMLDetailsElement} */ ($('district-coverage'))
      coverage.addEventListener('toggle', async () => {
        if (!coverage.open) return
        try {
          const response = await fetch(releasePath('/reviews/traced-extents.json'))
          if (!response.ok) throw new Error()
          const report = await response.json()
          const number = new Intl.NumberFormat(locale)
          for (const row of report.rows.filter(row => row.edition === state.era)) {
            const host = coverage.querySelector('[data-area-extent="' + CSS.escape(row.area) + '"]')
            if (!(host instanceof HTMLElement)) continue
            host.textContent = rt.tracedArea + ' · ' + number.format(row.tracedInsideModernAreaM2) + ' m². ' +
              rt.uncoveredArea + ' · ' + number.format(row.modernAreaWithoutTracingsM2) + ' m².'
            if (Number.isInteger(row.buildingCandidates) && Number.isInteger(row.blockCandidates))
              host.textContent += ' ' + rt.buildingsTraced + ' · ' + number.format(row.buildingCandidates) + '. ' +
                rt.blocksTraced + ' · ' + number.format(row.blockCandidates) + '.'
            host.hidden = false
          }
        } catch { $('notice').textContent = rt.unavailable }
      })
      const samples = /** @type {HTMLDetailsElement} */ ($('sample-chooser'))
      samples.addEventListener('toggle', async () => {
        if (!samples.open) return
        const host = samples.querySelector('div')
        try {
          const response = await fetch(releasePath('/reviews/building-draws.json'))
          if (!response.ok) throw new Error()
          const { packets } = await response.json()
          const groups = packets.filter(p => p.eraId === state.era).map(p => {
            const option = (id, lng, lat, label) =>
              `<option value="${h(id)}" data-lng="${h(lng)}" data-lat="${h(lat)}">${h(label)}</option>`
            const successors = p.frozen?.successors ?? {}
            const frozenLabel = p.frozen?.label?.[locale] ?? rt.frozenSample
            const rows = p.ordinary.map(([id, lng, lat], index) => {
              // A later bake replaced this wall. Open the wall now drawn at the sample anchor.
              if (Object.hasOwn(successors, id)) return successors[id]
                ? option(successors[id], lng, lat, `${frozenLabel} · ${id} → ${successors[id]}`)
                : option(id, lng, lat, `${frozenLabel} · ${id}`).replace('<option', '<option disabled')
              const site = sampleOmission(p.eraId, id)
              const target = giudecca1913Target(p.eraId, id)
              const giudeccaSite = giudecca1913Disposition(p.eraId, id)
              const draw = p.area === 'dorsoduro' && p.eraId === 'today'
                ? (locale === 'it' ? 'Estrazione n.' : 'Draw') + ' ' + (index + 1) + ' · ' : ''
              const label = site ? `${site.title} · ${site.notice}`
                : giudeccaSite ? giudecca1913DispositionLabel(giudeccaSite, locale) : target?.label[locale]
              if (p.area !== sanPoloMarket1997.area || p.eraId !== sanPoloMarket1997.edition || id !== sanPoloMarket1997.stockId)
                return option(id, lng, lat, label ? `${label} · ${id}` : draw + id)
              return Object.entries(sanPoloMarket1997.markets).map(([marketId, market]) =>
                option(marketId, market.anchor[0], market.anchor[1], market.label[locale])).join('')
            })
            return `<optgroup label="${h(p.area)}">${rows.join('')}</optgroup>`
          }).join('')
          host.innerHTML = `<form id="sample-form"><label>${h(rt.sample)}<select name="building">${groups}</select></label>
            <button class="notes">${h(rt.go)}</button></form>`
        } catch { host.textContent = rt.unavailable }
      })
      const chooser = /** @type {HTMLDetailsElement} */ ($('trace-chooser'))
      chooser.addEventListener('toggle', async () => {
        if (!chooser.open) return
        const host = chooser.querySelector('div')
        try {
          const index = editionSlot(state.era)
          const available = (await loadTraceRecord()).filter(f => traceInEdition(f, index))
          if (pendingTrace === state) await restoreTrace()
          const { productionAreas } = await import('./city-evidence.js')
          const districts = Object.entries(productionAreas).filter(([area]) => available.some(f => f.area === area))
          const groups = districts.map(([area, district]) =>
            `<optgroup label="${h(district.name)}">${available.filter(f => f.area === area).map(f =>
              `<option value="${h(f.id)}">${h(f.label[locale])}</option>`).join('')}</optgroup>`).join('')
          const downloads = districts.map(([area, district]) =>
            `<a href="${h(releasePath('/district-tracings/' + area + '.geojson'))}" download>${h(district.name)}</a>`).join(' · ')
          host.innerHTML = available.length ? `<form id="trace-form"><label>${h(rt.tracings)}<select name="feature">${groups}</select></label>
            <button class="notes">${h(rt.go)}</button></form><p>${h(rt.districtData)}<br>${downloads}</p>` : '<p>' + h(rt.noTraces) + '</p>'
        } catch { host.textContent = rt.unavailable }
      })
      infoControl.showModal()
    })
  }
  if (button.dataset.orbit) return benchmark(button.dataset.orbit)
  if (button.dataset.approach === 'camerlenghi-1913' && hasCamerlenghiView(state.era, state.place)) {
    state.inspection = ''
    showApproach(findPlace(), button.dataset.approach, camerlenghiView.camera)
    return
  }
  if (button.dataset.approach) {
    if (button.dataset.approach === 'grand-canal-mouth') state.inspection = ''
    const approach = button.dataset.approach
    const rialto = rialtoComparisonView(state.era, state.place)
    const work = approach === 'early-work' && earlyWorkView(state.era, state.place)
    if (approach === rialto?.approach || approach === 'murano-donato' || work ||
        (approach === 'grand-canal-arcades' && state.era === 'c1200' && state.place === 'ponte-di-rialto')) {
      state.view = '3d'
      state.inspection = ''
      if (work) {
        state.people = true
        state.water = 'working'
        if (work.settlement) state.settlement = ''
      }
      showApproach(findPlace(), approach)
      const nextControl = small.matches ? $('peek') : $('story').querySelector(`[data-approach="${approach}"]`)
      if (nextControl instanceof HTMLElement) nextControl.focus({ preventScroll: true })
      return
    }
    showApproach(findPlace(), approach)
    return
  }
  if (button.hasAttribute('data-info')) return info()
  if (button.hasAttribute('data-retry-reader')) {
    record(false)
    // A fresh document can fetch a module whose earlier import failed.
    location.reload()
    return
  }
  if (button.hasAttribute('data-retry')) {
    retryMap()
    return
  }
  if (button.classList.contains('dismiss')) return infoControl.close()
  if (button.classList.contains('mobile-close')) {
    setList(false)
    $('places-toggle').focus()
  }
})
async function benchmark(kind) {
  if (!map || !mapIsCity) return
  const place = places.find(p => p.id === (kind === 'dense' ? 'ponte-di-rialto' : 'ponte-dell-accademia'))
  state.inspection = ''
  showApproach(place, 'first', {
    center: sceneLocation(place), zoom: kind === 'dense' ? 17.5 : 16.2, pitch: 55, bearing: -80,
  })
  const controller = new AbortController()
  measuring = controller
  $('notice').textContent = rt.running
  try {
    const report = await map.benchmark(controller.signal)
    if (controller.signal.aborted) return
    const result = { ...report, scenario: kind, place: place.id }
    $('dialog-content').innerHTML = `<h2>${h(rt.benchmarks)}</h2><p>${h(rt[kind])} · ${h(findEra().label)}</p>
      <h3>${h(result.fps)} FPS</h3><p>${h(rt.timings)} · ${h(result.medianMs)} / ${h(result.p95Ms)} / ${h(result.worstMs)}</p>
      <details><summary>${h(rt.raw)}</summary><pre id="orbit-result"></pre></details>`
    $('orbit-result').textContent = JSON.stringify(result, null, 2)
    $('notice').textContent = ''
    if (!infoControl.open) infoControl.showModal()
  } catch {
    if (!controller.signal.aborted) $('notice').textContent = rt.interrupted
  } finally {
    if (measuring === controller) measuring = undefined
  }
}
function showApproach(place, approach, fixedCamera = reviewCamera(place, approach, state.era), selection = {building:'', trace:''}) {
  state.building = selection.building
  state.trace = selection.trace
  infoControl.close()
  clearFrame()
  state.place = place.id
  state.chosenPlace = ''
  state.area = ''
  state.camera = fixedCamera
  ignoreMove = true
  map?.move(state.camera, state.frame)
  ignoreMove = false
  setSheet(false)
  setDetail(true)
  record(true)
  return refresh()
}
infoControl.addEventListener('submit', async (event) => {
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  event.preventDefault()
  // A layer chip submits its own value, so the clicked button joins the fields.
  const fields = new FormData(form, event.submitter)
  if (form.id === 'sample-form') {
    const option = form.querySelector('option:checked')
    if (!(option instanceof HTMLOptionElement)) return
    const disposition = inspector.fixedSampleDisposition(state.era, option.value)
    if (disposition) state.view = '3d'
    state.inspection = 'height'
    const target = giudecca1913Target(state.era, option.value)
    const center = target?.center ?? [Number(option.dataset.lng), Number(option.dataset.lat)]
    showApproach(nearestPlace(places, center), 'first', { center, zoom: 18, pitch: 42, bearing: target?.bearing ?? 15 },
      { building: option.value, trace: '' })
    if (disposition) {
      const opener = $('review-key').querySelector('[data-open-building]')
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
    return
  }
  if (form.id === 'trace-form') {
    const token = revision
    const feature = await findEditionTrace(fields.get('feature'), editionSlot(state.era))
    if (!feature || token !== revision || !form.isConnected || !infoControl.open) return
    const camera = map?.traceCamera(feature.bounds)
    if (!camera) return
    pendingTrace = undefined
    state.inspection = 'tracings'
    showApproach(nearestPlace(places, camera.center), 'route', camera, {building:'', trace:feature.id})
    const opener = $('review-key').querySelector('[data-open-trace]')
    if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    return
  }
  if (form.id === 'route-form') {
    const place = places.find(p => p.id === fields.get('stop'))
    if (place) showApproach(place, 'route')
  }
  if (form.id === 'inspection-form') {
    state.inspection = String(fields.get('inspection') || '')
    state.trace = ''
    state.building = ''
    infoControl.close()
    setSheet(false)
    record(true)
    refresh()
    if (findEra().mode === 'early') {
      const target = small.matches ? $('peek') : $('story').querySelector('[data-review]')
      if (target instanceof HTMLElement) target.focus({ preventScroll: true })
    }
  }
})
$('places-toggle').onclick = () => setList(!listOpen)
$('places-expand').onclick = () => {
  placesPinned = !(placesPinned || placesPeek)
  placesPeek = false
  try {
    localStorage.setItem(placesKey, placesPinned ? '1' : '0')
  } catch {
    // The choice lasts for this visit.
  }
  showPlaces()
}
queryControl.onfocus = () => {
  placesPeek = true
  showPlaces()
}
// A press outside the panel, or Tab out of it, folds a list that the search opened.
document.addEventListener('pointerdown', (event) => {
  if (!placesPeek || (event.target instanceof Element && event.target.closest('#places'))) return
  placesPeek = false
  showPlaces()
}, true)
$('places').addEventListener('focusout', (event) => {
  const next = event.relatedTarget
  if (!placesPeek || !(next instanceof Element) || $('places').contains(next)) return
  placesPeek = false
  showPlaces()
})
queryControl.oninput = placeList
queryControl.onchange = () => {
  if (queryControl.value.trim()) track('atlas_search_performed', { results: Number($('count').textContent) })
}
$('peek').onclick = () => {
  if (!small.matches) {
    setDetail(true)
    const hide = $('story').querySelector('[data-detail-hide]')
    if (hide instanceof HTMLElement) hide.focus()
    return
  }
  setSheet(!expanded)
  renderStory()
}
let startY
$('peek').onpointerdown = (e) => {
  startY = e.clientY
  $('peek').setPointerCapture(e.pointerId)
}
$('peek').onpointerup = (e) => {
  if (!small.matches || Math.abs(e.clientY - startY) < 25) return
  setSheet(e.clientY < startY)
  renderStory()
  $('peek').addEventListener('click', (e) => e.stopImmediatePropagation(), {
    capture: true,
    once: true,
  })
}
$('camera-toggle').onclick = () => {
  const open = $('tools').classList.toggle('open')
  $('camera-toggle').setAttribute('aria-expanded', String(open))
}
prevControl.onclick = () => chooseEra(eras[eras.indexOf(findEra()) - 1]?.id)
nextControl.onclick = () => chooseEra(eras[eras.indexOf(findEra()) + 1]?.id)
dateControl.onchange = () => chooseEra(dateControl.value)
scrubControl.oninput = () => {
  scrubbing = true
  const i = nearestStop(stops, Number(scrubControl.value))
  scrubControl.value = String(stops[i])
  if (eras[i].id !== state.era) chooseEra(eras[i].id, true)
}
// The track is scaled by year, so the keys step from edition to edition instead of along the track.
scrubControl.onkeydown = (event) => {
  const i = eras.indexOf(findEra())
  const next = { ArrowLeft: i - 1, ArrowDown: i - 1, PageDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, PageUp: i + 1,
    Home: 0, End: eras.length - 1 }[event.key]
  if (next === undefined) return
  event.preventDefault()
  if (eras[next] && next !== i) chooseEra(eras[next].id)
}
scrubControl.onchange = () => {
  scrubbing = false
  record(true)
}
const drag = $('divider')
const moveDivider = (e) => {
  const r = drag.parentElement.getBoundingClientRect()
  divider(((e.clientX - r.left) / r.width) * 100)
}
drag.onpointerdown = (e) => {
  drag.setPointerCapture(e.pointerId)
  moveDivider(e)
}
drag.onpointermove = (e) => {
  if (drag.hasPointerCapture(e.pointerId)) moveDivider(e)
}
drag.onpointerup = () => record(true)
drag.onkeydown = (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  divider(
    e.key === 'Home'
      ? 5
      : e.key === 'End'
        ? 95
        : state.split + (e.key === 'ArrowLeft' ? -5 : 5),
  )
  record(true)
}
$('share').onclick = async () => {
  const link = url().href
  track('atlas_link_shared', onScreen(state))
  try {
    await navigator.clipboard.writeText(link)
    $('notice').textContent = t.copied
    setTimeout(() => {
      $('notice').textContent = ''
    }, 2200)
  } catch {
    $('dialog-content').innerHTML =
      '<h2>' +
      t.shareLink +
      '</h2><input aria-label="' +
      t.shareLink +
      '" readonly>'
    const field = $('dialog-content').querySelector('input')
    field.value = link
    infoControl.showModal()
    field.select()
  }
}
// The VeniceXplorer account. Its chunk, with the AWS code, loads when the person opens it or holds a session.
let accountLoad
function loadAccount() {
  accountLoad ??= import('./account.js').catch(error => {
    accountLoad = undefined
    throw error
  })
  return accountLoad
}
function showUser(user, notice = '') {
  $('account').querySelector('span').textContent = user ? user.firstName : t.account.signIn
  $('account').title = user ? t.account.yours : t.account.signIn
  if (!notice) return
  $('notice').textContent = notice
  setTimeout(() => {
    if ($('notice').textContent === notice) $('notice').textContent = ''
  }, 2200)
}
$('account').onclick = () => loadAccount().then(
  module => module.openAccount(infoControl, $('dialog-content'), locale, showUser),
  () => showUser(null, t.account.unavailable),
)
if (hasStoredSession()) loadAccount().then(module => module.currentUser()).then(user => showUser(user), () => {})
infoControl.addEventListener('close', () => {
  if (!infoControl.open) traceDialog = false
})
window.addEventListener('popstate', () => {
  const previous = state
  const linked = readState(location.search, eras, allPlaces)
  // An entry made by an in-page link has no saved choices, so it keeps the current ones.
  state = restoreChoices(linked, history.state ?? savedChoices(previous))
  // Records and edition notes describe the place and readings that were on screen.
  const recordOutOfView = infoControl.querySelector('.review-panel, [data-edition-notes]') &&
    (previous.era !== state.era || previous.place !== state.place || previous.view !== state.view ||
      previous.reading !== state.reading || previous.water !== state.water ||
      previous.inscription !== state.inscription || previous.settlement !== state.settlement)
  const bovoloOutOfView = infoControl.querySelector('[data-bovolo-evidence]') &&
    (state.era !== bovolo.edition || state.view !== '3d')
  const sampleOutOfView = infoControl.querySelector('[data-santa-croce-sample]') &&
    (previous.building !== state.building || previous.era !== state.era || previous.view !== state.view)
  if (infoControl.open && (previous.terrainReference !== state.terrainReference || previous.arcades !== state.arcades || previous.crossing !== state.crossing || previous.houses !== state.houses || previous.harbour !== state.harbour ||
      previous.narthex !== state.narthex || previous.fosca !== state.fosca || previous.torcello !== state.torcello ||
      previous.batario !== state.batario || previous.cathedral !== state.cathedral || recordOutOfView || bovoloOutOfView || sampleOutOfView ||
      (traceDialog && (previous.era !== state.era || previous.trace !== state.trace)))) infoControl.close()
  restoreTrace()
  // A restored entry that sets a reading shows it, as the link does on load.
  if (setsReading(linked)) {
    const shown = /** @type {HTMLDetailsElement | null} */ ($('story').querySelector('details.readings'))
    if (shown) shown.open = true
    readingsOpen = true
  }
  ignoreMove = true
  map?.move(state.camera, state.frame)
  ignoreMove = false
  refresh()
  record(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && docsMenu.open) {
    docsMenu.open = false
    docsMenu.querySelector('summary')?.focus()
  }
  if (event.key === 'Escape' && listOpen) {
    setList(false)
    $('places-toggle').focus()
  }
  if (event.key === 'Escape' && placesPeek && !small.matches) {
    // Folding leaves only the search row, so focus on a result or link moves to the Places toggle.
    const active = document.activeElement
    placesPeek = false
    showPlaces()
    if (active && $('places').contains(active) && !active.closest('.search-row')) $('places-expand').focus()
  }
})
function positionSheet() {
  const host = small.matches
    ? $('sheet-slot')
    : document.querySelector('.stage')
  host.append($('detail'))
}
small.addEventListener('change', () => {
  positionSheet()
  positionReviewButton()
  setList(false)
  placesPeek = false
  showPlaces()
  setSheet(false)
  renderStory()
})
// The scene reports busy until it has drawn, so the uniform-grade line hides while it loads and reads the finished view.
new MutationObserver(() => noteUniformGrade()).observe($('geography'), { attributes: true, attributeFilter: ['aria-busy'] })
showPlaces()
positionSheet()
restoreTrace()
record(false)
refresh()
document.documentElement.classList.add('ready')
