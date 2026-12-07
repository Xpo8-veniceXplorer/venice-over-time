import waterfront from '../research/data/waterfront-landings.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'

const imageryRights = bi('Citation only. Redistribution and tracing permissions remain unconfirmed.',
  'Solo citazione. Restano da verificare i diritti di ridistribuzione e ricalco.')
const landings = {
  'san-stae': {
    title: bi('San Stae ferry landing', 'Approdo di San Stae'),
    point: [12.33079, 45.44173],
    imageryRecord: '2727858',
    imageryDate: bi('23 June 2025', '23 giugno 2025'),
    historical: bi(
      'The AIMA 1994–98 mosaic shows a covered platform at approximately the mapped San Stae footprint, with access from the quay. The ledger associates it with frame 128130w, August 1996. The individual frame at the landing remains unverified.',
      'Il mosaico AIMA 1994–98 mostra un approdo coperto circa in corrispondenza della sagoma cartografata di San Stae, con accesso dalla riva. Il registro lo associa al fotogramma 128130w dell’agosto 1996. Resta da verificare il singolo fotogramma in corrispondenza dell’approdo.'),
    modern: bi(
      'OpenStreetMap maps two metal footway centrelines between the quay and the covered platform. The 23 June 2025 Vantor image gives plan context. The model uses the mapped alignment and an estimated width.',
      'OpenStreetMap cartografa gli assi di due passaggi pedonali in metallo fra la riva e l’approdo coperto. L’immagine Vantor del 23 giugno 2025 documenta il contesto in pianta. Il modello usa il tracciato cartografato e una larghezza stimata.'),
  },
  salute: {
    title: bi('Salute ferry landing by the Rio della Salute', 'Approdo della Salute presso il rio della Salute'),
    point: [12.33437, 45.43115],
    imageryRecord: '2460883',
    imageryDate: bi('30 March 2025', '30 marzo 2025'),
    historical: bi(
      'The AIMA 1994–98 mosaic shows a covered structure with access to the quay landward of the later Salute platform. The 1997 model shifts the mapped outline about 5 m toward the quay. The ledger associates the older structure with frame 128130w, August 1996. The individual frame at the landing remains unverified.',
      'Il mosaico AIMA 1994–98 mostra una struttura coperta con accesso dalla riva, più vicina alla sponda rispetto all’approdo successivo della Salute. Il modello del 1997 sposta la sagoma cartografata di circa 5 m verso la riva. Il registro associa la struttura precedente al fotogramma 128130w dell’agosto 1996. Resta da verificare il singolo fotogramma in corrispondenza dell’approdo.'),
    modern: bi(
      'OpenStreetMap maps two wooden footway centrelines and a deck beside the quay. The 30 March 2025 Vantor image shows the covered platform and its approach. The model uses the mapped alignments and estimated footway widths.',
      'OpenStreetMap cartografa gli assi di due passaggi pedonali in legno e una piattaforma a ridosso della riva. L’immagine Vantor del 30 marzo 2025 mostra l’approdo coperto e il suo accesso. Il modello usa i tracciati cartografati e larghezze stimate per i passaggi pedonali.'),
  },
}

const grades = { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' }
const formLimits = bi(
  'The 5 m shelter height, flat roof and display colours are schematic. The exact 1997 outlines, gangway layout, levels and finishes remain unverified.',
  'L’altezza di 5 m, la copertura piana e i colori dell’approdo sono schematici. Restano da verificare le sagome precise, la disposizione delle passerelle, le quote e le finiture nel 1997.')
const ledger = addReference('ferry-platform-ledger', 'Ferry platform evidence ledger', 'Venice Over Time',
  'https://github.com/AuvreyDurelle/vx-interactive-old-map/blob/2f6717e94cf77e49fc8e73f8c75d625d674a1bd1/research/notes/districts/ferry-platforms.csv', {
    title: bi('Ferry platform evidence ledger', 'Registro dei riscontri sugli approdi'),
    acquisition: 'inspected',
    limits: bi('Records the visual comparison and frame-index association.',
      'Registra il confronto visivo e l’associazione con l’indice dei fotogrammi.'),
  })
const historicalDeck = bi(
  'The single deck strip marks the shoreline connection schematically. Its width, alignment, level and material remain unverified.',
  'La fascia unica indica schematicamente il collegamento con la riva. Restano da verificare larghezza, tracciato, quota e materiale.')

export const waterfrontVolumes = {}
export const waterfrontRevisions = {}

for (const [site, { buildingId, area, shelterWay, today }] of Object.entries(waterfront.landings)) {
  const { title, point: [lon, lat], imageryRecord, imageryDate, historical, modern } = landings[site]
  const osm = (way, en, it) => {
    const [id, , version] = way.split('/')
    return addReference(`osm-way-${id}`, en, `OpenStreetMap contributors · ${id} v${version}`,
      'https://www.openstreetmap.org/way/' + way,
      { title: bi(en, it), rights: bi('ODbL 1.0', 'ODbL 1.0'), acquisition: 'inspected' })
  }
  const shelter = osm(shelterWay, title.en, title.it)
  const approaches = today.map(({ way }) => osm(way, title.en + ' · access deck', title.it + ' · accesso dalla riva'))
  const bbox = [lon - 0.00065, lat - 0.00038, lon + 0.00065, lat + 0.00038].map(v => v.toFixed(8)).join(',')
  const aimaQuery = new URLSearchParams({
    map: '/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map', service: 'WMS', version: '1.1.1',
    request: 'GetMap', layers: 'OI.ORTOIMMAGINI.1994.32', styles: '', srs: 'EPSG:4326',
    bbox, width: '520', height: '430', format: 'image/png',
  })
  const aima = addReference(`aima-landing-${site}`, 'AIMA · MASE orthophoto mosaic', 'AIMA · MASE Geoportale Nazionale',
    'https://wms.pcn.minambiente.it/ogc?' + aimaQuery, {
      title: bi('AIMA 1994–98 orthophoto mosaic', 'Mosaico di ortofoto AIMA 1994–98'),
      record: 'OI.ORTOIMMAGINI.1994.32', acquisition: 'inspected', rights: imageryRights,
    })
  const vantageQuery = new URLSearchParams({
    geometry: `${lon},${lat}`, geometryType: 'esriGeometryPoint', sr: '4326', mapExtent: bbox,
    imageDisplay: '520,430,96', tolerance: '0', layers: 'all:0', returnGeometry: 'false', f: 'json',
  })
  const vantage = addReference(`vantor-landing-${site}`, 'Vantor · Esri World Imagery', 'Vantor · Esri World Imagery',
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify?' + vantageQuery, {
      record: imageryRecord, depiction: imageryDate, acquisition: 'inspected', rights: imageryRights,
      limits: bi('Plan comparison. Stated positional accuracy is 8.47 m.',
        'Confronto in pianta. L’accuratezza posizionale dichiarata è di 8,47 m.'),
    })
  waterfrontVolumes[buildingId] = {
    area, first: 6, last: 7, label: title, sourceIds: [shelter, aima, ledger, vantage, ...approaches], events: [], grades,
    attributes: {
      // The mapped shelter shows a covered landing stands here; nothing measures its height, roof or finish.
      height: { grade: 'D', sourceIds: [shelter], note: bi('The retained 5 m display height is unmeasured.',
        'L’altezza di 5 m mantenuta nel modello non è stata misurata.') },
      roof: { grade: 'D', sourceIds: [shelter], note: bi('The model uses a flat cap. The roof profile is unverified.',
        'Il modello usa una copertura piana. Resta da verificare il profilo della copertura.') },
      appearance: { grade: 'D', sourceIds: [shelter], note: bi('The shelter colours and finishes are unverified.',
        'Restano da verificare i colori e le finiture dell’approdo.') },
    },
    note: bi(`${historical.en} ${modern.en} ${formLimits.en}`, `${historical.it} ${modern.it} ${formLimits.it}`),
  }
  for (const [edition, index, sourceIds, observation, limits] of [
    ['1997', 6, [aima, ledger, shelter], historical, historicalDeck],
    ['today', 7, [...approaches, vantage], modern,
      bi('Deck levels, installation date and construction details remain unverified.',
        'Restano da verificare le quote delle passerelle, la data di posa e i dettagli costruttivi.')],
  ]) {
    waterfrontRevisions[`${site}-landing-deck-${edition}`] = {
      area, first: index, last: index, sourceIds, events: [], grades: { ...grades, roof: 'N' },
      attributes: { roof: { grade: 'N', sourceIds, note: bi('The shore approach is an open deck, so it has no roof.',
        'L’accesso dalla riva è una passerella scoperta e non ha copertura.') } },
      label: bi(title.en + ' · shore approach', title.it + ' · accesso dalla riva'),
      note: bi(`${observation.en} ${limits.en}`, `${observation.it} ${limits.it}`),
    }
  }
}
