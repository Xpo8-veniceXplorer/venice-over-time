import accademiaConnections from '../research/data/accademia-platform-connections.json' with { type: 'json' }
import ferryPiers from '../research/data/ferry-pier-evidence.json' with { type: 'json' }
import fishMarket from '../research/data/district-work/san-polo-market-1886-1913.json' with { type: 'json' }
import arsenale from '../research/data/district-work/castello-c1886-arsenale.json' with { type: 'json' }
import eventSurfaces from '../research/data/period-city/event-surfaces.json' with { type: 'json' }
import { giudecca1846Revisions } from './giudecca-1846-evidence.js'
import { giudecca1863Revisions } from './giudecca-1863-evidence.js'
import { cadastre1808 } from './cadastre-1808.js'
import { addReference, bilingual as bi, evidenceSources } from './evidence-sources.js'
import { finalRegrade, openRoof } from './final-review-regrades.js'
import { datedEvent, placeEvents } from './evidence-landmarks.js'
import { eventSourceIds, eventStatus } from './event-citations.js'
import { waterfrontRevisions, waterfrontVolumes } from './waterfront-evidence.js'
import { cemeteryHistory, cityLeaflet, islandHistory } from './city-cemetery.js'

addReference('arsenale-works', 'Le trasformazioni dell’Arsenale', 'Ateneo Veneto · Claudio Menichelli, pp. 145–151, figs. 15–16', 'https://ateneoveneto.org/wp-content/uploads/2023/06/2.CCVIII.20.1_Menichelli.pdf')
const maggioreContract = addReference('arsenale-maggiore-contract-1887', 'Camera dei deputati · Allegato n. 8', '1887 · cap. 37, pp. 52–53',
  'https://books.google.fr/books?id=d0KRaLkRc7AC&pg=RA3-PA52', {
    acquisition: 'inspected',
    limits: bi('Reports an existing length of 125.51 m and a contract for 160 m at yard level. The exact completion date remains unknown.',
      'Indica una lunghezza esistente di 125,51 m e un appalto per portarla a 160 m al livello del piazzale. La data esatta di completamento resta sconosciuta.'),
  })
const maggioreRegister = addReference('arsenale-maggiore-lloyds-1890', 'Lloyd’s Register · Dry docks', '1890 · p. 28',
  'https://books.google.ch/books?id=GcYzAQAAMAAJ&pg=RA7-PA28', {
    acquisition: 'inspected',
    limits: bi('Lists an extreme length of 525 ft. The measurement level and endpoints are unspecified.',
      'Riporta una lunghezza estrema di 525 piedi. La quota e gli estremi della misura non sono specificati.'),
  })
addReference('s-leonardo-history', 'Rio di San Leonardo', 'Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=37830')
addReference('castello-carlevarijs-san-nicolo', 'Veduta di San Nicolò di Castello', 'Luca Carlevarijs · Bibliothèque nationale de France',
  'https://commons.wikimedia.org/wiki/File:Veduta_di_San_Nicol%C3%B2_di_Castello.jpg', {
    depiction: bi('1703 engraving', 'Incisione del 1703'), acquisition: 'inspected',
    rights: bi('Public domain per the Commons record. Cited for visual comparison.', 'Pubblico dominio secondo la scheda Commons. Citata per il confronto visivo.'),
    limits: bi('The view shows the church, adjoining fronts, pitched roofs and waterfront activity. Perspective leaves widths, depths and colour unverified.',
      'La veduta mostra la chiesa, le facciate adiacenti, i tetti a falde e le attività sulla riva. La prospettiva lascia da verificare larghezze, profondità e colore.'),
  })
addReference('railway-1846', 'Railway bridge chronology', 'Ferrovie.it', 'https://www.ferrovie.it/portale/leggi.php?id=4527')
const combattiRailway = addReference('combatti-railway-1846', 'Combatti · Venezia, foglio I', 'Bibliothèque nationale de France',
  'https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f1', {
    depiction: bi('Opening-period railway and landfall', 'Ferrovia e ingresso in città all’epoca dell’apertura'),
    acquisition: 'inspected',
    limits: bi('The sheet shows the railway entering Venice and works at the yard. Its survey date and individual work phases remain unresolved.',
      'Il foglio raffigura l’ingresso della ferrovia a Venezia e i lavori allo scalo. Restano da accertare la data del rilievo e le singole fasi dei lavori.'),
  })
const santaLuciaBonaldi = addReference('santa-lucia-bonaldi-1861', 'Bonaldi · Santa Lucia, 1861', 'Museo Correr via Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Chiesa_Santa_Lucia_Venezia_foto_Bonaldi_1861.jpg', {
    depiction: bi('1861, before demolition', '1861, prima della demolizione'),
    acquisition: 'inspected',
    rights: bi('Public domain (Commons record)', 'Pubblico dominio (scheda Commons)'),
    limits: bi('Monochrome photograph of the old church façade from the Grand Canal.',
      'Fotografia monocroma della facciata della vecchia chiesa dal Canal Grande.'),
  })
const santaLuciaBertoja = addReference('santa-lucia-bertoja-1866', 'Pietro Bertoja · 7 novembre 1866', 'Museo del Risorgimento e dell’Ottocento veneziano via Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Pietro_Bertoja_-_L%27arrivo_di_Vittorio_Emanuele_II_a_Venezia_il_7_novembre_1866.jpg', {
    depiction: bi('7 November 1866', '7 novembre 1866'),
    acquisition: 'inspected',
    rights: bi('Public domain (Commons record)', 'Pubblico dominio (scheda Commons)'),
    limits: bi('Monochrome photograph showing the arched passenger frontage behind the boats.',
      'Fotografia monocroma con il fronte ad arcate del fabbricato viaggiatori dietro le imbarcazioni.'),
  })
const santaLuciaTassini = addReference('santa-lucia-tassini', 'Giuseppe Tassini · Edifici di Venezia, 1885', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=2364', {
    acquisition: 'inspected',
    limits: bi('Transcription of a later account dating the church demolition to 1861.',
      'Trascrizione di una testimonianza successiva che data al 1861 la demolizione della chiesa.'),
  })

addReference('fenice-reconstruction-history', 'La Fenice · Storia', 'Fondazione Teatro La Fenice',
  'https://www.teatrolafenice.it/fondazione-teatro-la-fenice/storia/', {
    acquisition: 'inspected',
    limits: bi('Documents the 1996 fire, surviving masonry and the reconstruction chronology. The September 1997 wall heights and temporary cover remain uncertain.',
      'Documenta il rogo del 1996, le murature superstiti e la cronologia della ricostruzione. Restano incerte le altezze dei muri e le eventuali coperture provvisorie nel settembre 1997.'),
  })
addReference('fenice-colour-orthophoto', 'Ortofoto a colori · 2000', 'MASE · Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_00.map&service=WMS&request=GetCapabilities', {
    acquisition: 'inspected',
    limits: bi('A cover-like surface is visible over the front range in the 2000 series. Its material, local exposure day and installation date remain uncertain.',
      'Nella serie del 2000 si vede una possibile copertura sull’avancorpo. Restano incerti il materiale, il giorno della ripresa locale e la data di posa.'),
  })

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

addReference('fenice-building-history', 'La Fenice · Storia', 'Fondazione Teatro La Fenice',
  'https://www.teatrolafenice.it/fondazione-teatro-la-fenice/storia/', {
    acquisition: 'inspected',
    limits: bi('Records the April 1790 demolition of buildings on the site and the opening on 16 May 1792. The earlier buildings’ dimensions and roof forms remain unresolved.',
      'Documenta l’avvio delle demolizioni nell’aprile 1790 e l’inaugurazione del 16 maggio 1792. Restano incerte le dimensioni e le forme delle coperture degli edifici precedenti.'),
  })
addReference('fenice-modern-perimeter', 'Teatro La Fenice', 'OpenStreetMap · way 813451645 v3',
  'https://www.openstreetmap.org/way/813451645/history/3', {
    acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('The modern theatre perimeter locates the site. Earlier property boundaries remain unresolved.',
      'Il perimetro del teatro attuale localizza il sito. Restano incerti i confini delle proprietà precedenti.'),
  })
addReference('fenice-san-fantin-houses', 'Il teatro La Fenice', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=60253', {
    acquisition: 'inspected',
    limits: bi('Reports that the theatre society acquired a group of houses in Campo San Fantin. The proposed association of one house with Vittore Pisani remains tentative.',
      'Riferisce che la società teatrale acquistò un gruppo di case in campo San Fantin. La proposta di identificare una delle case con quella di Vittore Pisani resta incerta.'),
  })

const pensieriGeometry = addReference('pensieri-1808', 'Catasto napoleonico · Rio Terà dei Pensieri',
  cadastre1808.credit, cadastre1808.doi, {
    acquisition: 'inspected',
    rights: bi(`${cadastre1808.credit} · CC BY 4.0 · adapted outline`, `${cadastre1808.credit} · CC BY 4.0 · sagoma adattata`),
  })
const pensieriSurvey = addReference('combatti-pensieri-1846', 'Combatti · Nuova planimetria di Venezia', 'Bibliothèque nationale de France',
  'https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f2', {
    acquisition: 'inspected',
    depiction: bi('1846 field survey, canvas 2', 'Rilievo sul luogo del 1846, tavola digitale 2'),
  })
const pensieriHistory = addReference('pensieri-fill-history', 'Rio terà dei Pensieri', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=38423', { acquisition: 'inspected' })
const pensieriFill = datedEvent('pensieri-fill', 1846, 1846,
  'Street shown by the 1846 survey', 'Strada documentata dal rilievo del 1846', bi(
    'Combatti depicts the filled canal as a continuous street. Conoscere Venezia reports that it was filled in 1845. The exact date of the works remains unverified.',
    'Combatti raffigura il rio interrato come una strada continua. Conoscere Venezia indica il 1845 come anno dell’interramento. La data esatta dei lavori resta da verificare.'),
  [pensieriSurvey, pensieriHistory], 'period-depiction')

const leonardo = datedEvent('leonardo-fill', 1818, 1818, 'Rio di San Leonardo filled', 'Interramento del Rio di San Leonardo',
  bi('The local history dates the fill to 1818. Ughi depicts the channel before the fill.', 'La storia locale data l’interramento al 1818. Ughi documenta il canale prima dell’interramento.'), ['c1729', 's-leonardo-history'])
const railway = datedEvent('lagoon-railway-bridge', 1846, 1846, 'Railway crosses the lagoon', 'La ferrovia attraversa la laguna',
  bi('Basso’s 1846 ode celebrates the opening. Combatti shows the railway entering Venice, a feature omitted by the separate Boston city plan. The model gives an approximate alignment.',
    'L’ode di Basso del 1846 celebra l’apertura. Combatti raffigura l’ingresso della ferrovia a Venezia, assente nella diversa pianta conservata a Boston. Il modello propone un tracciato approssimativo.'),
  ['basso-opening-1846', combattiRailway, '1846', 'railway-1846', 'c1863'], 'contemporary-record')
const basin = datedEvent('join-darsena-grande', 1874, 1880, 'Joining of the Nuova and Novissima basins', 'Unione delle darsene Nuova e Novissima',
  bi('Work started in 1874, demolition on the divider followed in 1875, and dredging reached the project depth in 1880. The Vecchia basin remained separate.', 'I lavori iniziarono nel 1874, con le prime demolizioni sull’isola divisoria nel 1875. Il dragaggio raggiunse la profondità di progetto nel 1880. La darsena Vecchia rimase separata.'), ['c1863', 'c1886', 'arsenale-works'])
const docks = datedEvent('arsenale-north-docks', 1880, 1880,
  'Completion of the original northern dry-dock complex', 'Completamento del complesso originario dei bacini di carenaggio settentrionali',
  bi(
    'Bacino Maggiore entered service with temporary pumps in late 1879. The original northern dry-dock complex was completed in May 1880 with the permanent pumping building. A later extension contract documented in 1887 specified a length of 160 m at yard level. In 1890 Lloyd’s Register listed an extreme length of 525 ft (about 160 m).',
    'Il bacino Maggiore entrò in servizio alla fine del 1879 con pompe provvisorie. Il complesso originario dei bacini di carenaggio settentrionali fu completato nel maggio 1880 con l’edificio delle macchine di esaurimento definitive. Un appalto successivo di allungamento, documentato nel 1887, prevedeva una lunghezza di 160 m al livello del piazzale. Nel 1890 il Lloyd’s Register riportava una lunghezza estrema di 525 piedi (circa 160 m).'),
  ['arsenale-works', 'c1886', maggioreContract, maggioreRegister])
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
    'Inauguration of Teatro Verde', 'Inaugurazione del Teatro Verde',
    bi('The open-air theatre was inaugurated on 11 July 1954. Its building proxy is excluded from the six scenes through 1913.', 'Il teatro all’aperto fu inaugurato l’11 luglio 1954. Il suo volume schematico è escluso dalle sei scene fino al 1913.'),
    ['san-giorgio-maggiore-1951', 'giorgio-cini-census', 'giorgio-teatro-verde-osm'], 'corroborated'),
)

const approximate = bi('The traced extent follows district-scale maps or the modern reference. Confirm exact edges on local sheets or aerials.', 'L’estensione tracciata segue piante a scala di quartiere o il riferimento moderno. Verificare i margini esatti su fogli locali o riprese aeree.')
const earlyRailYardNote = bi(
  'Ettling’s plan, published around 1863, shows two long ranges in the railway yard. The survey date and the ranges’ use and dimensions are uncertain. The index lists the Santa Lucia institution separately at no. 76 and the Scalzi church at no. 62. Bonaldi photographed Santa Lucia before its reported demolition in 1861. Bertoja’s photograph shows the arched passenger frontage on 7 November 1866. The scene shows the approximate railway approach and yard. The station walls and roofs are omitted.',
  'La pianta di Ettling, pubblicata intorno al 1863, raffigura due corpi allungati nello scalo. Restano incerti la data del rilievo, la funzione e le dimensioni dei due corpi. L’indice distingue l’istituto di Santa Lucia al n. 76 dalla chiesa degli Scalzi al n. 62. Bonaldi fotografò Santa Lucia prima della demolizione, che le fonti datano al 1861. La fotografia di Bertoja del 7 novembre 1866 mostra il fronte ad arcate del fabbricato viaggiatori. La scena mostra il tracciato ferroviario d’accesso e lo scalo in forma approssimativa. Le murature e le coperture della stazione sono omesse.')
const western = [...placeEvents['santa-lucia'], railway]
const giardini = placeEvents['giardini-della-biennale']
const sacca = [...placeEvents['sacca-fisola'], fisola]

function revision(area, first, last, en, it, sourceIds, events = [], note = approximate) {
  return { area, first, last, label: bi(en, it), sourceIds, events, note }
}

/** A c. 1729 surface that c. 1600 builds back to slot 0.5, with the grades that Ughi's later plan supports there. */
function builtBack(record) {
  const c1600 = { ...record.grades, appearance: 'C', date: 'C' }
  return { ...record, first: 0.5, editions: { c1600: { grades: c1600, attributes: {} } } }
}

function preDockWater(edition, sources, footprint, date, note) {
  return {
    ...revision('castello', edition, edition, 'Lagoon off the Arsenale before the dry docks',
      'Laguna davanti all’Arsenale prima dei bacini di carenaggio', [...sources, 'arsenale-works'], [docks], note),
    grades: { position: 'C', footprint, height: 'D', roof: 'N', appearance: 'B', date },
  }
}

const accademiaConnectionSources = accademiaConnections.map(({ id, version }) =>
  addReference(`accademia-deck-${id}`, 'Accademia · passerelle ACTV', `OpenStreetMap · way ${id} v${version}`,
    `https://www.openstreetmap.org/way/${id}/history/${version}`, {
      acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
      limits: bi('Maps the present wooden footway centreline. Width, level and construction date remain unverified.',
        'Cartografa l’asse del passaggio pedonale odierno in legno. Larghezza, quota e data di costruzione restano da verificare.'),
    }))

const redentoreSources = [
  '1500', 'redentore-angeli', 'redentore-palladio-museum', 'c1729', 'redentore-osm-site',
]

addReference('redentore-angeli', 'Chiesa e Convento del Santissimo Redentore', 'Flaminio Corner · Notizie storiche, 1763',
  'https://www.conoscerevenezia.it/?p=24543', {
    acquisition: 'inspected',
    limits: bi('Transcribes the 1535 papal permission and reports that the church and hermitage were handed over in 1541.',
      'Riporta il permesso pontificio del 1535 e la consegna della chiesa e dell’eremo nel 1541.'),
  })
addReference('redentore-palladio-museum', 'Chiesa del Redentore', 'Palladio Museum · scheda 9',
  'https://mediateca.palladiomuseum.org/palladio/opera.php?id=9', {
    acquisition: 'inspected',
    limits: bi('Dates the vow to 1576 and the laying of the first stone to May 1577.',
      'Data il voto al 1576 e la posa della prima pietra al maggio 1577.'),
  })
addReference('redentore-osm-site', 'Il Redentore', 'OpenStreetMap · way 154856677 v12',
  'https://www.openstreetmap.org/way/154856677/history/12', {
    acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('The modern church locates the site marker and identifies the two stock fragments omitted in 1500.',
      'La chiesa attuale localizza il sito e permette di individuare le due porzioni di volume moderno omesse per il 1500.'),
  })

// Water and ground that the dated event list adds to 1846–1913 (scripts/period_city/bake.py).
const eventRevisions = Object.fromEntries(eventSurfaces.map(row => {
  // Every linked source of the event, and the status of what its date rests on (src/event-citations.js).
  const sourceIds = eventSourceIds(row.event, row.sources, 'primaryRecord' in row ? row.primaryRecord : undefined)
  const range = row.earliest === row.latest ? String(row.earliest) : `${row.earliest}–${row.latest}`
  const event = { id: 'period-city-' + row.event, earliest: row.earliest, latest: row.latest, title: row.title, sourceIds,
    status: eventStatus(row.basis, !('primaryLinked' in row) || row.primaryLinked),
    note: bi(`The dated event list places this change in ${range}, with date grade ${row.dateGrade}.`,
      `L’elenco degli eventi datati colloca questa trasformazione nel ${range}, con grado della data ${row.dateGrade}.`) }
  return [row.id, {
    // A surface whose footprint rests on a further source, such as the 1500 woodcut for the Fondamente Nove band, cites it.
    ...revision(row.area, row.first, row.last, row.title.en, row.title.it, ['cadastre-1808', ...sourceIds,
      .../** @type {string[]} */ ('footprintSourceIds' in row ? row.footprintSourceIds : [])],
      [event], bi(row.note.en, row.note.it)),
    // A theatre site states its own grades: no source shows what stood there before the hall.
    grades: 'grades' in row ? /** @type {Record<string, string>} */ (row.grades)
      : { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: row.dateGrade },
  }]
}))

// San Polo and Santa Croce final reviews: these fill years rested on one author's lists. The cards cite the
// independent dated sources that research/data/period-city/events.json uses for them beside the 1808 cadastre.
const combattiSanPolo = addReference('combatti-1846-san-polo', 'Combatti · Nuova planimetria della R. Città di Venezia, foglio 2',
  'Bibliothèque nationale de France', 'https://commons.wikimedia.org/wiki/Special:Redirect/page/121225963', {
    record: 'btv1b53075148q, sheet 2 of 6', depiction: bi('Surveyed and drawn in 1846', 'Rilevata e disegnata nel 1846'),
    publication: bi('1847', '1847'), acquisition: 'inspected', rights: bi('Public domain', 'Pubblico dominio'),
    limits: bi('The plan draws canals as hatched water between dotted banks. Where the Carampane, Sant’Aponal, San Silvestro and Nomboli canals were filled, it draws streets, and the Nomboli street is labelled “Rio terà dei Nomboli”. It dates the filled reaches only, not the stretches of the 1808 water polygons on canals that stay open. The sheet is a photograph of the print, so the smaller street names are hard to read.',
      'La pianta disegna i canali come acqua tratteggiata fra sponde punteggiate. Dove i rii delle Carampane, di Sant’Aponal, di San Silvestro e dei Nomboli furono interrati disegna strade, e quella dei Nomboli porta la scritta «Rio terà dei Nomboli». Data soltanto i tratti interrati, non le parti dei poligoni d’acqua del 1808 che cadono su canali rimasti aperti. Il foglio è una fotografia della stampa, quindi i nomi delle vie più piccoli si leggono a fatica.'),
  })
const caniatoIsola = addReference('caniato-2000-rio-de-l-isola', 'Giovanni Caniato · Passato e presente dei rii veneziani',
  'Insula Quaderni 2 (2000), pp. 41–44', 'https://www.insula.it/images/pdf/resource/_imgpdf/345.pdf', {
    publication: bi('2000', '2000'), acquisition: 'inspected',
    limits: bi('Caniato, of the Archivio di Stato di Venezia, recalls seeing the horseshoe-shaped Rio de l’Isola at San Giacomo da l’Orio being filled a few months after the flood of November 1966, and dates the fill to 1966–67. He notes that the 1963 town plan did not provide for it.',
      'Caniato, dell’Archivio di Stato di Venezia, ricorda di aver visto interrare il rio de l’Isola a ferro di cavallo, a San Giacomo da l’Orio, pochi mesi dopo l’acqua granda del novembre 1966, e data l’interramento al 1966–67. Osserva che il piano regolatore del 1963 non lo prevedeva.'),
  })
// The 1808 survey and Combatti's 1846 survey bracket each San Polo fill independently. The event list cites these
// dated sources too; the atlas's own records of them stand in for its entries with the same link.
const sanPoloFills = ['rio-de-le-carampane-fill', 'rio-de-san-silvestro-fill', 'rio-de-sant-aponal-fill', 'rio-dei-nomboli-fill']
/** @type {[string, string[]][]} */
const fillSources = [
  ...sanPoloFills.map(event => /** @type {[string, string[]]} */ ([event, [combattiSanPolo]])),
  ['rio-de-l-isola-san-giacomo-fill', [caniatoIsola]],
  ['rio-de-sant-andrea-piazzale-roma-fill', ['1913', 'mase-orthophoto-1994-1998']],
]
for (const [event, sourceIds] of fillSources) {
  const record = eventRevisions[event + '-before']
  if (!record) throw new Error('Missing event surface ' + event)
  const [row] = record.events
  const own = new Map(sourceIds.map(id => [evidenceSources[id].url, id]))
  row.sourceIds = row.sourceIds.map(id => own.get(evidenceSources[id].url) ?? id)
  for (const id of sourceIds) if (!row.sourceIds.includes(id)) row.sourceIds.push(id)
}

export const revisions = {
  ...eventRevisions,
  ...waterfrontRevisions,
  ...giudecca1846Revisions,
  ...giudecca1863Revisions,
  'redentore-pre-church-site': {
    ...revision('giudecca', 0, 0, 'Giudecca waterfront before Il Redentore',
      'Riva della Giudecca prima del Redentore', redentoreSources, [], bi(
        'De’ Barbari’s 1500 woodcut shows low buildings along the wider Giudecca waterfront and gardens behind them. Santa Maria degli Angeli and its hermitage are documented in the 1530s and 1540s. Work on Palladio’s church began in 1577. It appears on Ughi’s plan around 1729. The dot locates the entrance of the later church. The exact bank line and earlier buildings at this point are uncertain.',
        'Nella xilografia del 1500 di de’ Barbari si vedono edifici bassi lungo la riva della Giudecca, con orti alle spalle. Santa Maria degli Angeli e il suo eremo sono documentati negli anni Trenta e Quaranta del Cinquecento. Nel 1577 iniziarono i lavori della chiesa di Palladio, raffigurata nella pianta di Ughi del 1729 circa. Il punto indica l’ingresso della chiesa palladiana. Qui restano incerti il tracciato della riva e gli edifici precedenti.')),
    // The dot draws no building at this detailed site, so the undrawn attributes do not apply.
    grades: { position: 'B', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'B' },
    attributes: Object.fromEntries(['footprint', 'height', 'roof', 'appearance'].map(attribute => [attribute, {
      grade: 'N', sourceIds: redentoreSources, note: bi(
        'The dot locates the site and draws no building, so this attribute does not apply.',
        'Il punto localizza il sito e non disegna alcun edificio, quindi l’attributo non si applica.'),
    }])),
  },
  'fenice-pre-theatre': {
    ...revision('san-marco', 0, 1, 'Campo San Fantin · Before La Fenice',
      'Campo San Fantin · Prima della Fenice',
      ['fenice-building-history', 'fenice-san-fantin-houses', '1500', 'c1729', 'fenice-modern-perimeter'], [], bi(
        'The maps place this site within the built neighbourhood of San Fantin. The theatre society acquired a group of houses here. Demolition began in April 1790, and La Fenice opened on 16 May 1792. The outline locates the site using the modern theatre perimeter. The earlier parcel boundaries, wall heights and roofs remain unresolved.',
        'Le carte collocano il sito nel tessuto edificato di San Fantin. Qui la società teatrale acquistò un gruppo di case. Le demolizioni iniziarono nell’aprile 1790 e la Fenice fu inaugurata il 16 maggio 1792. Il contorno localizza il sito con il perimetro del teatro attuale. Restano incerti i confini delle proprietà precedenti, le altezze dei muri e le coperture.')),
    grades: { position: 'B', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'B' },
  },
  'fenice-fire-footprint': {
    ...revision('san-marco', 6, 6, 'La Fenice · Fire-damaged, awaiting reconstruction',
      'La Fenice · Danneggiata dal rogo, in attesa di ricostruzione', ['fenice-reconstruction-history', 'fenice-colour-orthophoto', 'today'], [], bi(
        'The fire of 29 January 1996 severely damaged La Fenice. On 17 September 1997 the auditorium and stage tower were still awaiting reconstruction. Part of the entrance range on Campo San Fantin survived, and the finished roof over the inner Apollinee range belongs to the later reconstruction. Approximate modern OpenStreetMap footprints locate these parts of the theatre. The 2000 aerial mosaic shows a possible construction cover. Its installation date and the extent and height of surviving masonry in September 1997 remain uncertain. The other entrance and wing roofs are schematic.',
        'Il rogo del 29 gennaio 1996 danneggiò gravemente la Fenice. Il 17 settembre 1997 la sala teatrale e la torre scenica erano ancora da ricostruire. Parte dell’avancorpo su campo San Fantin era rimasta in piedi. Il tetto definitivo del corpo più interno delle Sale Apollinee risale alla successiva ricostruzione. Le sagome attuali di OpenStreetMap localizzano approssimativamente queste parti del teatro. Nel mosaico aereo del 2000 si vede una possibile copertura di cantiere. Restano incerte la data di posa e l’estensione e l’altezza delle murature superstiti nel settembre 1997. Gli altri tetti dell’avancorpo e quelli delle ali sono schematici.')),
    grades: { position: 'B', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' },
  },
  'accademia-platform-connections': {
    ...revision('dorsoduro', 7, 7, 'Accademia boarding platform connections', 'Passerelle degli approdi di Accademia',
      accademiaConnectionSources, [], bi(
        'The present wooden footways connect the Dorsoduro quay with both boarding platforms. The deck follows mapped centrelines with an estimated width and no measured elevation. The installation date and 1997 layout remain unresolved.',
        'I passaggi pedonali in legno collegano oggi la riva di Dorsoduro ai due approdi. Il piano di calpestio segue gli assi cartografati con larghezza stimata e quota non rilevata. Restano da verificare la data di posa e la disposizione nel 1997.')),
    grades: { position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'C', date: 'C' },
    attributes: {
      roof: { grade: 'N', sourceIds: accademiaConnectionSources, note: bi('The footways are open decks, so they have no roof.',
        'I passaggi pedonali sono passerelle scoperte e non hanno copertura.') },
    },
  },
  'santa-croce-rio-tera-dei-pensieri-fill-1846': {
    ...revision('santa-croce', 2, 2, 'Rio Terà dei Pensieri · Filled canal', 'Rio Terà dei Pensieri · Rio interrato',
      [pensieriGeometry, pensieriSurvey], [pensieriFill], bi(
        'The 1846 survey shows a street on the filled canal. This flat outline follows the 1808 channel and crossing. Paving, street level and the exact limits of the old mouth remain uncertain.',
        'Il rilievo del 1846 mostra una strada sul rio interrato. La sagoma piana segue il rio e l’attraversamento del 1808. Pavimentazione, quota stradale e limiti esatti dell’antica foce restano incerti.')),
    grades: { position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'B', date: 'B' },
    attributes: {
      position: { grade: 'C', sourceIds: [pensieriGeometry, pensieriSurvey], note: bi(
        'Combatti locates the filled corridor along the former canal.',
        'Combatti localizza il tratto interrato lungo l’antico rio.') },
      footprint: { grade: 'C', sourceIds: [pensieriGeometry], note: bi(
        'The two 1808 water reaches and their crossing form the approximate outline. The banks at both ends remain uncertain.',
        'I due tratti d’acqua del 1808 e il loro attraversamento formano la sagoma approssimativa. Le rive alle due estremità restano incerte.') },
      height: { grade: 'D', sourceIds: [], note: bi(
        'The surface is flat in the model. The historical street level is unknown.',
        'Nel modello la superficie è piana. La quota storica della strada è sconosciuta.') },
      roof: { grade: 'N', sourceIds: [], note: bi(
        'The open street has no roof.',
        'La strada è all’aperto e non ha copertura.') },
      appearance: { grade: 'B', sourceIds: [pensieriSurvey], note: bi(
        'The depiction supports the street class. The paving and its finish remain unknown.',
        'La pianta documenta la presenza della strada. Pavimentazione e finitura restano sconosciute.') },
      date: { grade: 'B', sourceIds: [pensieriSurvey, pensieriHistory], note: pensieriFill.note },
    },
  },
  'western-lagoon-before-port': revision('santa-croce', 0, 3, 'Western lagoon before the port', 'Laguna occidentale prima del porto', ['1846', 'c1863', 'c1886'], western),
  'pedestrian-terminal-before-road': revision('santa-croce', 0, 5, 'Water before the present road terminus', 'Acqua prima dell’attuale terminal stradale', ['1913', '1997'], [], bi('The shape compares earlier maps with the late-century extent. Establish the intervening works chronology.', 'La forma confronta le piante precedenti con l’estensione di fine secolo. Accertare la cronologia dei lavori intermedi.')),
  'campo-di-marte-earlier-water': revision('dorsoduro', 0, 1, 'Earlier water at Campo di Marte', 'Acqua precedente al Campo di Marte', ['c1729', '1846']),
  'santa-chiara': revision('santa-croce', 0, 3, 'Separate Santa Chiara island', 'Isola separata di Santa Chiara', ['c1729', '1846', 'c1863', 'c1886']),
  'santa-lucia-before-rail-yards': revision('cannaregio', 0, 2, 'Santa Lucia before the rail yards', 'Santa Lucia prima degli scali ferroviari', ['1846', 'c1863'], western),
  'early-rail-yard': {
    ...revision('cannaregio', 3, 3, 'Early rail yard', 'Primo scalo ferroviario',
      ['c1863', combattiRailway, santaLuciaBonaldi, santaLuciaBertoja, santaLuciaTassini], [railway], earlyRailYardNote),
    grades: { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'B' },
    attributes: {
      position: { grade: 'C', sourceIds: ['c1863'], note: earlyRailYardNote },
      footprint: { grade: 'C', sourceIds: ['c1863'], note: earlyRailYardNote },
      height: { grade: 'D', sourceIds: [], note: earlyRailYardNote },
      roof: { grade: 'D', sourceIds: [], note: earlyRailYardNote },
      appearance: { grade: 'D', sourceIds: [], note: earlyRailYardNote },
      date: { grade: 'B', sourceIds: ['c1863', combattiRailway, 'basso-opening-1846'], note: earlyRailYardNote },
    },
  },
  'western-docks-before-twentieth-century-extensions': revision('santa-croce', 4, 5, 'Western docks before twentieth-century extensions', 'Moli occidentali prima degli ampliamenti del Novecento', ['c1886', '1913'], western),
  'late-port-moorage': revision('santa-croce', 4, 5, 'Port moorage', 'Ormeggi del porto', ['c1886', '1913']),
  'sacca-fisola-before-housing': revision('giudecca', 0, 5, 'Sacca Fisola before housing reclamation', 'Sacca Fisola prima della bonifica residenziale', ['1846', 'c1863', 'c1886', '1997'], sacca, bi('Small early reclamation is reported on 1839–1840 plans but remains unresolved in the published scans.', 'Piccole bonifiche precoci sono segnalate su piante del 1839–1840, ma restano incerte nelle scansioni pubblicate.')),
  'sacca-fisola-north-patch': revision('giudecca', 4, 5, 'Northern Sacca Fisola reclamation patch', 'Lembo settentrionale della bonifica di Sacca Fisola', ['c1886', '1913'], sacca),
  'san-biagio-unbroken-patch': revision('giudecca', 4, 4, 'Continuous Sacca San Biagio patch', 'Lembo continuo di Sacca San Biagio', ['c1886', '1913'], sacca),
  'santelena-modern-reclamation': revision('castello', 0, 5, 'Water before modern Sant’Elena reclamation', 'Acqua prima della bonifica moderna di Sant’Elena', ['c1886', '1913', '1997']),
  'historic-santelena-islet': revision('castello', 0, 5, 'Monastery islet of Sant’Elena', 'Isolotto del monastero di Sant’Elena', ['1500', 'today'], [],
    bi('The 1500 woodcut fit places the monastery at the church, OpenStreetMap way 138800732. The islet is a schematic 70 m disc around the church, as in the atlas’s medieval edges. No registered edition plan reaches the island, so its shoreline is unknown and the church and monastery are not drawn.',
      'Il riferimento della xilografia del 1500 colloca il monastero presso la chiesa, elemento OpenStreetMap 138800732. L’isolotto è un disco schematico di 70 m attorno alla chiesa, come nei margini medievali dell’atlante. Nessuna pianta registrata delle edizioni raggiunge l’isola: la riva resta ignota e chiesa e monastero non sono disegnati.')),
  // The monastery precinct and the San Cristoforo disc stay land. Their shorelines are schematic, so the footprint is D. One
  // record covers both editions, and only 1500 has a dated view, so the date is C.
  'san-michele-lagoon-before-cemetery': {
    ...revision('cannaregio', 0, 1, 'San Michele and San Cristoforo before the cemetery', 'San Michele e San Cristoforo prima del cimitero',
      ['1500', cityLeaflet, islandHistory, cemeteryHistory, 'today'], [], bi(
        'De’ Barbari’s 1500 woodcut draws two islands with open water between them: San Michele, with its church, tall bell tower and embanked edge, and in front of it, toward the city, San Cristoforo della Pace, with a gabled church and a fenced garden. The island’s history also places the smaller San Cristoforo to the south. The canal between them was filled in 1835–1839, and the island was reclaimed further into the twentieth century. No registered edition plan reaches the islands before 1913. The San Michele islet is the monastery’s precinct as it stands today, with the church, the two cloisters and the friars’ garden. In 1500 it keeps the walls of the church, its campanile and the fifteenth-century first cloister. The city’s leaflet dates the monastery south of the church to 1501–1575, with the second cloister of 1501–1520, so its ranges, and the Cappella Emiliani, begun in 1528, stand from c. 1729. Whether the ranges round the first cloister predate 1501 is unresolved. No dated view of c. 1729 reaches the islands, so that edition keeps the two islands by persistence. San Cristoforo is a schematic 60 m disc whose exact place is unknown. Its church and convent, cleared from 1807, are not drawn, because no source gives their plan. The rest of the modern island is lagoon.',
        'La xilografia di de’ Barbari del 1500 disegna due isole separate da acqua aperta: San Michele, con la chiesa, l’alto campanile e la riva arginata, e davanti, verso la città, San Cristoforo della Pace, con una chiesa a capanna e un orto recintato. Anche la storia dell’isola colloca la più piccola San Cristoforo a sud. Il canale fra le due fu interrato fra il 1835 e il 1839, e l’isola fu ulteriormente bonificata fino al Novecento. Nessuna pianta registrata delle edizioni raggiunge le isole prima del 1913. L’isolotto di San Michele è il recinto attuale del monastero, con la chiesa, i due chiostri e l’orto dei frati. Nel 1500 conserva le murature della chiesa, del campanile e del primo chiostro quattrocentesco. Il pieghevole del Comune data il monastero a sud della chiesa al 1501-1575, con il secondo chiostro del 1501-1520, perciò i suoi corpi di fabbrica, e la cappella Emiliani, iniziata nel 1528, compaiono dal 1729 circa. Resta da accertare se i corpi attorno al primo chiostro siano anteriori al 1501. Nessuna veduta datata del 1729 circa raggiunge le isole, perciò questa edizione conserva le due isole per persistenza. San Cristoforo è un disco schematico di 60 m, di posizione esatta ignota. La chiesa e il convento, sgomberati dal 1807, non sono disegnati perché nessuna fonte ne dà la pianta. Il resto dell’isola attuale è laguna.')),
    grades: { position: 'C', footprint: 'D', height: 'N', roof: 'N', appearance: 'C', date: 'C' },
  },
  'santelena-parade-ground': revision('castello', 4, 5, 'Sant’Elena parade ground', 'Piazza d’armi di Sant’Elena', ['c1886', '1913']),
  'eastern-castello-before-gardens': revision('castello', 0, 1, 'Eastern Castello before the gardens', 'Castello orientale prima dei giardini', ['c1729', '1846']),
  giardini: revision('castello', 2, 5, 'Giardini waterfront', 'Fronte d’acqua dei Giardini', ['1846', '1913'], giardini),
  // The label and note describe the pavilions standing on this ground, so the grades are theirs.
  // No dated plan locates or traces the individual buildings (Castello 1913 final review).
  'giardini-first-pavilions': {
    ...revision('castello', 5, 5, 'First exhibition buildings', 'Primi edifici espositivi', ['1913'], giardini,
      bi('The 1913 plan marks the exhibition site, and La Biennale dates the first buildings to the 1895 exhibition and the pavilions of 1907–1912. No dated plan locates or traces the individual buildings, so their footprints, heights, roofs and appearance are placeholders.',
        'La pianta del 1913 segnala l’area espositiva, e La Biennale data i primi edifici all’esposizione del 1895 e ai padiglioni del 1907–1912. Nessuna pianta datata localizza o traccia i singoli edifici, quindi piante, altezze, coperture e aspetto sono provvisori.')),
    grades: { position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C' },
  },
  'arsenale-basin-divider': revision('castello', 0, 3, 'Divider between the Arsenale basins', 'Isola divisoria fra le darsene dell’Arsenale', ['c1863', 'arsenale-works'], [basin]),
  'arsenale-before-dry-docks': preDockWater(0, ['1500', 'c1729', 'today'], 'D', 'C', bi(
    'De’ Barbari shows open lagoon beyond the Arsenale enclosure. The map uses Ughi’s later bank as a schematic guide at the site of the future dry docks. The 1500 shoreline and openings remain uncertain. The revision joins the surrounding lagoon above San Pietro.',
    'De’ Barbari mostra la laguna aperta oltre il recinto dell’Arsenale. La mappa usa la riva più tarda di Ughi come riferimento schematico nella zona dei futuri bacini di carenaggio. La riva e le aperture del 1500 restano incerte. La revisione si raccorda alla laguna a nord di San Pietro.')),
  // c. 1600 is built back from this water (scripts/period_city/c1600.py). Ughi is later than 1600, so there its
  // appearance and date are C.
  'arsenale-before-dry-docks-c1729': builtBack(preDockWater(1, ['c1729', 'today'], 'C', 'B', bi(
    'Ughi depicts open lagoon outside the walled Arsenale. The scene follows the approximate outer bank and lets the water continue through the sites of the later dry docks. The outer limit joins the base lagoon. The detailed shape of the opening toward San Pietro remains uncertain.',
    'Ughi raffigura la laguna aperta oltre il recinto dell’Arsenale. La scena segue la riva esterna approssimativa e mantiene la continuità dell’acqua nei siti dei futuri bacini di carenaggio. Il limite esterno si raccorda alla laguna di base. La forma di dettaglio dello sbocco verso San Pietro resta incerta.'))),
  'arsenale-before-dry-docks-1846': preDockWater(2, ['1846', 'cadastre-1808', 'today'], 'C', 'C', bi(
    'Combatti’s plan, revised through 1846, shows the outer enclosure and lagoon toward Porta Nuova and San Pietro. The scene follows the approximate bank from that plan. The 1808 cadastre corroborates the broad land–water arrangement. Survey date, quay position and exact mouth width remain uncertain.',
    'La pianta di Combatti, riveduta fino al 1846, mostra il recinto esterno e la laguna verso Porta Nuova e San Pietro. La scena segue la riva approssimativa di quella pianta. Il catasto del 1808 conferma l’assetto generale di terre e acque. Restano incerte la data del rilievo, la posizione della riva e la larghezza esatta dello sbocco.')),
  'arsenale-before-dry-docks-c1863': preDockWater(3, ['c1863', '1846', 'today'], 'C', 'C', bi(
    'Ettling still shows the lagoon outside the old enclosure, before the original northern dry-dock complex was completed in 1880. The scene carries forward the approximate bank from the plan revised through 1846. The exact quay and mouth profile remain uncertain.',
    'Ettling mostra ancora la laguna oltre il vecchio recinto, prima del completamento del complesso originario dei bacini di carenaggio settentrionali nel 1880. La scena riprende la riva approssimativa della pianta riveduta fino al 1846. La posizione della riva e il profilo esatto dello sbocco restano incerti.')),
  'arsenale-piemonte-before-expansion': {
    ...revision('castello', 4, 4, 'Open water east of the paired dry docks', 'Acque aperte a est dei due bacini di carenaggio',
      ['arsenale-works', 'c1886', 'today'], [], bi(
        'The 1880 and 1881 works plans show Maggiore and Minore with open water to the east. Piemonte belongs to the 1903–1917 expansion. The guidebook inset obscures the local shore. The scene uses a schematic edge between the paired docks and the later headland. Construction progress in 1913 remains uncertain.',
        'Le piante dei lavori del 1880 e del 1881 mostrano il Maggiore e il Minore con acque aperte a est. Il Piemonte appartiene all’ampliamento del 1903–1917. Il riquadro della guida nasconde la riva. La scena usa un margine schematico tra i due bacini e il promontorio successivo. Resta incerto lo stato dei lavori nel 1913.')),
    grades: { position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'B', date: 'C' },
  },
  'arsenale-darsena-channels': revision('castello', 0, 3, 'Arsenale channels before the basin works', 'Canali dell’Arsenale prima dei lavori alle darsene', ['c1863', 'arsenale-works'], [basin]),
  'san-giorgio-before-harbor-wall': revision('san-marco', 0, 1,
    'Open water at San Giorgio Maggiore', 'Acqua libera presso San Giorgio Maggiore',
    ['1500', 'c1729', 'giorgio-1841-correction', 'today'], [giorgioHarbor],
    bi('The water revision covers the modern detached wall in 1500 and c. 1729. The earlier island shoreline remains approximate.', 'La revisione idrografica copre la diga foranea moderna nel 1500 e nel 1729 circa. La linea di riva precedente resta approssimativa.')),
  'rio-de-san-leonardo': revision('cannaregio', 0, 1, 'Open Rio di San Leonardo', 'Rio di San Leonardo aperto', ['c1729', 's-leonardo-history'], [leonardo]),
  'rio-de-castelo': {
    ...revision('castello', 0, 1, 'Rio de Castelo · Open canal', 'Rio de Castelo · Canale aperto',
      ['1500', 'c1729', 'cadastre-1808', '1846', 'today'], placeEvents['via-garibaldi'], bi(
        'Ughi shows an open canal between two fondamente. In the c. 1729 scene the reconstructed reach connects at Calle Loredana to the eastern reach retained in the modern base map. The connection is schematic. Bridge dimensions, quay heights and exact bank lines remain uncertain. The western reach was filled in 1807, and the plan revised through 1846 labels the street Strada Eugenia.',
        'Ughi mostra un rio aperto fra due fondamenta. Nella ricostruzione del 1729 circa il tratto ricostruito si raccorda presso calle Loredana al tratto orientale conservato nella cartografia moderna. Il raccordo è schematico. Restano incerte le dimensioni dei ponti, le quote delle rive e l’allineamento esatto delle sponde. Il tratto occidentale fu interrato nel 1807 e la pianta aggiornata fino al 1846 indica la via come Strada Eugenia.')),
    grades: { position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'B', date: 'B' },
  },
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
// A paved street has no height or roof (accuracy standard, grade N).
revisions['via-garibaldi'] = {
  ...revision('castello', 4, 7, 'Via Garibaldi', 'Via Garibaldi', ['c1886', 'today'], placeEvents['via-garibaldi']),
  grades: { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: 'C' },
  attributes: Object.fromEntries(['height', 'roof'].map(attribute => [attribute, { grade: 'N', sourceIds: [], note: bi(
    'The street is open paving, so it has no height or roof.',
    'La via è una superficie pavimentata all’aperto, quindi non ha altezza né copertura.') }])),
}

const monumentSources = [
  addReference('vittorio-emanuele-osm', 'Monumento a Vittorio Emanuele II', 'OpenStreetMap · way 555624958 v7',
    'https://www.openstreetmap.org/way/555624958/history/7', {
      acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
      limits: bi('The modern outline locates the monument and gives its long axis. It does not measure the plinth or the sculpture.',
        'La sagoma attuale localizza il monumento e ne indica l’asse maggiore. Non fornisce misure del basamento o della scultura.'),
    }),
  addReference('vittorio-emanuele-ferrari', 'Ferrari, Ettore', 'Treccani · Dizionario Biografico degli Italiani',
    'https://www.treccani.it/enciclopedia/ettore-ferrari_(Dizionario-Biografico)/', {
      acquisition: 'inspected',
      limits: bi('Identifies the sculptor and dates the inauguration to 1887.',
        'Identifica lo scultore e data l’inaugurazione al 1887.'),
    }),
  addReference('vittorio-emanuele-photochrom', 'Equestrian monument, Victor Emmanuel II, Venice, Italy',
    'Library of Congress · 2001701075 / ppmsc.06735', 'https://www.loc.gov/pictures/item/2001701075/', {
      acquisition: 'inspected', depiction: bi('c. 1890–1900', '1890–1900 circa'),
      rights: bi('No known restrictions on reproduction', 'Nessuna restrizione nota alla riproduzione'),
      limits: bi('Shows the stepped plinth, bronze groups and equestrian silhouette. The view is unscaled.',
        'Mostra il basamento a gradini, i gruppi bronzei e il profilo equestre. La veduta è priva di scala.'),
    }),
  addReference('vittorio-emanuele-prieur', 'Monument à Victor Emmanuel II (Venise)', 'Benoît Prieur · Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Monument_%C3%A0_Victor_Emmanuel_II_(Venise)_-_vue_lat%C3%A9rale_en_d%C3%A9cembre_2022.JPG', {
      acquisition: 'inspected', depiction: bi('31 December 2022', '31 dicembre 2022'), rights: bi('CC0 1.0', 'CC0 1.0'),
      limits: bi('Shows the standing monument from the west and the alignment with the quay. The view is unscaled.',
        'Mostra il monumento da ovest e il suo allineamento con la riva. La veduta è priva di scala.'),
    }),
  addReference('vittorio-emanuele-restoration-2011', 'Monumento a Vittorio Emanuele II · I luoghi della memoria, p. 256', 'Presidenza del Consiglio dei Ministri · MiBAC, 2011',
    'https://web.archive.org/web/20151003094215/http://www.beniculturali.it/mibac/multimedia/MiBAC/documents/1332243637579_LuoghiMemoria_web.pdf', {
      record: 'p. 256', publication: bi('2011', '2011'), acquisition: 'inspected',
      limits: bi('The restoration record of the Unità Tecnica di Missione gives the dimensions as a 5.25 × 6.84 m base, a 4.50 m statue and 10.00 m overall. It does not say which parts the base figure covers or where the overall height is measured to.',
        'La scheda di restauro dell’Unità Tecnica di Missione indica come dimensioni un basamento di 5,25 × 6,84 m, una statua di 4,50 m e un’altezza totale di 10,00 m. Non precisa a quali parti si riferisca la misura del basamento né il punto a cui è riferita l’altezza totale.'),
    }),
]
const monumentHeight = bi(
  'The 2011 restoration record gives a 4.50 m statue and 10.00 m overall, and Wikidata repeats the overall and base figures. The model raises the pedestal to 5.50 m and scales the bronze group to 4.50 m, reaching 10.00 m. The record’s rounded figures do not state their measurement points, so the height is C. The monument is unchanged since 1887, so the same height applies to every edition.',
  'La scheda di restauro del 2011 indica una statua di 4,50 m e un’altezza totale di 10,00 m, e Wikidata riporta le misure complessive e del basamento. Il modello alza il piedistallo a 5,50 m e scala il gruppo bronzeo a 4,50 m, raggiungendo 10,00 m. Le misure arrotondate della scheda non indicano i punti di riferimento, perciò l’altezza è C. Il monumento è invariato dal 1887 e la stessa altezza vale per ogni edizione.')

export const modeledVolumes = {
  ...waterfrontVolumes,
  'atlas-transport-1': revision('cannaregio', 2, 2, 'Schematic early station volume', 'Volume schematico della prima stazione', ['1846', 'c1863'], western),
  'atlas-transport-2': revision('cannaregio', 4, 5, 'Schematic railway terminus volume', 'Volume schematico del capolinea ferroviario', ['c1863', '1913'], western),
  'atlas-transport-3': revision('cannaregio', 4, 5, 'Schematic railway yard volume', 'Volume schematico dello scalo ferroviario', ['c1863', '1913'], western),
  // Representative volumes: the 1913 plan marks the occupied site only at guidebook scale (Castello 1913 final review).
  ...Object.fromEntries([['atlas-transport-4', 'Schematic exhibition building', 'Edificio espositivo schematico'],
    ['atlas-transport-5', 'Schematic exhibition pavilion', 'Padiglione espositivo schematico']].map(([id, en, it]) => [id, {
    ...revision('castello', 5, 5, en, it, ['1913'], giardini,
      bi('The 1913 plan marks the exhibition site at guidebook scale. This representative volume stands within it; no dated plan traces the building, so its footprint, height, roof and appearance are placeholders.',
        'La pianta del 1913 segnala l’area espositiva alla scala di una guida. Questo volume rappresentativo vi è collocato; nessuna pianta datata traccia l’edificio, quindi pianta, altezza, copertura e aspetto sono provvisori.')),
    grades: { position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C' },
  }])),
  'vittorio-emanuele-ii-monument': {
    ...revision('castello', 5, 7, 'Monument to Vittorio Emanuele II', 'Monumento a Vittorio Emanuele II', monumentSources, [], bi(
      'Ettore Ferrari’s equestrian monument on the Riva degli Schiavoni was inaugurated in 1887. The roofless model shows a stepped stone plinth, horse and rider, and lower bronze groups, 10.00 m high overall as the 2011 restoration record gives. The record’s 5.25 × 6.84 m base is smaller than the model’s 8.9 × 6.2 m lowest step, and it does not say which parts it covers, so the plan dimensions remain schematic.',
      'Il monumento equestre di Ettore Ferrari sulla Riva degli Schiavoni fu inaugurato nel 1887. Il modello a cielo aperto raffigura un basamento in pietra a gradini, cavallo e cavaliere e i gruppi bronzei inferiori, alto in tutto 10,00 m come indica la scheda di restauro del 2011. Il basamento di 5,25 × 6,84 m della scheda è minore del gradino inferiore del modello, di 8,9 × 6,2 m, e la scheda non precisa a quali parti si riferisca, perciò le misure in pianta restano schematiche.')),
    grades: { position: 'B', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'B' },
    attributes: {
      height: { grade: 'C', sourceIds: ['vittorio-emanuele-restoration-2011', 'vittorio-emanuele-photochrom'], note: monumentHeight },
      roof: { grade: 'N', sourceIds: [], note: bi(
        'The monument is an open-air sculpture on a plinth, so it has no roof.',
        'Il monumento è una scultura all’aperto su un basamento, quindi non ha copertura.') },
    },
  },
}

for (const packet of [fishMarket, arsenale]) {
  for (const [id, source] of Object.entries(packet.sources)) {
    addReference(id, source.title, new URL(source.url).hostname, source.url, {
      rights: bi(source.rights, 'rightsIt' in source ? source.rightsIt : source.rights), acquisition: 'inspected',
    })
  }
  for (const { properties } of packet.features) {
    const { id, first, last, label, sourceIds, grades: packetGrades, height, kind } = properties
    if (packet === arsenale && height === 0) continue
    const registry = height > 0 ? modeledVolumes : revisions
    // The final reviews' corrections to the published packet records carry their reasoning in the note.
    const corrections = [...Object.keys(packetGrades).map(attribute => finalRegrade(id, attribute)), openRoof(id)]
      .filter(row => row !== undefined)
    const grades = Object.fromEntries(Object.entries(packetGrades).map(([attribute, grade]) =>
      [attribute, finalRegrade(id, attribute)?.grade ?? grade]))
    const note = bi([properties.note.en, ...corrections.map(row => row.reason.en)].join(' '),
      [properties.note.it, ...corrections.map(row => row.reason.it)].join(' '))
    // Open market ground is drawn flat and its note says it has no building height or roof (grade N).
    registry[id] = { area: packet.area, first, last, label, sourceIds, note, grades: kind === 'land' ? { ...grades, height: 'N', roof: 'N' } : grades, events: [] }
  }
}

const rivaMosaic = addReference('aima-riva-mosaic', 'San Zaccaria · AIMA orthophoto mosaic', 'AIMA · MASE Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&styles=&srs=EPSG%3A4326&bbox=12.3414978%2C45.4289550%2C12.3493127%2C45.4339905&width=1221&height=1119&format=image%2Fpng&request=GetMap&layers=OI.ORTOIMMAGINI.1994.32', {
    title: bi('San Zaccaria · AIMA orthophoto mosaic', 'San Zaccaria · mosaico di ortofoto AIMA'),
    record: 'OI.ORTOIMMAGINI.1994.32', acquisition: 'inspected',
    rights: bi('WMS visual comparison. Frame redistribution terms remain unconfirmed.',
      'Confronto visivo tramite WMS. Le condizioni per la ridistribuzione dei fotogrammi restano da verificare.'),
  })
const rivaCropBounds = '12.34108%2C45.43304%2C12.34245%2C45.43381'
const imageryRights = bi('Citation only. Imagery redistribution rights remain unconfirmed.',
  'Solo citazione. I diritti di ridistribuzione delle immagini restano da verificare.')
const rivaPlatformMosaics = [
  ['1994', 'ortofoto_bn_94', 'AIMA · MASE Geoportale Nazionale', 'MASE / AIMA · 1994–98 orthophoto mosaic', 'MASE / AIMA · mosaico di ortofoto 1994–98'],
  ['2006', 'ortofoto_colore_06', 'MASE Geoportale Nazionale', 'MASE · 2006 orthophoto mosaic', 'MASE · mosaico di ortofoto 2006'],
  ['2012', 'ortofoto_colore_12', 'AGEA · MASE Geoportale Nazionale', 'MASE / AGEA · 2012 orthophoto mosaic', 'MASE / AGEA · mosaico di ortofoto 2012'],
].map(([year, map, archive, en, it]) => {
  const title = bi(en, it)
  const record = `OI.ORTOIMMAGINI.${year}.32`
  return addReference(`mase-riva-platforms-${year}`, title.en, archive,
    `https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2F${map}.map&service=WMS&version=1.1.1&styles=&srs=EPSG%3A4326&bbox=${rivaCropBounds}&width=300&height=240&format=image%2Fpng&request=GetMap&layers=${record}`, {
      title, record, acquisition: 'inspected', rights: imageryRights,
      limits: bi('Visual comparison at the two footprints. The local acquisition date remains unresolved.',
        'Confronto visivo in corrispondenza delle due sagome. La data locale di ripresa resta da verificare.'),
    })
})
const rivaHeight = bi('The 5 m model height is schematic. The actual height is unmeasured.',
  'L’altezza di 5 m nel modello è schematica. L’altezza reale non è stata misurata.')
const rivaRoof = bi('The roof profile remains unverified.', 'Il profilo della copertura resta da verificare.')
const rivaDateLimits = bi(
  'The modern outline appears in the Today edition. The exact MASE acquisition dates at this footprint are unresolved. The installation date remains unknown.',
  'La sagoma moderna compare nell’edizione Oggi. Le date esatte delle riprese MASE in questo punto restano incerte. La data di posa resta sconosciuta.')
for (const [id, pier] of Object.entries(ferryPiers)) {
  const { area, first, last, way, label, note } = pier
  const imageryPoint = 'imageryPoint' in pier ? pier.imageryPoint : undefined
  const wayId = way.split('/')[0]
  const osmTitle = imageryPoint ? bi(`OpenStreetMap contributors · way ${wayId} v1`, `Contributori di OpenStreetMap · elemento lineare ${wayId} v1`) : label
  const osm = addReference('osm-way-' + wayId, osmTitle.en, 'OpenStreetMap contributors',
    'https://www.openstreetmap.org/way/' + way, { title: osmTitle, rights: bi('ODbL 1.0', 'ODbL 1.0'), acquisition: 'inspected' })
  if (!imageryPoint) {
    const sourceIds = first === 6 ? [rivaMosaic, osm] : [osm, 'today']
    modeledVolumes[id] = revision(area, first, last, label.en, label.it, sourceIds, [], note)
    continue
  }

  const satellite = addReference(`vantor-riva-${wayId}`, 'Vantor WorldView-3 · Esri World Imagery · 2460883', 'Vantor · Esri World Imagery',
    `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify?geometry=${encodeURIComponent(imageryPoint)}&geometryType=esriGeometryPoint&sr=4326&mapExtent=${rivaCropBounds}&imageDisplay=600%2C480%2C96&tolerance=0&layers=all%3A0&returnGeometry=false&f=json`, {
      record: '2460883', acquisition: 'inspected', rights: imageryRights,
      depiction: bi('30 March 2025', '30 marzo 2025'),
      scale: bi('0.31 m source resolution and 8.47 m stated positional accuracy',
        'Risoluzione della fonte di 0,31 m e accuratezza posizionale dichiarata di 8,47 m'),
    })
  const dateSources = [...rivaPlatformMosaics, satellite]
  const date = bi(`${note.en} ${rivaDateLimits.en}`, `${note.it} ${rivaDateLimits.it}`)
  const summary = bi(`${date.en} ${rivaHeight.en} ${rivaRoof.en}`, `${date.it} ${rivaHeight.it} ${rivaRoof.it}`)
  modeledVolumes[id] = {
    ...revision(area, first, last, label.en, label.it, [osm, ...dateSources], [], summary),
    attributes: {
      position: { grade: 'C', sourceIds: [osm], note: bi('OpenStreetMap supplies the approximate mapped position.',
        'OpenStreetMap fornisce la posizione cartografica approssimativa.') },
      footprint: { grade: 'C', sourceIds: [osm, satellite], note: bi(
        'OpenStreetMap supplies the approximate outline, mapped on 21 September 2026. The Vantor image corroborates the layout in plan.',
        'OpenStreetMap fornisce la sagoma approssimativa, cartografata il 21 settembre 2026. L’immagine Vantor conferma la disposizione in pianta.') },
      height: { grade: 'D', sourceIds: [], note: rivaHeight },
      roof: { grade: 'D', sourceIds: [], note: rivaRoof },
      appearance: { grade: 'D', sourceIds: [], note: bi('Materials and colours remain unverified.', 'Materiali e colori restano da verificare.') },
      date: { grade: 'C', sourceIds: dateSources, note: date },
    },
  }
}
