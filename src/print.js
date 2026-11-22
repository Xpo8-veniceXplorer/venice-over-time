import OpenSeadragon from 'openseadragon'
import { modernStyle } from './modern.js'
import './print.css'

// Fractions of the uncropped Cleveland impression, measured on its 3400 × 1637 proof.
/** @type {Array<[string, string, number, number]>} */
const measured = [
  ['ponte-di-rialto', 'Ponte di Rialto', 1242, 628],
  ['arsenale', 'Arsenale', 2313, 957],
  ['piazza-san-marco', 'Piazza San Marco', 1250, 918],
  ['campanile-di-san-marco', 'Campanile di San Marco', 1334, 934],
  ['basilica-di-san-marco', 'Basilica di San Marco', 1448, 899],
  ['palazzo-ducale', 'Palazzo Ducale', 1468, 945],
  ['san-giorgio-maggiore', 'San Giorgio Maggiore', 1618, 1318],
]
const points = measured.map(([id, name, x, y]) => ({id, name, x: x / 3400, y: y / 1637}))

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
    <img class="woodcut-overview" src="/prints/1500-v1/9/0_0.webp" alt="${t.alt}">
    <div class="woodcut-plane"></div>
    <div class="woodcut-tools">
      <button type="button" disabled data-zoom="1.6" aria-label="${t.zoomIn}">+</button>
      <button type="button" disabled data-zoom="0.625" aria-label="${t.zoomOut}">−</button>
      <button type="button" disabled data-fit>${t.fit}</button>
    </div>
    <details class="woodcut-locator">
      <summary>${t.locator}</summary>
      <div class="woodcut-map"></div>
      <a class="woodcut-place" target="_blank" rel="noreferrer"></a>
      <small class="woodcut-map-credit"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org/">OpenMapTiles</a> · <a href="https://openfreemap.org/">OpenFreeMap</a></small>
    </details>
    <p class="woodcut-note" role="status" hidden></p>
    <a class="woodcut-credit" href="https://www.clevelandart.org/art/1949.565" target="_blank" rel="noreferrer">Jacopo de’ Barbari · Cleveland Museum of Art · CC0</a>`
  container.replaceChildren(root)

  const plane = /** @type {HTMLDivElement} */ (root.querySelector('.woodcut-plane'))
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
  const overlays = []
  const viewer = OpenSeadragon({
    element: plane, drawer: 'canvas', showNavigationControl: false,
    keyboardNavEnabled: true, constrainDuringPan: true, visibilityRatio: 0.7,
    animationTime: reduced ? 0 : 0.35, blendTime: reduced ? 0 : 0.1,
    minZoomImageRatio: 0.9, maxZoomPixelRatio: 2,
    tileSources: {
      width: 8192, height: 3943, tileSize: 1024, tileOverlap: 0, minLevel: 9, maxLevel: 13,
      getTileUrl: (z, x, y) => `/prints/1500-v1/${z}/${x}_${y}.webp`,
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
    for (const pin of ordered) {
      const position = viewer.viewport.pixelFromPoint(pin.location, true)
      // A close-up reveals the adjacent buildings in San Marco. At city scale they overlap.
      const visible = occupied.every(other => position.distanceTo(other) >= 40)
      pin.button.style.visibility = visible ? 'visible' : 'hidden'
      pin.button.setAttribute('aria-pressed', String(pin === chosen))
      if (visible) occupied.push(position)
    }
  }

  function focus() {
    const target = lookup()
    if (target) {
      const zoom = Math.min(viewer.viewport.getMaxZoom(), Math.max(4, viewer.viewport.getHomeZoom() * 4))
      viewer.viewport.zoomTo(zoom, null, true)
      viewer.viewport.panTo(target.location, true)
      viewer.viewport.applyConstraints(true)
    } else {
      viewer.viewport.goHome(true)
    }
    positionPins()
  }

  viewer.addOnceHandler('open', () => {
    for (const button of buttons) button.disabled = false
    const image = viewer.world.getItemAt(0)
    for (const point of points) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'woodcut-pin'
      button.dataset.printPlace = point.id
      button.setAttribute('aria-label', point.name)
      button.textContent = point.name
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
  viewer.addHandler('resize', positionPins)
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
  locator.open = root.clientHeight >= 390
  updateLocator()
  report()

  return {
    update(next) {
      if (next.id === selected.id) return
      selected = next
      updateLocator()
      report()
      if (overlays.length) focus()
    },
    destroy() {
      disposed = true
      viewer.destroy()
      map?.remove()
      root.remove()
    },
  }
}
