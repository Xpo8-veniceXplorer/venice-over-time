import { detailedSiteIds, evidenceEditionIds, featureEvidence } from './city-evidence.js'
import { contributingGuides, repository } from './contribute.js'
import { copy } from './copy.js'
import { allPlaces, editions, placesForEra } from './catalog.js'
import { datasetCredits, noticesFile, noticesLabel } from './map-credits.js'
import { escape, icon, illustration } from './markup.js'
import { releasePath } from './release-path.js'
import { researchLink } from './research-links.js'
import { eraBands, timelinePositions } from './timeline.js'

export { escape, icon, illustration, placeIcon } from './markup.js'

export function thumbnail(era, prefix = releasePath('')) {
  if (era.thumbnail)
    return '<img alt="" loading="lazy" src="' + escape(prefix + era.thumbnail) + '">'
  return illustration(era.mode === 'today' ? 'th-today' : 'th-1729', prefix)
}
function datedForms(place, locale, prefix) {
  if (!detailedSiteIds.includes(place.id)) return ''
  const it = locale === 'it'
  return `<details><summary>${it ? 'Forme ricostruite e gradi' : 'Reconstructed forms and grades'}</summary><ul>${editions(locale).filter(era => evidenceEditionIds.includes(era.id)).map(era => {
    const record = featureEvidence(era.id, place.id)
    const attributes = Object.values(record.attributes)
    const labels = it ? ['Posizione','Sagoma in pianta','Altezza','Tetto','Aspetto','Data'] : ['Position','Footprint','Height','Roof','Appearance','Date']
    const href = prefix + (it ? '/it/' : '/') + '?view=3d&amp;era=' + era.id + '&amp;place=' + place.id
    return `<li><a href="${href}">${escape(era.label)}</a> · ${escape(record.form[locale])}<br><small>${attributes.map((a,i) => labels[i] + ' ' + a.grade).join(' · ')}</small></li>`
  }).join('')}</ul></details>`
}

export function reader(locale, prefix = '') {
  const t = copy[locale]
  const eras = editions(locale)
  const atlasPath = prefix + (locale === 'it' ? '/it/' : '/')
  const earlyEras = eras.filter(era => era.mode === 'early')
  const firstEra = new Map()
  const earlyObservations = new Map()
  for (const era of earlyEras) {
    for (const place of placesForEra(era, locale)) {
      if (!firstEra.has(place.id)) firstEra.set(place.id, { era, place })
      if (!place.id.startsWith('early-')) continue
      if (!earlyObservations.has(place.id)) earlyObservations.set(place.id, new Set())
      for (const observation of place.observations) earlyObservations.get(place.id).add(observation)
    }
  }
  return `<section id="reader" tabindex="-1"><header><div><h2>${t.all}</h2><p>${t.indexNote}</p></div><a href="#app">${t.return}</a></header>
    <nav aria-labelledby="reader-timeline"><h2 id="reader-timeline">${t.timeline}</h2><ol>${eras.map(era =>
      `<li><a href="${escape(atlasPath)}?era=${escape(era.id)}">${escape(era.label)} · ${escape(era.title)}</a>
      · <a href="${escape(era.url)}" aria-label="${t.source} · ${escape(era.label)}">${t.source}</a>
      · <a href="${escape(atlasPath)}dates/${escape(era.id)}/" aria-label="${t.aboutDate} · ${escape(era.label)}">${t.aboutDate}</a></li>`
    ).join('')}</ol></nav>
    <div class="reader-grid">${allPlaces.map(record => {
      const first = firstEra.get(record.id)
      const era = first?.era
      const place = record.id.startsWith('early-') && first ? first.place : record
      const observations = earlyObservations.has(place.id)
        ? [...earlyObservations.get(place.id)].sort((a, b) => a.year - b.year)
        : place.observations
      const link = era ? atlasPath + '?view=flat&amp;era=' + era.id + '&amp;place=' + place.id : ''
      return `<article id="read-${escape(place.id)}"><small>${escape(place.district)}</small><h2><a href="${escape(atlasPath)}places/${escape(place.id)}/">${escape(place.name)}</a></h2>
    <p>${link ? `<a href="${link}">${escape(t.map)} · ${escape(era.label)}</a> · ` : ''}${researchLink('place', { place: place.id }, locale)}</p>
    ${observations.map((o) => `<section><h3>${escape(o.dateLabel?.[locale] ?? o.year)} · ${escape(o.title[locale])}</h3><p>${escape(o.text[locale])}</p><a href="${escape(o.url)}">${escape(locale === 'it' ? o.sourceIt ?? o.source : o.source)}</a>${(o.citations ?? []).map(source => ` <a href="${escape(source.url)}">${escape(source.title[locale])}</a>`).join('')}</section>`).join('')}${datedForms(place, locale, prefix)}</article>`
    }).join('')}</div>
    <p>${t.osm} · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a> · ${datasetCredits.map(({ url, credit, licence }) =>
    `<a href="${url}">${credit[locale]}</a> (<a href="${licence.url}">${licence.name}</a>)`).join(' · ')} · <a href="${prefix}/${noticesFile}">${noticesLabel[locale]}</a></p></section>`
}
export function shell(locale, prefix = '') {
  const t = copy[locale]
  const eras = editions(locale)
  const modes = ['3d', 'flat', 'print', 'historic', 'split', 'today']
  const shellIcon = (name) => icon(name, prefix)
  const tool = (id, symbol) =>
    `<button type="button" data-camera="${id}" aria-label="${t[id]}" title="${t[id]}${t.keys[id] ? ` (${t.keys[id]})` : ''}">${shellIcon(symbol)}</button>`
  const tools = (label, ...buttons) => `<div class="camera-group" role="group" aria-label="${label}">${buttons.join('')}</div>`
  // The slider places each edition by its year, and the era bands below it share that scale.
  const stops = timelinePositions(eras.map(era => era.year))
  const bands = eraBands(eras)
  const shortLabel = era => era.label.split(' · ')[0]
  const bandEdge = k => k === 0 ? 0 : k === bands.length ? 1 : (stops[bands[k - 1].last] + stops[bands[k].first]) / 2
  return `<div id="app"><a class="skip" href="#reader">${t.reader}</a>
    <header class="mast"><div class="brand"><a class="brand-mark" href="https://venicexplorer.com/"><picture><source media="(max-width: 1040px)" srcset="${prefix}/vx-pin.svg"><img src="${prefix}/vx-logo.png" alt="VeniceXplorer" width="94" height="40"></picture></a><div><h1>${t.title}</h1><p>${t.releaseStatus}<span class="subtitle"> · ${eras[0].year}–${t.today}</span></p></div></div>
    <nav class="sections" aria-label="${t.sections}"><a class="section-tab" href="${prefix + (locale === 'en' ? '/' : '/it/')}" aria-current="page">${shellIcon('map')}${t.map}</a><a class="section-tab" href="research/">${shellIcon('book')}${t.research}</a><a class="section-tab" href="about/">${shellIcon('info')}${t.about}</a></nav>
    <div class="segments" role="group" aria-label="${t.mode}">${modes.map((mode) => `<button data-mode="${mode}">${t[mode]}</button>`).join('')}</div>
    <div class="mast-actions"><a id="lang" href="${prefix + (locale === 'en' ? '/it/' : '/')}" lang="${locale === 'en' ? 'it' : 'en'}" aria-label="${locale === 'en' ? 'Italiano' : 'English'}">${shellIcon('globe')}${locale === 'en' ? 'IT' : 'EN'}</a><button id="share">${shellIcon('share')}<span>${t.share}</span></button><a class="contribute" href="${contributingGuides[locale]}" target="_blank" rel="noopener" aria-label="${t.contribute}">${shellIcon('github')}<span>${t.contribute}</span></a><a class="github" href="${repository}" target="_blank" rel="noopener" aria-label="GitHub" title="GitHub">${shellIcon('github')}</a><details class="docs-menu" id="docs-menu"><summary><span>${t.docsMenu}</span>${shellIcon('cd')}</summary><nav aria-label="${t.docsMenu}"><a href="#reader"><b>${t.reader}</b></a><a href="${repository}/tree/main/docs" target="_blank" rel="noopener"><b>${t.docsProject}</b><small>${t.docsProjectNote}</small></a><a href="${contributingGuides[locale]}" target="_blank" rel="noopener"><b>${t.contribute}</b><small>${t.docsContributing}</small></a><a href="${repository}" target="_blank" rel="noopener"><b>GitHub</b><small>${t.docsGithubNote}</small></a><a href="${prefix}/${noticesFile}"><b>${noticesLabel[locale]}</b></a></nav></details><button id="account" type="button" title="${t.account.signIn}">${shellIcon('user')}<span>${t.account.signIn}</span></button></div></header>
    <main class="stage"><div id="geography" aria-label="${t.map}"></div><div id="print" hidden></div><div class="map-wash"></div>
      <div id="divider" role="slider" tabindex="0" aria-label="${t.comparison}" aria-valuemin="5" aria-valuemax="95"><span>${shellIcon('cl')}<i></i>${shellIcon('cr')}</span></div>
      <div class="map-tags"><span id="historic-tag"></span><span id="today-tag">${t.today}</span></div>
      <button id="places-toggle" aria-controls="places" aria-expanded="false">${shellIcon('list')}${t.places}${shellIcon('search')}</button>
      <aside id="places" class="card"><header><h2>${t.places}</h2><output id="count" aria-label="${t.results}"></output><button class="mobile-close" aria-label="${t.close}">${shellIcon('x')}</button></header>
        <div class="search-row"><label class="search">${shellIcon('search')}<input id="query" type="search" placeholder="${t.search}" aria-label="${t.search}"></label><button id="places-expand" type="button" aria-controls="place-list" aria-expanded="false" aria-label="${t.places}" title="${t.placesList}">${shellIcon('list')}${shellIcon('cd')}</button></div>
        <div id="place-list"></div><a class="reader-link" href="#reader">${shellIcon('book')}${t.reader}</a></aside>
      <div id="tools"><button id="camera-toggle" aria-controls="camera-menu" aria-expanded="false" title="${t.camera}" aria-label="${t.camera}">${shellIcon('tiltu')}</button>
        <div id="camera-menu">${tools(t.zoom, tool('in', 'plus'), tool('out', 'minus'))}${tools(t.turn, tool('left', 'turnl'), tool('right', 'turnr'))}${tools(t.tilt, tool('up', 'tiltu'), tool('down', 'tiltd'), tool('flat', 'flat'))}${tools(t.view, tool('fit', 'near'), tool('reset', 'fit'))}</div>
        <button id="people-toggle" type="button" aria-pressed="true" aria-label="${t.people}" title="${t.people}">${shellIcon('people')}</button>
        <button data-camera="north" class="compass" aria-label="${t.north}" title="${t.north}"><b>N</b><i></i></button><output id="angles"></output></div>
      <aside id="detail" class="card"><button id="peek" aria-expanded="false"></button><div id="story"></div></aside>
      <aside id="review-key" hidden></aside>
      <p id="map-status" role="status" hidden></p>
      <p id="scene-loading" role="status" hidden>${t.sceneLoading}</p>
      <button class="survey-credit" id="survey-credit" data-info></button>
    </main>
    <footer class="dock"><div class="dock-heading"><div><span class="rule"></span><h2>${t.timeline}</h2></div><label>${t.date} <select id="date">${eras.map((era) => `<option value="${escape(era.id)}">${escape(era.label)} · ${escape(era.title)}</option>`).join('')}</select></label>
      <button id="split-today" type="button" hidden aria-pressed="false" aria-controls="divider" aria-label="${t.splitToday}" title="${t.move}">${shellIcon('swap')}${t.compareToday}</button></div>
      <div class="rail"><button id="prev" class="step" aria-label="${t.prev}">${shellIcon('cl')}</button><div id="chips">${eras.map((era) => `<button class="chip" data-era="${escape(era.id)}"><span class="chip-image">${thumbnail(era, prefix)}</span><span class="chip-type"><b>${escape(era.label)}</b><small>${escape(era.title)}</small></span></button>`).join('')}</div>
      <button id="next" class="step" aria-label="${t.next}">${shellIcon('cr')}</button></div>
      <label class="scrub"><span class="sr">${t.range}</span><input id="scrub" type="range" min="0" max="1000" step="1"></label>
      <div class="era-bands">${stops.map(stop => `<i style="--at:${stop.toFixed(4)}"></i>`).join('')}${bands.map((band, k) => {
        const range = band.first === band.last ? shortLabel(eras[band.first]) : shortLabel(eras[band.first]) + '–' + shortLabel(eras[band.last])
        return `<span style="--from:${bandEdge(k).toFixed(4)};--to:${bandEdge(k + 1).toFixed(4)}" title="${escape(t.bands[band.id] + ' · ' + range)}"><b>${escape(t.bands[band.id])}</b> <small>${escape(range)}</small></span>`
      }).join('')}</div>
    </footer><div id="sheet-slot"></div><dialog id="info"><button class="dismiss" aria-label="${t.close}">${shellIcon('x')}</button><div id="dialog-content"></div></dialog>
    <div id="notice" role="status"></div></div>`
}
