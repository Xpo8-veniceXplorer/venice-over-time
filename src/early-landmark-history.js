import { earlyEditionIds } from './early-editions.js'

const bi = (en, it) => Object.freeze({ en, it })
const reference = (en, it, url) => Object.freeze({ title: bi(en, it), url })
const rialto = reference('Giovanni Malgarotto · The Rialto bridge', 'Giovanni Malgarotto · Il ponte di Rialto', 'https://www.conoscerevenezia.it/?p=22584')
const dorigo = reference('Wladimiro Dorigo · Medieval buildings', 'Wladimiro Dorigo · Gli edifici medievali', 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/')
const accademia = reference('Rosaria Revellini · Accademia bridge', 'Rosaria Revellini · Ponte dell’Accademia', 'https://air.iuav.it/handle/11578/275735')
const campanile = reference('Procuratoria di San Marco · The bell tower', 'Procuratoria di San Marco · Il campanile', 'https://www.basilicasanmarco.it/basilica/campanile-2/')
const salute = reference('Basilica della Salute · History of the basilica', 'Basilica della Salute · La storia della basilica', 'https://basilicasalutevenezia.it/la-basilica/')
const sanStae = reference('Canal Grande di Venezia · San Stae church', 'Canal Grande di Venezia · Chiesa di San Stae', 'https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-sinistro/71-chiesa-di-san-stae')
const guglie = reference('Giuseppe Tassini · Cannaregio bridge', 'Giuseppe Tassini · Ponte di Cannaregio', 'https://www.conoscerevenezia.it/?p=37190')
const arsenalRecords = reference('Archivio di Stato di Venezia · Commemoriali II, acts 1, 454, 462–463', 'Archivio di Stato di Venezia · Commemoriali II, atti 1, 454, 462–463', 'https://archive.org/details/i-libri-commemoriali-della-republica-di-venezia.-tomo-i')
const arsenalGate = reference('Giuseppe Tassini · The Arsenale land portal', 'Giuseppe Tassini · Porta monumentale dell’Arsenale', 'https://www.conoscerevenezia.it/?p=36418')
const isolotto = reference('Claudio Menichelli · The surviving fourteenth-century slip on the Isolotto', 'Claudio Menichelli · La tesa trecentesca superstite dell’Isolotto', 'https://dsdra.web.uniroma1.it/sites/default/files/Materiali%20e%20strutture%2014.pdf')
const redentore = reference('Palladio Museum · Church of the Redentore, record 9', 'Palladio Museum · Chiesa del Redentore, scheda 9', 'https://mediateca.palladiomuseum.org/palladio/opera.php?id=9')
const hocquet = reference('Jean-Claude Hocquet · The salt pans', 'Jean-Claude Hocquet · Le saline', 'https://www.treccani.it/enciclopedia/le-saline_(Storia-di-Venezia)/')
const terrain = reference('Ammerman et al. 2017 · Northern Rivoalto islands in the atlas terrain', 'Ammerman et al. 2017 · Isole settentrionali di Rivoalto nel terreno dell’atlante', 'https://doi.org/10.15184/aqy.2017.164')

const before900 = ['421', 'c540', 'c700', 'c840']
const before1100 = [...before900, 'c1000', 'c1050']
const before1200 = [...before1100, 'c1100', 'c1120', 'c1160']
// The atlas terrain classifies the San Stae point in the Northern Rivoalto islands.
const earlyMarsh = ['421', 'c540']
const earlyDryGround = ['c700', 'c840']
const medieval = ['c1200', 'c1346']

/** @param {'absent' | 'present'} state */
function phase(eraIds, state, label, note, ...sources) {
  return { eraIds, state, label, note, sources: Object.freeze(sources) }
}

const histories = {
  'ponte-di-rialto': [
    phase(before1200, 'absent', bi('Before the first documented crossing', 'Prima del primo attraversamento documentato'),
      bi('The accounts place the first bridge in the late twelfth century. The early anchor locates the future crossing in a changing tidal landscape. The chronology leaves the width and form of the earlier channel uncertain.',
        'Le fonti collocano il primo ponte alla fine del XII secolo. Il punto individua il sito del futuro attraversamento in un paesaggio soggetto alle maree. Larghezza e forma del canale precedente restano incerte.'), rialto, dorigo),
    phase(['c1200'], 'present', bi('Early crossing on boats', 'Primo passaggio su barche'),
      bi('Malgarotto dates the first crossing to 1173, while Dorigo places it around 1180. The use of piles and the deck’s dimensions remain uncertain. The scene shows a schematic low deck.',
        'Malgarotto data il primo passaggio al 1173, mentre Dorigo lo colloca intorno al 1180. Restano incerti l’uso di pali e le dimensioni dell’impalcato. La scena mostra un impalcato basso e schematico.'), rialto, dorigo),
    phase(['c1346'], 'present', bi('Timber bridge on piles', 'Ponte di legno su pali'),
      bi('Malgarotto cites the 1255 rebuild on piles and records damage in 1310. The scene estimates the deck and movable centre. The bridge’s width, height and condition around 1346 remain uncertain.',
        'Malgarotto cita la ricostruzione su pali del 1255 e ricorda i danni del 1310. La scena propone impalcati e parte mobile. Larghezza, altezza e stato del ponte intorno al 1346 restano incerti.'), rialto, dorigo),
  ],
  'ponte-dell-accademia': [
    phase(earlyEditionIds, 'absent', bi('Before the Accademia bridge', 'Prima del ponte dell’Accademia'),
      bi('Revellini dates the first bridge here, Neville’s iron Ponte della Carità, to 1854. The historical location marks the later crossing. Earlier bank lines and any local landing structures are uncertain.',
        'Revellini data al 1854 il primo ponte in questo punto, il ponte in ferro della Carità di Neville. Il punto indica il sito dell’attraversamento successivo. Restano incerte le rive precedenti e le eventuali strutture di approdo.'), accademia),
  ],
  'campanile-di-san-marco': [
    phase(before900, 'absent', bi('Before the documented watchtower', 'Prima della torre di guardia documentata'),
      bi('The Procuratoria dates the order for a watchtower to 888 and the start of work above the foundations to 939–942. The earlier editions predate that tower. The c. 840 ducal complex has its own evidence and disputed layout.',
        'La Procuratoria data all’888 l’ordine di costruire una torre di guardia e al 939–942 l’avvio dei lavori in elevazione. Le edizioni precedono quella torre. Per il complesso ducale dell’840 circa valgono altre testimonianze e la sua pianta è discussa.'), campanile),
    phase(['c1000'], 'present', bi('Shaft without a bell chamber', 'Canna senza cella campanaria'),
      bi('The Procuratoria dates the order for a watchtower to 888, work above the foundations to 939–942 and further work on the shaft to 979–991. Around 1000 the shaft stands without a bell chamber, which dates from 1156–1172. No source gives its height before it was raised in 1148–1156; it stood below 60 m. No height is modelled.',
        'La Procuratoria data all’888 l’ordine di costruire una torre di guardia, al 939–942 l’avvio dei lavori in elevazione e al 979–991 altri lavori alla canna. Intorno al Mille la canna è priva della cella campanaria, che risale al 1156–1172. Nessuna fonte ne indica l’altezza prima del rialzo del 1148–1156; era inferiore a 60 m. L’altezza non è modellata.'), campanile),
    phase(['c1050'], 'present', bi('The same shaft without a bell chamber', 'La stessa canna senza cella campanaria'),
      bi('Around 1050 the campanile is still the shaft of 939–991 beside the first San Marco: no source mentions the tower between 991 and 1148, when the Procuratoria records it raised to 60 m, and the bell chamber dates from 1156–1172. Its height and covering are unknown, so only the base 12 m square is drawn.',
        'Intorno al 1050 il campanile è ancora la canna del 939–991 accanto al primo San Marco: nessuna fonte nomina la torre tra il 991 e il 1148, quando la Procuratoria ne registra il rialzo a 60 m, e la cella campanaria risale al 1156–1172. Altezza e copertura sono ignote, perciò è disegnato solo il basamento di 12 m di lato.'), campanile),
    phase(['c1100'], 'present', bi('The same shaft beside the new church', 'La stessa canna accanto alla nuova chiesa'),
      bi('Around 1100 the campanile is still the shaft of 939–991 beside the Contarini church: the Procuratoria records it raised to 60 m only in 1148–1156, and the bell chamber dates from 1156–1172. No source gives its height before 1148; it stood below 60 m. No height is modelled.',
        'Intorno al 1100 il campanile è ancora la canna del 939–991 accanto alla chiesa contariniana: la Procuratoria ne registra il rialzo a 60 m solo nel 1148–1156, e la cella campanaria risale al 1156–1172. Nessuna fonte ne indica l’altezza prima del 1148; era inferiore a 60 m. L’altezza non è modellata.'), campanile),
    phase(['c1120'], 'present', bi('The same shaft after the fires', 'La stessa canna dopo gli incendi'),
      bi('Around 1120 the campanile is still the shaft of 939–991 beside the Contarini church. The fire of 1106 is not recorded at the tower, and the notice of towers that fell in the earthquake of 1117 names no Venetian tower. The Procuratoria records it raised to 60 m only in 1148–1156, and the bell chamber dates from 1156–1172. No source gives its height before 1148; it stood below 60 m. No height is modelled.',
        'Intorno al 1120 il campanile è ancora la canna del 939–991 accanto alla chiesa contariniana. L’incendio del 1106 non è registrato per la torre, e la notizia delle torri crollate nel terremoto del 1117 non nomina alcuna torre veneziana. La Procuratoria ne registra il rialzo a 60 m solo nel 1148–1156, e la cella campanaria risale al 1156–1172. Nessuna fonte ne indica l’altezza prima del 1148; era inferiore a 60 m. L’altezza non è modellata.'), campanile),
    phase(['c1160'], 'present', bi('The finished shaft, without its bell chamber', 'La canna compiuta, senza cella campanaria'),
      bi('The Procuratoria dates the raising of the shaft to 60 m to 1148–1156 under Doge Domenico Morosini, and a charter of January 1151 quits the brothers Basilio for finishing it up to its capella. Around 1160 it stands as a bare brick shaft with a flat top. The bell chamber and the gilded spire followed in 1156–1172.',
        'La Procuratoria data il rialzo della canna a 60 m al 1148–1156 sotto il doge Domenico Morosini, e una quietanza del gennaio 1151 libera i fratelli Basilio per averla compiuta fino alla capella. Intorno al 1160 sorge come canna in laterizio a vista con la sommità piana. La cella campanaria e la cuspide dorata seguirono nel 1156–1172.'), campanile),
    phase(medieval, 'present', bi('Medieval campanile with a spire', 'Campanile medievale con cuspide'),
      bi('The Procuratoria dates the raising of the shaft to 1148–1156 and the belfry and spire to 1156–1172. These dates support the spired tower in both medieval editions. Its total medieval height and the precise profile of the spire remain uncertain.',
        'La Procuratoria data il rialzo della canna al 1148–1156 e la cella campanaria e la cuspide al 1156–1172. Queste date attestano il campanile con cuspide in entrambe le edizioni medievali. Restano incerti l’altezza complessiva e il profilo preciso della cuspide medievale.'), campanile),
  ],
  'santa-maria-della-salute': [
    phase(before1200, 'absent', bi('Before the votive church', 'Prima della chiesa votiva'),
      bi('The basilica records the 1630 plague vow and the laying of the first stone in 1631. The early scenes predate the church. The reconstructed lagoon margin gives an approximate setting for its future site.',
        'La basilica ricorda il voto del 1630 durante la peste e la posa della prima pietra nel 1631. Le scene precedono la chiesa. Il margine lagunare ricostruito indica il contesto approssimativo del suo futuro sito.'), salute),
    phase(medieval, 'absent', bi('Waterfront before the Salute', 'Fronte d’acqua prima della Salute'),
      bi('The votive church belongs to the seventeenth century. The medieval scene treats the nearby Punta della Trinità as waterfront context. The outlines of individual medieval buildings at the church site are unresolved.',
        'La chiesa votiva risale al XVII secolo. La scena medievale mostra il contesto della riva presso Punta della Trinità. Restano ignote le sagome dei singoli edifici medievali sul sito della chiesa.'), salute, dorigo),
  ],
  'san-stae': [
    phase(earlyMarsh, 'absent', bi('Marsh before the church', 'Barena prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site in the Northern Rivoalto islands, as marsh at the working water level, dry ground at low water and mudflat at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito nelle isole settentrionali di Rivoalto: barena al livello di riferimento, terreno asciutto con acqua bassa e velma con acqua alta.'), sanStae, terrain),
    phase(earlyDryGround, 'absent', bi('Low ground before the church', 'Terreno basso prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site in the Northern Rivoalto islands, as low dry ground at the low and working water levels. At high water it becomes mudflat in c. 700 and marsh in c. 840.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito nelle isole settentrionali di Rivoalto, come terreno basso e asciutto ai livelli d’acqua basso e di riferimento. Con acqua alta diventa velma nel 700 circa e barena nell’840 circa.'), sanStae, terrain),
    phase(['c1000'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as mudflat at every water level.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come velma a ogni livello d’acqua.'), sanStae),
    phase(['c1050'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as mudflat at every water level, as around 1000.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come velma a ogni livello dell’acqua, come intorno al Mille.'), sanStae, terrain),
    phase(['c1100'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as mudflat at low and working water and open water at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come velma con acqua bassa e di riferimento e acqua aperta con acqua alta.'), sanStae),
    phase(['c1120'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127, and Corner notes that it is missing from the fire notices of 1106 though its neighbours burned. The atlas terrain places the site on the Rivoalto tidal flats, as marsh at low water, mudflat at working water and open water at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127, e Corner nota che manca dalle notizie degli incendi del 1106 benché le chiese vicine bruciassero. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come barena con acqua bassa, velma con acqua di riferimento e acqua aperta con acqua alta.'), sanStae),
    phase(['c1160'], 'present', bi('The church of 1127', 'La chiesa del 1127'),
      bi('San Stae is first recorded in 1127. Around 1160 a generic church volume marks it on the axis of its 1808 parcel. Its plan, height and tower are unknown.',
        'San Stae è attestata per la prima volta nel 1127. Intorno al 1160 un volume di chiesa generica la segna sull’asse della sua particella del 1808. Pianta, altezza e campanile sono ignoti.'), sanStae),
    phase(['c1200'], 'present', bi('Earlier church of San Stae', 'Chiesa precedente di San Stae'),
      bi('San Stae is attested in 1127 as a church dependent on San Pietro. A marker locates the church site. Its plan, elevations and tower position in c. 1200 are not drawn, because no source of that date describes them.',
        'Nel 1127 San Stae è attestata come chiesa dipendente da San Pietro. Un indicatore localizza il sito della chiesa. Pianta, alzati e posizione del campanile intorno al 1200 non sono disegnati, perché nessuna fonte di quel periodo li descrive.'), sanStae),
    phase(['c1346'], 'present', bi('Medieval collegiate church', 'Collegiata medievale'),
      bi('San Stae is recorded as a collegiate church in 1331. A marker locates the church site, and its medieval form is not drawn. The present canal façade follows Rossi’s design of 1709.',
        'San Stae è ricordata come collegiata nel 1331. Un indicatore localizza il sito della chiesa, la cui forma medievale non è disegnata. La facciata odierna sul canale segue il progetto di Rossi del 1709.'), sanStae),
  ],
  'ponte-delle-guglie': [
    phase(before1200, 'absent', bi('Before the recorded timber crossing', 'Prima del ponte ligneo attestato'),
      bi('Tassini cites a chronicler for the timber bridge in 1285. This edition predates that recorded crossing. The earlier bank lines and landing positions are uncertain.',
        'Tassini cita un cronista per il ponte di legno del 1285. L’edizione precede quell’attraversamento attestato. Restano incerte le rive precedenti e la posizione degli approdi.'), guglie),
    phase(['c1200'], 'absent', bi('Before the recorded timber crossing', 'Prima del ponte ligneo attestato'),
      bi('Tassini dates the timber bridge to 1285 and quotes a chronicler who mentions an earlier tattara. Its date, form and landings remain uncertain. The present crossing orients the reader. The edition leaves the channel open.',
        'Tassini data il ponte ligneo al 1285 e cita un cronista che ricorda una tattara precedente. Data, forma e approdi restano incerti. Il ponte attuale offre un riferimento geografico. L’edizione mostra il canale libero.'),
      reference('Giuseppe Tassini · Cannaregio crossing, Curiosità veneziane, p. 139', 'Giuseppe Tassini · Attraversamento di Cannaregio, Curiosità veneziane, p. 139', 'https://archive.org/details/bub_gb_pXcnz0In69IC/page/139/mode/1up')),
    phase(['c1346'], 'present', bi('Timber predecessor of the Guglie', 'Ponte ligneo precedente alle Guglie'),
      bi('The timber crossing is dated to 1285 in the published account. The medieval scene uses a schematic narrow deck. Its span, clearances and approach details remain uncertain.',
        'La fonte pubblicata data l’attraversamento ligneo al 1285. La scena medievale mostra un impalcato stretto e schematico. Restano incerte la luce, l’altezza libera e la forma degli accessi.'), guglie),
  ],
  arsenale: [
    phase(['c1100'], 'absent', bi('No state shipyard yet', 'Nessun cantiere di Stato'),
      bi('The founding of the Arsenale in 1104 rests only on tradition, recorded on a plaque of 1825. Dorigo places the early state shipyard in the twelfth century, after this edition. The local shore and any earlier uses remain uncertain.',
        'La fondazione dell’Arsenale nel 1104 si basa solo sulla tradizione, registrata su una lapide del 1825. Dorigo colloca il primo cantiere di Stato nel XII secolo, dopo questa edizione. Restano incerti la riva e gli eventuali usi precedenti.'), dorigo, arsenalRecords),
    phase(['c1120'], 'absent', bi('Salt pans, no state shipyard yet', 'Saline, nessun cantiere di Stato'),
      bi('The founding of the Arsenale in 1104 rests only on tradition, and nothing read supports a yard by 1120. Dorigo places the early state shipyard in the twelfth century, undated within it. Hocquet records a salt pan built in 1106 between the rio dell’Arsenal and the rio di Castello, so the scene draws salt pans here. Their outline and the local shore remain uncertain.',
        'La fondazione dell’Arsenale nel 1104 si basa solo sulla tradizione, e nulla di quanto letto attesta un cantiere entro il 1120. Dorigo colloca il primo cantiere di Stato nel XII secolo, senza una data più precisa. Hocquet registra una salina costruita nel 1106 tra il rio dell’Arsenal e il rio di Castello, perciò la scena vi disegna delle saline. Restano incerti il loro perimetro e la riva.'), dorigo, hocquet),
    phase(['c1160'], 'absent', bi('Salt pans, no state shipyard yet', 'Saline, nessun cantiere di Stato'),
      bi('The founding of the Arsenale in 1104 rests only on tradition, and nothing read supports a yard by 1160: Dorigo discusses the state yard with the market’s take-off of the last decades of the century, and the first record of the arsena is of 1220. Hocquet’s salt pan of 1106 still lies between the rio dell’Arsenal and the rio di Castello.',
        'La fondazione dell’Arsenale nel 1104 si basa solo sulla tradizione, e nulla di quanto letto attesta un cantiere entro il 1160: Dorigo tratta il cantiere di Stato insieme al decollo del mercato negli ultimi decenni del secolo, e la prima attestazione dell’arsena è del 1220. La salina del 1106 di Hocquet sorge ancora tra il rio dell’Arsenal e il rio di Castello.'), dorigo, hocquet),
    phase(before1100, 'absent', bi('Before the documented state shipyard', 'Prima del cantiere di Stato documentato'),
      bi('Dorigo places the early state shipyard in the twelfth century. The earlier editions predate that yard and the later monumental gateways. The local shore and any earlier uses remain uncertain.',
        'Dorigo colloca il primo cantiere di Stato nel XII secolo. Le edizioni precedono quel cantiere e gli ingressi monumentali successivi. Restano incerti la riva e gli eventuali usi precedenti.'), dorigo, arsenalRecords),
    phase(['c1200'], 'present', bi('Walled state yard with a towered water gate', 'Cantiere di Stato murato con porta d’acqua turrita'),
      bi('Dorigo dates the first state yard to the twelfth century: a walled enclosure of 480 × 600 Roman feet with corner towers, a towered water entrance and a basin between two rows of slips. An act of 1220 names the adjacent arsena. The scene sets the yard on the Darsena Vecchia. Heights, roofs and wall lines are inferred. The Porta Magna dates to about 1460.',
        'Dorigo data al XII secolo il primo cantiere di Stato: un recinto murato di 480 × 600 piedi romani con torri angolari, un ingresso d’acqua turrito e un bacino tra due file di scali. Un atto del 1220 cita l’arsena confinante. La scena colloca il cantiere sulla Darsena Vecchia. Altezze, coperture e tracciati delle mura sono ipotetici. La Porta Magna risale al 1460 circa.'), dorigo, arsenalRecords, arsenalGate),
    phase(['c1346'], 'present', bi('Old and new yards before the Porta Magna', 'Arsenale Vecchio e Nuovo prima della Porta Magna'),
      bi('Acts of 1325–1326 document the acquisition for the Arsenale Nuovo. The scene adds its basin, the canal from the old yard, the west wall recorded in 1329, a north wall along the San Daniele embankment and a row of eighteen covered slips, of which one survives. Heights and roofs are inferred. The monumental land portal dates to about 1460.',
        'Gli atti del 1325–1326 documentano le acquisizioni per l’Arsenale Nuovo. La scena aggiunge la darsena, il canale dal cantiere vecchio, il muro ovest attestato nel 1329, un muro nord lungo l’argine di San Daniele e una fila di diciotto scali coperti, di cui uno si conserva. Altezze e coperture sono ipotetiche. Il portale monumentale di terra risale al 1460 circa.'), arsenalRecords, dorigo, isolotto, arsenalGate),
  ],
  'il-redentore': [
    phase(before1200, 'absent', bi('Before the Palladian church', 'Prima della chiesa palladiana'),
      bi('The Palladio Museum dates the design to 1576 and the first stone to May 1577. The earlier scene shows the estimated lagoon and island margin at the future church site.',
        'Il Palladio Museum data il progetto al 1576 e la prima pietra al maggio 1577. La scena precedente mostra la laguna e il margine ipotetico dell’isola presso il futuro sito della chiesa.'), redentore),
    phase(medieval, 'absent', bi('Giudecca waterfront before the Redentore', 'Riva della Giudecca prima del Redentore'),
      bi('The Palladian church was begun in 1577. The medieval scene shows schematic settlement along the Giudecca ridge. The exact medieval shoreline and fabric at the future church are uncertain.',
        'La chiesa palladiana fu iniziata nel 1577. La scena medievale mostra in forma schematica l’abitato sul dosso della Giudecca. Restano incerti la linea di riva e il tessuto edilizio medievale sul futuro sito della chiesa.'), redentore, dorigo),
  ],
}

export const earlyLandmarkHistory = Object.freeze(Object.entries(histories).flatMap(([siteId, phases]) =>
  phases.flatMap(({ eraIds, state, label, note, sources }) =>
    eraIds.map(eraId => Object.freeze({ eraId, siteId, state, label, note, sources })),
  ),
))

export function earlyLandmarksForEra(eraId) {
  return Object.freeze(earlyLandmarkHistory.filter(record => record.eraId === eraId))
}
