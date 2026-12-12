import { addReference, bilingual as bi } from './evidence-sources.js'
import { grandCanalMouthSource } from './grand-canal-mouth.js'

const iuav = (id, title, record, handle, year, limits, rights) => addReference(id, title, 'Università Iuav di Venezia',
  `https://air.iuav.it/handle/11578/${handle}`, {
    record, publication: bi(year, year), limits, ...(rights && { rights }),
  })

iuav('rialto-iuav-survey', 'Il rilievo dei monumenti come strumento di conoscenza. Il caso studio del Ponte di Rialto',
  'Francesco Guerra and Giovanna Luisa Fanello · 11578/48288 · SIFET 3, pp. 43–59', '48288', '2011',
  bi('The catalogue abstract documents topographically controlled pavement photogrammetry and laser scanning of the arch soffit. It reports slight deformation in the northeast section. The record has no file attached (checked 29 November 2026), so the atlas compares the bridge with Rondelet’s measured drawing of 1841 instead.',
    'L’abstract documenta la fotogrammetria della pavimentazione con controllo topografico e il rilievo laser dell’intradosso. Segnala una lieve deformazione nella sezione nord-est. La scheda non ha file allegati (verifica del 29 novembre 2026), perciò l’atlante confronta il ponte con il disegno di rilievo di Rondelet del 1841.'))
iuav('accademia-revellini', 'Ponte dell’Accademia',
  'Rosaria Revellini · Accessibilità urbana a Venezia, pp. 284–289', '275735', '2018',
  bi('Documents the iron single-girder form and the timber successor. Quotes Miozzi’s report of 24 March 1932, which gives a 48 m chord and a 6 m rise for the original arches. The 1986 replacement kept the profile and used wood-clad steel.',
    'Documenta la struttura in ferro a travata unica e il successivo ponte in legno. Cita la relazione di Miozzi del 24 marzo 1932, che indica 48 m di corda e 6 m di freccia per le arcate originali. I lavori ultimati nel 1986 conservarono il profilo con una struttura in acciaio rivestita in legno.'),
  bi('Repository copy CC BY-NC-ND 4.0. Cited only.', 'Copia del repertorio CC BY-NC-ND 4.0. Solo citazione.'))
iuav('accademia-trovo', 'Il Ponte dell’Accademia nella storia della città',
  'Francesco Trovò and Anna Chiarelli · pp. 48–51', '313477', '2018',
  bi('Published history. The repository lists the full text as restricted.', 'Studio storico pubblicato. Il repertorio indica accesso riservato al testo integrale.'))
iuav('guglie-iuav-analysis', 'Il ponte delle Guglie. Analisi dinamica e identificazione strutturale',
  'Antonella Cecchi, Claudia Brito de Carvalho Bello, Anna Manzato and Sebastiano Trevisani · pp. 132–139', '281093', '2019',
  bi('Structural study of the standing bridge. Its catalogue record supplies no survey drawing for the historical landings.',
    'Studio strutturale del ponte esistente. La scheda non fornisce un disegno di rilievo degli approdi storici.'))
iuav('redentore-iuav-survey', 'I rilievi delle facciate delle chiese di Palladio a Venezia',
  'Maria Malvina Borgherini and Francesco Guerra · pp. 184–190', '13651', '2011',
  bi('Catalogue record for façade surveys. Check the drawings and reuse terms before using their dimensions.',
    'Scheda dei rilievi delle facciate. Verificare disegni e diritti prima di usarne le misure.'))
iuav('redentore-iuav-models', 'Una collezione di architetture digitali. I modelli tridimensionali delle chiese di Andrea Palladio a Venezia',
  'Maria Malvina Borgherini, Emanuele Garbin and Camillo Trevisan · Quaderni del Museo Palladio 11, pp. 49–56', '43889', '2012',
  bi('Catalogue record for the measured-model research. The repository lists access to the paper as restricted.', 'Scheda della ricerca sui modelli di rilievo. Il repertorio indica accesso riservato all’articolo.'))

addReference('salute-hopkins', 'Plans and Planning for S. Maria della Salute, Venice', 'The Art Bulletin (College Art Association)', 'https://doi.org/10.2307/3046261', {
  record: 'Andrew Hopkins · The Art Bulletin 79, p. 440 ff.', publication: bi('1997', '1997'),
  limits: bi('Study of Longhena’s plans and design process. Verify which drawings represent the executed church before comparing dimensions.',
    'Studio dei progetti e del processo progettuale di Longhena. Verificare quali disegni documentino la chiesa realizzata prima del confronto dimensionale.'),
})

const art = (id, title, archive, record, url, date, rights, note, publication) => addReference(id, title, archive, url, {
  record, depiction: date, rights, limits: note, acquisition: 'inspected', ...(publication && { publication }),
})
const publicDomain = bi('Public domain digital reference on Wikimedia Commons', 'Riferimento digitale di pubblico dominio su Wikimedia Commons')
const saluteDrumGuide = addReference('salute-baedeker-1913', 'Northern Italy · 14th edition', 'Karl Baedeker · Internet Archive',
  'https://archive.org/details/northernitalyi00karl/page/408/mode/1up', {
    record: 'p. 408', publication: bi('1913', '1913'), acquisition: 'inspected',
    rights: bi('Public domain', 'Pubblico dominio'),
    limits: bi('Page 408 describes sixteen large round-arched windows in the principal drum.',
      'La pagina 408 descrive sedici grandi finestre ad arco a tutto sesto nel tamburo principale.'),
  })
const saluteDrumPhoto = art('salute-photochrom-2001701070', 'Church of Salute, Venice, Italy', 'Library of Congress · Photochrom Print Collection', 'LCCN 2001701070 · print 1121',
  'https://commons.wikimedia.org/wiki/File:Church_of_Salute,_Venice,_Italy-LCCN2001701070.jpg',
  bi('c. 1890–1900', '1890–1900 circa'), publicDomain,
  bi('The canal-side view shows tall round-headed openings paired between the visible buttresses. The photochrom uses applied colour and its perspective limits measurement.',
    'La veduta dal canale mostra alte aperture a tutto sesto disposte a coppie tra i contrafforti visibili. Il fotocromo è colorato e la prospettiva limita le misurazioni.'))

export const salute1913DrumEvidence = {
  grade: 'B',
  sourceIds: [saluteDrumGuide, saluteDrumPhoto],
  note: bi(
    'Baedeker (1913, p. 408) counts sixteen round-headed windows in the principal drum. The c. 1890–1900 photochrom shows the visible openings in pairs between buttresses. The model extends that pairing to faces outside the photo, using schematic opening dimensions and recess depth. Glazing, mouldings, the type and finish of the stone, and details on the unphotographed faces remain unverified.',
    'Baedeker (1913, p. 408) conta sedici finestre a tutto sesto nel tamburo principale. Il fotocromo del 1890–1900 circa mostra le aperture visibili a coppie tra i contrafforti. Il modello estende la disposizione a coppie ai lati che non compaiono nella foto, con dimensioni delle aperture e profondità degli imbotti schematiche. Restano da verificare le vetrate, le modanature, il tipo e la finitura della pietra e i dettagli dei lati non fotografati.'),
}

export const saluteTodayDrumEvidence = {
  grade: 'C',
  sourceIds: [saluteDrumGuide, saluteDrumPhoto, 'santa-maria-della-salute-osm'],
  note: bi(
    'The model carries forward the sixteen round-headed windows counted in the 1913 guide, paired between buttresses as in the c. 1890–1900 photograph. The present openings, recess depths and finishes have not been surveyed here.',
    'Il modello riprende le sedici finestre a tutto sesto contate nella guida del 1913, a coppie tra i contrafforti come nella foto del 1890–1900 circa. Manca un rilievo attuale delle aperture, della profondità degli imbotti e delle finiture.'),
}

art('rialto-canaletto', 'The Grand Canal from the Palazzo Dolfin-Manin to the Rialto Bridge', 'Wallace Collection', 'P511',
  'https://commons.wikimedia.org/wiki/File:Canaletto_(1697-1768)_-_Venice,_the_Grand_Canal_from_the_Palazzo_Dolfin-Manin_to_the_Rialto_Bridge_-_P511_-_The_Wallace_Collection.jpg',
  bi('Canaletto, 1740s', 'Canaletto, anni 1740'), publicDomain,
  bi('Seen from the south, the single arch and the roofed southern shop row are visible. The perspective is pictorial.', 'Vista da sud, sono visibili l’arcata unica e la fila di botteghe coperta a sud. La prospettiva è pittorica.'))
art('campanile-canaletto', 'Piazza San Marco looking East towards the Basilica and the Campanile', 'Royal Collection', 'RCIN 405934',
  'https://commons.wikimedia.org/wiki/File:Canaletto_(Venice_1697-Venice_1768)_-_Piazza_San_Marco_looking_East_towards_the_Basilica_and_the_Campanile_-_RCIN_405934_-_Royal_Collection.jpg',
  bi('Canaletto, 1720s', 'Canaletto, anni 1720'), publicDomain,
  bi('Shows the earlier spired tower and belfry from the piazza. The proportions are pictorial.', 'Mostra dalla piazza il campanile precedente con cuspide e cella campanaria. Le proporzioni sono pittoriche.'))
const campanile1913Belfry = bi(
  'The 1912 Piazza photograph shows four open round-headed bays on the west face. The model uses schematic opening dimensions. The other faces are unverified.',
  'La fotografia della Piazza del 1912 mostra quattro campate aperte ad arco a tutto sesto sul lato occidentale. Le dimensioni delle aperture sono schematiche. Gli altri lati restano da verificare.',
)
export const campanile1913Dimensions = bi(
  'Donghi’s dimensioned section of 30 June 1913 gives a 1.35 m stepped base, a 53.80 m brick shaft and 100.06 m to the top of the angel. Above the steps these agree with the Procuratoria’s 12 m square shaft, 53.75 m high, and total height of 98.6 m. The model follows Donghi’s base, shaft and overall height. The belfry and spire levels are schematic.',
  'La sezione quotata di Donghi del 30 giugno 1913 indica una base a gradoni di 1,35 m, una canna in laterizio di 53,80 m e 100,06 m fino alla sommità dell’angelo. Al di sopra dei gradoni le misure corrispondono a quelle della Procuratoria: fusto a pianta quadrata di 12 m di lato, alto 53,75 m, e altezza complessiva di 98,6 m. Il modello segue la base, la canna e l’altezza complessiva di Donghi. Le quote della cella campanaria e della cuspide sono schematiche.',
)
export const campanile1913Photo = art('campanile-loc-2002716890',
  'The Piazza di San Marco, with the cathedral and rebuilt campanile', 'Library of Congress', 'LCCN 2002716890',
  'https://www.loc.gov/item/2002716890/', bi('1912', '1912'),
  bi('Catalogue citation', 'Citazione del catalogo'), campanile1913Belfry)
art(grandCanalMouthSource.id, grandCanalMouthSource.title, 'Royal Collection Trust', 'RCIN 400519',
  grandCanalMouthSource.url, bi('Canaletto, c. 1729–30', 'Canaletto, 1729–30 circa'),
  bi('Catalogue link. Image reuse subject to the Royal Collection Trust terms.', 'Collegamento al catalogo. Riproduzione dell’immagine soggetta alle condizioni del Royal Collection Trust.'),
  bi('The Dogana stands before the Salute. The painting shows both dome shells, the main drum and the canal-facing entrance. Canaletto widened the view to show more of both canal banks.',
    'La Dogana si trova davanti alla Salute. Si vedono entrambe le calotte, il tamburo principale e l’ingresso verso il canale. Canaletto amplia la veduta per mostrare una porzione maggiore delle due rive.'))
art('san-stae-photo', 'Chiesa di San Stae, facciata', 'Wikimedia Commons · Didier Descouens', 'Chiesa di San Stae Venezia Facciata.jpg',
  'https://commons.wikimedia.org/wiki/File:Chiesa_di_San_Stae_Venezia_Facciata.jpg',
  bi('15 May 2012', '15 maggio 2012'), bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
  bi('Photograph of the standing Rossi façade from the campo. It cannot identify the earlier church’s form.', 'Fotografia dal campo della facciata di Rossi esistente. Non identifica la forma della chiesa precedente.'))
art('guglie-sayer', 'A View of the Bridge on the Canal Reggio', 'Rijksmuseum', 'RP-P-1932-467',
  'https://www.rijksmuseum.nl/en/collection/RP-P-1932-467',
  bi('Arch before the pinnacles. Original view date uncertain.', 'Arcata prima delle guglie. Data della veduta originale incerta.'), bi('CC0 digital image', 'Immagine digitale CC0'),
  bi('The dated print shows the single arch without pinnacles. The publication date does not date the construction.', 'La stampa datata mostra l’arcata unica senza guglie. La data di pubblicazione non data la costruzione.'), bi('7 May 1750', '7 maggio 1750'))
art('arsenale-canaletto', 'The Arsenal, the Water Entrance', 'Web Gallery of Art / Wikimedia Commons', 'WGA03979',
  'https://commons.wikimedia.org/wiki/File:Giovanni_Antonio_Canal,_il_Canaletto_-_The_Arsenal_-_the_Water_Entrance_-_WGA03979.jpg',
  bi('Canaletto, 1730–1733', 'Canaletto, 1730–1733'), publicDomain,
  bi('The drawing shows the land portal, water-gate towers and bridge. Verify the tower crowns and portal dimensions separately.',
    'Il disegno mostra il portale di terra, le torri dell’ingresso d’acqua e il ponte. Verificare separatamente coronamenti e dimensioni del portale.'))
art('arsenale-carlevarijs', 'Altra veduta delle porte dell’Arsenale', 'Metropolitan Museum of Art', 'Plate 63, DP832218',
  'https://commons.wikimedia.org/wiki/File:Plate_63-_View_of_the_gate_of_the_shipyard_and_armory_complex_(Arsenale),_Venice,_1703,_from_the_series_%27The_buildings_and_views_of_Venice%27_(Le_fabriche_e_vedute_di_Venezia)_MET_DP832218.jpg',
  bi('Luca Carlevarijs, early eighteenth century', 'Luca Carlevarijs, primo Settecento'), bi('CC0 digital image', 'Immagine digitale CC0'),
  bi('Shows the gateway, its sculpture and the two water-gate towers from the campo.',
    'Mostra dal campo il portale con la decorazione scultorea e le due torri dell’ingresso d’acqua.'), bi('1703', '1703'))
art('redentore-berardi', 'Veduta del prospetto della chiesa del SS. Redentore', 'National Gallery of Art', 'NGA 104630',
  'https://commons.wikimedia.org/wiki/File:Fabio_Berardi_after_Canaletto,_Veduta_del_Prospetto_della_Chiesa_del_SS._Redentore,_1742,_NGA_104630.jpg',
  bi('Fabio Berardi after Canaletto, 1742', 'Fabio Berardi da Canaletto, 1742'), bi('CC0 digital image', 'Immagine digitale CC0'),
  bi('The print names its surroundings as imaginary. Use its principal pediments as a visual comparison and verify the waterfront against other sources.',
    'La stampa dichiara immaginario il contesto. Usare i frontoni principali come confronto visivo e verificare la riva su altre fonti.'), bi('1742', '1742'))
art('accademia-naya-panorama', 'Panorama di Venezia preso dalla Chiesa della Salute', 'Biblioteca Nacional do Brasil · Carlo Naya', 'Thereza Christina Maria collection · panorama detail',
  'https://commons.wikimedia.org/wiki/File:Carlo_Naya_Ponte_dell%E2%80%99Accademia.jpg',
  bi('After the 1854 opening and before 1882', 'Dopo l’apertura del 1854 e prima del 1882'), publicDomain,
  bi('The level crossing has deep, open lattice sides between the banks. The albumen image records the completed iron phase. Member sizes, tones and finishes cannot be read precisely from the distant view.',
    'L’attraversamento orizzontale ha alte fiancate a traliccio aperto tra le rive. L’albumina documenta la fase del ponte in ferro completato. Da lontano non si leggono con precisione dimensioni degli elementi, toni e finiture.'))
art('accademia-rijks-photo', 'Ponte dell’Accademia te Venetië', 'Rijksmuseum · Neue Photographische Gesellschaft', 'BI-B-SCHOLEN-1717-6',
  'https://hdl.handle.net/10934/RM0001.COLLECT.638113',
  bi('c. 1900', '1900 circa'), bi('Public domain, catalogue link', 'Pubblico dominio, collegamento al catalogo'),
  bi('The c. 1900 gelatin silver print shows the level span, parallel chords, open diagonals and a lower guard line. Exposed chords and parts of the lattice appear darker than nearby masonry. The 1913 atlas uses the print as a comparison for form and relative tone. Coating colour in 1913, cross-sections and joints remain uncertain.',
    'La stampa alla gelatina ai sali d’argento del 1900 circa mostra la campata orizzontale, i correnti paralleli, le diagonali a giorno e un corrimano più basso. I correnti esposti e parte del traliccio appaiono più scuri delle murature vicine. L’atlante usa la stampa come confronto per la forma e il tono relativo nell’edizione del 1913. Il colore della finitura nel 1913, le sezioni e i giunti restano incerti.'))
art('accademia-2015-photo', 'Accademia Bridge, south-east view', 'Wikimedia Commons · Didier Descouens', 'Accademia bridge in Venice (South East exposure).jpg',
  'https://commons.wikimedia.org/wiki/File:Accademia_bridge_in_Venice_(South_East_exposure).jpg',
  bi('9 May 2015', '9 maggio 2015'), bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
  bi('Shows the wood-clad arch before the 2017–2018 restoration. The bridge’s supporting material and dimensions require engineering records.',
    'Mostra l’arcata rivestita in legno prima del restauro 2017–2018. Il materiale portante e le dimensioni richiedono documentazione tecnica.'))

addReference('salute-diedo-section', 'Tempio di Santa Maria della Salute · tav. 214', 'Diedo · Getty Research Institute',
  'https://archive.org/details/gri_33125014244046/page/n300/mode/1up', {
    publication: bi('1858', '1858'),
    limits: bi('The section marks 71 Venetian feet from the main roof springing to the top of the lantern cap and 11 feet for the cap. The model applies these to the outer roof.', 'La sezione indica 71 piedi veneti dall’imposta del tetto principale alla sommità del cupolino della lanterna e 11 piedi per il solo cupolino. Il modello applica le misure al tetto esterno.'),
  })
addReference('redentore-cisa-plan', 'Chiesa del Redentore · rilievo R0000105', 'CISA Andrea Palladio',
  'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=6487', {
    publication: bi('July 1961 survey, published 1969', 'Rilievo del luglio 1961, pubblicato nel 1969'),
    limits: bi('Scaling the plan preview gives about 28.4–28.9 m across the nave and side chapels, between exterior masonry faces. The modeled body is 28.8 m wide.', 'Dalla riproduzione in scala si ricavano circa 28,4–28,9 m tra i paramenti esterni del corpo della navata con le cappelle laterali. Il modello ha una larghezza di 28,8 m.'),
  })

export const landmarkResearch = {
  'ponte-di-rialto': ['rialto-iuav-survey'],
  'ponte-dell-accademia': ['accademia-revellini', 'accademia-trovo'],
  'santa-maria-della-salute': ['salute-hopkins', 'salute-diedo-section'],
  'ponte-delle-guglie': ['guglie-iuav-analysis'],
  arsenale: ['arsenale-carlevarijs'],
  'il-redentore': ['redentore-iuav-survey', 'redentore-iuav-models', 'redentore-cisa-plan'],
}

const woodcut = 'Jacopo de’ Barbari · Cleveland Museum of Art 1949.565'
addReference('salute-trinita-woodcut-1500', 'View of Venice · trinita', woodcut, 'https://www.clevelandart.org/art/1949.565', {
  record: 'Proof x 828, y 1017', depiction: bi('1500', '1500'), acquisition: 'inspected',
  limits: bi('The woodcut labels the Santissima Trinità precinct on its Grand Canal front, which dates it to 1500. The eighteenth-century history dates the demolition of its church, monastery and scuola to 1631.',
    'La xilografia indica il complesso della Santissima Trinità sul fronte verso il Canal Grande e ne attesta la presenza nel 1500. La storia settecentesca data al 1631 la demolizione di chiesa, monastero e scuola.'),
})
addReference('san-stae-woodcut-1500', 'View of Venice · S. Stai', woodcut, 'https://www.clevelandart.org/art/1949.565', {
  record: 'Proof x 967, y 470', depiction: bi('1500', '1500'), acquisition: 'inspected',
  limits: bi('The woodcut labels S. Stai beside a crenellated tower without a roof, with the church behind it, which dates both to 1500. Their dimensions are not measured.',
    'La xilografia indica S. Stai accanto a una torre merlata senza tetto, con la chiesa alle spalle, e ne attesta la presenza nel 1500. Le misure non sono rilevate.'),
})

export const landmarkDepictions = {
  'ponte-di-rialto': { c1729: { appearance: 'rialto-canaletto' } },
  'ponte-dell-accademia': {
    c1863: { appearance: 'accademia-naya-panorama' },
    c1886: { appearance: 'accademia-naya-panorama' },
    1913: { appearance: 'accademia-rijks-photo' },
    today: { appearance: 'accademia-2015-photo' },
  },
  'campanile-di-san-marco': {
    c1729: { roof: 'campanile-canaletto', appearance: 'campanile-canaletto' },
    1913: { appearance: campanile1913Photo },
  },
  'santa-maria-della-salute': {
    1500: { date: 'salute-trinita-woodcut-1500' },
    c1729: { roof: grandCanalMouthSource.id, appearance: grandCanalMouthSource.id },
  },
  'san-stae': { 1500: { date: 'san-stae-woodcut-1500' }, today: { appearance: 'san-stae-photo' } },
  'ponte-delle-guglie': { c1729: { appearance: 'guglie-sayer' } },
  arsenale: { c1729: { appearance: 'arsenale-canaletto' } },
  'il-redentore': { c1729: { appearance: 'redentore-berardi' } },
}
