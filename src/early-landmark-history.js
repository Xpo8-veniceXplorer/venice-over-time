import { earlyEditionIds } from './early-editions.js'

const bi = (en, it) => Object.freeze({ en, it })
const reference = (en, it, url) => Object.freeze({ title: bi(en, it), url })
const rialto = reference('Giovanni Malgarotto · The Rialto bridge', 'Giovanni Malgarotto · Il ponte di Rialto', 'https://www.conoscerevenezia.it/?p=22584')
const dorigo = reference('Wladimiro Dorigo · Medieval buildings', 'Wladimiro Dorigo · Gli edifici medievali', 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/')
const dandolo = reference('Andrea Dandolo · Chronica, ed. Pastorello, p. 313', 'Andrea Dandolo · Chronica, a cura di Pastorello, p. 313', 'https://archive.org/details/rerumitalicarums121card/page/313/mode/1up')
const agazzi = reference('Michela Agazzi · The Medieval Rialto, p. 11 and notes 10–11', 'Michela Agazzi · The Medieval Rialto, p. 11 e note 10–11', 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-670-1/978-88-6969-670-1-ch-02_pS2mLAY.pdf')
const rialtoLetter = reference('Doge Pietro Gradenigo · Letter of 27 June 1310, no. 92', 'Doge Pietro Gradenigo · Lettera del 27 giugno 1310, n. 92', 'https://archive.org/details/icapitolaridelle01veni/page/313/mode/1up')
const rialtoSources = [dandolo, agazzi, rialto, dorigo]
const accademia = reference('Rosaria Revellini · Accademia bridge', 'Rosaria Revellini · Ponte dell’Accademia', 'https://air.iuav.it/handle/11578/275735')
const campanile = reference('Procuratoria di San Marco · The bell tower', 'Procuratoria di San Marco · Il campanile', 'https://www.basilicasanmarco.it/basilica/campanile-2/')
const levi = reference('Cesare Augusto Levi · The bell towers of Venice, pp. 56–58', 'Cesare Augusto Levi · I campanili di Venezia, pp. 56–58', 'https://archive.org/details/icampanilidivene00levi')
const selvoChronicle = reference('Ferdinando Ongania · Documents on San Marco, p. 6, no. 49', 'Ferdinando Ongania · Documenti su San Marco, p. 6, n. 49', 'https://archive.org/details/gri_33125014620641/page/n45/mode/1up')
const basilioCharter = reference('Giovanni Monticolo · The Basilio charter of January 1152, in Sanudo’s Lives of the Doges, pp. 238–242', 'Giovanni Monticolo · La carta Basilio del gennaio 1152, nelle Vite dei dogi di Sanudo, pp. 238–242', 'https://archive.org/details/p4arerumitalicarums22card/page/n251/mode/1up')
const cadorin = reference('Giuseppe Cadorin · Opinions of fifteen architects, p. 126', 'Giuseppe Cadorin · Pareri di XV architetti, p. 126', 'https://archive.org/details/pareridixvarchi00cadogoog/page/n132/mode/1up')
const salute = reference('Basilica della Salute · History of the basilica', 'Basilica della Salute · La storia della basilica', 'https://basilicasalutevenezia.it/la-basilica/')
const sanStae = reference('Canal Grande di Venezia · San Stae church', 'Canal Grande di Venezia · Chiesa di San Stae', 'https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-sinistro/71-chiesa-di-san-stae')
const guglie = reference('Giuseppe Tassini · Cannaregio bridge', 'Giuseppe Tassini · Ponte di Cannaregio', 'https://www.conoscerevenezia.it/?p=37190')
const arsenalRecords = reference('Archivio di Stato di Venezia · Commemoriali II, acts 1, 454, 462–463', 'Archivio di Stato di Venezia · Commemoriali II, atti 1, 454, 462–463', 'https://archive.org/details/i-libri-commemoriali-della-republica-di-venezia.-tomo-i')
const arsenalGate = reference('Giuseppe Tassini · The Arsenale land portal', 'Giuseppe Tassini · Porta monumentale dell’Arsenale', 'https://www.conoscerevenezia.it/?p=36418')
const isolotto = reference('Claudio Menichelli · The surviving fourteenth-century slip on the Isolotto', 'Claudio Menichelli · La tesa trecentesca superstite dell’Isolotto', 'https://dsdra.web.uniroma1.it/sites/default/files/Materiali%20e%20strutture%2014.pdf')
const redentore = reference('Palladio Museum · Church of the Redentore, record 9', 'Palladio Museum · Chiesa del Redentore, scheda 9', 'https://mediateca.palladiomuseum.org/palladio/opera.php?id=9')
const hocquet = reference('Jean-Claude Hocquet · The salt pans', 'Jean-Claude Hocquet · Le saline', 'https://www.treccani.it/enciclopedia/le-saline_(Storia-di-Venezia)/')
const sanStaeAxis = reference('Chorus Venezia · San Stae, façade', 'Chorus Venezia · San Stae, facciata', 'https://chorusvenezia.org/visita/facciata-4/')
const cornerStae = reference('Flaminio Corner · Historical notices of the churches of Venice (1758), p. 389', 'Flaminio Corner · Notizie storiche delle chiese e monasteri di Venezia (1758), p. 389', 'https://archive.org/details/notiziestoriched00corn')
const terrain = reference('Ammerman et al. 2017 · Beneath the Basilica of San Marco', 'Ammerman et al. 2017 · Sotto la basilica di San Marco', 'https://doi.org/10.15184/aqy.2017.164')

const before900 = ['421', 'c540', 'c700', 'c840']
const before1100 = [...before900, 'c1000', 'c1050']
const before1200 = [...before1100, 'c1100', 'c1120', 'c1160']
const medieval = ['c1200', 'c1346']

/** @param {'absent' | 'present'} state */
function phase(eraIds, state, label, note, ...sources) {
  return { eraIds, state, label, note, sources: Object.freeze(sources) }
}

const histories = {
  'ponte-di-rialto': [
    phase(before900, 'absent', bi('Before any recorded bridge', 'Prima di ogni ponte attestato'),
      bi('Even the earliest date proposed for a bridge here, 1173, is centuries later. The point marks the site of the future bridge in a changing tidal landscape. The width and form of the earlier channel are uncertain, and the sources cited here do not describe how people crossed it at this date.',
        'Anche la data più antica proposta per un ponte in questo punto, il 1173, è posteriore di secoli. Il punto indica il sito del futuro ponte in un paesaggio soggetto alle maree. Larghezza e forma del canale precedente restano incerte e le fonti qui citate non descrivono come lo si attraversasse a quest’epoca.'), ...rialtoSources),
    phase(['c1000', 'c1050', 'c1100', 'c1120', 'c1160'], 'absent', bi('No bridge yet, crossing by boat', 'Ancora nessun ponte, si attraversa in barca'),
      bi('No bridge is recorded here at this date, but people did cross. Andrea Dandolo’s 14th-century chronicle says that they paid boatmen until a timber bridge was built, which he places under 1264–1265. Agazzi also describes ferries and barges before a 13th-century bridge. Even the later tradition of an earlier bridge gives 1173 or about 1180. The scene draws no ferry because the sources consulted do not locate its landing places.',
        'A quest’epoca non è attestato alcun ponte, ma il canale si attraversava. La cronaca trecentesca di Andrea Dandolo dice che si pagavano i barcaioli finché non fu costruito un ponte di legno, che colloca negli anni 1264–1265. Anche Agazzi descrive traghetti e barche prima di un ponte del XIII secolo. Persino la tradizione più tarda di un ponte anteriore indica il 1173 o il 1180 circa. La scena non disegna il traghetto perché le fonti consultate non ne indicano gli approdi.'), ...rialtoSources),
    phase(['c1200'], 'absent', bi('Paid crossing by boat, no bridge by default', 'Passaggio in barca a pagamento, nessun ponte per impostazione'),
      bi('This entry follows the default reading, in which the bridge is absent but the crossing is not. Andrea Dandolo’s 14th-century chronicle says that people paid boatmen a quartarolo, a quarter of a denaro, until a timber bridge was built, which he places under 1264–1265. Agazzi dates the bridge to the 13th century, before 1264. The scene draws neither a bridge nor a ferry, as the sources consulted do not locate the landing places. An optional reading shows a schematic bridge on boats. That tradition is contested: Malgarotto’s account implies 1173, and Dorigo cites unnamed chronicles for about 1180.',
        'Questa voce segue la lettura predefinita, in cui manca il ponte ma non l’attraversamento. La cronaca trecentesca di Andrea Dandolo dice che si pagava ai barcaioli un quartarolo, un quarto di denaro, finché non fu costruito un ponte di legno, che colloca negli anni 1264–1265. Agazzi data il ponte al XIII secolo, prima del 1264. La scena non disegna né un ponte né un traghetto, perché le fonti consultate non indicano gli approdi. Una lettura facoltativa mostra un ponte schematico su barche. Questa tradizione è discussa: il racconto di Malgarotto implica il 1173, mentre Dorigo cita cronache non nominate per il 1180 circa.'), ...rialtoSources),
    phase(['c1346'], 'present', bi('Timber bridge on piles', 'Ponte di legno su pali'),
      bi('A timber bridge stood here well before 1346, though its first date is disputed. Andrea Dandolo’s 14th-century chronicle places its building under 1264–1265, and Agazzi dates it before 1264. The chronicle attributed to Tiepolo, quoted by Malgarotto, describes 1255 as a rebuild on piles of an earlier bridge on boats. Doge Pietro Gradenigo reported on 27 June 1310 that the conspirators raised the bridge. The scene estimates the decks and movable centre. The bridge’s width, height and condition around 1346 remain uncertain.',
        'Un ponte di legno esisteva qui ben prima del 1346, anche se la data del primo è discussa. La cronaca trecentesca di Andrea Dandolo ne colloca la costruzione negli anni 1264–1265 e Agazzi lo data a prima del 1264. La cronaca attribuita al Tiepolo, citata da Malgarotto, descrive il 1255 come un rifacimento su pali di un precedente ponte su barche. Il 27 giugno 1310 il doge Pietro Gradenigo riferì che i congiurati alzarono il ponte. La scena propone impalcati e parte mobile. Larghezza, altezza e stato del ponte intorno al 1346 restano incerti.'), ...rialtoSources, rialtoLetter),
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
    phase(['c1000'], 'present', bi('Tower begun, shaft disputed', 'Torre iniziata, canna discussa'),
      bi('The Procuratoria dates the foundations to 910–912 and the walls to 939–991, up to the level of the bell chamber. Dorigo also places the foundation block in the 10th century, but dates the lower shaft to shortly before about 1152. How much of the tower stood around 1000 is therefore disputed. No height is modelled.',
        'La Procuratoria data le fondazioni al 910–912 e i muri al 939–991, fino al livello della cella campanaria. Anche Dorigo colloca il masso di fondazione nel X secolo, ma data la parte inferiore della canna a poco prima del 1152 circa. Quanto della torre esistesse intorno al Mille è perciò discusso. L’altezza non è modellata.'), campanile, dorigo),
    phase(['c1050'], 'present', bi('Tower begun, shaft still disputed', 'Torre iniziata, canna ancora discussa'),
      bi('The Procuratoria has walls of 939–991 standing beside the first San Marco and no notable change to them for the next 150 years. Dorigo accepts a 10th-century foundation, but dates the lower shaft to shortly before about 1152. Levi cites no record of work on the tower around 1050. The height and covering around 1050 are unknown, so only the base 12 m square is drawn.',
        'Per la Procuratoria i muri del 939–991 sorgono accanto al primo San Marco e non subiscono variazioni di rilievo nei 150 anni successivi. Dorigo ammette una fondazione del X secolo, ma data la parte inferiore della canna a poco prima del 1152 circa. Levi non cita attestazioni di lavori alla torre intorno al 1050. Altezza e copertura intorno al 1050 sono ignote, perciò è disegnato solo il basamento di 12 m di lato.'), campanile, dorigo, levi),
    phase(['c1100'], 'present', bi('Unfinished tower beside the new church', 'Torre incompiuta accanto alla nuova chiesa'),
      bi('An anonymous chronicle printed by Ongania says Doge Domenico Selvo (1071–1084) kept work going on the campanile and saw it finished, but gives the year as 1070, before his reign. The Procuratoria records no notable change between the walls of 939–991 and the raising to 60 m in 1148–1156. Dorigo dates even the lower shaft to shortly before about 1152. What stood beside the Contarini church around 1100 is therefore uncertain. No height is modelled.',
        'Una cronaca anonima pubblicata da Ongania dice che il doge Domenico Selvo (1071–1084) fece lavorare di continuo al campanile e lo vide compiuto, ma indica l’anno 1070, prima del suo dogado. La Procuratoria non registra variazioni di rilievo tra i muri del 939–991 e il rialzo a 60 m del 1148–1156. Dorigo data anche la parte inferiore della canna a poco prima del 1152 circa. Che cosa sorgesse accanto alla chiesa contariniana intorno al 1100 resta perciò incerto. L’altezza non è modellata.'), campanile, dorigo, selvoChronicle),
    phase(['c1120'], 'present', bi('Unfinished tower after the fires', 'Torre incompiuta dopo gli incendi'),
      bi('The sources read here do not mention the tower in the fire of 1106, and the notice of towers that fell in the earthquake of 1117 names no Venetian tower. Later writers date a payment by the procurator Otto Basilio to complete the campanile to 1133 (Levi) or 1134 (Cadorin), but it is probably the undated one in a charter of January 1152, so it does not show the state of the tower around 1120. The Procuratoria dates its walls to 939–991 and the raising to 60 m to 1148–1156. Dorigo dates the lower shaft to shortly before about 1152. No height is modelled.',
        'Le fonti qui consultate non nominano la torre nell’incendio del 1106, e la notizia delle torri crollate nel terremoto del 1117 non nomina alcuna torre veneziana. Autori successivi datano al 1133 (Levi) o al 1134 (Cadorin) un versamento del procuratore Ottone Basilio per completare il campanile, ma è probabilmente quello senza data citato in una carta del gennaio 1152: non attesta quindi lo stato della torre intorno al 1120. La Procuratoria ne data i muri al 939–991 e il rialzo a 60 m al 1148–1156. Dorigo data la parte inferiore della canna a poco prima del 1152 circa. L’altezza non è modellata.'), campanile, dorigo, levi, cadorin, basilioCharter),
    phase(['c1160'], 'present', bi('The raised shaft, drawn without a bell chamber', 'La canna rialzata, disegnata senza cella campanaria'),
      bi('A charter of January 1152 (1151 in the Venetian calendar) acquits the brothers Pietro and Giovanni Basilio of a debt and says they finished the tower from the 22nd “ponte”, probably an internal ramp, up to the “capella”, its top. It counts 2,000 lire that the procurator Otto Basilio added from the church’s building fund, without dating the payment. Levi’s gift of 1133 is probably this payment. Dorigo places the completion around 1152. The Procuratoria dates the raising to 60 m to 1148–1156 and the bell chamber and gilded spire to 1156–1172, while Levi puts the bell chamber around 1178. The state of the bell chamber in 1160 is unknown, so the scene shows a bare brick shaft with a flat top.',
        'Una quietanza del gennaio 1152 (1151 secondo il calendario veneziano) libera i fratelli Pietro e Giovanni Basilio da un debito e dice che compirono la torre dal ventiduesimo «ponte», probabilmente una rampa interna, fino alla «capella», la sommità. Vi rientrano 2.000 lire aggiunte dal procuratore Ottone Basilio dai fondi dell’Opera della chiesa, senza data di versamento. Il dono del 1133 riferito da Levi è probabilmente questo versamento. Dorigo colloca il completamento intorno al 1152. La Procuratoria data il rialzo a 60 m al 1148–1156 e la cella campanaria con la cuspide dorata al 1156–1172, mentre Levi pone la cella intorno al 1178. Lo stato della cella nel 1160 è ignoto, perciò la scena mostra una canna in laterizio a vista con la sommità piana.'), campanile, dorigo, basilioCharter, levi, cadorin),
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
    phase(['421', 'c840', 'c1000', 'c1050'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as mudflat at every water level.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come velma a ogni livello d’acqua.'), sanStae, terrain),
    phase(['c540'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as marsh at low water and mudflat at working and high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come barena con acqua bassa e velma con acqua di riferimento e alta.'), sanStae, terrain),
    phase(['c700'], 'absent', bi('Marsh before the church', 'Barena prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as marsh at low and working water and mudflat at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come barena con acqua bassa e di riferimento e velma con acqua alta.'), sanStae, terrain),
    phase(['c1100'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127. The atlas terrain places the site on the Rivoalto tidal flats, as mudflat at low and working water and open water at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come velma con acqua bassa e di riferimento e acqua aperta con acqua alta.'), sanStae, terrain),
    phase(['c1120'], 'absent', bi('Tidal flat before the church', 'Velma prima della chiesa'),
      bi('No building is recorded here. The first certain mention of the church dates from 1127, and Corner notes that it is missing from the fire notices of 1106 though its neighbours burned. The atlas terrain places the site on the Rivoalto tidal flats, as marsh at low water, mudflat at working water and open water at high water.',
        'Qui non è documentato alcun edificio. La prima attestazione certa della chiesa risale al 1127, e Corner nota che manca dalle notizie degli incendi del 1106 benché le chiese vicine bruciassero. Il terreno dell’atlante colloca il sito sulle piane di marea di Rivoalto, come barena con acqua bassa, velma con acqua di riferimento e acqua aperta con acqua alta.'), sanStae, cornerStae, terrain),
    phase(['c1160'], 'present', bi('Church first recorded in 1127', 'Chiesa attestata dal 1127'),
      bi('San Stae is first recorded in 1127. Around 1160 a generic church volume marks the site, located by its 1808 parcel. That parcel outlines the church rebuilt from 1678. Chorus describes the old church as turned 90° from today’s, with its front on the Salizada San Stae and its apse reaching the Rio Mocenigo, so the volume runs from west-north-west to east-south-east. Carrying that axis back to c. 1160 is an inference. The plan, height and any tower of that date are unknown.',
        'San Stae è attestata per la prima volta nel 1127. Intorno al 1160 un volume di chiesa generica ne segna il sito, localizzato dalla particella del 1808. Quella particella delimita la chiesa ricostruita dal 1678. Chorus descrive la chiesa antica come ruotata di 90° rispetto a quella odierna, con la facciata sulla salizada San Stae e l’abside che arrivava al rio Mocenigo, perciò il volume va da ovest-nord-ovest a est-sud-est. Riportare quell’asse al 1160 circa è un’inferenza. Pianta, altezza ed eventuale campanile di quell’epoca sono ignoti.'), sanStae, sanStaeAxis),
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
