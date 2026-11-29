import approved from '../data/giudecca-1997.json' with { type: 'json' }
import notesIt from '../data/giudecca-1997-notes-it.json' with { type: 'json' }

const bi = (en, it) => ({ en, it })
const features = new Map(approved.features.map(({ id, properties }) => [id, properties]))
export const giudecca1997FeatureIds = [...features.keys()]
const labelsIt = {
  'Giudecca building': 'Edificio della Giudecca',
  'Sacca Fisola housing': 'Edificio residenziale di Sacca Fisola',
  'Rio de Sacca Fisola and side canals': 'Rio de Sacca Fisola e canali laterali',
  'Ex-Fregnan lot 1, north range': 'Ex Fregnan, lotto 1 · corpo nord',
  'Ex-Fregnan lot 1, southwest range': 'Ex Fregnan, lotto 1 · corpo sud-ovest',
  'Ex-Fregnan lot 1, northwest corner': 'Ex Fregnan, lotto 1 · angolo nord-ovest',
  'Ex-Fregnan lot 1, Lavraneri range': 'Ex Fregnan, lotto 1 · corpo lungo i Lavraneri',
}

const privateRights = bi('Reference citation. Image reuse pending.', 'Citazione della fonte. Riutilizzo dell’immagine da verificare.')
const textRights = bi('Text reference. Illustration rights unverified.', 'Riferimento testuale. Diritti sulle illustrazioni da verificare.')
const osmId = ({ way, version }) => `giudecca-osm-${way}-${version}`
const ctrnId = id => 'giudecca-ctrn-' + id

/** @type {Record<string, {title: ReturnType<typeof bi>, rights: ReturnType<typeof bi>, url: string}>} */
export const giudeccaSources = {
  'giudecca-osm': {
    title: bi('© OpenStreetMap contributors · Giudecca boundary', '© OpenStreetMap contributors · perimetro della Giudecca'),
    url: 'https://www.openstreetmap.org/relation/2683672', rights: bi('ODbL 1.0 · derived geometry', 'ODbL 1.0 · geometria derivata'),
  },
  'giudecca-aima': {
    title: bi('AIMA orthophoto · frames 127160w and 128130w', 'Ortofoto AIMA · fotogrammi 127160w e 128130w'),
    url: 'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities',
    rights: privateRights,
  },
  'giudecca-cgr-1994': {
    title: bi('CGR / Zollet · 29 April 1994', 'CGR / Zollet · 29 aprile 1994'),
    url: 'https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72525?f=pjson',
    rights: privateRights,
  },
  'giudecca-ctrn': {
    title: bi('Edifici (CTRN), ARPA Veneto (ARPAV) · eaves elevations', 'Edifici (CTRN), ARPA Veneto (ARPAV) · quote di gronda'),
    url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici', rights: bi('CC BY 3.0', 'CC BY 3.0'),
  },
  'giudecca-fregnan-history': {
    title: bi('Ex Fregnan housing · local history', 'Edilizia ex Fregnan · storia locale'),
    url: 'https://www.conoscerevenezia.it/?p=42609', rights: textRights,
  },
  'giudecca-maranelli': {
    title: bi('Maranelli (2023) · first-lot design and construction', 'Maranelli (2023) · progetto e costruzione del primo lotto'),
    url: 'https://scindeks-clanci.ceon.rs/data/pdf/1821-3952/2023/1821-39522303370M.pdf', rights: textRights,
  },
  ...Object.fromEntries(approved.features.flatMap(({ properties: p }) => (p.osm ?? []).map(way => [
    osmId(way), {
      title: bi(`© OpenStreetMap contributors · way ${way.way} v${way.version}`,
        `© OpenStreetMap contributors · elemento ${way.way} v${way.version}`),
      url: way.url,
      rights: bi('ODbL 1.0 · coordinate source', 'ODbL 1.0 · fonte delle coordinate'),
    },
  ]))),
  ...Object.fromEntries(approved.features.flatMap(({ properties: p }) => [
    ...(p.ctrnId ? [p.ctrnId] : []), ...(p.heightRecords ?? []).map(([id]) => id)].map(id => [
    ctrnId(id), {
      title: bi(`Edifici (CTRN), ARPA Veneto (ARPAV) · ${id}`, `Edifici (CTRN), ARPA Veneto (ARPAV) · ${id}`),
      url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici',
      rights: bi('CC BY 3.0 · normalized vertices and inferred 1997 assignment',
        'CC BY 3.0 · vertici normalizzati e attribuzione dedotta al 1997'),
    },
  ]))),
}

const metres = (/** @type {number} */ value, /** @type {'en' | 'it'} */ locale) =>
  `${locale === 'it' ? String(value).replace('.', ',') : value} m`
const persistence = bi(' The CTRN survey dates from 2007 or earlier; the August 1996 aerial shows the roof, so persistence to 17 September 1997 is assumed.',
  ' Il rilievo CTRN risale al 2007 o prima; l’ortofoto dell’agosto 1996 mostra la copertura, per cui si presume la permanenza al 17 settembre 1997.')
/**
 * How each height source of scripts/giudecca_1997.py reads. `r` lists the CTRN records as "id (eaves)", the record
 * that gives the height first, and `n` counts the comparables of an estimate.
 * @type {Record<string, (h: number, r: Record<'en' | 'it', string>, n: number) => ReturnType<typeof bi>>}
 */
const heightNotes = {
  own: (h, r) => bi(`The eaves are those of the range’s own CTRN record, ${r.en}, above the city’s zero plane.${persistence.en}`,
    `La gronda è quella del record CTRN del corpo stesso, ${r.it}, sul piano zero della città.${persistence.it}`),
  wall: (h, r) => bi(`The eaves, ${metres(h, 'en')}, are those of the first CTRN record attached to the present wall that shares this outline, the lower median of its records: ${r.en}.${persistence.en}`,
    `La gronda, ${metres(h, 'it')}, è quella del primo record CTRN associato al muro attuale che condivide questa sagoma, la mediana inferiore dei suoi record: ${r.it}.${persistence.it}`),
  centred: (h, r) => bi(`The eaves, ${metres(h, 'en')}, are those of the first CTRN record listed, the lower median of the records centred in this outline: ${r.en}.${persistence.en}`,
    `La gronda, ${metres(h, 'it')}, è quella del primo record CTRN elencato, la mediana inferiore dei record centrati in questa sagoma: ${r.it}.${persistence.it}`),
  levels: h => bi(`No CTRN record attaches to this outline. The height, ${metres(h, 'en')}, is the atlas’s estimate for the present wall from its OpenStreetMap storey count, as in the city-1997 pipeline.`,
    `Nessun record CTRN corrisponde a questa sagoma. L’altezza, ${metres(h, 'it')}, è la stima dell’atlante per il muro attuale dal numero di piani di OpenStreetMap, come nella procedura della città del 1997.`),
  block: (h, r) => bi(`No CTRN record is centred in this outline. The height, ${metres(h, 'en')}, is the atlas’s estimate for the present wall: the median surveyed eaves of nearby buildings in its block, ${r.en}.`,
    `Nessun record CTRN è centrato in questa sagoma. L’altezza, ${metres(h, 'it')}, è la stima dell’atlante per il muro attuale: la mediana delle gronde rilevate degli edifici vicini del suo isolato, ${r.it}.`),
  church: (h, r, n) => bi(`Inferred from type. No present wall shares this outline, and the one CTRN record centred in it (2812722, 6.99 m) cannot be assigned to a part of the church. The height, ${metres(h, 'en')}, is the lower median CTRN eaves of the ${n} church walls in the city with a CTRN record, the pipeline’s rule for a church without its own record: ${r.en}.`,
    `Dedotta dal tipo. Nessun muro attuale condivide questa sagoma, e l’unico record CTRN centrato in essa (2812722, 6,99 m) non si può attribuire a una parte della chiesa. L’altezza, ${metres(h, 'it')}, è la mediana inferiore delle gronde CTRN dei ${n} muri di chiese della città che hanno un record CTRN, la regola della procedura per una chiesa senza record proprio: ${r.it}.`),
  group: (h, r, n) => bi(`No CTRN record or present wall attaches to this outline. The height, ${metres(h, 'en')}, is the median measured eaves of the other ${n} Sacca Fisola housing blocks in this layer: ${r.en}.`,
    `Nessun record CTRN o muro attuale corrisponde a questa sagoma. L’altezza, ${metres(h, 'it')}, è la mediana delle gronde misurate degli altri ${n} edifici residenziali di Sacca Fisola in questo strato: ${r.it}.`),
}
const flatCap = bi('The roof is drawn as a flat cap at the eaves over the roof outline that the August 1996 aerial shows. Its pitch, ridge and covering are not drawn.',
  'La copertura è disegnata come un piano alla quota di gronda sulla sagoma del tetto visibile nell’ortofoto dell’agosto 1996. Pendenza, colmo e manto non sono disegnati.')

function sourcesFor(p, keys) {
  return keys.flatMap(key => {
    switch (key) {
      case 'osm': return [...(p.osm ?? []).map(osmId), ...(p.ownershipSource ? ['giudecca-osm'] : [])]
      case 'ctrn': return [ctrnId(p.ctrnId)]
      case 'ctrn-height': return (p.heightRecords ?? []).map(([id]) => ctrnId(id))
      case 'ctrn-layer': return ['giudecca-ctrn']
      case 'cgr-1999': return ['veneto-1999-strip45']
      case 'landsat': return ['1997']
      case 'junghans-existing': return ['junghans-existing-plan']
      default: return ['giudecca-' + key]
    }
  })
}

export function giudeccaEvidence(id) {
  const p = features.get(id)
  if (!p) return undefined
  const note = bi(p.observation, notesIt[p.observation])
  const attributes = Object.fromEntries(Object.entries(p.grades).map(([attr, grade]) => {
    const extruded = p.heightM != null
    const unset = (attr === 'height' || attr === 'roof') && !extruded
    let sourceIds = unset ? [] : sourcesFor(p, p.sources[attr])
    let detail = note
    if (unset) detail = grade === 'N' ? bi('Not applicable to this surface.', 'Non applicabile a questa superficie.')
      : bi('Unresolved for 17 September 1997. The map shows a flat plan.',
        'Da verificare per il 17 settembre 1997. La mappa mostra la sagoma in pianta.')
    if (extruded && attr === 'height') {
      const listed = (/** @type {'en' | 'it'} */ locale) => (p.heightRecords ?? []).map(([id, eaves]) => `${id} (${metres(Number(eaves), locale)})`).join(', ')
      detail = heightNotes[p.heightSource](p.heightM, bi(listed('en'), listed('it')), p.heightCount)
      sourceIds = sourcesFor(p, [p.heightRecords ? 'ctrn-height' : p.heightSource === 'levels' ? 'osm' : 'ctrn-layer', 'aima'])
    }
    if (extruded && attr === 'roof') {
      detail = flatCap
      sourceIds = sourcesFor(p, ['aima', 'cgr-1999'])
    }
    if (attr === 'appearance' && p.kind === 'building') {
      detail = bi('Grade applies to visible overhead form at the scale of the source. Façades, materials and colour remain unresolved.',
        'Il grado riguarda la forma visibile dall’alto alla scala della fonte. Restano da verificare facciate, materiali e colori.')
    }
    if (attr === 'date') detail = bi(
      'Presence at the edition date of 17 September 1997 is inferred from near-date evidence.',
      'La presenza alla data dell’edizione, 17 settembre 1997, è dedotta da fonti di data vicina.')
    return [attr, { grade, sourceIds, note: detail }]
  }))
  return {
    id, area: 'giudecca', state: 'present', form: bi(p.name, labelsIt[p.name] ?? p.name), note, attributes,
    sourceIds: [...new Set(Object.values(attributes).flatMap(attr => attr.sourceIds))], events: [],
  }
}
