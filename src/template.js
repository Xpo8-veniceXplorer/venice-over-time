import { detailedSiteIds, evidenceEditionIds, featureEvidence } from './city-evidence.js'
import { copy } from './copy.js'
import { allPlaces, editions, placesForEra } from './catalog.js'
import { releasePath } from './release-path.js'

export function escape(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ],
  )
}
export const icon = (name, prefix = releasePath('')) =>
  '<svg class="icon" aria-hidden="true"><use href="' + prefix + '/pocket.svg#i-' +
  name +
  '"></use></svg>'
export const illustration = (id, prefix = releasePath('')) =>
  '<svg class="illustration" aria-hidden="true"><use href="' + prefix + '/pocket.svg#' +
  id +
  '" width="100%" height="100%"></use></svg>'
export function placeIcon(place) {
  if (['site', 'edge', 'locator', 'future-site'].includes(place.type)) return 'cols'
  if (/rialto|ponte|bridge/.test(place.id)) return 'bridge'
  if (/arsenale|porto|dogana/.test(place.id)) return 'anchor'
  if (/stazione|lucia/.test(place.id)) return 'train'
  if (/chiesa|santa|san-|madonna|redentore/.test(place.id)) return 'church'
  return 'cols'
}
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
  return `<section id="reader" tabindex="-1"><header><div><h1>${t.all}</h1><p>${t.indexNote}</p></div><a href="#app">${t.return}</a></header>
    <nav aria-labelledby="reader-timeline"><h2 id="reader-timeline">${t.timeline}</h2><ol>${eras.map(era =>
      `<li><a href="${escape(atlasPath)}?era=${escape(era.id)}">${escape(era.label)} · ${escape(era.title)}</a>
      · <a href="${escape(era.url)}" aria-label="${t.source} · ${escape(era.label)}">${t.source}</a></li>`
    ).join('')}</ol></nav>
    <div class="reader-grid">${allPlaces.map(record => {
      const first = firstEra.get(record.id)
      const era = first?.era
      const place = record.id.startsWith('early-') && first ? first.place : record
      const observations = earlyObservations.has(place.id)
        ? [...earlyObservations.get(place.id)].sort((a, b) => a.year - b.year)
        : place.observations
      const link = era ? atlasPath + '?view=flat&amp;era=' + era.id + '&amp;place=' + place.id : ''
      return `<article id="read-${escape(place.id)}"><small>${escape(place.district)}</small><h2>${escape(place.name)}</h2>
    ${link ? `<p><a href="${link}">${escape(t.map)} · ${escape(era.label)}</a></p>` : ''}
    ${observations.map((o) => `<section><h3>${escape(o.dateLabel?.[locale] ?? o.year)} · ${escape(o.title[locale])}</h3><p>${escape(o.text[locale])}</p><a href="${escape(o.url)}">${escape(o.source)}</a>${(o.citations ?? []).map(source => ` <a href="${escape(source.url)}">${escape(source.title[locale])}</a>`).join('')}</section>`).join('')}${datedForms(place, locale, prefix)}</article>`
    }).join('')}</div>
    <p>${t.osm} · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p></section>`
}
export function shell(locale, prefix = '') {
  const t = copy[locale]
  const eras = editions(locale)
  const modes = ['3d', 'flat', 'print', 'historic', 'split', 'today']
  const shellIcon = (name) => icon(name, prefix)
  const tool = (id, symbol) =>
    `<button type="button" data-camera="${id}" aria-label="${t[id]}" title="${t[id]}">${shellIcon(symbol)}</button>`
  return `<div id="app"><a class="skip" href="#reader">${t.reader}</a>
    <header class="mast"><div class="brand"><span class="brand-mark">${illustration('mini-1729', prefix)}</span><div><h1>${t.title}</h1><p>${t.releaseStatus}<span class="subtitle"> · ${eras[0].year}–${t.today}</span></p></div></div>
    <div class="segments" role="group" aria-label="${t.mode}">${modes.map((mode) => `<button data-mode="${mode}">${t[mode]}</button>`).join('')}</div>
    <div class="mast-actions"><a id="lang" href="${prefix + (locale === 'en' ? '/it/' : '/')}" lang="${locale === 'en' ? 'it' : 'en'}" aria-label="${locale === 'en' ? 'Italiano' : 'English'}">${shellIcon('globe')}${locale === 'en' ? 'IT' : 'EN'}</a><button id="share">${shellIcon('share')}<span>${t.share}</span></button></div></header>
    <main class="stage"><div id="geography" aria-label="${t.map}"></div><div id="print" hidden></div><div class="map-wash"></div>
      <div id="divider" role="slider" tabindex="0" aria-label="${t.comparison}" aria-valuemin="5" aria-valuemax="95"><span>${shellIcon('cl')}<i></i>${shellIcon('cr')}</span></div>
      <div class="map-tags"><span id="historic-tag"></span><span id="today-tag">${t.today}</span></div>
      <button id="places-toggle" aria-controls="places" aria-expanded="false">${shellIcon('list')}${t.places}${shellIcon('search')}</button>
      <aside id="places" class="card"><header><h2>${t.places}</h2><output id="count" aria-label="${t.results}"></output><button class="mobile-close" aria-label="${t.close}">${shellIcon('x')}</button></header>
        <label class="search">${shellIcon('search')}<input id="query" type="search" placeholder="${t.search}" aria-label="${t.search}"></label>
        <div id="place-list"></div><a class="reader-link" href="#reader">${shellIcon('book')}${t.reader}</a></aside>
      <div id="tools"><button id="camera-toggle" aria-controls="camera-menu" aria-expanded="false" title="${t.camera}" aria-label="${t.camera}">${shellIcon('tiltu')}</button>
        <div id="camera-menu">${tool('in', 'plus')}${tool('out', 'minus')}${tool('left', 'turnl')}${tool('right', 'turnr')}${tool('up', 'tiltu')}${tool('down', 'tiltd')}${tool('flat', 'flat')}${tool('fit', 'near')}</div>
        <button data-camera="north" class="compass" aria-label="${t.north}" title="${t.north}"><b>N</b><i></i></button><output id="angles"></output></div>
      <aside id="detail" class="card"><button id="peek" aria-expanded="false"></button><div id="story"></div></aside>
      <aside id="review-key" hidden></aside>
      <p id="map-status" role="status" hidden></p>
      <button class="survey-credit" id="survey-credit" data-info></button><div class="map-credit" id="map-credit"><span id="regional-credit" hidden><a href="https://gaia.arpa.veneto.it/layers/geonode:v_edifici">CTRN · ARPA Veneto</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a> · </span><span class="map-credit-label">${t.authors}</span> <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a><span id="modern-credit" hidden> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a></span></div>
    </main>
    <footer class="dock"><div class="dock-heading"><div><span class="rule"></span><h2>${t.timeline}</h2></div><label>${t.date} <select id="date">${eras.map((era) => `<option value="${escape(era.id)}">${escape(era.label)} · ${escape(era.title)}</option>`).join('')}</select></label></div>
      <div class="rail"><button id="prev" class="step" aria-label="${t.prev}">${shellIcon('cl')}</button><div id="chips">${eras.map((era) => `<button class="chip" data-era="${escape(era.id)}"><span class="chip-image">${thumbnail(era, prefix)}</span><span class="chip-type"><b>${escape(era.label)}</b><small>${escape(era.title)}</small></span></button>`).join('')}</div>
      <button id="next" class="step" aria-label="${t.next}">${shellIcon('cr')}</button></div>
      <label class="scrub"><span class="sr">${t.range}</span><input id="scrub" type="range" min="0" max="${eras.length - 1}" step="1"></label>
    </footer><div id="sheet-slot"></div><dialog id="info"><button class="dismiss" aria-label="${t.close}">${shellIcon('x')}</button><div id="dialog-content"></div></dialog>
    <div id="notice" role="status"></div></div>`
}
