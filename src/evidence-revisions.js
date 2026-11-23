import accademiaConnections from '../data/accademia-platform-connections.json' with { type: 'json' }
import ferryPiers from '../data/ferry-pier-evidence.json' with { type: 'json' }
import fishMarket from '../data/district-work/san-polo-market-1886-1913.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'
import { datedEvent, placeEvents } from './evidence-landmarks.js'

addReference('arsenale-works', 'Le trasformazioni dell’Arsenale', 'Ateneo Veneto · Claudio Menichelli, pp. 145–151, figs. 15–16', 'https://ateneoveneto.org/wp-content/uploads/2023/06/2.CCVIII.20.1_Menichelli.pdf')
addReference('s-leonardo-history', 'Rio di San Leonardo', 'Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=37830')
addReference('railway-1846', 'Railway bridge chronology', 'Ferrovie.it', 'https://www.ferrovie.it/portale/leggi.php?id=4527')

addReference('basso-opening-1846', 'Felicitazioni a Venezia per l’apertura del ponte sulla laguna', 'Biblioteca Nazionale Centrale di Firenze · ark:/13960/t8x951t4g',
  'https://archive.org/details/bub_gb_zz3e2wlZxi0C', {
    publication: bi('1846, Tipografia Andrea Santini e figlio, Venice', '1846, Tipografia Andrea Santini e figlio, Venezia'),
    acquisition: 'inspected', rights: bi('Public Domain Mark 1.0, Internet Archive record', 'Marchio di pubblico dominio 1.0, scheda Internet Archive'),
    limits: bi('Luigi Basso’s contemporary ode celebrates the opening. It gives no engineering dimensions.',
      'L’ode coeva di Luigi Basso celebra l’apertura. Non indica misure di progetto.'),
  })

addReference('giorgio-palladio-church', 'Chiesa del monastero di San Giorgio Maggiore', 'Palladio Museum · opera 34',
  'https://mediateca.palladiomuseum.org/palladio/opera.php?id=34', {
    acquisition: 'inspected',
    limits: bi('Dates the Palladian church and later façade. It leaves the footprint of the predecessor unresolved.', 'Data la chiesa palladiana e la facciata successiva. La sagoma della chiesa precedente resta incerta.'),
  })
addReference('giorgio-1841-correction', 'Giudecca e isole · Rettifica 1841', 'Archivio di Stato di Venezia · ASVE_MA_001974',
  'https://asve.arianna4.cloud/patrimonio/e786c656-01dc-49ff-88e5-d41c6b7fd6b7', {
    depiction: bi('1841 correction, sheet 7.4', 'Rettifica del 1841, foglio 7.4'),
    acquisition: 'inspected',
    limits: bi('Shows the detached harbor wall. Survey fit and exact works dates remain unresolved.', 'Raffigura la diga foranea staccata. Restano incerti l’allineamento del rilievo e le date esatte dei lavori.'),
  })
addReference('giorgio-teatro-verde-osm', 'Teatro Verde', 'OpenStreetMap · way 813824921 v2',
  'https://www.openstreetmap.org/way/813824921/history/2', {
    acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Modern outline used to identify the theatre footprint. Its construction date comes from the island history.', 'La sagoma moderna identifica il teatro. La data di costruzione è tratta dalla storia dell’isola.'),
  })

const leonardo = datedEvent('leonardo-fill', 1818, 1818, 'Rio di San Leonardo filled', 'Interramento del Rio di San Leonardo',
  bi('The local history dates the fill to 1818. Ughi depicts the channel before the fill.', 'La storia locale data l’interramento al 1818. Ughi documenta il canale prima dell’interramento.'), ['c1729', 's-leonardo-history'])
const railway = datedEvent('lagoon-railway-bridge', 1846, 1846, 'Railway crosses the lagoon', 'La ferrovia attraversa la laguna',
  bi('The city plan omits the bridge. Luigi Basso’s ode, printed in Venice in 1846 for its opening, corroborates the railway chronology. The alignment and terminal footprint remain inferred.', 'La pianta cittadina omette il ponte. L’ode di Luigi Basso, stampata a Venezia nel 1846 per l’apertura, conferma la cronologia ferroviaria. Tracciato e sagoma della stazione restano ipotetici.'), ['1846', 'basso-opening-1846', 'railway-1846', 'c1863'], 'contemporary-record')
const basin = datedEvent('join-darsena-grande', 1874, 1880, 'Joining of the Nuova and Novissima basins', 'Unione delle darsene Nuova e Novissima',
  bi('Work started in 1874, demolition on the divider followed in 1875, and dredging reached the project depth in 1880. The Vecchia basin remained separate.', 'I lavori iniziarono nel 1874, con le prime demolizioni sull’isola divisoria nel 1875. Il dragaggio raggiunse la profondità di progetto nel 1880. La darsena Vecchia rimase separata.'), ['c1863', 'c1886', 'arsenale-works'])
const docks = datedEvent('arsenale-north-docks', 1880, 1880, 'Completion of the northern dry dock works', 'Completamento dei lavori ai bacini di carenaggio settentrionali',
  bi('These works ended in May 1880 and were separate from the joining of the Nuova and Novissima.', 'Questi lavori terminarono nel maggio del 1880 ed erano distinti dall’unione delle darsene Nuova e Novissima.'), ['arsenale-works', 'c1886'])
const fisola = datedEvent('sacca-fisola-housing-construction', 1960, 1974, 'Construction of public housing', 'Costruzione delle abitazioni popolari',
  bi('The 1956 proposal precedes IACP construction reported between 1960 and 1974. Earlier reclamation footprints remain unresolved.', 'La proposta del 1956 precede gli interventi IACP segnalati tra il 1960 e il 1974. L’estensione delle prime bonifiche resta incerta.'), ['sacca-fisola-1956'])
const giorgioHarbor = datedEvent('giorgio-harbor-wall-depictions', 1729, 1841,
  'Open quay in Ughi and detached harbor wall by 1841', 'Riva aperta in Ughi e diga foranea staccata entro il 1841',
  bi('The plans bracket the first appearance of the wall in the reviewed sources. Its construction date and exact earlier shoreline remain open.', 'Le piante delimitano la prima comparsa della diga nelle fonti esaminate. Restano incerte la data di costruzione e l’esatta linea di riva precedente.'),
  ['c1729', 'giorgio-1841-correction', '1846'], 'period-depiction')

placeEvents['san-giorgio-maggiore'].unshift(
  datedEvent('giorgio-palladian-church', 1565, 1611,
    'Palladian church and later façade', 'Chiesa palladiana e facciata successiva',
    bi('The 1500 woodcut shows the preceding complex. Palladio’s project dates to 1565, and the present façade was built in 1607–11.', 'La xilografia del 1500 raffigura il complesso precedente. Il progetto di Palladio risale al 1565 e la facciata attuale fu realizzata tra il 1607 e il 1611.'),
    ['1500', 'giorgio-palladio-church']),
  giorgioHarbor,
)
placeEvents['san-giorgio-maggiore'].push(
  datedEvent('giorgio-teatro-verde-1954', 1954, 1954,
    'Construction of Teatro Verde', 'Costruzione del Teatro Verde',
    bi('The open-air theatre dates to 1954. Its building proxy is excluded from the six scenes through 1913.', 'Il teatro all’aperto risale al 1954. Il suo volume schematico è escluso dalle sei scene fino al 1913.'),
    ['san-giorgio-maggiore-1951', 'giorgio-teatro-verde-osm']),
)

const approximate = bi('The traced extent follows district-scale maps or the modern reference. Confirm exact edges on local sheets or aerials.', 'L’estensione tracciata segue piante a scala di quartiere o il riferimento moderno. Verificare i margini esatti su fogli locali o riprese aeree.')
const western = [...placeEvents['santa-lucia'], railway]
const giardini = placeEvents['giardini-della-biennale']
const sacca = [...placeEvents['sacca-fisola'], fisola]

function revision(area, first, last, en, it, sourceIds, events = [], note = approximate) {
  return { area, first, last, label: bi(en, it), sourceIds, events, note }
}

const accademiaConnectionSources = accademiaConnections.map(({ id, version }) =>
  addReference(`accademia-deck-${id}`, 'Accademia · passerelle ACTV', `OpenStreetMap · way ${id} v${version}`,
    `https://www.openstreetmap.org/way/${id}/history/${version}`, {
      acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
      limits: bi('Maps the present wooden footway centreline. Width, level and construction date remain unverified.',
        'Cartografa l’asse del passaggio pedonale odierno in legno. Larghezza, quota e data di costruzione restano da verificare.'),
    }))

export const revisions = {
  'accademia-platform-connections': {
    ...revision('dorsoduro', 7, 7, 'Accademia boarding platform connections', 'Passerelle degli approdi di Accademia',
      accademiaConnectionSources, [], bi(
        'The present wooden footways connect the Dorsoduro quay with both boarding platforms. The deck follows mapped centrelines with an estimated width and no measured elevation. The installation date and 1997 layout remain unresolved.',
        'I passaggi pedonali in legno collegano oggi la riva di Dorsoduro ai due approdi. Il piano di calpestio segue gli assi cartografati con larghezza stimata e quota non rilevata. Restano da verificare la data di posa e la disposizione nel 1997.')),
    grades: { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'C', date: 'C' },
  },
  'western-lagoon-before-port': revision('santa-croce', 0, 3, 'Western lagoon before the port', 'Laguna occidentale prima del porto', ['1846', 'c1863', 'c1886'], western),
  'pedestrian-terminal-before-road': revision('santa-croce', 0, 5, 'Water before the present road terminus', 'Acqua prima dell’attuale terminal stradale', ['1913', '1997'], [], bi('The shape compares earlier maps with the late-century extent. Establish the intervening works chronology.', 'La forma confronta le piante precedenti con l’estensione di fine secolo. Accertare la cronologia dei lavori intermedi.')),
  'campo-di-marte-earlier-water': revision('dorsoduro', 0, 1, 'Earlier water at Campo di Marte', 'Acqua precedente al Campo di Marte', ['c1729', '1846']),
  'santa-chiara': revision('santa-croce', 0, 3, 'Separate Santa Chiara island', 'Isola separata di Santa Chiara', ['c1729', '1846', 'c1863', 'c1886']),
  'santa-lucia-before-rail-yards': revision('cannaregio', 0, 2, 'Santa Lucia before the rail yards', 'Santa Lucia prima degli scali ferroviari', ['1846', 'c1863'], western),
  'early-rail-yard': revision('cannaregio', 3, 3, 'Early rail yard', 'Primo scalo ferroviario', ['c1863'], western),
  'western-docks-before-twentieth-century-extensions': revision('santa-croce', 4, 5, 'Western docks before twentieth-century extensions', 'Moli occidentali prima degli ampliamenti del Novecento', ['c1886', '1913'], western),
  'late-port-moorage': revision('santa-croce', 4, 5, 'Port moorage', 'Ormeggi del porto', ['c1886', '1913']),
  'sacca-fisola-before-housing': revision('giudecca', 0, 5, 'Sacca Fisola before housing reclamation', 'Sacca Fisola prima della bonifica residenziale', ['1846', 'c1863', 'c1886', '1997'], sacca, bi('Small early reclamation is reported on 1839–1840 plans but remains unresolved in the published scans.', 'Piccole bonifiche precoci sono segnalate su piante del 1839–1840, ma restano incerte nelle scansioni pubblicate.')),
  'sacca-fisola-north-patch': revision('giudecca', 4, 5, 'Northern Sacca Fisola reclamation patch', 'Lembo settentrionale della bonifica di Sacca Fisola', ['c1886', '1913'], sacca),
  'san-biagio-unbroken-patch': revision('giudecca', 4, 4, 'Continuous Sacca San Biagio patch', 'Lembo continuo di Sacca San Biagio', ['c1886', '1913'], sacca),
  'santelena-modern-reclamation': revision('castello', 0, 5, 'Water before modern Sant’Elena reclamation', 'Acqua prima della bonifica moderna di Sant’Elena', ['c1886', '1913', '1997']),
  'historic-santelena-islet': revision('castello', 0, 5, 'Historic islet of Sant’Elena', 'Isolotto storico di Sant’Elena', ['c1729', '1846', '1913']),
  'santelena-parade-ground': revision('castello', 4, 5, 'Sant’Elena parade ground', 'Piazza d’armi di Sant’Elena', ['c1886', '1913']),
  'eastern-castello-before-gardens': revision('castello', 0, 1, 'Eastern Castello before the gardens', 'Castello orientale prima dei giardini', ['c1729', '1846']),
  giardini: revision('castello', 2, 5, 'Giardini waterfront', 'Fronte d’acqua dei Giardini', ['1846', '1913'], giardini),
  'giardini-first-pavilions': revision('castello', 5, 5, 'First exhibition buildings', 'Primi edifici espositivi', ['1913'], giardini,
    bi('The 1895 exhibition and 1907 pavilion establish early buildings. Check each footprint and roof against a dated pavilion record.', 'L’esposizione del 1895 e il padiglione del 1907 documentano i primi edifici. Verificare ogni pianta e copertura sui documenti datati dei padiglioni.')),
  'arsenale-basin-divider': revision('castello', 0, 3, 'Divider between the Arsenale basins', 'Isola divisoria fra le darsene dell’Arsenale', ['c1863', 'arsenale-works'], [basin]),
  'arsenale-before-dry-docks': revision('castello', 0, 3, 'Arsenale before the northern dry docks', 'Arsenale prima dei bacini di carenaggio settentrionali', ['1500', 'c1729', '1846', 'c1863', 'arsenale-works', 'today'], [docks], bi(
    'De’ Barbari shows lagoon beyond the Arsenale enclosure. Ughi, the plan revised through 1846 and Ettling show the same broad land–water arrangement. The water mask uses the modern outline to cover the later Piemonte projection. The exact earlier quay line is approximate.',
    'De’ Barbari mostra la laguna oltre il recinto dell’Arsenale. Ughi, la pianta riveduta fino al 1846 ed Ettling mostrano lo stesso assetto generale di terre e acque. La maschera idrografica segue l’estensione moderna per coprire il successivo promontorio del bacino Piemonte. La linea di riva storica resta approssimativa.')),
  'arsenale-piemonte-before-expansion': revision('castello', 4, 4, 'Open water east of the paired dry docks', 'Acque aperte a est dei due bacini di carenaggio', ['arsenale-works', 'c1886', 'today'], [], bi(
    'The 1880 and 1881 works plans show two dry docks with water to the east. The later Piemonte dock belongs to the 1903–1917 expansion. The guidebook inset obscures the local shore, so its displayed edge is approximate. Construction progress in 1913 remains uncertain.',
    'Le piante dei lavori del 1880 e del 1881 mostrano due bacini di carenaggio con acqua a est. Il bacino Piemonte appartiene all’ampliamento del 1903–1917. Il riquadro della guida nasconde la riva, qui approssimativa. Resta incerto lo stato dei lavori nel 1913.')),
  'arsenale-darsena-channels': revision('castello', 0, 3, 'Arsenale channels before the basin works', 'Canali dell’Arsenale prima dei lavori alle darsene', ['c1863', 'arsenale-works'], [basin]),
  'san-giorgio-before-harbor-wall': revision('san-marco', 0, 1,
    'Open water at San Giorgio Maggiore', 'Acqua libera presso San Giorgio Maggiore',
    ['1500', 'c1729', 'giorgio-1841-correction', 'today'], [giorgioHarbor],
    bi('The water revision covers the modern detached wall in 1500 and c. 1729. The earlier island shoreline remains approximate.', 'La revisione idrografica copre la diga foranea moderna nel 1500 e nel 1729 circa. La linea di riva precedente resta approssimativa.')),
  'rio-de-san-leonardo': revision('cannaregio', 0, 1, 'Open Rio di San Leonardo', 'Rio di San Leonardo aperto', ['c1729', 's-leonardo-history'], [leonardo]),
  'rio-de-castelo': revision('castello', 0, 1, 'Open canal along present Via Garibaldi', 'Canale aperto lungo l’attuale Via Garibaldi', ['c1729', '1846'], placeEvents['via-garibaldi']),
}

for (const number of [1, 2, 3]) {
  revisions[`san-biagio-patch-${number}`] = revision('giudecca', 5, 5, 'Sacca San Biagio patch', 'Lembo di Sacca San Biagio', ['1913'], sacca)
}
revisions['railway-1846'] = revision('cannaregio', 2, 5, 'Railway crossing', 'Collegamento ferroviario', ['1846', 'c1863'], [railway])
for (const number of [0, 1]) {
  revisions[`railway-track-${number}`] = revisions['railway-1846']
  revisions[`rail-port-track-${number}`] = revision('santa-croce', 4, 5, 'Port railway track', 'Binario ferroviario del porto', ['c1886', '1913'], western)
}
for (const number of [0, 1, 2]) {
  revisions[`rail-yard-track-${number}`] = revision('cannaregio', 3, 5, 'Rail yard track', 'Binario dello scalo ferroviario', ['c1863', 'c1886', '1913'], western)
}
revisions['rome-causeway'] = revision('santa-croce', 6, 7, 'Road causeway', 'Ponte stradale', ['1997', 'today'])
revisions['rio-terra-san-leonardo'] = revision('cannaregio', 2, 7, 'Street over the former Rio di San Leonardo', 'Strada sopra l’ex Rio di San Leonardo', ['c1729', '1846', 'today'], [leonardo])
revisions['via-eugenia'] = revision('castello', 2, 3, 'Via Eugenia', 'Via Eugenia', ['1846', 'c1863'], placeEvents['via-garibaldi'])
revisions['via-garibaldi'] = revision('castello', 4, 7, 'Via Garibaldi', 'Via Garibaldi', ['c1886', 'today'], placeEvents['via-garibaldi'])

export const modeledVolumes = {
  'atlas-transport-1': revision('cannaregio', 2, 2, 'Schematic early station volume', 'Volume schematico della prima stazione', ['1846', 'c1863'], western),
  'atlas-transport-2': revision('cannaregio', 3, 5, 'Schematic railway terminus volume', 'Volume schematico del capolinea ferroviario', ['c1863', '1913'], western),
  'atlas-transport-3': revision('cannaregio', 3, 5, 'Schematic railway yard volume', 'Volume schematico dello scalo ferroviario', ['c1863', '1913'], western),
  'atlas-transport-4': revision('castello', 5, 5, 'Schematic exhibition building', 'Edificio espositivo schematico', ['1913'], giardini),
  'atlas-transport-5': revision('castello', 5, 5, 'Schematic exhibition pavilion', 'Padiglione espositivo schematico', ['1913'], giardini),
}

for (const [id, source] of Object.entries(fishMarket.sources)) {
  addReference(id, source.title, new URL(source.url).hostname, source.url, {
    rights: bi(source.rights, source.rights), acquisition: 'inspected',
  })
}
for (const { properties } of fishMarket.features) {
  const { id, first, last, label, sourceIds, note, grades, height } = properties
  const registry = height > 0 ? modeledVolumes : revisions
  registry[id] = { area: fishMarket.area, first, last, label, sourceIds, note, grades, events: [] }
}

const rivaMosaic = addReference('aima-riva-mosaic', 'San Zaccaria · AIMA orthophoto mosaic', 'AIMA · MASE Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&styles=&srs=EPSG%3A4326&bbox=12.3414978%2C45.4289550%2C12.3493127%2C45.4339905&width=1221&height=1119&format=image%2Fpng&request=GetMap&layers=OI.ORTOIMMAGINI.1994.32', {
    title: bi('San Zaccaria · AIMA orthophoto mosaic', 'San Zaccaria · mosaico di ortofoto AIMA'),
    record: 'OI.ORTOIMMAGINI.1994.32', acquisition: 'inspected',
    rights: bi('WMS visual comparison. Frame redistribution terms remain unconfirmed.',
      'Confronto visivo tramite WMS. Le condizioni per la ridistribuzione dei fotogrammi restano da verificare.'),
  })
for (const [id, { area, first, last, way, label, note }] of Object.entries(ferryPiers)) {
  const source = addReference('osm-way-' + way.split('/')[0], label.en, 'OpenStreetMap contributors',
    'https://www.openstreetmap.org/way/' + way, { title: label, rights: bi('ODbL 1.0', 'ODbL 1.0'), acquisition: 'inspected' })
  const sourceIds = first === 6 ? [rivaMosaic, source] : [source, 'today']
  modeledVolumes[id] = revision(area, first, last, label.en, label.it, sourceIds, [], note)
}
