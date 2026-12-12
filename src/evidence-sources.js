import sanPoloRoof from '../research/data/district-work/san-polo-today-roof.json' with { type: 'json' }
import { cannaregioTodaySources } from './cannaregio-today-evidence.js'
import { giudeccaTodaySources } from './giudecca-today-evidence.js'
import { giudeccaSources } from './giudecca-1997-sources.js'
import surveys from '../research/data/surveys.json' with { type: 'json' }

export const bilingual = (en, it) => ({ en, it })

const unknown = bilingual('Unconfirmed', 'Da verificare')
const referenceOnly = bilingual('Reference citation only. Reproduction rights unconfirmed.', 'Solo citazione bibliografica. Diritti di riproduzione da verificare.')

/** @typedef {{title:ReturnType<typeof bilingual>,archive:string,record:string,url:string,depiction:ReturnType<typeof bilingual>,publication:ReturnType<typeof bilingual>,scale:ReturnType<typeof bilingual>,rights:ReturnType<typeof bilingual>,limits:ReturnType<typeof bilingual>,acquisition:string,cost:ReturnType<typeof bilingual>,leadTime:ReturnType<typeof bilingual>}} EvidenceSource */
/** @returns {EvidenceSource} */
function source(name, archive, record, url, details = {}) {
  return {
    title: bilingual(name, name), archive, record, url,
    depiction: unknown, publication: unknown, scale: unknown, rights: referenceOnly,
    limits: bilingual('Check the original record and supporting measurements before assigning grade A.', 'Controllare la fonte originale e le misure prima di assegnare il grado A.'),
    acquisition: 'catalogued', cost: unknown, leadTime: unknown, ...details,
  }
}
const editionScales = {
  c1729: bilingual('City plan', 'Pianta urbana'),
  '1846': bilingual('City plan', 'Pianta urbana'),
  c1863: bilingual('City plan', 'Pianta urbana'),
  c1886: bilingual('Guidebook plan', 'Pianta di guida'),
  '1913': bilingual('Guidebook plan', 'Pianta di guida'),
  '1997': bilingual('30 m pixels', 'Pixel di 30 m'),
}
const archives = {
  c1729: ['Library of Congress', '2006629148 / ct001653'],
  '1846': ['Boston Public Library', 'ht2509636'],
  c1863: ['Boston Public Library', 'k643h212m'],
  c1886: ['Library of Congress', '2001620482 / ct000630'],
  '1913': ['University of Texas Libraries', 'venezia_italy_1913.jpg'],
  '1997': ['USGS', 'LT05_L2SP_191029_19970917_02_T1'],
}
/** @type {Record<string, EvidenceSource>} */
export const evidenceSources = {
  ...Object.fromEntries(Object.entries({ ...giudeccaSources, ...giudeccaTodaySources, ...cannaregioTodaySources, ...sanPoloRoof.sources }).map(([id, details]) => [
    id, source(details.title.en, '', '', details.url, details),
  ])),
  '1500': source('Veduta di Venezia', 'Cleveland Museum of Art', '1949.565', 'https://www.clevelandart.org/art/1949.565', {
    depiction: bilingual('Venice around 1500', 'Venezia intorno al 1500'),
    publication: bilingual('1500, first state', '1500, primo stato'),
    scale: bilingual('Composite bird’s-eye view', 'Veduta composita a volo d’uccello'),
    rights: bilingual('CC0', 'CC0'), acquisition: 'atlas',
    limits: bilingual('Multiple viewpoints and local distortion. Read adjacency and silhouettes from the print. Obscured roofs require inference.', 'Punti di vista multipli e deformazioni locali. La stampa documenta adiacenze e profili. I tetti nascosti richiedono inferenze.'),
  }),
  // c. 1600 is built back from c. 1729. Scolari's plan is its comparison, not a traced source: it grades no footprint, and
  // presence or form only where a dated record shows the depicted state stood in 1600 (research/data/period-city/c1600.json).
  c1600: source('Venetia', 'Rijksmuseum', 'RP-P-1952-235',
    'https://www.rijksmuseum.nl/en/collection/object/Plattegrond-van-Venetie--dd80e1521e14c3b3480a11d587384621', {
      depiction: bilingual('Bird’s-eye plan, dated 1603–1655 by the museum', 'Pianta a volo d’uccello, datata 1603–1655 dal museo'),
      publication: bilingual('Stefano Scolari, publisher; four sheets', 'Stefano Scolari, editore; quattro fogli'),
      scale: bilingual('Bird’s-eye plan, 578 × 982 mm', 'Pianta a volo d’uccello, 578 × 982 mm'),
      rights: bilingual('Public domain (Rijksmuseum)', 'Pubblico dominio (Rijksmuseum)'), acquisition: 'inspected',
      limits: bilingual('A comparison for c. 1600, not a traced source. It grades no footprint, and presence or form at B only where a dated record shows the depicted state already stood in 1600; otherwise it supports C. Its date window is wide and its relation to Salvioni’s plan of 1597 is unsettled.',
        'Un termine di confronto per il 1600 circa, non una fonte ricalcata. Non gradua alcuna sagoma, e presenza o forma al grado B solo dove un documento datato mostra che lo stato raffigurato esisteva già nel 1600; altrimenti sostiene il grado C. La finestra di datazione è ampia e il rapporto con la pianta di Salvioni del 1597 non è chiarito.'),
    }),
  'c1600-arzenti': source('Veduta di Venezia', 'Museo Correr', 'Cl. XVI n. 0020',
    'https://commons.wikimedia.org/wiki/File:(Venice)_Veduta_di_Venezia_-_Gian_Battista_Arzenti_-_Museo_Correr.jpg', {
      title: bilingual('Gian Battista Arzenti · View of Venice', 'Gian Battista Arzenti · Veduta di Venezia'),
      depiction: bilingual('Painted 1620–1630', 'Dipinta nel 1620–1630'),
      rights: bilingual('Public-domain painting; photograph released on Commons', 'Dipinto di pubblico dominio; fotografia rilasciata su Commons'),
      acquisition: 'inspected',
      limits: bilingual('The only colour view near 1600, compared by eye for colour at the fixed cameras. It is 20–30 years later and schematic, so a colour it shows supports C for c. 1600 unless a dated record shows the surface unchanged since 1600.',
        'L’unica veduta a colori vicina al 1600, confrontata a vista per i colori dalle inquadrature fisse. È più tarda di 20–30 anni e schematica, perciò un colore che mostra sostiene il grado C per il 1600 circa, salvo che un documento datato mostri la superficie invariata dal 1600.'),
    }),
  ...Object.fromEntries(surveys.map((era) => [era.id, source(era.title, ...archives[era.id], era.url, {
    depiction: bilingual(era.depiction, era.depictionIt), publication: bilingual(era.publication, era.publicationIt),
    rights: bilingual(era.rights, era.rightsIt), scale: editionScales[era.id], acquisition: 'atlas',
    limits: bilingual(era.accuracy, era.accuracyIt),
  })])),
  today: source('OpenStreetMap / OpenFreeMap', 'OpenFreeMap', '20261115_080022_pt', 'https://www.openstreetmap.org/copyright', {
    depiction: bilingual('Mapping dates vary by feature', 'Le date del rilievo variano per elemento'),
    publication: bilingual('15 November 2026 extract', 'Estratto del 15 novembre 2026'),
    scale: bilingual('Vector tile extract', 'Estratto di tasselli vettoriali'), acquisition: 'atlas',
    rights: bilingual('ODbL 1.0', 'ODbL 1.0'),
    limits: bilingual('Modern cartographic reference. OSM height tags have mixed provenance and coverage.', 'Riferimento cartografico contemporaneo. Provenienza e copertura delle altezze OSM sono variabili.'),
  }),
  'san-marco-bellini-1496': source('Gentile Bellini · Processione in piazza San Marco', 'Gallerie dell’Accademia di Venezia', '567',
    'https://www.gallerieaccademia.it/opera/processione-in-piazza-san-marco/', {
      depiction: bilingual('Signed and dated 1496', 'Firmata e datata 1496'),
      limits: bilingual('The north frontage is visible on the left, west of the entrance to the Mercerie. Perspective and the procession limit measurement.',
        'Il fronte nord è visibile a sinistra, a ovest dell’accesso alle Mercerie. La prospettiva e il corteo limitano le misure.'),
    }),
  'san-marco-dorigo-arcade': source('Wladimiro Dorigo · Le espressioni d’arte: gli edifici', 'Treccani · Storia di Venezia', 'Romanesque architecture',
    'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/', {
      acquisition: 'inspected',
      limits: bilingual('Dorigo identifies the old north front, with round-headed arches, heavier columns in the portico, slender columns in the loggia and rectangular merlons.',
        'Dorigo identifica l’antico fronte settentrionale, con archi a tutto sesto, colonne più robuste nel portico, colonne sottili nella loggia e merli guelfi.'),
    }),
  'san-marco-muve-clock-phases': source('Clock Tower · Building and history', 'Fondazione Musei Civici di Venezia', 'Building and history',
    'https://torreorologio.visitmuve.it/en/il-museo/building-and-history/', {
      title: bilingual('Clock Tower · Building and history', 'Torre dell’Orologio · Edificio e storia'),
      acquisition: 'inspected',
      limits: bilingual('The account dates the opening to 1499, the side wings to subsequent works and the start of demolition of the old north range to February 1513.',
        'La scheda data l’inaugurazione al 1499, le ali laterali a lavori successivi e l’inizio della demolizione dell’antico fronte nord al febbraio 1513.'),
    }),
  'bovolo-piana-danzi-2004': source('Piana and Danzi (2004), p. 73, fig. 8 and n. 30', 'CORILA', 'p. 73 / PDF p. 85',
    'https://www.corila.it/wp-content/uploads/2022/02/VolumeAttiRisultati2002_vol_II_r.pdf#page=85', {
      title: bilingual('Piana and Danzi (2004), p. 73, fig. 8 and n. 30', 'Piana e Danzi (2004), p. 73, fig. 8 e nota 30'),
      publication: bilingual('2004', '2004'), acquisition: 'inspected',
      limits: bilingual('The study documents the surviving fragment and how the stair enclosed it.',
        'Lo studio documenta il frammento conservato e il modo in cui la scala lo inglobò.'),
    }),
  'fenice-osm-way': source('OpenStreetMap · way 813451654 v1', 'OpenStreetMap contributors', '813451654 v1',
    'https://api.openstreetmap.org/api/0.6/way/813451654/1', {
      title: bilingual('OpenStreetMap · way 813451654 v1', 'OpenStreetMap · elemento lineare 813451654 v1'),
      publication: bilingual('6 June 2020', '6 giugno 2020'),
      rights: bilingual('ODbL 1.0', 'ODbL 1.0'), acquisition: 'atlas',
      limits: bilingual('The way supplies the footprint and gable tags. The mapped heights give schematic dimensions. The height datum and independent measurements remain unverified.',
        'L’elemento fornisce la sagoma e i tag del tetto a due falde. Le altezze cartografate forniscono dimensioni schematiche. Restano da verificare il riferimento altimetrico e le misure indipendenti.'),
    }),
  'fenice-agea-2012': source('AGEA 2012 orthophoto', 'MASE Geoportale Nazionale', 'OI.ORTOIMMAGINI.2012.32',
    'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities', {
      title: bilingual('AGEA 2012 orthophoto', 'Ortofoto AGEA 2012'),
      depiction: bilingual('2012 campaign. The acquisition day at La Fenice remains unverified.', 'Campagna 2012. Il giorno della ripresa alla Fenice resta da verificare.'),
      acquisition: 'inspected',
      limits: bilingual('The image corroborates the direction of the ridge across the short axis.', 'L’immagine conferma la direzione del colmo lungo l’asse corto.'),
    }),
  'dieci-savi-arendt-2024': source('Gerda Arendt · Rialto Bridge from the Fondaco terrace', 'Wikimedia Commons',
    'Rialto Bridge from roof terrace, Venice.jpg', 'https://commons.wikimedia.org/wiki/File:Rialto_Bridge_from_roof_terrace,_Venice.jpg', {
      title: bilingual('Gerda Arendt · Rialto Bridge from the Fondaco terrace', 'Gerda Arendt · Ponte di Rialto dalla terrazza del Fondaco'),
      depiction: bilingual('20 September 2024', '20 settembre 2024'),
      rights: bilingual('CC0 1.0', 'CC0 1.0'), acquisition: 'inspected',
      limits: bilingual('The view places the bridge-end chimney beside the canal-facing corner of Palazzo dei Dieci Savi.',
        'La veduta colloca il camino più vicino al ponte accanto all’angolo sul Canal Grande di Palazzo dei Dieci Savi.'),
    }),
  'dieci-savi-kallerna-2024': source('kallerna · Rialto Bridge from the south', 'Wikimedia Commons',
    'Ponte di Rialto Venice 2.jpg', 'https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Venice_2.jpg', {
      title: bilingual('kallerna · Rialto Bridge from the south', 'kallerna · Ponte di Rialto da sud'),
      depiction: bilingual('11 December 2024', '11 dicembre 2024'),
      rights: bilingual('CC BY-SA 4.0', 'CC BY-SA 4.0'), acquisition: 'inspected',
      limits: bilingual('The closer view shows the chimney profile and visible colour above the bridge approach.',
        'La veduta ravvicinata mostra il profilo e il colore visibile del camino sopra l’accesso al ponte.'),
    }),
  'dieci-savi-agea-2012': source('AGEA 2012 orthophoto · Rialto', 'ARPAV GeoServer', 'geonode:Ortofoto2012',
    'https://gaia.arpa.veneto.it/geoserver/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=geonode%3AOrtofoto2012&STYLES=&SRS=EPSG%3A4326&BBOX=12.33502%2C45.43772%2C12.33670%2C45.43865&WIDTH=1200&HEIGHT=950&FORMAT=image%2Fpng', {
      title: bilingual('AGEA 2012 orthophoto · Rialto', 'Ortofoto AGEA 2012 · Rialto'),
      depiction: bilingual('2012 aerial survey', 'Ripresa aerea del 2012'), acquisition: 'inspected',
      limits: bilingual('The crop supports approximate plan registration. Roof relief and image resolution limit accuracy.',
        'Il ritaglio permette un allineamento approssimativo in pianta. Il rilievo del tetto e la risoluzione dell’immagine limitano la precisione.'),
    }),
  'cadastre-1808': source('Catasto napoleonico', 'Archivio di Stato di Venezia / EPFL', '10.5281/zenodo.16761169', 'https://doi.org/10.5281/zenodo.16761169', {
    depiction: bilingual('1808 cadastre', 'Catasto del 1808'),
    publication: bilingual('EPFL dataset release, 2025', 'Pubblicazione dei dati EPFL, 2025'), acquisition: 'atlas',
    rights: bilingual('EPFL vectors CC BY 4.0', 'Vettori EPFL CC BY 4.0'),
    limits: bilingual('Bridges, canal banks and water align less closely. A parcel is not a dated building outline for another edition.', 'Ponti, rive e acque presentano una corrispondenza minore. La particella non identifica un edificio datato in un’altra edizione.'),
  }),
  'dorsoduro-vi': source('Dorsoduro, foglio VI', 'Archivio di Stato di Venezia', 'ASVE_MA_003280', 'https://asve.arianna4.cloud/patrimonio/431c6268-a0f1-40a1-8b1a-2d690bab8100', {
    depiction: bilingual('Austrian series, 1838–1846', 'Serie austriaca, 1838–1846'), acquisition: 'inspected',
  }),
  'cadastre-austrian': source('Mappe del catasto austriaco', 'Archivio di Stato di Venezia', '006 Serie Mappe Austriache', 'https://asve.arianna4.cloud/patrimonio/9e70bbc0-d1cb-4c9f-9dc1-dc1fc32bc9ac/006-serie-mappe-austriache', {
    depiction: bilingual('1838–1846 base, later corrections', 'Base 1838–1846, rettifiche successive'), scale: bilingual('1:1,000', '1:1.000'),
    acquisition: 'indexed',
    limits: bilingual('Updated Napoleonic sheets. Identify the exact local sheet and its correction date before assigning a parcel to an edition.', 'Fogli napoleonici aggiornati. Identificare il foglio locale e la data della rettifica prima di assegnare una particella a un’edizione.'),
  }),
  'cadastre-italian': source('Catasto austro-italiano', 'Sistema Archivistico Nazionale', 'SIAS 70436', 'http://dati.san.beniculturali.it/SAN/complarc_SIAS_san.cat.complArch.70436', {
    depiction: bilingual('Updates to the series in 1903–1907', 'Aggiornamenti della serie nel 1903–1907'),
    limits: bilingual('Confirm the last Venice correction date sheet by sheet.', 'Verificare l’ultima data di rettifica per ogni foglio veneziano.'),
  }),
  'trincanato-housing': source('Venezia minore / A guide to Venetian domestic architecture', 'Internet Archive / Open Library', 'ISBN 8886502109', 'https://archive.org/details/guidetovenetiand0000trin', {
    depiction: bilingual('Domestic architecture in Castello and Dorsoduro, 12th–18th centuries', 'Edilizia domestica a Castello e Dorsoduro, XII–XVIII secolo'),
    publication: bilingual('1948 original, 1995 English guide based on it', 'Originale del 1948, guida inglese del 1995 tratta dal volume'),
    limits: bilingual('The catalogue identifies 160 drawings. Identify the house and corresponding plate before using a roof section or storey count.', 'Il catalogo indica 160 disegni. Identificare la casa e la tavola corrispondente prima di usare una sezione del tetto o il numero di piani.'),
  }),
  'gianighian-pavanini-housing': source('Dietro i palazzi. Tre secoli di architettura minore a Venezia, 1492–1803', 'Arsenale / Open Library', 'OCLC 11990772', 'https://openlibrary.org/books/OL43748883M', {
    depiction: bilingual('Venetian domestic architecture, 1492–1803', 'Architettura domestica veneziana, 1492–1803'),
    publication: bilingual('1984, Venice exhibition catalogue', '1984, catalogo della mostra a Venezia'),
    limits: bilingual('Compare the dated housing example and its tenure with the block under study. The catalogue listing gives no dimensions for this block.', 'Confrontare la data e il regime di proprietà dell’esempio abitativo con l’isolato in esame. La scheda bibliografica non fornisce misure dell’isolato.'),
  }),
  'morse-calle-rielo': source('The Arts of Domestic Devotion in Renaissance Italy', 'University of Maryland · Margaret Anne Morse', 'hdl:1903/4127 · p. 48, fig. 12', 'https://hdl.handle.net/1903/4127', {
    publication: bilingual('2006 dissertation', 'Tesi di dottorato, 2006'), acquisition: 'inspected',
    limits: bilingual('Calle Rielo exemplifies attached rental houses. The comparison concerns arrangement along a street or common court. It gives no height for another row.', 'Calle Rielo esemplifica le case in affitto a schiera. Il confronto riguarda la disposizione lungo una calle o attorno a una corte comune. Non fornisce altezze per altre schiere.'),
  }),
  'catastici-1740': source('Catastici del 1740', 'Archivio di Stato di Venezia / EPFL', 'venice-1740-landregister', 'https://github.com/epfl-timemachine/venice-1740-landregister', {
    depiction: bilingual('1740 tax survey', 'Rilevamento fiscale del 1740'),
    limits: bilingual('Parish and tax records linked to many 1808 parcels. They do not establish roof shapes or parcel geometry in 1729.', 'Registri fiscali e parrocchiali collegati a molte particelle del 1808. Non documentano le forme dei tetti né la geometria delle particelle nel 1729.'),
  }),
  aerofototeca: source('Aerofototeca', 'Regione Veneto', 'Aerofototeca regionale', 'https://idt2.regione.veneto.it/portfolio/aereofototeca/', {
    depiction: bilingual('Flights from 1929 to 2013', 'Voli dal 1929 al 2013'),
    rights: bilingual('IODL 2.0 for Regione Veneto’s own frames from 1978. Check each frame.', 'IODL 2.0 per i fotogrammi regionali dal 1978. Verificare ogni fotogramma.'),
    limits: bilingual('Identify the nearest bracketing frame IDs and check roof and canal visibility.', 'Identificare i fotogrammi più vicini prima e dopo la data e verificare la visibilità di tetti e canali.'),
  }),
  'veneto-1999-strip45': source('Veneto Centrale · strisciata 45', 'Regione Veneto / IUAV CIRCE', '1999venetocent · 45_1284, 45_1285, 45_1286', 'https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/query?objectIds=86991,86992,86993&outFields=ID_FOTOG,DATA_FOTO&returnGeometry=false&f=pjson', {
    depiction: bilingual('31 August 1999', '31 agosto 1999'),
    scale: bilingual('1:16,000 on film, about 6 m per preview pixel', '1:16.000 su pellicola, circa 6 m per pixel nelle anteprime'),
    rights: bilingual('The Region lists IODL 2.0 for its own JPEGs. IUAV gives no separate terms for these previews.', 'La Regione indica la licenza IODL 2.0 per i propri JPEG. Lo IUAV non indica condizioni distinte per queste anteprime.'),
    acquisition: 'partial',
    limits: bilingual('The three color previews show the port, canals and roof groups two years after the edition. Individual wall lines and heights remain unresolved.', 'Le tre anteprime a colori mostrano porto, canali e gruppi di tetti due anni dopo la data dell’edizione. I perimetri dei singoli edifici e le altezze restano da verificare.'),
  }),
  'mase-orthophoto-1994-1998': source('Ortofoto AIMA in bianco e nero', 'MASE Geoportale Nazionale', 'OI.ORTOIMMAGINI.1994.32 / OI.DATEVOLO.1994', 'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities', {
    depiction: bilingual('August 1996 at the nine sampled locations', 'Agosto 1996 nelle nove località campionate'),
    acquisition: 'partial',
    limits: bilingual('Frames 127160w and 128130w provide near-date planimetric context. Confirm reuse and compare each footprint with the 1997 edition.', 'I fotogrammi 127160w e 128130w documentano il contesto planimetrico in una data vicina. Verificare il riuso e confrontare ogni sagoma con l’edizione 1997.'),
  }),
  'junghans-existing-plan': source('Ex Junghans · stato di fatto', 'Cino Zucchi Architetti', 'PU002', 'https://www.zucchiarchitetti.com/projects/urban-design/pu002/', {
    depiction: bilingual('Pre-conversion site plan', 'Planimetria precedente al recupero'),
    acquisition: 'inspected',
    limits: bilingual('Identifies the continuous industrial range. Its individual wall positions need survey controls.', 'Individua il corpo industriale continuo. La posizione dei singoli muri richiede punti di controllo topografici.'),
  }),
  'junghans-a2-a3': source('Ex Junghans · A2–A3', 'Cino Zucchi Architetti', 'ER007', 'https://www.zucchiarchitetti.com/projects/residential/er007/', {
    depiction: bilingual('1998–2002 conversion', 'Recupero del 1998–2002'),
    acquisition: 'inspected',
    limits: bilingual('The project identifies the new passage through the former factory. The 1997 wall lines remain unresolved.', 'Il progetto documenta il nuovo passaggio aperto nella fabbrica. Il tracciato dei muri nel 1997 resta da verificare.'),
  }),
  'arpav-ctrn-edifici': source('CTRN · Edifici', 'Regione Veneto / ARPA Veneto', 'v_edifici', 'https://gaia.arpa.veneto.it/layers/geonode:v_edifici', {
    depiction: bilingual('2007 or earlier according to the delivery plan. Individual observation dates unresolved.', '2007 o precedente secondo il piano di consegna. Date delle singole osservazioni da verificare.'),
    rights: bilingual('CC BY 3.0', 'CC BY 3.0'), acquisition: 'partial',
    limits: bilingual('Check the capture date and the base and eaves fields before using a height.', 'Verificare la data di acquisizione e le quote di base e gronda prima di usare le altezze.'),
  }),
  lidar: source('Modello digitale delle superfici', 'Ministero dell’Ambiente / data.europa.eu', 'm_amte-299fn3-f451a878-27b3-43be-bc19-6eeb1362392a', 'https://data.europa.eu/data/datasets/m_amte-299fn3-f451a878-27b3-43be-bc19-6eeb1362392a?locale=en', {
    depiction: bilingual('2008–2010 LiDAR campaign', 'Campagna LiDAR 2008–2010'),
    rights: bilingual('MASE PST · CC BY 4.0', 'MASE PST · CC BY 4.0'), acquisition: 'index-checked',
    limits: bilingual('The 1 m campaign covers river corridors. The 32 grid cells intersecting the atlas have no acquisition contract.', 'La campagna a 1 m copre i corridoi fluviali. Le 32 celle del reticolo che intersecano l’atlante sono prive di un contratto di acquisizione.'),
  }),
  'lidar-coast': source('Veneto, DSM First e DTM costieri a 2 m', 'MASE, Piano Straordinario di Telerilevamento', 'C45421236_0202 · contratto 140',
    'https://gn.mase.gov.it/portale/distribuzione-dati-pst', {
    depiction: bilingual('9 February 2008, eastern tile', '9 febbraio 2008, tassello orientale'),
    rights: bilingual('MASE PST · CC BY 4.0', 'MASE PST · CC BY 4.0'), acquisition: 'raster-checked',
    limits: bilingual('2,581 paired surface and terrain cells fall within the atlas. No surveyed footprint has sufficient valid roof samples. The bridge pilots lack a contracted tile.',
      'Nell’atlante ricadono 2.581 celle con misure valide sia della superficie sia del terreno. Per nessuna sagoma rilevata sono disponibili campioni di copertura sufficienti. Per i due ponti pilota manca un tassello con contratto.'),
  }),
  // The Today stock of the island areas (scripts/island-stock.py, research/notes/city/islands-bake.md).
  'veneto-edifici-2010': source('Edifici del Veneto', 'Regione del Veneto', 'r_veneto:edifici_veneto',
    'https://idt2.regione.veneto.it/geoportal/catalog/search/resource/details.page?uuid=r_veneto%3Aedifici_veneto', {
      depiction: bilingual('Regional building survey, updated 2010 (a few footprints 2006)', 'Rilievo regionale degli edifici, aggiornato al 2010 (alcune impronte al 2006)'),
      scale: bilingual('1:5,000', '1:5.000'), rights: bilingual('IODL 2.0', 'IODL 2.0'), acquisition: 'atlas',
      limits: bilingual('Footprints without heights. Buildings built or cleared after the update are missing or still drawn.', 'Impronte senza altezze. Gli edifici costruiti o demoliti dopo l’aggiornamento mancano o restano disegnati.'),
    }),
  'osm-islands-2026-12-11': source('OpenStreetMap building outlines', 'OpenStreetMap', 'Overpass, 11 December 2026', 'https://www.openstreetmap.org/copyright', {
    depiction: bilingual('Mapping dates vary by feature', 'Le date del rilievo variano per elemento'),
    publication: bilingual('11 December 2026 extract', 'Estratto dell’11 dicembre 2026'), rights: bilingual('ODbL 1.0', 'ODbL 1.0'), acquisition: 'atlas',
    limits: bilingual('Mapped, not surveyed. Few island outlines carry a height or storey count.', 'Cartografate, non rilevate. Poche sagome insulari hanno un’altezza o un numero di piani.'),
  }),
  'mase-lidar-2008': source('Veneto, DSM First e DTM costieri a 2 m', 'MASE, Piano Straordinario di Telerilevamento', 'contratto 140',
    'https://gn.mase.gov.it/portale/distribuzione-dati-pst', {
      depiction: bilingual('9–12 February 2008, coastal cells', '9–12 febbraio 2008, celle costiere'),
      rights: bilingual('MASE PST · CC BY 4.0', 'MASE PST · CC BY 4.0'), acquisition: 'raster-checked',
      limits: bilingual('The contracted cells cover the Lido, Sant’Erasmo, Le Vignole, La Certosa and some minor islands, not Murano or Burano. The eaves proxy was not checked against a building survey.',
        'Le celle con contratto coprono il Lido, Sant’Erasmo, le Vignole, la Certosa e alcune isole minori, non Murano né Burano. L’indicatore di gronda non è stato confrontato con un rilievo degli edifici.'),
    }),
}

export function addReference(id, name, archive, url, details = {}) {
  evidenceSources[id] ??= source(name, archive, url.split('/').filter(Boolean).at(-1), url, details)
  return id
}
