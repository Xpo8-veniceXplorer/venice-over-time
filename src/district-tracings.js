import { releasePath } from './release-path.js'

// The production exporter uses the same local tile pyramid for every edition.
// Each form declares its inclusive edition interval, including single-date traces.
export const districtTraceBounds = [12.27, 45.40, 12.39, 45.47]

/** @param {import('maplibre-gl').StyleSpecification} style */
export function addDistrictTraces(style, edition) {
  // Leave the water base for orientation. Modern walls and period proxy revisions
  // would obscure gaps in the traced evidence at the same camera.
  style.layers = style.layers.filter(layer => layer.type === 'background' || ('source' in layer && layer.source === 'venice'))
  style.sources.traces = {
    type:'vector', tiles:[location.origin + releasePath('/district-tracings/tiles/{z}/{x}/{y}.pbf')],
    bounds: /** @type {[number,number,number,number]} */ (districtTraceBounds), minzoom:11, maxzoom:15,
  }
  /** @type {import('maplibre-gl').FilterSpecification} */
  const dated = ['all', ['<=',['get','first'],edition], ['>=',['get','last'],edition]]
  style.layers.push(
    { id:'district-surfaces', type:'fill', source:'traces', 'source-layer':'traces', filter:['all',dated,['!=',['get','kind'],'shoreline']],
      paint:{'fill-color':['match',['get','kind'],'water','#719da1','land','#d3be8b','#ae7d5b'], 'fill-outline-color':'#655244'} },
    { id:'district-volumes', type:'fill-extrusion', source:'traces', 'source-layer':'traces',
      filter:['all',dated,['>', ['get','height'],0]],
      paint:{'fill-extrusion-color':'#bc8f64','fill-extrusion-height':['get','height'],'fill-extrusion-opacity':0.9} },
    { id:'district-shorelines', type:'line', source:'traces', 'source-layer':'traces',
      filter:['all',dated,['==',['get','kind'],'shoreline']],
      paint:{'line-color':'#713c26','line-width':3} },
  )
  return style
}

const requests = new Map()
export function loadTraceRecord(area = 'index') {
  if (!requests.has(area)) {
    const fetchRecord = fetch(releasePath('/district-tracings/' + encodeURIComponent(area) + '.json')).then(response => {
      if (!response.ok) throw new Error('Tracings unavailable')
      return response.json()
    }).catch(error => {
      requests.delete(area)
      throw error
    })
    requests.set(area, fetchRecord)
  }
  return requests.get(area)
}

export function traceInEdition(trace, edition) {
  return trace && trace.first <= edition && edition <= trace.last
}

export async function findEditionTrace(id, edition) {
  const index = await loadTraceRecord()
  return index.find(trace => trace.id === id && traceInEdition(trace, edition))
}

export async function traceFromHits(hits) {
  const shoreline = hits.find(hit => hit.layer.id === 'district-shorelines')
  if (shoreline) return shoreline.properties
  const [top] = hits
  if (hits.every(hit => hit.properties.id === top.properties.id)) return top.properties

  const index = await loadTraceRecord()
  let chosen = top.properties
  let outer = index.find(trace => trace.id === chosen.id)?.bounds
  if (!outer) return chosen
  // Use whole-trace bounds because a rendered polygon may be clipped at a tile edge.
  for (const { properties } of hits.slice(1)) {
    const inner = index.find(trace => trace.id === properties.id)?.bounds
    if (inner && inner[0] >= outer[0] && inner[1] >= outer[1] &&
        inner[2] <= outer[2] && inner[3] <= outer[3] &&
        inner.some((edge, i) => edge !== outer[i])) {
      chosen = properties
      outer = inner
    }
  }
  return chosen
}
