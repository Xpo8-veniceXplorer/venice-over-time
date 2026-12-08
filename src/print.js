import OpenSeadragon from 'openseadragon'
import woodcutControls from '../research/data/woodcut-controls.json' with { type: 'json' }
import { modernStyle } from './modern.js'
import { releasePath } from './release-path.js'
import { icon } from './markup.js'
import './print.css'

// Fractions of the uncropped Cleveland impression.
const { proof, points: controls } = woodcutControls
const points = controls.filter(({ marker }) => marker).map(({ id, name, pixel: [x, y] }) => ({
  id, name, x: x / proof.width, y: y / proof.height,
}))

const words = {
  en: {
    print: '1500 woodcut of Venice. Use the arrow keys to pan and + or − to zoom.',
    zoomIn: 'Zoom in on the print', zoomOut: 'Zoom out of the print', fit: 'Whole print',
    locator: 'Modern locator', link: 'Open in OpenStreetMap', unknown: 'Unlocated on this print',
    failed: 'Print detail unavailable.', mapFailed: 'Modern map unavailable.',
    alt: 'Six-sheet bird’s-eye woodcut of Venice, seen from the lagoon toward the Alps.',
  },
  it: {
    print: 'Xilografia di Venezia del 1500. Sposta la veduta con le frecce e usa + o − per lo zoom.',
    zoomIn: 'Ingrandisci la stampa', zoomOut: 'Riduci la stampa', fit: 'Intera stampa',
    locator: 'Mappa di oggi', link: 'Apri in OpenStreetMap', unknown: 'Posizione sulla stampa non identificata',
    failed: 'Dettaglio della stampa non disponibile.', mapFailed: 'Mappa di oggi non disponibile.',
    alt: 'Veduta di Venezia a volo d’uccello in sei fogli, dalla laguna verso le Alpi.',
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
    <details class="woodcut-locator">
      <summary>${icon('near')}<span>${t.locator}</span></summary>
      <div class="woodcut-map"></div>
      <a class="woodcut-place" target="_blank" rel="noreferrer"></a>
      <small class="woodcut-map-credit"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a></small>
    </details>
    <p class="woodcut-note" role="status" hidden></p>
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
    const message = printFailed ? t.failed : points.some(point => point.id === selected.id) ? '' : t.unknown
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
    const cards = [...document.querySelectorAll('#places, #detail')]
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

  viewer.addOnceHandler('open', () => {
    viewer.viewport.setMargins(margins())
    for (const button of buttons) button.disabled = false
    const image = viewer.world.getItemAt(0)
    const sheet = document.createElement('div')
    sheet.className = 'woodcut-sheet'
    viewer.addOverlay({element: sheet, location: image.getBounds()})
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
  })
  viewer.addHandler('canvas-click', event => {
    const pin = event.originalTarget?.closest('[data-print-place]')
    if (pin instanceof HTMLButtonElement) {
      event.preventDefaultAction = true
      if (event.quick) onSelect(pin.dataset.printPlace)
    }
  })
  viewer.addHandler('animation', positionPins)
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
  for (const card of document.querySelectorAll('#places, #detail')) cardsResize.observe(card)
  // OpenSeadragon restores its own centre and zoom after 'after-resize', so refit once it is done.
  viewer.addHandler('after-resize', () => queueMicrotask(() => {
    resizing = false
    if (disposed) return
    viewer.viewport.setMargins(margins())
    if (whole) viewer.viewport.goHome(true)
    positionPins()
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
      selected = next
      updateLocator()
      report()
      if (overlays.length) focus(reduced)
    },
    destroy() {
      disposed = true
      cardsChange.disconnect()
      cardsResize.disconnect()
      viewer.destroy()
      map?.remove()
      root.remove()
    },
  }
}
