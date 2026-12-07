// The 1997 Giudecca sources the startup registry needs (src/evidence-sources.js), without the 1997 features, which load
// only with the reader. scripts/giudecca_1997.py writes research/data/giudecca-1997-sources.json from research/data/giudecca-1997.json.
import listed from '../research/data/giudecca-1997-sources.json' with { type: 'json' }

const bi = (/** @type {string} */ en, /** @type {string} */ it) => ({ en, it })
const privateRights = bi('Reference citation. Image reuse pending.', 'Citazione della fonte. Riutilizzo dell’immagine da verificare.')
const textRights = bi('Text reference. Illustration rights unverified.', 'Riferimento testuale. Diritti sulle illustrazioni da verificare.')
/** @param {{way: number, version: number}} way */
export const osmId = ({ way, version }) => `giudecca-osm-${way}-${version}`
export const ctrnId = (/** @type {string | number} */ id) => 'giudecca-ctrn-' + id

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
  'giudecca-mase-1998': {
    title: bi('MASE colour orthophoto · 9 July 1998', 'Ortofoto a colori MASE · 9 luglio 1998'),
    url: 'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map&service=WMS&request=GetCapabilities',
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
  ...Object.fromEntries(listed.osm.map(way => [
    osmId(way), {
      title: bi(`© OpenStreetMap contributors · way ${way.way} v${way.version}`,
        `© OpenStreetMap contributors · elemento ${way.way} v${way.version}`),
      url: way.url,
      rights: bi('ODbL 1.0 · coordinate source', 'ODbL 1.0 · fonte delle coordinate'),
    },
  ])),
  ...Object.fromEntries(listed.ctrn.map(id => [
    ctrnId(id), {
      title: bi(`Edifici (CTRN), ARPA Veneto (ARPAV) · ${id}`, `Edifici (CTRN), ARPA Veneto (ARPAV) · ${id}`),
      url: 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici',
      rights: bi('CC BY 3.0 · normalized vertices and inferred 1997 assignment',
        'CC BY 3.0 · vertici normalizzati e attribuzione dedotta al 1997'),
    },
  ])),
}
