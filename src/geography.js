import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { calleOrbiWallId, formentiSouthWallId, parcel2091WallId } from './wall-ids.js'
import { measureOrbit } from './orbit-benchmark.js'
import { siteAtPoint } from './relief-pick.js'
import { alternativeReading, foscaEditions, insideFootprint, settlementEditions, zoomLimit } from './state.js'
import { earlyDetailZoom } from './early-work-views.js'
import { modernStyle } from './modern.js'
import { frameCamera, insideBounds, insideModel, lagoonBounds, lagoonMinZoom, lagoonReferenceStyle } from './lagoon-coverage.js'
import { addDistrictTraces } from './district-tracings.js'
import { editionSlot, evidenceAttributes } from './evidence-editions.js'
import { sceneLocation } from './scene-location.js'
import { fetchAgain } from './fetch-again.js'
import { edgeLabelDirection, isEarlyEdgePlace } from './edge-label.js'
import { releasePath } from './release-path.js'
import { replaceStyle } from './replace-style.js'
import { giudeccaWaterURL } from './giudecca-water.js'
import { carminiDrawId, carminiEdition, carminiTowerCoordinate, carminiTowerId } from './carmini-1846-evidence.js'
import { bovolo } from './bovolo.js'
import { sanSimeonWalls } from './san-simeon-1913-evidence.js'
import { cityPavingImage, cityPavingLayerId } from './city-paving.js'
import { cityGroundImage } from './city-ground.js'
import { cityGardenLayerId } from './city-gardens.js'
import { cityCemeteryLayerId } from './city-cemetery.js'
import { earlyPiazzaImage } from './early-piazza.js'
import { mosto1913 } from './mosto-1913.js'
import { dolfin1913 } from './rialto-right-bank-1913.js'
import { benvenuti1913 } from './benvenuti-1913.js'
import { marketRoof1997 } from './san-polo-market-1997.js'
import { santaLucia1913LocatorLayer } from './santa-lucia-frontage-evidence.js'
import { shareTerrainDepth } from './terrain-depth.js'

const photographedRialtoWalls = [dolfin1913.wallId, benvenuti1913.wallId, mosto1913.wallId]

maplibregl.addProtocol('giudecca-water', async ({ url }, { signal }) => {
  const response = await fetchAgain(giudeccaWaterURL(url), { signal })
  if (!response.ok) throw new Error('City water tile request failed: ' + response.status)
  return {
    data: await response.arrayBuffer(),
    cacheControl: response.headers.get('Cache-Control'),
    expires: response.headers.get('Expires'),
  }
})

// Every tile within a survey's declared bounds is published, including transparent
// edge tiles. A 404 here is a missing release asset, so report it like other failures.
maplibregl.addProtocol('survey', async ({ url }, { signal }) => {
  const response = await fetchAgain(url.slice('survey://'.length), { signal })
  if (!response.ok)
    throw new Error('Survey tile request failed: ' + response.status)
  return {
    data: await response.arrayBuffer(),
    cacheControl: response.headers.get('Cache-Control'),
    expires: response.headers.get('Expires'),
  }
})

function historicalStyle(era) {
  const style = lagoonReferenceStyle()
  style.sources.survey = {
    type: 'raster',
    tiles: era.tiles.map((path) => 'survey://' + releasePath(path)),
    tileSize: 256,
    bounds: era.bounds,
    minzoom: era.minzoom,
    maxzoom: era.maxzoom,
  }
  style.layers.push({
    id: 'survey',
    type: 'raster',
    source: 'survey',
    paint: { 'raster-fade-duration': 0 },
  })
  return style
}

const [west, south, east, north] = lagoonBounds
/** @type {Pick<import('maplibre-gl').MapOptions, 'minZoom'|'maxBounds'>} */
const cameraLimits = {
  minZoom: lagoonMinZoom,
  maxBounds: [[west, south], [east, north]],
}

// Let this frame show surrounding terrain while keeping its center inside the atlas.
function constrainNorthernFrame(center, zoom) {
  return {
    center: new maplibregl.LngLat(
      Math.min(east, Math.max(west, center.lng)),
      Math.min(north, Math.max(south, center.lat)),
    ),
    zoom: Math.max(lagoonMinZoom, Math.min(18, zoom)),
  }
}

export function mountMap(
  host,
  { state, era, places, onSelect, onCamera, onStatus, onInspect, onSplitLost, locale, renderers },
) {
  const city = state.view === '3d'
  let styleStarted = performance.now()
  let firstLoadMs
  let lastSwitchMs
  let roofsBusy = false
  let blocksBusy = false
  // Only the request of the current style may clear the busy state or report a failure.
  let blocksRequest = 0
  // Replacing or removing the style retires its block request.
  function retireBlocks() {
    blocksRequest++
    blocksBusy = false
  }
  let sceneLoading = false
  /** @type {ReturnType<typeof import('./engraving.js').createPeriodSceneLayer> | undefined} */
  let periodLayer
  const lifetime = new AbortController()
  const base = document.createElement('div')
  const overlay = document.createElement('div')
  const pins = document.createElement('div')
  base.className = 'map-surface'
  overlay.className = 'map-surface survey-map'
  pins.className = 'pins'
  host.replaceChildren(base, overlay, pins)
  let view = state.view
  let inspection = state.inspection
  let building = state.building
  let current = era
  let water = state.water
  let reading = state.reading
  let arcades = state.arcades
  let crossing = state.crossing
  let houses = state.houses
  let harbour = state.harbour
  let narthex = state.narthex
  let fosca = state.fosca
  let torcello = state.torcello
  let batario = state.batario
  let cathedral = state.cathedral
  // The alternative readings the site packets take for the edition shown (state.js).
  const alternative = () => alternativeReading(current.id, { arcades, crossing, houses, harbour, narthex, fosca, torcello, batario, cathedral })
  let settlement = state.settlement
  let terrainReference = state.terrainReference
  let selected = state.place
  let frame = state.frame
  let fittingNorthern = Boolean(state.camera.fit)
  let comparison
  let comparisonContextLost = false
  let split = state.split
  let todaySplit = state.todaySplit
  /** @type {ReturnType<typeof import('./engraving.js').createPeriodSceneLayer> | undefined} */
  let todayLayer
  // Today's city beside an edition's 3D city loads its own tiles and roofs.
  let todayBusy = false
  let todayRoofsBusy = false
  let failed = false
  let baseFailed = false
  let primaryContextLost = false
  let pendingStyle = false
  // A map restored after a lost context draws more slowly than a new one.
  let restored = false
  /** While another view covers the map, drops it if it fails or the browser takes its context. @type {(() => void) | undefined} */
  let covered
  const earlyGrade = () => evidenceAttributes.includes(inspection) ? inspection : ''
  const style = () => {
    if (renderers.earlyStyle) return renderers.earlyStyle(current.id, {
      water, reading, arcades: alternative(), terrainReference, flat: view !== '3d', grade: earlyGrade(),
      settlement,
    })
    if (!city) return view === 'historic' ? historicalStyle(current) : modernStyle({ lagoon: true })
    const reference = ['cadastre', 'tracings'].includes(inspection)
    const style = renderers.cityStyle(current, {
      cadastre: inspection === 'cadastre', tracings: inspection === 'tracings', grade: reference ? '' : inspection,
    })
    if (building && inspection && !reference) {
      const wall = style.layers.find(layer => layer.id === 'city-buildings')
      const edition = editionSlot(current.id)
      const wallOrLandmarkAnchor = ['any', wall.filter, ['all', ['has', 'landmark_anchor'], ['==', ['get', 'first'], edition]]]
      style.layers.push({type:'line',id:'audit-building-outline',source:'buildings','source-layer':'buildings',
        filter:['all', wallOrLandmarkAnchor, ['==',['get','building_id'],building]],
        paint:{'line-color':'#283037','line-width':4,'line-offset':2}})
    }
    return inspection === 'tracings' ? addDistrictTraces(style, editionSlot(current.id)) : style
  }
  const options = {
    ...state.camera,
    // Today's comparison follows the primary map even in a close early view.
    maxZoom: earlyDetailZoom,
    maxPitch: 60,
    renderWorldCopies: false,
    attributionControl: false,
    // Labels appear at once. Their 0.3 s fade would keep the map drawing every frame while the boats move
    // (src/boats.js), twice as often as the boats need.
    fadeDuration: 0,
    dragRotate: true,
    pitchWithRotate: true,
    locale: locale === 'it' ? { 'Map.Title': 'Mappa di Venezia' } : {},
  }
  // The early scene stops at the lagoon frame, and maxBounds holds only the level, unrotated view inside it, so a
  // turned or tilted view would see where the landscape ends. The camera keeps the whole view inside the frame.
  // The northern frame shows the ground beyond the atlas on purpose. An unsized map, like MapLibre, is left alone.
  /** @param {{center: maplibregl.LngLat, zoom: number, bearing: number, pitch: number}} next */
  const fitFrame = ({ center, zoom, bearing, pitch }) => {
    if (current.mode !== 'early' || frame || !base.clientWidth || !base.clientHeight) return {}
    const fit = frameCamera({ center: center.toArray(), zoom, bearing, pitch, width: base.clientWidth, height: base.clientHeight }, lagoonBounds)
    return { ...fit, center: maplibregl.LngLat.convert(/** @type {[number, number]} */ (fit.center)) }
  }
  const primary = new maplibregl.Map({
    ...options,
    ...cameraLimits,
    transformConstrain: frame ? constrainNorthernFrame : null,
    transformCameraUpdate: fitFrame,
    maxZoom: zoomLimit(current.id, view),
    container: base,
    style: style(),
    canvasContextAttributes: { antialias: city },
  })
  shareTerrainDepth(primary)
  function removePeriodScene() {
    periodLayer = undefined
    if (city && !primaryContextLost && primary.getLayer('period-scene'))
      primary.removeLayer('period-scene')
  }
  if (city || current.mode === 'early') host.setAttribute('aria-busy', 'true')
  else host.removeAttribute('aria-busy')
  // aria-busy also covers camera motion. Only announce a new scene while its tiles and roofs load.
  if (city) host.setAttribute('data-scene-loading', '')
  primary.on('movestart', () => {
    if (city || current.mode === 'early') host.setAttribute('aria-busy', 'true')
  })
  const missingImage = id => cityPavingImage(id) ?? earlyPiazzaImage(id) ?? cityGroundImage(id)
  primary.on('styleimagemissing', ({ id }) => {
    const image = missingImage(id)
    if (image) primary.addImage(id, image)
  })
  primary.on('style.load', () => {
    retireBlocks()
    const request = blocksRequest
    if (!renderers.attachEarlyBlocks || current.mode !== 'early') return
    blocksBusy = true
    host.setAttribute('aria-busy', 'true')
    renderers.attachEarlyBlocks(primary, { eraId: current.id, water }).then(() => {
      if (request !== blocksRequest) return
      blocksBusy = false
      primary.triggerRepaint()
    }, error => {
      if (request !== blocksRequest) return
      console.error(error)
      blocksBusy = false
      baseFailed = true
      host.setAttribute('aria-busy', 'false')
      status()
    })
  })
  if (city) {
    primary.on('style.load', () => {
      if (!renderers.createPeriodSceneLayer || primaryContextLost || pendingStyle || primary.getLayer('period-scene')) return
      const early = current.mode === 'early'
      if (early ? view === '3d' && !terrainReference : !['cadastre','tracings'].includes(inspection)) {
        try {
          const layer = renderers.createPeriodSceneLayer({
            eraId: current.id,
            grade: early ? earlyGrade() : inspection,
            reading,
            arcades: alternative(),
            water,
            settlement,
            onBusy(busy) {
              roofsBusy = busy
              if (busy) host.setAttribute('aria-busy', 'true')
              else primary.triggerRepaint()
            },
          })
          primary.addLayer(layer)
          periodLayer = layer
        } catch (error) {
          console.error(error)
          baseFailed = true
          host.setAttribute('aria-busy', 'false')
          status()
        }
      }
    })
  }
  // A point query on the relief can miss a site smaller than the terrain's grid (relief-pick.js), so
  // gather the sites drawn a few pixels around the point and keep the one drawn under it.
  /** @param {maplibregl.Point} point */
  function siteOnRelief(point) {
    const layers = ['early-site', 'early-site-outline'].filter(id => primary.getLayer(id))
    if (!layers.length) return
    const near = primary.queryRenderedFeatures([[point.x - 4, point.y - 4], [point.x + 4, point.y + 4]], { layers })
      .filter(feature => feature.source === 'early-sites' && feature.properties.id)
    return siteAtPoint(point, near, lngLat => primary.project(lngLat), 1)
  }
  primary.on('click', event => {
    if (sceneLoading || primaryContextLost || !primary.isStyleLoaded()) return
    // Today's city covers the right of the divider, so the edition's buildings beneath it are not picked.
    if (showsToday() && !overlay.hidden && event.point.x > base.clientWidth * split / 100) return
    if (current.mode === 'early') {
      const layers = ['early-site-locator', 'early-site-roof-cap', 'early-site-upper-wall', 'early-site-volume', 'early-site-outline',
        'early-block-volume', 'early-block-footprint', 'early-block-plots', 'early-block-conjectural-edge', 'early-block-canals', 'early-site',
        'early-landscape-uncertainty', 'early-landscape-ink', 'early-landscape'].filter(id => primary.getLayer(id))
      if (!layers.length) return
      const features = primary.queryRenderedFeatures(event.point, { layers })
      const locator = features.find(feature => feature.layer.id === 'early-site-locator')
      if (locator) return onInspect('early-site', { id: locator.properties.id })
      // A person or a boat checks for a nearer roof itself, so they go first: a roof behind cannot take the click.
      const person = periodLayer?.pickPerson(event.point, primary.getCanvas(), features)
      if (person) return onInspect('city-person', person)
      const boat = periodLayer?.pickBoat(event.point, primary.getCanvas(), features)
      if (boat) return onInspect('city-boat', boat)
      const roof = periodLayer?.pickFaceRecord(event.point, primary.getCanvas(), features)
      if (roof) return onInspect('early-block', { id: roof })
      const landmark = periodLayer?.pickLandmark(event.point, primary.getCanvas(), features)
      if (landmark) return onInspect('early-site', { id: landmark })

      const site = features.find(feature => ['early-sites', 'early-blocks'].includes(feature.source) && feature.properties.id) ??
        (primary.getTerrain() ? siteOnRelief(event.point) : undefined)
      if (site?.source === 'early-blocks') return onInspect('early-block', { id: site.properties.id })
      if (current.id === 'c1346' && water === 'high' && site?.properties.terrainOverlay) {
        const marsh = features.find(feature => feature.layer.id === 'early-landscape' && feature.properties.classification === 'marsh')
        if (marsh) return onInspect('early-landscape', { id: marsh.properties.id })
      }
      if (site) return onInspect('early-site', { id: site.properties.id })
      const landscape = features.find(feature => feature.properties.id)
      if (landscape) onInspect('early-landscape', { id: landscape.properties.id })
    } else if (city) {
      if (primary.getLayer(santaLucia1913LocatorLayer)) {
        const [locator] = primary.queryRenderedFeatures(event.point, { layers: [santaLucia1913LocatorLayer] })
        if (locator) return onInspect(santaLucia1913LocatorLayer, locator.properties, primary.getCanvas())
      }
      if (!['cadastre', 'tracings'].includes(inspection)) {
        const feature = periodLayer?.pickCityLandmark(event.point, primary)
        if (feature) return onInspect(feature.layer, feature.properties,
          feature.layer === 'city-buildings' ? primary.getCanvas() : undefined)
      }
      if (!['cadastre', 'tracings'].includes(inspection) && !insideModel(event.lngLat.toArray())) return
      const towerLayers = ['city-spire-overview', 'city-belfry-overview', 'city-belfry-detail']
      const normalLayers = ['city-buildings', ...towerLayers, 'city-redentore-locator', 'city-site-locator', 'city-fire-damaged-footprint', 'city-filled-streets',
        'city-giudecca-building-roofs', 'city-giudecca-building-walls',
        'city-giudecca-building', 'city-giudecca-square', 'city-giudecca-water', 'city-giudecca-land']
      const pickVectorRoof = !inspection && ['1500', 'c1600', 'c1729', '1846'].includes(current.id)
      const pickLaneRoof = !inspection && ['c1863', 'c1886', '1913', '1997'].includes(current.id)
      const roofLayers = pickVectorRoof || pickLaneRoof || ['c1863', '1913', '1997', 'today'].includes(current.id) ? ['city-roofs', 'city-ridges'] : []
      normalLayers.unshift(...roofLayers)
      normalLayers.push('city-giudecca-1846-ground', 'city-giudecca-c1863-ground', cityPavingLayerId, cityGardenLayerId, cityCemeteryLayerId)
      const layers = (inspection === 'cadastre'
        ? ['cadastre-fill'] : inspection === 'tracings' ? ['district-shorelines', 'district-volumes', 'district-surfaces']
        : !inspection ? normalLayers
        : [...normalLayers, 'city-raised-ground', 'city-raised-ground-1846', 'city-historic-ground',
          'city-streets', 'city-track-beds', 'city-track-beds-1846', 'city-water']
      ).filter(id => primary.getLayer(id))
      if (!layers.length) return
      const hits = primary.queryRenderedFeatures(event.point, { layers })
      const canvas = primary.getCanvas()
      const surface = !inspection && periodLayer?.pickOrdinarySurface?.(event.point, canvas, hits, primary)
      if (surface) return onInspect('city-buildings', surface, canvas)
      if (!hits.length) return
      if (inspection === 'tracings') return onInspect('district-traces', hits, canvas)
      const front = hits[0]
      const feature = hits.find(item => !roofLayers.includes(item.layer.id) ||
        (['1913', '1997', '1500'].includes(current.id) && item.properties.ordinary_review))
      if (roofLayers.includes(front.layer.id)) {
        if (pickVectorRoof) return onInspect('city-buildings', front.properties, canvas)
        const owner = front.properties.building_id
        if (current.id === 'today' && (owner === formentiSouthWallId || feature?.properties.building_id === formentiSouthWallId)) {
          return onInspect('city-buildings', front.properties, canvas)
        }
        if (marketRoof1997(current.id, owner) || marketRoof1997(current.id, feature?.properties.building_id)) {
          return onInspect('city-buildings', front.properties, canvas)
        }
        // MapLibre returns extrusions in depth order. Keep the existing grade-view selection.
        if (current.id === 'c1863' && (!inspection || owner === calleOrbiWallId ||
            feature?.properties.building_id === calleOrbiWallId)) {
          return onInspect('city-buildings', { ...front.properties, schematicRoof: true }, canvas)
        }
        if (pickLaneRoof && (owner === parcel2091WallId || feature?.properties.building_id === parcel2091WallId)) {
          return onInspect('city-buildings', front.properties, canvas)
        }
        if (current.id === '1913' && (sanSimeonWalls.has(owner) || owner === 'osm-19269730-b2739173ca103e06')) {
          return onInspect('city-buildings', front.properties, canvas)
        }
        if (current.id === dolfin1913.edition && !inspection &&
            (photographedRialtoWalls.includes(owner) || photographedRialtoWalls.includes(feature?.properties.building_id))) {
          return onInspect('city-buildings', front.properties, canvas)
        }
      }
      if (feature) {
        const layer = feature.layer.id
        onInspect(roofLayers.includes(layer) || towerLayers.includes(layer) ? 'city-buildings' : layer, feature.properties, canvas)
      }
    }
  })
  primary.on('idle', () => {
    if (covered || sceneLoading || roofsBusy || blocksBusy || todayBusy || primaryContextLost || !(city || current.mode === 'early')) return
    host.removeAttribute('data-scene-loading')
    if (host.getAttribute('aria-busy') !== 'false') host.setAttribute('aria-busy', 'false')
    if (styleStarted !== undefined && !baseFailed) {
      const ms = Math.round(performance.now() - styleStarted)
      if (firstLoadMs === undefined) firstLoadMs = ms
      else lastSwitchMs = ms
      styleStarted = undefined
    }
  })
  const camera = () => ({
    center: primary.getCenter().toArray(),
    zoom: primary.getZoom(),
    bearing: primary.getBearing(),
    pitch: primary.getPitch(),
  })
  function fitNorthern() {
    const size = Math.min(base.clientWidth, base.clientHeight)
    if (!size) return
    const padding = Math.min(48, Math.round(size * 0.08))
    const mobilePlaces = document.getElementById('places-toggle')
    const insets = { top: padding, bottom: padding, left: padding, right: padding }
    if (mobilePlaces.offsetHeight) {
      // Keep sites between the edition label and source credit on phones.
      const surface = base.getBoundingClientRect()
      const label = document.querySelector('.map-tags').getBoundingClientRect()
      const credit = document.getElementById('survey-credit').getBoundingClientRect()
      insets.top = Math.max(padding, Math.ceil(label.bottom - surface.top) + 8)
      insets.bottom = Math.max(padding, Math.ceil(surface.bottom - credit.top) + 8)
    }
    const fit = primary.cameraForBounds(renderers.northernLagoonSiteBounds(), { padding: insets })
    if (fit) primary.jumpTo({ ...fit, pitch: 0 })
  }
  function move(next, nextFrame = frame) {
    if (nextFrame !== frame) {
      frame = nextFrame
      primary.setTransformConstrain(frame ? constrainNorthernFrame : null)
      if (city) comparison?.setTransformConstrain(frame ? constrainNorthernFrame : null)
    }
    fittingNorthern = Boolean(frame && next.fit)
    if (fittingNorthern) fitNorthern()
    else primary.jumpTo(next)
  }
  function status() {
    if (baseFailed || primaryContextLost)
      return onStatus(city || current.mode === 'early' ? 'cityFailed' : 'baseFailed')
    if (failed) return onStatus('failed')
    const center = primary.getCenter().toArray()
    if (city && current.mode !== 'early' && !insideModel(center))
      return onStatus('outsideModel')
    if (showsToday() && !insideModel(center)) return onStatus('outsideToday')
    if (!city && current.mode === 'survey' && view !== 'today') {
      const inside = current.footprint
        ? insideFootprint(center, current.footprint)
        : !current.bounds || insideBounds(center, current.bounds)
      if (!inside) return onStatus('outside')
    }
    onStatus('')
  }
  function surveyFailure() {
    if (failed || view === 'today' || current.mode === 'early') return
    failed = true
    if (view === 'historic') primary.setStyle(modernStyle({ lagoon: true }), { diff: false })
    else overlay.hidden = true
    status()
  }
  function observe(map) {
    map.on('error', (e) => {
      if (map !== primary && city) {
        console.error(e.error)
        todayFailure()
      } else if (covered) {
        queueMicrotask(covered)
      } else if (e.sourceId === 'survey') {
        surveyFailure()
      } else if (city || current.mode === 'early' || ['venice', 'lagoon-context'].includes(e.sourceId)) {
        baseFailed = true
        if (!sceneLoading && (city || current.mode === 'early')) host.setAttribute('aria-busy', 'false')
        status()
      }
    })
    map.on('webglcontextlost', () => {
      if (map !== primary) {
        comparisonContextLost = true
        if (city) todayFailure()
        else surveyFailure()
      } else {
        primaryContextLost = true
        // Let MapLibre finish with the lost context before the map goes.
        if (covered) queueMicrotask(covered)
        else status()
      }
    })
    if (map === primary) {
      map.on('webglcontextrestored', () => {
        primaryContextLost = false
        restored = true
        // A style lost before its first frame has no snapshot to restore.
        if (pendingStyle || !primary.style) {
          pendingStyle = false
          retireBlocks()
          primary.setStyle(style(), { diff: false })
        }
        // MapLibre puts the old images back and then reloads the sprite over them. Sprite images have no version to
        // count on from, so theirs became NaN, which never matches, and every frame uploaded all the textures again.
        map.once('style.load', () => {
          for (const id of map.listImages()) map.getImage(id).version ??= 0
        })
        if (fittingNorthern) fitNorthern()
        status()
      })
    } else {
      map.on('webglcontextrestored', () => {
        comparisonContextLost = false
      })
    }
  }
  observe(primary)
  const edgeLabels = document.createElement('div')
  const edgeColumns = {
    left: document.createElement('div'),
    right: document.createElement('div'),
  }
  edgeLabels.className = 'map-edge-labels'
  edgeLabels.append(edgeColumns.left, edgeColumns.right)
  const courtyard = document.createElement('button')
  courtyard.type = 'button'
  courtyard.id = 'bovolo-courtyard'
  courtyard.className = 'pin courtyard-pin'
  courtyard.title = bovolo.locator[locale]
  courtyard.setAttribute('aria-label', courtyard.title)
  courtyard.addEventListener('click', () => onInspect('bovolo-courtyard', {}))
  function createMarkers(activePlaces) {
    edgeColumns.left.replaceChildren()
    edgeColumns.right.replaceChildren()
    pins.replaceChildren(edgeLabels, courtyard)
    return activePlaces.map((place) => {
      const pin = document.createElement('button')
      pin.type = 'button'
      const edge = current.mode === 'early' && isEarlyEdgePlace(place)
      const outside = locale === 'it' ? 'Fuori scena' : 'Outside scene'
      const name = edge ? place.name + ' · ' + outside : place.name
      pin.className = edge ? 'edge-label' : 'pin'
      if (place.camera) pin.classList.add('pin-with-camera')
      pin.setAttribute('aria-label', name)
      pin.title = name
      const indicator = document.createElement('span')
      const label = document.createElement('span')
      label.textContent = place.name
      if (edge) {
        indicator.className = 'edge-label-arrow'
        indicator.setAttribute('aria-hidden', 'true')
        indicator.textContent = '→'
        const context = document.createElement('small')
        context.textContent = outside
        label.append(context)
        edgeColumns.left.append(pin)
      } else {
        indicator.className = 'pin-dot'
        label.className = 'pin-name'
        pins.append(pin)
      }
      pin.append(indicator, label)
      pin.addEventListener('click', () => onSelect(place.id))
      return { place, pin, edge, indicator }
    })
  }
  let markers = createMarkers(places)
  function positionPins() {
    // The dated site markers are the locators in the overview. Place pins can cover them.
    pins.hidden = terrainReference || fittingNorthern
    if (pins.hidden) return
    // Read the size once: a read after a pin has moved lays the page out again.
    const { clientWidth, clientHeight } = host
    let courtyardVisible = false
    if (city && current.id === bovolo.edition && primary.getZoom() >= 17 &&
        !['cadastre', 'tracings'].includes(inspection)) {
      const { x, y } = primary.project(bovolo.courtyard)
      const todaySide = showsToday() && !overlay.hidden && x > clientWidth * split / 100
      if (x >= 0 && y >= 0 && x <= clientWidth && y <= clientHeight && !todaySide) {
        courtyardVisible = true
        courtyard.style.left = x + 'px'
        courtyard.style.top = y + 'px'
      }
    }
    courtyard.hidden = !courtyardVisible
    const seen = []
    const sorted = markers
      .slice()
      .sort(
        (a, b) =>
          Number(b.place.id === selected) - Number(a.place.id === selected),
      )
    const center = primary.getCenter().toArray()
    const bearing = primary.getBearing()
    const regional = primary.getZoom() <= 13
    for (const { place, pin, edge, indicator } of sorted) {
      const active = place.id === selected
      pin.classList.toggle('selected', active)
      if (edge) {
        pin.hidden = !regional && !active
        pin.setAttribute('aria-pressed', String(active))
        const { angle, side } = edgeLabelDirection(place.coordinate, center, bearing)
        indicator.style.transform = 'rotate(' + angle + 'deg)'
        const column = edgeColumns[side]
        if (pin.parentNode !== column) column.append(pin)
        continue
      }
      const { x, y } = primary.project(city && current.mode !== 'early' ? sceneLocation(place) : place.coordinate)
      pin.hidden =
        x < 0 ||
        y < 0 ||
        x > clientWidth ||
        y > clientHeight ||
        seen.some((point) => Math.hypot(x - point.x, y - point.y) < 41)
      if (!pin.hidden) {
        seen.push({ x, y })
        pin.style.left = x + 'px'
        pin.style.top = y + 'px'
      }
    }
  }
  function applySplit(value) {
    split = value
    // The survey covers the left of the divider. Today's city covers the right of an edition's 3D city.
    overlay.style.clipPath = city ? 'inset(0 0 0 ' + split + '%)' : 'inset(0 ' + (100 - split) + '% 0 0)'
    if (showsToday()) positionPins()
  }
  function showsToday() {
    return city && todaySplit && current.id !== 'today' && Boolean(renderers.today)
  }
  function removeComparison() {
    if (todayLayer && !comparisonContextLost && comparison?.getLayer('period-scene')) comparison.removeLayer('period-scene')
    todayLayer = undefined
    todayBusy = false
    todayRoofsBusy = false
    comparison?.remove()
    comparison = undefined
  }
  // A Today map that fails or loses its context closes the split. The edition's own city stays.
  function todayFailure() {
    if (overlay.hidden) return
    overlay.hidden = true
    todayBusy = false
    primary.triggerRepaint()
    // Let the event or update that found the failure finish before the app redraws.
    queueMicrotask(onSplitLost)
  }
  function mountToday() {
    let today
    try {
      today = new maplibregl.Map({
        ...options,
        ...cameraLimits,
        ...camera(),
        transformConstrain: frame ? constrainNorthernFrame : null,
        container: overlay,
        style: renderers.today.cityStyle('today'),
        interactive: false,
        canvasContextAttributes: { antialias: true },
      })
    } catch (error) {
      console.error(error)
      overlay.replaceChildren()
      return todayFailure()
    }
    comparison = today
    // The Today map follows the edition's camera on every frame. Its roof, facade and shadow loaders refresh on
    // moveend, so they wait for the end of the edition's move instead of reloading for each followed frame.
    const fire = today.fire.bind(today)
    today.fire = (event, properties) =>
      /** @type {any} */ (event)?.type === 'moveend' && /** @type {any} */ (event).following ? today : fire(event, properties)
    todayBusy = true
    host.setAttribute('data-scene-loading', '')
    host.setAttribute('aria-busy', 'true')
    today.getCanvas().tabIndex = -1
    overlay.setAttribute('aria-hidden', 'true')
    today.on('styleimagemissing', ({ id }) => {
      const image = missingImage(id)
      if (image) today.addImage(id, image)
    })
    today.on('style.load', () => {
      if (today !== comparison || comparisonContextLost || today.getLayer('period-scene')) return
      try {
        todayLayer = renderers.today.createPeriodSceneLayer({
          eraId: 'today',
          grade: '',
          onBusy(busy) {
            if (today !== comparison) return
            todayRoofsBusy = busy
            if (!busy) return today.triggerRepaint()
            todayBusy = true
            host.setAttribute('aria-busy', 'true')
          },
        })
        today.addLayer(todayLayer)
      } catch (error) {
        console.error(error)
        todayFailure()
      }
    })
    today.on('movestart', () => {
      if (today === comparison) todayBusy = true
    })
    today.on('idle', () => {
      if (today !== comparison || todayRoofsBusy) return
      todayBusy = false
      primary.triggerRepaint()
    })
    observe(today)
    applySplit(split)
  }
  function configureComparison() {
    const showComparison = current.mode === 'survey' && view === 'split'
    // A lost map restores its pre-loss style, so replace it when the edition changes.
    if (comparison && showComparison && !comparisonContextLost) {
      comparison.setStyle(historicalStyle(current), { diff: true })
      overlay.hidden = false
      return
    }
    // Today's city is the same for every edition, so it stays while the edition changes.
    if (comparison && showsToday() && !comparisonContextLost) {
      overlay.hidden = false
      return
    }
    const closingToday = city && Boolean(comparison)
    removeComparison()
    // The edition map's idle waited for Today, so draw it again to let that idle clear the busy state.
    if (closingToday) primary.triggerRepaint()
    comparisonContextLost = false
    overlay.hidden = !showComparison && !showsToday()
    if (showsToday()) mountToday()
    else if (showComparison) {
      try {
        comparison = new maplibregl.Map({
          ...options,
          ...cameraLimits,
          ...camera(),
          container: overlay,
          style: historicalStyle(current),
          interactive: false,
          canvasContextAttributes: { antialias: false },
        })
      } catch {
        overlay.replaceChildren()
        surveyFailure()
        return
      }
      comparison.getCanvas().tabIndex = -1
      overlay.setAttribute('aria-hidden', 'true')
      observe(comparison)
      applySplit(split)
    }
  }
  primary.on('move', event => {
    if (event.originalEvent) fittingNorthern = false
    comparison?.jumpTo(camera(), { following: true })
    positionPins()
    onCamera(camera(), false, fittingNorthern)
  })
  primary.on('moveend', () => {
    if (city) comparison?.jumpTo(camera())
    onCamera(camera(), true, fittingNorthern)
    status()
  })
  // MapLibre places the first camera before it sizes the map and resizes without the camera hook, and a camera restored
  // under the previous edition takes that edition's fit, so each of these refits the camera it asks for.
  /** @param {{center?: number[], zoom?: number, pitch?: number}} [wanted] */
  function holdFrame({ center = primary.getCenter().toArray(), zoom = primary.getZoom(), pitch = primary.getPitch() } = {}) {
    const next = { center: maplibregl.LngLat.convert(/** @type {[number, number]} */ (center)), zoom, bearing: primary.getBearing(), pitch }
    const fit = { ...next, ...fitFrame(next) }
    const now = primary.getCenter()
    if (fit.pitch !== primary.getPitch() || fit.zoom !== primary.getZoom() || fit.center.lng !== now.lng || fit.center.lat !== now.lat)
      primary.jumpTo({ center: next.center, zoom, pitch })
  }
  configureComparison()
  const observer = new ResizeObserver(() => {
    primary.resize()
    comparison?.resize()
    if (fittingNorthern) fitNorthern()
    holdFrame()
    positionPins()
  })
  observer.observe(host)
  if (fittingNorthern) fitNorthern()
  holdFrame({ pitch: state.camera.pitch })
  positionPins()
  status()
  return {
    waitForScene() {
      sceneLoading = true
      pins.inert = true
      host.setAttribute('aria-busy', 'true')
    },
    update(next, nextEra, nextPlaces, nextRenderers) {
      const wasLoadingScene = sceneLoading
      sceneLoading = false
      renderers = nextRenderers
      const previous = view
      const wasEarly = current.mode === 'early'
      const early = nextEra.mode === 'early'
      const eraChanged = current.id !== nextEra.id
      const inspectionChanged = inspection !== next.inspection || building !== next.building
      const earlyOptionsChanged = early && (
        water !== next.water || reading !== next.reading || terrainReference !== next.terrainReference ||
        (nextEra.id === 'c1200' && (arcades !== next.arcades || crossing !== next.crossing)) || (nextEra.id === 'c540' && houses !== next.houses) ||
        (['c540', 'c700'].includes(nextEra.id) && harbour !== next.harbour) ||
        (foscaEditions.includes(nextEra.id) && fosca !== next.fosca) ||
        (['c1100', 'c1120'].includes(nextEra.id) && narthex !== next.narthex) ||
        (nextEra.id === 'c1160' && (narthex !== next.narthex || torcello !== next.torcello || batario !== next.batario)) ||
        (nextEra.id === 'c1050' && cathedral !== next.cathedral) ||
        (settlementEditions.includes(nextEra.id) && settlement !== next.settlement)
      )
      const splitChanged = todaySplit !== next.todaySplit
      todaySplit = next.todaySplit
      water = next.water
      reading = next.reading
      arcades = next.arcades
      crossing = next.crossing
      houses = next.houses
      harbour = next.harbour
      narthex = next.narthex
      fosca = next.fosca
      torcello = next.torcello
      batario = next.batario
      cathedral = next.cathedral
      settlement = next.settlement
      terrainReference = next.terrainReference
      building = next.building
      inspection = next.inspection
      view = next.view
      current = nextEra
      selected = next.place
      if (eraChanged || markers.length !== nextPlaces.length || markers.some(({ place }, i) =>
        place.id !== nextPlaces[i].id || place.name !== nextPlaces[i].name))
        markers = createMarkers(nextPlaces)
      if (previous !== view || eraChanged || inspectionChanged || earlyOptionsChanged) {
        failed = false
        if (city || early || wasEarly || view === 'historic' || previous === 'historic') {
          removePeriodScene()
          roofsBusy = false
          retireBlocks()
          styleStarted = performance.now()
          if (city) host.setAttribute('data-scene-loading', '')
          baseFailed = false
          if (city || early) host.setAttribute('aria-busy', 'true')
          else host.removeAttribute('aria-busy')
          if (primaryContextLost) pendingStyle = true
          else {
            // MapLibre keeps a style's terrain until the next style loads and draws it against the
            // unloaded style, so the early relief comes off first. A style still loading, as after
            // a lost context, cannot drop it yet.
            if (primary.getTerrain() && primary.getStyle()) primary.setTerrain(null)
            replaceStyle(primary, style())
          }
        }
        configureComparison()
      } else if (splitChanged) configureComparison()
      applySplit(next.split)
      const limit = zoomLimit(current.id, view)
      if (primary.getMaxZoom() !== limit) primary.setMaxZoom(limit)
      if (frame !== next.frame) move(next.camera, next.frame)
      holdFrame(next.camera)
      positionPins()
      status()
      if (wasLoadingScene) {
        pins.inert = false
        if (city || early) primary.triggerRepaint()
        else host.removeAttribute('aria-busy')
      }
    },
    move,
    traceCamera(bounds) {
      const padding = Math.min(48, Math.min(host.clientWidth, host.clientHeight) * 0.1)
      const fit = primary.cameraForBounds(bounds, { padding, maxZoom: 17.4 })
      if (fit) return { center: maplibregl.LngLat.convert(fit.center).toArray(), zoom: fit.zoom, pitch: 0, bearing: 0 }
    },
    control(action) {
      const c = camera()
      const changes = {
        left: { bearing: c.bearing - 15 },
        right: { bearing: c.bearing + 15 },
        up: { pitch: Math.min(60, c.pitch + 10) },
        down: { pitch: Math.max(0, c.pitch - 10) },
        north: { bearing: 0 },
        flat: { pitch: 0 },
        in: { zoom: c.zoom + 0.5 },
        out: { zoom: c.zoom - 0.5 },
      }
      if (changes[action]) move(changes[action])
    },
    retrySurvey() {
      if (!failed || baseFailed || primaryContextLost || current.mode === 'early') return false
      failed = false
      if (view === 'historic')
        primary.setStyle(historicalStyle(current), { diff: false })
      else {
        comparison?.remove()
        comparison = undefined
        configureComparison()
      }
      status()
      return true
    },
    inspectBuilding() {
      if (sceneLoading || !building || !primary.getSource('buildings')) return false
      if (current.id === carminiEdition && building === carminiDrawId) {
        if (!periodLayer || !primary.getBounds().contains(carminiTowerCoordinate)) return false
        onInspect('city-landmark', { id: carminiTowerId })
        return true
      }
      const edition = editionSlot(current.id)
      const [feature] = primary.querySourceFeatures('buildings', {sourceLayer:'buildings',filter:['all',
        ['==',['get','building_id'], building], ['==',['get','tier'],'wall'],
        ['<=',['get','first'],edition], ['>=',['get','last'],edition]]})
      if (feature?.properties.landmark_anchor) onInspect('city-landmark', { id: feature.properties.landmark_anchor })
      else if (feature) onInspect('city-buildings',feature.properties)
      return Boolean(feature)
    },
    async benchmark(request) {
      const signal = AbortSignal.any([request, lifetime.signal])
      const deadline = performance.now() + 45000
      while (host.getAttribute('aria-busy') === 'true' || !primary.loaded() || roofsBusy) {
        if (baseFailed || primaryContextLost || signal.aborted || performance.now() >= deadline)
          throw new Error('Scene unavailable')
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      if (baseFailed || primaryContextLost || signal.aborted) throw new Error('Scene unavailable')
      const report = await measureOrbit(primary, signal)
      const entries = /** @type {PerformanceResourceTiming[]} */ (performance.getEntriesByType('resource'))
      const bytes = entries.filter(entry => entry.name.startsWith(location.origin + '/'))
        .reduce((sum, item) => sum + item.transferSize, 0)
      return { edition: current.id, ...report, firstSceneMs: firstLoadMs, lastStyleSwitchMs: lastSwitchMs ?? null,
        mainThreadTransferBytes: bytes, viewport: [host.clientWidth, host.clientHeight], pixelRatio: devicePixelRatio,
        userAgent: navigator.userAgent }
    },
    applySplit,
    // Keep a finished city while the edition's other view covers it, drawing and loading nothing, outside the page so that
    // nothing finds or reaches it. False leaves the map to be destroyed.
    cover(shown, onLost) {
      // An early map's relief leaves its camera a fraction of a pixel from a new map's.
      if (!city || current.mode === 'early' || current.id !== shown.id || comparison || baseFailed || primaryContextLost || restored || sceneLoading ||
        host.getAttribute('aria-busy') !== 'false') return false
      covered = onLost
      observer.disconnect()
      const still = () => primary
      // MapLibre would size the detached map to its default 400 × 300 px and draw it.
      Object.assign(primary, { triggerRepaint: still, redraw: still, resize: still, covered: true })
      primary.fire('cover')
      // The drawing buffer is half of the map's graphics memory on a phone. uncover() sizes it afresh.
      const canvas = primary.getCanvas()
      canvas.width = canvas.height = 1
      host.replaceChildren()
      host.removeAttribute('aria-busy')
      return true
    },
    // Show the covered city again at the size and camera of now. An update follows with the rest of the state.
    uncover(next) {
      covered = undefined
      host.replaceChildren(base, overlay, pins)
      for (const name of ['triggerRepaint', 'redraw', 'resize', 'covered']) delete primary[name]
      primary.resize()
      move(next.camera, next.frame)
      observer.observe(host)
      primary.fire('uncover')
    },
    // The building pieces in view with their evaluated colour, for the inspector legend (src/grade-uniformity.js).
    renderedPieces(layers) {
      const present = layers.filter(id => primary.getLayer(id))
      if (sceneLoading || primaryContextLost || !present.length) return []
      return primary.queryRenderedFeatures(undefined, { layers: present }).map(({ layer, properties }) =>
        ({ layer: layer.id, properties, colour: layer.paint?.['fill-extrusion-color'] ?? layer.paint?.['fill-color'] }))
    },
    destroy() {
      lifetime.abort()
      observer.disconnect()
      removeComparison()
      removePeriodScene()
      retireBlocks()
      primary.remove()
      // The page shows another map, or none.
      if (covered) return
      host.replaceChildren()
      host.removeAttribute('data-scene-loading')
      host.removeAttribute('aria-busy')
    },
  }
}
