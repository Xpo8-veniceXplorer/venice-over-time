import OpenSeadragon from 'openseadragon'
import woodcutControls from '../research/data/woodcut-controls.json' with { type: 'json' }
import { campoBridges, printLabels } from './print-readings.js'
import { modernStyle } from './modern.js'
import { releasePath } from './release-path.js'
import { icon } from './markup.js'
import './print.css'

// Fractions of the uncropped Cleveland impression.
const { proof, points: controls } = woodcutControls
const points = controls.filter(({ marker }) => marker).map(({ id, name, pixel: [x, y] }) => ({
  id, name, x: x / proof.width, y: y / proof.height,
}))

// Present-day names traced by the Venice Project Center (research/data/woodcut-labels.json). Labels of a lower
// tier come first and win where two would overlap. Each tier appears once the print is shown at least this
// many screen pixels per proof pixel, so the whole print keeps only its main churches.
const tierScale = [0.5, 1, 1.8]
const tiers = { church: 0, scuola: 0, canal: 1, 'bell-tower': 1, convent: 1, campo: 1, peak: 2, bridge: 2, 'filled-canal': 2, wellhead: 2, flagstaff: 2 }
const mainCanals = new Set(['Grand Canal', 'Cannaregio Canal'])
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase()
// On the print a church, convent or bell tower shows only its dedication; the dot's shape gives the kind.
const dedication = /^(?:(?:Church|Convent|Bell tower) of (?:the )?|(?:Chiesa|Convento|Campanile) (?:di|dei|della|delle|del|dello) |(?:Chiesa|Convento|Campanile) dell')/

const words = {
  en: {
    print: '1500 woodcut of Venice. Use the arrow keys to pan and + or − to zoom.',
    zoomIn: 'Zoom in on the print', zoomOut: 'Zoom out of the print', fit: 'Whole print',
    locator: 'Modern locator', link: 'Open in OpenStreetMap', unknown: 'Unlocated on this print',
    failed: 'Print detail unavailable.', mapFailed: 'Modern map unavailable.',
    alt: 'Six-sheet bird’s-eye woodcut of Venice, seen from the lagoon toward the Alps.',
    names: 'Names', namesTitle: 'Show present-day names on the print', find: 'Find a name on the print',
    findShort: 'Find a name', none: 'No names match.', shown: 'Shown on the print:', closer: 'Zoom in to read the names.',
    namesCredit: 'Present-day names · Venice Project Center · CC0',
  },
  it: {
    print: 'Xilografia di Venezia del 1500. Sposta la veduta con le frecce e usa + o − per lo zoom.',
    zoomIn: 'Ingrandisci la stampa', zoomOut: 'Riduci la stampa', fit: 'Intera stampa',
    locator: 'Mappa di oggi', link: 'Apri in OpenStreetMap', unknown: 'Posizione sulla stampa non identificata',
    failed: 'Dettaglio della stampa non disponibile.', mapFailed: 'Mappa di oggi non disponibile.',
    alt: 'Veduta di Venezia a volo d’uccello in sei fogli, dalla laguna verso le Alpi.',
    names: 'Nomi', namesTitle: 'Mostra sulla stampa i nomi di oggi', find: 'Cerca un nome sulla stampa',
    findShort: 'Cerca un nome', none: 'Nessun nome corrisponde.', shown: 'Mostrato sulla stampa:', closer: 'Ingrandisci per leggere i nomi.',
    namesCredit: 'Nomi di oggi · Venice Project Center · CC0',
  },
}

export function mountPrint(container, {place, locale, onSelect}) {
  const t = words[locale] || words.en
  const root = document.createElement('section')
  root.className = 'woodcut'
  root.innerHTML = `
    <div class="woodcut-window"><img class="woodcut-overview" src="${releasePath('/prints/1500-v1/9/0_0.webp')}" alt="${t.alt}"></div>
    <div class="woodcut-plane"></div>
    <div class="woodcut-tools">
      <button type="button" disabled data-zoom="1.6" aria-label="${t.zoomIn}" title="${t.zoomIn}">${icon('plus')}</button>
      <button type="button" disabled data-zoom="0.625" aria-label="${t.zoomOut}" title="${t.zoomOut}">${icon('minus')}</button>
      <button type="button" disabled data-fit>${icon('fit')}<span>${t.fit}</span></button>
    </div>
    <div class="woodcut-side">
      <div class="woodcut-find">
        <div class="woodcut-find-row">
          <label class="woodcut-search">${icon('search')}<input type="search" disabled autocomplete="off" spellcheck="false" placeholder="${t.findShort}" aria-label="${t.find}"></label>
          <button type="button" class="woodcut-names" disabled aria-pressed="true" title="${t.namesTitle}">${icon('list')}<span>${t.names}</span></button>
        </div>
        <ul class="woodcut-results" hidden></ul>
        <small class="woodcut-closer" hidden>${t.closer}</small>
        <a class="woodcut-names-credit" href="https://github.com/veniceprojectcenter/VPC_Cartography" target="_blank" rel="noreferrer">${t.namesCredit}</a>
        <div class="woodcut-live" role="status"></div>
      </div>
      <p class="woodcut-note" role="status" hidden></p>
    </div>
    <details class="woodcut-locator">
      <summary>${icon('near')}<span>${t.locator}</span></summary>
      <div class="woodcut-map"></div>
      <a class="woodcut-place" target="_blank" rel="noreferrer"></a>
      <small class="woodcut-map-credit"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a></small>
    </details>
    <a class="woodcut-credit" href="https://www.clevelandart.org/art/1949.565" target="_blank" rel="noreferrer">Jacopo de’ Barbari · Cleveland Museum of Art · CC0</a>`
  container.replaceChildren(root)

  const plane = /** @type {HTMLDivElement} */ (root.querySelector('.woodcut-plane'))
  const frame = root.querySelector('.woodcut-window')
  const note = root.querySelector('p')
  const buttons = root.querySelector('.woodcut-tools').querySelectorAll('button')
  const locator = root.querySelector('details')
  const mapHost = locator.querySelector('div')
  const placeLink = /** @type {HTMLAnchorElement} */ (locator.querySelector('.woodcut-place'))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const find = root.querySelector('.woodcut-find')
  const query = /** @type {HTMLInputElement} */ (find.querySelector('input'))
  const namesButton = /** @type {HTMLButtonElement} */ (find.querySelector('.woodcut-names'))
  const results = find.querySelector('ul')
  const live = find.querySelector('.woodcut-live')
  const closer = /** @type {HTMLElement} */ (find.querySelector('.woodcut-closer'))
  const labels = printLabels.map(label => ({
    ...label, text: label.name[locale] ?? label.name.en, key: fold(label.name.en + ' ' + label.name.it),
    short: (label.name[locale] ?? label.name.en).replace(dedication, ''),
    tier: mainCanals.has(label.name.en) || label.vpc === '1217' ? 0 : tiers[label.type],
    element: /** @type {HTMLSpanElement | null} */ (null), location: null, point: null, width: 0,
  })).sort((a, b) => a.tier - b.tier)
  /** @type {HTMLDivElement | null} */
  let layer = null
  let namesOn = true
  let chosenLabel = null
  let selected = place
  let disposed = false
  let map
  let marker
  let loadingLocator = false
  let printFailed = false
  // Whether the view is headed for the whole print, so a resize can fit it again.
  let whole = false
  // OpenSeadragon moves the view itself while it resizes; those moves do not count.
  let resizing = false
  const overlays = []
  const crossings = []
  // The print fills the stage under the floating cards. Its whole-print view
  // fits the open window between them, which print.css lays out.
  function margins() {
    const outer = root.getBoundingClientRect()
    const inner = frame.getBoundingClientRect()
    return {
      left: inner.left - outer.left, top: inner.top - outer.top,
      right: outer.right - inner.right, bottom: outer.bottom - inner.bottom,
    }
  }
  const viewer = OpenSeadragon({
    element: plane, drawer: 'canvas', showNavigationControl: false,
    keyboardNavEnabled: true, constrainDuringPan: true, visibilityRatio: 0.7,
    animationTime: reduced ? 0 : 0.6, springStiffness: 7.5, blendTime: reduced ? 0 : 0.25,
    minZoomImageRatio: 0.9, maxZoomPixelRatio: 2,
    tileSources: {
      width: 8192, height: 3943, tileSize: 1024, tileOverlap: 0, minLevel: 9, maxLevel: 13,
      getTileUrl: (z, x, y) => releasePath(`/prints/1500-v1/${z}/${x}_${y}.webp`),
    },
  })
  viewer.canvas.setAttribute('aria-label', t.print)
  const lookup = () => overlays.find(item => item.id === selected.id)

  function report() {
    const message = printFailed ? t.failed : chosenLabel?.note?.[locale] ?? (points.some(point => point.id === selected.id) ? '' : t.unknown)
    note.textContent = message
    note.hidden = !message
  }

  function positionPins() {
    const chosen = lookup()
    const occupied = []
    const ordered = chosen ? [chosen, ...overlays.filter(pin => pin !== chosen)] : overlays
    // Pins outside the open window or under a shown card sit behind the cards;
    // the Places list still reaches them.
    const { left, top, right, bottom } = margins()
    const area = plane.getBoundingClientRect()
    const cards = [...document.querySelectorAll('#places, #detail'), find]
      .filter(card => card instanceof HTMLElement && card.offsetParent && getComputedStyle(card).visibility !== 'hidden')
      .map(card => card.getBoundingClientRect())
    for (const pin of ordered) {
      const position = viewer.viewport.pixelFromPoint(pin.location, true)
      // A close-up reveals the adjacent buildings in San Marco. At city scale they overlap.
      const visible = occupied.every(other => position.distanceTo(other) >= 40)
      const [x, y] = [area.left + position.x, area.top + position.y]
      const open = position.x >= left && position.x <= area.width - right && position.y >= top &&
        position.y <= area.height - bottom && !cards.some(card => x >= card.left && x <= card.right && y >= card.top && y <= card.bottom)
      pin.button.style.visibility = visible ? 'visible' : 'hidden'
      if (!open && document.activeElement === pin.button) viewer.canvas.focus()
      pin.button.tabIndex = open ? 0 : -1
      pin.button.setAttribute('aria-pressed', String(pin === chosen))
      if (visible) occupied.push(position)
    }
  }

  function focus(immediately = true) {
    const target = lookup()
    if (target) {
      const zoom = Math.min(viewer.viewport.getMaxZoom(), Math.max(4, viewer.viewport.getHomeZoom() * 4))
      viewer.viewport.zoomTo(zoom, null, immediately)
      viewer.viewport.panTo(target.location, immediately)
      viewer.viewport.applyConstraints(immediately)
    } else {
      viewer.viewport.goHome(immediately)
    }
    positionPins()
  }

  // Labels keep clear of each other and of the visible pins, in tier order. A label chosen in the search
  // always shows, even with the names turned off.
  function layoutLabels() {
    if (!layer) return
    const scale = viewer.world.getItemAt(0).viewportToImageZoom(viewer.viewport.getZoom(true)) * 8192 / proof.width
    const { clientWidth: width, clientHeight: height } = viewer.container
    const shown = labels.filter(label => {
      if (label !== chosenLabel && !(namesOn && scale >= tierScale[label.tier])) return false
      label.point = viewer.viewport.pixelFromPoint(label.location, true)
      return label.point.x > -20 && label.point.x < width && label.point.y > -10 && label.point.y < height + 10
    })
    // A chosen label shows its full name. Measure new or changed labels in a single layout pass.
    const changed = shown.filter(label => label.element?.textContent !== (label === chosenLabel ? label.text : label.short))
    for (const label of changed) {
      if (!label.element) {
        label.element = document.createElement('span')
        label.element.className = 'woodcut-label'
        label.element.dataset.type = label.type
        layer.append(label.element)
      }
      // Measure the name on one line, without the chosen label's wrapping.
      label.element.classList.remove('is-chosen', 'is-flipped')
      label.element.style.maxWidth = ''
      label.element.textContent = label === chosenLabel ? label.text : label.short
      label.element.hidden = false
    }
    for (const label of changed) label.width = label.element.offsetWidth
    const boxes = overlays.filter(pin => pin.button.style.visibility !== 'hidden').flatMap(pin => {
      const { x, y } = viewer.viewport.pixelFromPoint(pin.location, true)
      return pin === lookup() ? [[x - 14, y - 14, x + 14, y + 14], [x - 80, y + 8, x + 80, y + 40]] : [[x - 12, y - 12, x + 12, y + 12]]
    })
    // At three screen pixels per proof pixel even the closest rings stay separate.
    const showCrossings = chosenLabel?.crossings && scale >= 3
    for (const { element, location } of crossings) {
      element.hidden = !showCrossings
      if (!showCrossings) continue
      const { x, y } = viewer.viewport.pixelFromPoint(location, true)
      element.style.transform = `translate(${x - 3}px, ${y - 3}px)`
      boxes.push([x - 8, y - 8, x + 8, y + 8])
    }
    const placed = new Set()
    for (const label of chosenLabel && shown.includes(chosenLabel) ? [chosenLabel, ...shown] : shown) {
      if (placed.has(label)) continue
      const { x, y } = label.point
      if (label === chosenLabel) {
        // The full name flips to the left of its dot, or wraps, rather than run past the edge of the view.
        // Leave the row of five marked arches visible beside its name.
        const gap = showCrossings ? 24 : 0
        const right = width - x + 8 - gap
        const left = x + 8 - gap
        const flip = label.width > right && left > right
        label.element.classList.add('is-chosen')
        label.element.classList.toggle('has-crossings', Boolean(showCrossings))
        label.element.classList.toggle('is-flipped', flip)
        label.element.style.maxWidth = label.width > Math.max(left, right) ? `${Math.floor(Math.max(left, right)) - 4}px` : ''
        const { offsetWidth: w, offsetHeight: h } = label.element
        const start = flip ? x + 8 - w - gap : x - 8 + gap
        boxes.push([start - 2, y - 11, start + w + 2, y - 10 + h + 1])
        placed.add(label)
        label.element.style.transform = `translate(${Math.round(start)}px, ${Math.round(y - 10)}px)`
        continue
      }
      const box = [x - 10, y - 11, x - 6 + label.width, y + 11]
      if (boxes.some(other => box[0] < other[2] && box[2] > other[0] && box[1] < other[3] && box[3] > other[1])) continue
      boxes.push(box)
      placed.add(label)
      label.element.style.transform = `translate(${Math.round(x - 8)}px, ${Math.round(y - 10)}px)`
    }
    for (const label of labels) {
      if (!label.element) continue
      label.element.hidden = !placed.has(label)
      label.element.classList.toggle('is-chosen', label === chosenLabel)
      if (label !== chosenLabel) { label.element.classList.remove('is-flipped'); label.element.style.maxWidth = '' }
    }
    closer.hidden = !namesOn || scale >= tierScale[0]
  }

  // Search both languages. Names with a word starting with the first term come first, then lower tiers.
  function matches(text) {
    const terms = fold(text).split(/\s+/).filter(Boolean)
    if (!terms.length) return []
    const starts = label => fold(label.text).split(/[\s(,]+/).some(word => word.startsWith(terms[0])) ? 0 : 1
    return labels.filter(label => terms.every(term => label.key.includes(term)))
      .map(label => ({ label, rank: starts(label) }))
      .sort((a, b) => a.rank - b.rank || a.label.tier - b.label.tier || a.label.text.length - b.label.text.length ||
        a.label.text.localeCompare(b.label.text, locale))
      .slice(0, 8).map(({ label }) => label)
  }

  function showResults() {
    const found = matches(query.value)
    results.replaceChildren(...(found.length ? found : [null]).map(label => {
      const item = document.createElement('li')
      if (!label) { item.textContent = t.none; return item }
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label.text
      button.addEventListener('click', () => choose(label))
      item.append(button)
      return item
    }))
    results.hidden = !query.value.trim()
  }

  function choose(label) {
    chosenLabel = label
    report()
    query.value = label.text
    results.hidden = true
    query.focus()
    live.textContent = `${t.shown} ${label.text}`
    const close = viewer.world.getItemAt(0).imageToViewportZoom((label.note ? 4.8 : 2.4) * proof.width / 8192)
    viewer.viewport.zoomTo(Math.min(viewer.viewport.getMaxZoom(), Math.max(viewer.viewport.getZoom(), close)), null, reduced)
    viewer.viewport.panTo(label.location, reduced)
    viewer.viewport.applyConstraints(reduced)
    layoutLabels()
  }

  query.addEventListener('input', () => {
    if (!query.value.trim() && chosenLabel) { chosenLabel = null; live.textContent = ''; report(); layoutLabels() }
    showResults()
  })
  query.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' && !results.hidden) results.querySelector('button')?.focus()
    else if (event.key === 'Enter') { const [first] = matches(query.value); if (first) choose(first) }
    else if (event.key === 'Escape' && !results.hidden) results.hidden = true
    else return
    event.preventDefault()
  })
  results.addEventListener('keydown', event => {
    const buttons = [...results.querySelectorAll('button')]
    const index = buttons.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement))
    if (event.key === 'ArrowDown') buttons[Math.min(index + 1, buttons.length - 1)]?.focus()
    else if (event.key === 'ArrowUp') (index > 0 ? buttons[index - 1] : query).focus()
    else if (event.key === 'Escape') { results.hidden = true; query.focus() }
    else return
    event.preventDefault()
  })
  // A press outside the search, or Tab out of it, folds the results. Safari does not focus a pressed
  // button, so a focusout with nowhere to go must leave them open for the click.
  const foldResults = (/** @type {PointerEvent} */ event) => {
    if (!(event.target instanceof Node && find.contains(event.target))) results.hidden = true
  }
  document.addEventListener('pointerdown', foldResults, true)
  find.addEventListener('focusout', (/** @type {FocusEvent} */ event) => {
    const next = event.relatedTarget
    if (next instanceof Node && !find.contains(next)) results.hidden = true
  })
  namesButton.addEventListener('click', () => {
    namesOn = !namesOn
    namesButton.setAttribute('aria-pressed', String(namesOn))
    layoutLabels()
  })

  viewer.addOnceHandler('open', () => {
    viewer.viewport.setMargins(margins())
    for (const button of buttons) button.disabled = false
    const image = viewer.world.getItemAt(0)
    const sheet = document.createElement('div')
    sheet.className = 'woodcut-sheet'
    viewer.addOverlay({element: sheet, location: image.getBounds()})
    // The label layer sits under OpenSeadragon's overlays, so pins stay on top.
    layer = document.createElement('div')
    layer.className = 'woodcut-labels'
    layer.setAttribute('aria-hidden', 'true')
    viewer.canvas.insertBefore(layer, /** @type {any} */ (viewer).overlaysContainer)
    for (const label of labels) label.location = image.imageToViewportCoordinates(label.at[0] * 8192, label.at[1] * 3943)
    for (const [x, y] of campoBridges.crossings) {
      const element = document.createElement('span')
      element.className = 'woodcut-crossing'
      layer.append(element)
      crossings.push({ element, location: image.imageToViewportCoordinates(x * 8192, y * 3943) })
    }
    query.disabled = namesButton.disabled = false
    for (const point of points) {
      const button = document.createElement('button')
      const label = document.createElement('span')
      button.type = 'button'
      button.className = 'woodcut-pin'
      button.dataset.printPlace = point.id
      button.setAttribute('aria-label', point.name)
      label.className = 'woodcut-pin-name'
      label.textContent = point.name
      button.append(label)
      button.addEventListener('click', event => {
        // Pointer activation is handled by the canvas; keyboard/assistive clicks have detail 0.
        if (event.detail === 0) onSelect(point.id)
      })
      const location = image.imageToViewportCoordinates(point.x * 8192, point.y * 3943)
      viewer.addOverlay({element: button, location, placement: OpenSeadragon.Placement.CENTER, checkResize: false})
      overlays.push({...point, button, location})
    }
    focus()
    layoutLabels()
  })
  viewer.addHandler('canvas-click', event => {
    const pin = event.originalTarget?.closest('[data-print-place]')
    if (pin instanceof HTMLButtonElement) {
      event.preventDefaultAction = true
      if (event.quick) onSelect(pin.dataset.printPlace)
    }
  })
  viewer.addHandler('animation', positionPins)
  viewer.addHandler('animation', layoutLabels)
  viewer.addHandler('animation-finish', layoutLabels)
  // The zoom and centre read here are the targets of the move just started.
  const headed = () => {
    if (resizing) return
    const { viewport } = viewer
    const home = viewport.getHomeBounds()
    whole = Math.abs(viewport.getZoom() / viewport.getHomeZoom() - 1) < 0.01 &&
      viewport.getCenter().distanceTo(home.getCenter()) < home.width / 100
  }
  viewer.addHandler('zoom', headed)
  viewer.addHandler('pan', headed)
  viewer.addHandler('resize', () => { resizing = true })
  // Opening, closing or filtering Places or the place sheet can cover pins without moving the print.
  const cardsChange = new MutationObserver(positionPins)
  cardsChange.observe(document.getElementById('app') ?? root, { attributes: true, attributeFilter: ['class'] })
  const cardsResize = new ResizeObserver(positionPins)
  for (const card of [...document.querySelectorAll('#places, #detail'), find]) cardsResize.observe(card)
  // OpenSeadragon restores its own centre and zoom after 'after-resize', so refit once it is done.
  viewer.addHandler('after-resize', () => queueMicrotask(() => {
    resizing = false
    if (disposed) return
    viewer.viewport.setMargins(margins())
    if (whole) viewer.viewport.goHome(true)
    positionPins()
    layoutLabels()
  }))
  viewer.addOnceHandler('tile-drawn', () => { root.querySelector('img').hidden = true })
  viewer.addHandler('tile-load-failed', () => { printFailed = true; report() })
  for (const button of buttons) {
    button.onclick = () => {
      if (!button.dataset.zoom) { viewer.viewport.goHome(reduced); return }
      viewer.viewport.zoomBy(Number(button.dataset.zoom), null, reduced)
      viewer.viewport.applyConstraints(reduced)
    }
  }

  function updateLocator() {
    const [lng, lat] = selected.coordinate
    placeLink.textContent = selected.name
    placeLink.setAttribute('aria-label', `${selected.name} · ${t.link}`)
    placeLink.href = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
    map?.jumpTo({center: [lng, lat]})
    marker?.setLngLat([lng, lat])
  }

  async function showLocator() {
    if (!locator.open || disposed || loadingLocator) return
    if (map) { map.resize(); return }
    loadingLocator = true
    try {
      const {default: gl} = await import('maplibre-gl')
      await import('maplibre-gl/dist/maplibre-gl.css')
      if (disposed || !locator.open) return
      map = new gl.Map({
        container: mapHost, style: modernStyle(), center: selected.coordinate, zoom: 14.8,
        bearing: -13, pitch: 52, interactive: false, renderWorldCopies: false,
        attributionControl: false,
      })
      const dot = document.createElement('span')
      dot.className = 'woodcut-map-pin'
      marker = new gl.Marker({element: dot}).setLngLat(selected.coordinate).addTo(map)
      map.on('error', () => { mapHost.dataset.error = t.mapFailed })
    } catch {
      mapHost.dataset.error = t.mapFailed
    } finally {
      loadingLocator = false
    }
  }
  locator.addEventListener('toggle', showLocator)
  // The locator opens by itself only where print.css gives it a column of its own.
  locator.open = window.matchMedia('(min-width: 761px) and (min-height: 50em)').matches
  updateLocator()
  report()

  return {
    update(next) {
      if (next.id === selected.id) return
      if (chosenLabel?.note) {
        chosenLabel = null
        query.value = ''
        live.textContent = ''
        layoutLabels()
      }
      selected = next
      updateLocator()
      report()
      if (overlays.length) focus(reduced)
    },
    destroy() {
      disposed = true
      document.removeEventListener('pointerdown', foldResults, true)
      cardsChange.disconnect()
      cardsResize.disconnect()
      viewer.destroy()
      map?.remove()
      root.remove()
    },
  }
}
