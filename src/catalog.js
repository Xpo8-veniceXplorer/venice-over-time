import santaCroce from '../research/data/early-santa-croce.json' with { type: 'json' }
import surveys from '../research/data/surveys.json' with { type: 'json' }
import places from '../research/data/places.json' with { type: 'json' }
import c1600 from '../research/data/period-city/c1600.json' with { type: 'json' }
import { copy } from './copy.js'
import { earlyEditionIds, earlyEditions, earlyPlaces } from './early-editions.js'

export { earlyEditionIds, places }
export const allPlaces = [...places, ...earlyPlaces]

/** @typedef {'site' | 'edge' | 'locator' | 'future-site' | 'structure'} PlaceType */
/** @typedef {(typeof places)[number] & {type?: PlaceType, positionGrade?: 'C' | 'D', recordId?: string, camera?: {zoom: number, pitch: number, bearing: number}}} Place */

/** @param {PlaceType} type */
function anchor(en, it, type, observation = undefined) {
  return { name: { en, it }, type, observation }
}

const malibranSource = {
  source: 'Pignatelli · Tree rings in Venice (2014), p. 103',
  sourceIt: 'Pignatelli · Dendrocronologia a Venezia (2014), p. 103',
  url: 'https://hal.science/hal-02143854',
}
const futurePiazza = anchor('Future site of Piazza San Marco', 'Sito della futura Piazza San Marco', 'future-site', {
  text: {
    en: 'The marker locates the future square as an orientation point. The shoreline here around 540 is unknown.',
    it: 'Il punto indica la posizione della futura piazza come riferimento. La linea di riva in questo punto intorno al 540 è ignota.',
  },
})
const dandoloBridge = {
  title: { en: 'Dandolo · Chronica, ed. Pastorello, p. 313', it: 'Dandolo · Chronica, a cura di Pastorello, p. 313' },
  url: 'https://archive.org/details/rerumitalicarums121card/page/313/mode/1up',
}
const malgarottoBridge = {
  title: { en: 'Giovanni Malgarotto · Conoscere Venezia', it: 'Giovanni Malgarotto · Conoscere Venezia' },
  url: 'https://www.conoscerevenezia.it/?p=22584',
}
const medievalCrossing = {
  source: dandoloBridge.title.en,
  sourceIt: dandoloBridge.title.it,
  url: dandoloBridge.url,
  citations: [{
    title: { en: 'Agazzi (2023) · The Medieval Rialto, p. 11 and note 10', it: 'Agazzi (2023) · The Medieval Rialto, p. 11 e nota 10' },
    url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-670-1/978-88-6969-670-1-ch-02_pS2mLAY.pdf',
  }, malgarottoBridge],
}
const earlyCityAnchors = {
  421: {
    'ponte-di-rialto': anchor('Rialto tidal area', 'Zona di marea di Rialto', 'locator'),
    'piazza-san-marco': {
      ...futurePiazza,
      observation: { text: {
        en: 'The marker locates the future square as an orientation point. The shoreline here in 421 is unknown.',
        it: 'Il punto indica la posizione della futura piazza come riferimento. La linea di riva in questo punto nel 421 è ignota.',
      } },
    },
  },
  c540: {
    'ponte-di-rialto': anchor('Rialto tidal flats', 'Piane di marea di Rialto', 'locator', {
      text: {
        en: 'In 537–538 Cassiodorus describes people living among the tides and holding back the water with woven branches. His letter does not locate their homes at Rivoalto. The channels and mudflats shown here are estimates.',
        it: 'Nel 537–538 Cassiodoro descrive comunità che vivono fra le maree e trattengono le acque con rami intrecciati. La lettera non localizza le loro abitazioni a Rivoalto. Il tracciato dei canali e i contorni delle velme sono ipotetici.',
      },
      sourceIt: 'Cassiodoro · Variae XII.24',
    }),
    'piazza-san-marco': futurePiazza,
  },
  c700: {
    'ponte-di-rialto': anchor('Rivoalto banks', 'Rive di Rivoalto', 'locator', {
      ...malibranSource,
      text: {
        en: 'The trees used to shore up the bank beneath today’s Teatro Malibran were cut in the mid to late seventh century. The shoreline at the future Rialto market remains uncertain. Any houses shown here are conjectural.',
        it: 'Gli alberi usati per consolidare la riva sotto l’attuale Teatro Malibran furono abbattuti fra la metà e la fine del VII secolo. Il tracciato della riva presso il futuro mercato di Rialto resta incerto. Le case rappresentate qui sono ipotetiche.',
      },
    }),
    'teatro-malibran': {
      ...anchor('Timber remains at Rialto', 'Resti lignei a Rialto', 'site', {
        ...malibranSource,
        text: {
          en: 'The last growth rings on timbers beneath the theatre show that the trees were felled in autumn or winter. Pignatelli places that season in 661/662, with a dating uncertainty of ± 21 years for the regional tree-ring sequence. How much of the bank survived around 700 is unknown.',
          it: 'Gli ultimi anelli di accrescimento sui legni scavati sotto il teatro indicano che gli alberi furono abbattuti in autunno o in inverno. Pignatelli colloca il taglio nel 661/662, con un’incertezza di ± 21 anni nella datazione della sequenza dendrocronologica regionale. Non sappiamo quanta parte della riva si conservasse intorno al 700.',
        },
      }),
      recordId: 'malibran-reclamation',
    },
  },
  c840: {
    'ponte-di-rialto': anchor('Rivoalto banks', 'Rive di Rivoalto', 'locator', {
      text: {
        en: 'The pact of 840 names the inhabitants of Rivoalto, “habitatoribus Rivoalti”. The name covers a group of inhabited islands. The pin at the modern Rialto bridge is a point of reference. The pact gives no bank line or crossing here.',
        it: 'Il patto dell’840 nomina gli abitanti di Rivoalto, «habitatoribus Rivoalti». Il nome indica un gruppo di isole abitate. Il punto presso l’attuale ponte di Rialto serve da riferimento. Il patto non indica qui né il tracciato delle rive né un attraversamento.',
      },
      sourceIt: 'Patto di Lotario · 840',
    }),
    'palazzo-ducale': {
      ...anchor('Ducal enclosure', 'Recinto ducale', 'structure', {
        text: {
          en: 'The doges had their seat at Rivoalto by 840. Lorenzoni suggests that Agnello adapted an earlier fort, while MUVE dates the Old Castle to the 10th–11th centuries and considers the ninth-century palace lost. The walls and three towers show one possible layout.',
          it: 'Nell’840 la sede dei dogi era già a Rivoalto. Lorenzoni ipotizza che Agnello abbia adattato una fortificazione precedente, mentre il MUVE data il Castello Vecchio ai secoli X e XI e considera perduto il palazzo del IX secolo. Le mura e le tre torri illustrano una delle possibili ricostruzioni.',
        },
        source: 'Lorenzoni · The ducal palace',
        sourceIt: 'Lorenzoni · Il palatium',
        url: 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/',
        citations: [{
          title: { en: 'MUVE · Doge’s Palace guide', it: 'MUVE · Guida al Palazzo Ducale' },
          url: 'https://palazzoducale.visitmuve.it/wp-content/uploads/sites/2/2025/07/Guida-Ducale-ENG.pdf',
        }],
      }),
      recordId: 'ducal-castrum',
    },
    'basilica-di-san-marco': anchor('First church of San Marco', 'Prima chiesa di San Marco', 'structure', {
      text: {
        en: 'Giustiniano Particiaco’s will, tentatively dated to 829, orders a basilica for Saint Mark in the territory of San Zaccaria. Its exact site and plan remain uncertain. Compare the four proposed plans under Evidence and readings.',
        it: 'Il testamento di Giustiniano Particiaco, datato con riserva all’829, dispone la costruzione di una basilica per san Marco nel territorio di San Zaccaria. Il sito preciso e la pianta restano incerti. In «Fonti e letture» puoi confrontare le quattro piante proposte.',
      },
      source: 'SAAME · Will of Giustiniano Particiaco',
      sourceIt: 'SAAME · Testamento di Giustiniano Particiaco',
      url: 'https://saame.it/fonte/documenti-veneziani-venezia-4/',
    }),
  },
  c1000: {
    'ponte-di-rialto': {
      ...anchor('Rialto forum', 'Foro di Rialto', 'locator', {
        text: {
          en: 'John the Deacon names the Rialto forum by 942–959. From a deed of 1112, Dorigo places it between San Bartolomeo and Santi Apostoli, on the left bank near the later bridge. In 976 a slaughter market lay on the far bank. No bridge crossed the Grand Canal: later accounts date one to 1173 at the earliest, and Dandolo’s chronicle places a timber bridge under 1264–1265. The forum’s extent and form remain unknown.',
          it: 'Giovanni Diacono nomina il foro di Rialto entro il 942–959. Sulla base di un atto del 1112, Dorigo lo colloca tra San Bartolomeo e Santi Apostoli, sulla riva sinistra presso il futuro ponte. Nel 976 un mercato della carne si trovava sulla riva opposta. Nessun ponte attraversava il Canal Grande: i racconti più tardi ne datano uno non prima del 1173, e la cronaca di Dandolo colloca un ponte di legno negli anni 1264–1265. Estensione e forma del foro restano ignote.',
        },
        source: 'Wladimiro Dorigo · Medieval buildings',
        url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
        citations: [dandoloBridge, malgarottoBridge],
      }),
      // The pin stands on the forum's open ground (rialto-forum in research/data/early-rivoalto.json), which Dorigo places,
      // not at the later bridge in the Grand Canal, and opens the forum's record.
      coordinate: [12.33718, 45.43902],
      coordinateSource: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      recordId: 'rialto-forum',
    },
    'palazzo-ducale': anchor('Ducal castle', 'Castello ducale', 'structure', {
      text: {
        en: 'The ducal castle on the basin burned in the revolt of 976. Pietro I Orseolo had it repaired at his own cost, with San Marco. Its walls and towers faced the brolo, the later Piazzetta. Its plan and height remain uncertain.',
        it: 'Il castello ducale sul bacino bruciò nella rivolta del 976. Pietro I Orseolo lo fece restaurare a proprie spese, insieme a San Marco. Mura e torri guardavano verso il brolo, la futura Piazzetta. Pianta e altezza restano incerte.',
      },
    }),
    'basilica-di-san-marco': anchor('First church of San Marco', 'Prima chiesa di San Marco', 'structure', {
      text: {
        en: 'The first church of San Marco burned in 976 with the palace, San Teodoro, Santa Maria Zobenigo and about 300 houses. Pietro I Orseolo had it repaired at his own cost. Its plan, height and roof around 1000 remain uncertain.',
        it: 'La prima chiesa di San Marco bruciò nel 976 con il palazzo, San Teodoro, Santa Maria Zobenigo e circa 300 case. Pietro I Orseolo la fece restaurare a proprie spese. Pianta, altezza e copertura intorno al Mille restano incerte.',
      },
    }),
  },
  c1050: {
    'ponte-di-rialto': {
      ...anchor('Rialto bank of 1051', 'Riva di Rialto del 1051', 'locator', {
        text: {
          en: 'In July 1051 the Gradenigo brothers divided stalls with upper floors on the Rialto canal beside the church of San Giovanni, with their moorings and drains, the stalls of the Aurio heirs behind them, butchers’ stalls on empty ground running down to the canal, a common calle and a garden. The scene draws ten two-storey stalls on the bank and labels for the rest; no row of public stalls stands yet, since the Aurio gift is of 1097. No bridge crosses the Grand Canal, and the forum of 942–959 lies on the far bank.',
          it: 'Nel luglio 1051 i fratelli Gradenigo si divisero botteghe sormontate da un piano sul canale di Rialto accanto alla chiesa di San Giovanni, con i loro approdi e scoli, le botteghe degli eredi Aurio dietro di esse, beccherie su terreno vacuo fino al canale, una calle comune e un orto. La scena disegna dieci botteghe a due piani sulla riva ed etichette per il resto; nessuna fila di botteghe pubbliche sorge ancora, perché il dono degli Aurio è del 1097. Nessun ponte attraversa il Canal Grande, e il foro del 942–959 sta sulla riva opposta.',
        },
        source: 'Baracchi · The Gradenigo division of July 1051, Archivio Veneto 6 (1873), doc. II, pp. 317–319',
        sourceIt: 'Baracchi · La divisione Gradenigo del luglio 1051, Archivio Veneto 6 (1873), doc. II, pp. 317–319',
        url: 'https://archive.org/details/ArchivioVeneto6',
      }),
      // The pin stands in the market block (rialto-market-block in research/data/early-c1100-sites.json, carried to c. 1050 in
      // early-c1050-sites.json) and opens its record.
      coordinate: [12.334988, 45.438595],
      coordinateSource: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      recordId: 'rialto-market-block',
    },
    'palazzo-ducale': anchor('Ducal castle', 'Castello ducale', 'structure', {
      text: {
        en: 'The castle of the doges on the basin, which Pietro I Orseolo repaired after the fire of 976 and where Otto III lodged in 1001, still stands around 1050: no record of 1009–1051 read changes it. Its walls and towers face the brolo, the later Piazzetta. Its plan is drawn on the ground; its height remains unknown.',
        it: 'Il castello dei dogi sul bacino, che Pietro I Orseolo restaurò dopo l’incendio del 976 e dove Ottone III alloggiò nel 1001, sorge ancora intorno al 1050: nessuna fonte del 1009–1051 letta lo modifica. Mura e torri guardano verso il brolo, la futura Piazzetta. La pianta è disegnata sul terreno; l’altezza resta ignota.',
      },
      source: 'Lorenzoni · Medieval monuments',
      sourceIt: 'Lorenzoni · Monumenti medievali',
      url: 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/',
    }),
    'basilica-di-san-marco': anchor('First church of San Marco', 'Prima chiesa di San Marco', 'structure', {
      text: {
        en: 'The first church of San Marco, repaired by Pietro I Orseolo after the fire of 976, still stands beside the castle: the Procuratoria’s chronology records nothing at San Marco between 978 and 1063, when Domenico Contarini began the new church. Its plan is drawn on the ground in Dorigo’s reading, with the atrium; its height and roof remain unknown.',
        it: 'La prima chiesa di San Marco, restaurata da Pietro I Orseolo dopo l’incendio del 976, sorge ancora accanto al castello: la cronologia della Procuratoria non registra nulla a San Marco tra il 978 e il 1063, quando Domenico Contarini iniziò la nuova chiesa. La pianta è disegnata sul terreno nella lettura di Dorigo, con l’atrio; altezza e copertura restano ignote.',
      },
      source: 'Procuratoria di San Marco · Essential chronology',
      sourceIt: 'Procuratoria di San Marco · Cronologia essenziale',
      url: 'https://www.basilicasanmarco.it/en/essential-chronology/',
    }),
  },
  c1100: {
    'ponte-di-rialto': {
      ...anchor('Rialto market', 'Mercato di Rialto', 'locator', {
        text: {
          en: 'By 1100 a market of shops stood on the Rialto bank, on Gradenigo and Aurio land, round San Giovanni Elemosinario. The Gradenigo division of 1051 lists its shops, and in May 1097 the Aurio brothers gave an existing row of shops to the doge and people. Dorigo gives the first market block as about 89 × 71 m. No bridge crossed the Grand Canal: later accounts date one to 1173 at the earliest, and Dandolo’s chronicle places a timber bridge under 1264–1265. The number and layout of the stalls remain unknown.',
          it: 'Entro il 1100 sulla riva di Rialto sorgeva un mercato di botteghe, su terre Gradenigo e Aurio, attorno a San Giovanni Elemosinario. La divisione Gradenigo del 1051 ne elenca le botteghe, e nel maggio 1097 i fratelli Aurio donarono al doge e al popolo una fila di botteghe già esistente. Dorigo indica per il primo isolato del mercato circa 89 × 71 m. Nessun ponte attraversava il Canal Grande: i racconti più tardi ne datano uno non prima del 1173, e la cronaca di Dandolo colloca un ponte di legno negli anni 1264–1265. Numero e disposizione delle bancarelle restano ignoti.',
        },
        source: 'Wladimiro Dorigo · Medieval buildings',
        url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
        citations: [{
          title: { en: 'Romanin I, pp. 396–397 · Gift of May 1097', it: 'Romanin I, pp. 396–397 · Donazione del maggio 1097' },
          url: 'https://archive.org/details/storiadocumentat01roma/page/396/mode/1up',
        }, dandoloBridge, malgarottoBridge],
      }),
      // The pin stands in the market block (rialto-market-block in research/data/early-c1100-sites.json) and opens its record.
      coordinate: [12.334988, 45.438595],
      coordinateSource: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      recordId: 'rialto-market-block',
    },
    'palazzo-ducale': anchor('Ducal castle', 'Castello ducale', 'structure', {
      text: {
        en: 'The old castle of the doges still stands on the basin beside the new San Marco. MUVE calls it the 10th-century Old Castle, and Dorigo reads the inner wall of the Piazzetta portico as its west wall. Its plan and height remain uncertain.',
        it: 'Il vecchio castello dei dogi sorge ancora sul bacino accanto al nuovo San Marco. Il MUVE lo chiama Castello Vecchio del X secolo, e Dorigo legge il muro interno del portico della Piazzetta come il suo muro occidentale. Pianta e altezza restano incerte.',
      },
    }),
    'basilica-di-san-marco': anchor('Contarini basilica of San Marco', 'Basilica contariniana di San Marco', 'structure', {
      text: {
        en: 'Doge Domenico Contarini began the new church by tradition in 1063, and it was consecrated in 1094. It survives as the core of today’s basilica. Around 1100 its brick was bare and its domes low. The west porch may already have stood. The marble facing, raised domes and horses came later.',
        it: 'Il doge Domenico Contarini iniziò la nuova chiesa secondo la tradizione nel 1063, ed essa fu consacrata nel 1094. Sopravvive come nucleo della basilica attuale. Intorno al 1100 i mattoni erano a vista e le cupole basse. Il portico occidentale poteva già esistere. Il rivestimento marmoreo, le cupole rialzate e i cavalli vennero più tardi.',
      },
    }),
  },
  c1120: {
    'ponte-di-rialto': {
      ...anchor('Rialto market', 'Mercato di Rialto', 'locator', {
        text: {
          en: 'Around 1120 the market of timber stalls stands round San Giovanni Elemosinario and San Giacomo, with the Gradenigo stalls of 1051 and their timber upper floor on the Grand Canal at its north end. Across the canal, by the old forum, a deed of 1112 records the mint. No bridge crossed the Grand Canal: later accounts date one to 1173 at the earliest, and Dandolo’s chronicle places a timber bridge under 1264–1265. The number and layout of the other stalls remain unknown.',
          it: 'Intorno al 1120 il mercato di bancarelle lignee sorge attorno a San Giovanni Elemosinario e a San Giacomo, con le botteghe dei Gradenigo del 1051 e il loro piano superiore ligneo sul Canal Grande all’estremità settentrionale. Oltre il canale, presso l’antico foro, un atto del 1112 registra la moneta. Nessun ponte attraversava il Canal Grande: i racconti più tardi ne datano uno non prima del 1173, e la cronaca di Dandolo colloca un ponte di legno negli anni 1264–1265. Numero e disposizione delle altre bancarelle restano ignoti.',
        },
        source: 'Wladimiro Dorigo · Medieval buildings',
        url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
        citations: [dandoloBridge, malgarottoBridge],
      }),
      // The pin stands in the market block (rialto-market-block in research/data/early-c1100-sites.json) and opens its record.
      coordinate: [12.334988, 45.438595],
      coordinateSource: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      recordId: 'rialto-market-block',
    },
    'palazzo-ducale': anchor('Ducal castle', 'Castello ducale', 'structure', {
      text: {
        en: 'The old castle of the doges stands beside San Marco as around 1100. The fire of 5 April 1106 burned part of the palace, and the Emperor Henry V lodged in it in 1116, so it was in use again. Its plan and height remain uncertain, and no record dates a rebuilding.',
        it: 'Il vecchio castello dei dogi sorge accanto a San Marco come intorno al 1100. L’incendio del 5 aprile 1106 bruciò una parte del palazzo, e l’imperatore Enrico V vi alloggiò nel 1116, perciò era di nuovo in uso. Pianta e altezza restano incerte, e nessuna fonte ne data una ricostruzione.',
      },
    }),
    'basilica-di-san-marco': anchor('Contarini basilica of San Marco', 'Basilica contariniana di San Marco', 'structure', {
      text: {
        en: 'The Contarini church, dedicated on 8 October 1094, was partly burned on 5 April 1106 and in use again within a few years. A doge was buried in its atrium in 1102, so the default reading draws its bare brick west narthex; the reading without it can be chosen below. Its domes were still low; the marble skin, the raised domes and the horses came later.',
        it: 'La chiesa contariniana, dedicata l’8 ottobre 1094, bruciò in parte il 5 aprile 1106 e fu di nuovo in uso entro pochi anni. Un doge fu sepolto nel suo atrio nel 1102, perciò la lettura predefinita disegna il nartece occidentale in laterizio a vista; la lettura senza nartece si può scegliere qui sotto. Le cupole erano ancora basse; il rivestimento marmoreo, le cupole rialzate e i cavalli vennero più tardi.',
      },
    }),
  },
  c1160: {
    'ponte-di-rialto': {
      ...anchor('Rialto market', 'Mercato di Rialto', 'locator', {
        text: {
          en: 'Around 1160 the market of timber stalls stands round San Giovanni Elemosinario and San Giacomo, with the Gradenigo stalls of 1051 and their timber upper floor on the Grand Canal at its north end. By February 1156 the stalls had multiplied: San Matteo was founded then on a tiny free plot among them, and the market had spread towards the rivus Magadessus, so the scene draws San Matteo outside the block and says in words what it cannot count. Across the canal, by the old forum, a deed of 1112 records the mint. No bridge crossed the Grand Canal: later accounts date one to 1173 at the earliest, and Dandolo’s chronicle places a timber bridge under 1264–1265.',
          it: 'Intorno al 1160 il mercato di bancarelle lignee sorge attorno a San Giovanni Elemosinario e a San Giacomo, con le botteghe dei Gradenigo del 1051 e il loro piano superiore ligneo sul Canal Grande all’estremità settentrionale. Entro il febbraio 1156 le bancarelle si erano moltiplicate: San Matteo fu fondata allora su una minuscola area libera fra di esse, e il mercato si era esteso verso il rivus Magadessus, perciò la scena disegna San Matteo fuori dall’isolato e dice a parole ciò che non può contare. Oltre il canale, presso l’antico foro, un atto del 1112 registra la moneta. Nessun ponte attraversava il Canal Grande: i racconti più tardi ne datano uno non prima del 1173, e la cronaca di Dandolo colloca un ponte di legno negli anni 1264–1265.',
        },
        source: 'Wladimiro Dorigo · Medieval buildings',
        sourceIt: 'Wladimiro Dorigo · Edifici medievali',
        url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
        citations: [dandoloBridge, malgarottoBridge],
      }),
      // The pin stands in the market block (rialto-market-block in research/data/early-c1100-sites.json) and opens its record.
      coordinate: [12.334988, 45.438595],
      coordinateSource: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      recordId: 'rialto-market-block',
    },
    'palazzo-ducale': anchor('Ducal castle', 'Castello ducale', 'structure', {
      text: {
        en: 'The old castle of the doges stands beside San Marco with its dock on the basin, as around 1120: part of it burned on 5 April 1106, and Henry V lodged in it in 1116. No record dates a rebuilding before Sebastiano Ziani’s palace of 1172–1178. Its plan and height remain uncertain, so it is drawn as plans on the ground.',
        it: 'Il vecchio castello dei dogi sorge accanto a San Marco con la sua darsena sul bacino, come intorno al 1120: una parte bruciò il 5 aprile 1106, ed Enrico V vi alloggiò nel 1116. Nessuna fonte ne data una ricostruzione prima del palazzo di Sebastiano Ziani del 1172–1178. Pianta e altezza restano incerte, perciò è disegnato come piante a terra.',
      },
      source: 'MUVE · Palazzo Ducale, building and history',
      sourceIt: 'MUVE · Palazzo Ducale, edificio e storia',
      url: 'https://palazzoducale.visitmuve.it/en/building-and-history/',
    }),
    'basilica-di-san-marco': anchor('Contarini basilica of San Marco', 'Basilica contariniana di San Marco', 'structure', {
      text: {
        en: 'The Contarini church, dedicated on 8 October 1094 and repaired after the fire of April 1106, keeps its low brick domes and bare walls. A doge was buried in its atrium in 1102, so the default reading draws its bare brick west narthex; the reading without it can be chosen below. A 16th-century annal says marble slabs were finished in 1159, but the Procuratoria and Dorigo date the marble skin after 1204, so the walls stay bare brick.',
        it: 'La chiesa contariniana, dedicata l’8 ottobre 1094 e riparata dopo l’incendio dell’aprile 1106, conserva le basse cupole in laterizio e i muri a vista. Un doge fu sepolto nel suo atrio nel 1102, perciò la lettura predefinita disegna il nartece occidentale in laterizio a vista; la lettura senza nartece si può scegliere qui sotto. Un annale del XVI secolo dice compiute nel 1159 le lastre di marmo, ma la Procuratoria e Dorigo datano il rivestimento marmoreo dopo il 1204, perciò i muri restano in laterizio.',
      },
      source: 'Ongania · Annali del Magno and Cronaca Agostini, docs 817–818, p. 210',
      sourceIt: 'Ongania · Annali del Magno e Cronaca Agostini, docc. 817–818, p. 210',
      url: 'https://archive.org/details/gri_33125014620641/page/n249/mode/1up',
    }),
    'campanile-di-san-marco': {
      ...anchor('Campanile of San Marco', 'Campanile di San Marco', 'structure', {
        text: {
          en: 'The campanile’s shaft stands at its full height, about 60 m of bare brick with a flat top. The Procuratoria dates its raising to 1148–1156, under Doge Domenico Morosini. A charter of January 1152 (1151 in the Venetian calendar) acquits the brothers Pietro and Giovanni Basilio of a debt and says they finished the tower “a viginti duobus pontibus in altum … usque ad capellam”, from the 22nd ramp up to its top. It does not say when the work ended. The Procuratoria dates the bell chamber and gilded spire to 1156–1172, while Levi puts the bell chamber around 1178. Its state in 1160 is unknown, so neither is drawn.',
          it: 'La canna del campanile ha raggiunto la sua piena altezza, circa 60 m di laterizio a vista con la sommità piana. La Procuratoria ne data il rialzo al 1148–1156, sotto il doge Domenico Morosini. Una quietanza del gennaio 1152 (1151 secondo il calendario veneziano) libera i fratelli Pietro e Giovanni Basilio da un debito e dice che compirono la torre “a viginti duobus pontibus in altum … usque ad capellam”, dalla ventiduesima rampa fino alla sommità. Non indica quando i lavori terminarono. La Procuratoria data la cella campanaria e la cuspide dorata al 1156–1172, mentre Levi pone la cella intorno al 1178. Il suo stato nel 1160 è ignoto, perciò nessuna delle due è disegnata.',
        },
        source: 'Monticolo · The Basilio charter of January 1152, in Sanudo’s Lives of the Doges, pp. 238–242',
        sourceIt: 'Monticolo · La carta Basilio del gennaio 1152, nelle Vite dei dogi di Sanudo, pp. 238–242',
        url: 'https://archive.org/details/p4arerumitalicarums22card/page/n251/mode/1up',
      }),
      recordId: 'ducal-campanile',
    },
  },
  c1200: {
    'ponte-di-rialto': anchor('Rialto ferry crossing', 'Traghetto di Rialto', 'locator', {
      ...medievalCrossing,
      text: {
        en: 'People paid boatmen to cross here. Dandolo’s 14th-century chronicle says the fare was a quartarolo, a quarter of a denaro, until a timber bridge was built, which it places under 1264–1265. By default the map draws neither bridge nor ferry, as the landing places are unknown. Later accounts put a bridge here in the 12th century. An optional reading shows it on boats.',
        it: 'Qui si pagavano i barcaioli per attraversare. Secondo la cronaca trecentesca di Dandolo la tariffa era un quartarolo, un quarto di denaro, finché non fu costruito un ponte di legno, che la cronaca colloca negli anni 1264–1265. Per impostazione la mappa non disegna né ponte né traghetto, perché i punti di approdo sono ignoti. Racconti più tardi pongono qui un ponte già nel XII secolo. Una lettura facoltativa lo mostra su barche.',
      },
    }),
  },
  c1346: {
    'basilica-dei-frari': anchor('Santa Maria Gloriosa dei Frari', 'Santa Maria Gloriosa dei Frari', 'structure', {
      text: {
        en: 'The friars date the start of the Gothic church to about 1330, beginning at the apses. Another account puts it around 1340. The friars say work stopped for lack of funds and resumed around 1407. They give no date for the start of the pause. The stonecutters illustrate a possible working day here.',
        it: 'Secondo i frati il cantiere della chiesa gotica iniziò intorno al 1330, a partire dalle absidi. Un altro racconto lo fa risalire al 1340 circa. I frati riferiscono che i lavori si fermarono per mancanza di fondi e ripresero intorno al 1407. Non precisano quando iniziò la pausa. I tagliapietra illustrano una possibile giornata di lavoro.',
      },
      source: 'Franciscan friars · The Frari',
      sourceIt: 'Frati Minori Conventuali · I Frari',
      url: 'https://www.basilicadeifrari.it/frati-minori-conventuali/',
      citations: [{
        title: { en: 'Corvinus · The Frari (2017)', it: 'Corvinus · I Frari (2017)' },
        url: 'https://corvinus.nl/2017/09/16/venice-santa-maria-gloriosa-dei-frari/',
      }],
    }),
    'palazzo-ducale': anchor('Palazzo Ducale', 'Palazzo Ducale', 'structure', {
      text: {
        en: 'Rebuilding began around 1340 on the wing facing the Bacino di San Marco. Capitals from this work survive in the palace museum. The wing facing the Piazzetta would follow in 1424. The stone delivery and its exact position are imagined.',
        it: 'La ricostruzione iniziò intorno al 1340 dall’ala affacciata sul Bacino di San Marco. Il museo del palazzo conserva capitelli di questa fase. I lavori sull’ala verso la Piazzetta sarebbero iniziati nel 1424. La consegna della pietra e il punto preciso sono immaginati.',
      },
      source: 'MUVE · Palazzo Ducale, building and history',
      sourceIt: 'MUVE · Palazzo Ducale, edificio e storia',
      url: 'https://palazzoducale.visitmuve.it/en/building-and-history/',
      citations: [{
        title: { en: 'MUVE · Museo dell’Opera, Room I', it: 'MUVE · Museo dell’Opera, Sala I' },
        url: 'https://palazzoducale.visitmuve.it/wp-content/uploads/sites/2/2025/07/Guida-Ducale-ENG.pdf',
      }],
    }),
    'ponte-delle-guglie': anchor('Timber bridge at the Guglie crossing', 'Ponte ligneo al sito delle Guglie', 'structure', {
      text: {
        en: 'Tassini dates a timber crossing of the Cannaregio Canal to 1285. The model estimates its span, deck height and approaches.',
        it: 'Tassini data al 1285 un ponte di legno sul canale di Cannaregio. Nel modello la luce, la quota dell’impalcato e gli accessi sono ipotetici.',
      },
      source: 'Giuseppe Tassini · Ponte di Cannaregio',
      url: 'https://www.conoscerevenezia.it/?p=37190',
    }),
    'ponte-di-rialto': anchor('Rialto bridge on piles', 'Ponte di Rialto su pali', 'structure', {
      ...medievalCrossing,
      citations: [...medievalCrossing.citations, {
        title: { en: 'Doge Pietro Gradenigo · Letter of 27 June 1310, no. 92', it: 'Doge Pietro Gradenigo · Lettera del 27 giugno 1310, n. 92' },
        url: 'https://archive.org/details/icapitolaridelle01veni/page/313/mode/1up',
      }],
      text: {
        en: 'By 1346 a timber bridge on piles crossed here. The date of the first bridge is disputed: Dandolo places its building under 1264–1265, Agazzi before 1264. A chronicle attributed to Tiepolo says a bridge on boats was rebuilt on piles in 1255. A letter of 27 June 1310 says that the conspirators raised the bridge. Its width, height and condition around 1346 are uncertain.',
        it: 'Nel 1346 qui c’era ormai un ponte di legno su pali. La data del primo ponte è discussa: Dandolo ne colloca la costruzione negli anni 1264–1265, Agazzi prima del 1264. Una cronaca attribuita al Tiepolo dice che nel 1255 un ponte su barche fu rifatto su pali. Secondo una lettera del 27 giugno 1310 i congiurati alzarono il ponte. Larghezza, altezza e stato intorno al 1346 sono incerti.',
      },
    }),
  },
}

// Search names for the pins of 421–1160, beside each pin's own name in both languages. Each names the pin's own site, so
// the bridge of Rialto is left out before one stood, and so is Metamauco, whose old town is unlocated. The name of a
// later building is given as the name of its site.
/** @type {Record<string, string[]>} */
const earlySearchNames = {
  'ponte-di-rialto': ['Rialto', 'Rivoalto', 'Rivoaltum'],
  'piazza-san-marco': ['Future site of St Mark’s Square', 'Future site of Saint Mark’s Square'],
  'palazzo-ducale': ['Palazzo Ducale', 'Doge’s Palace', 'Palazzo Dogale'],
  'basilica-di-san-marco': ['Basilica di San Marco', 'St Mark’s Basilica', 'Saint Mark’s Basilica'],
  'campanile-di-san-marco': ['St Mark’s Campanile', 'Saint Mark’s Campanile'],
  'teatro-malibran': ['Site of the later Teatro Malibran', 'Site of the later Malibran Theatre', 'Sito del futuro Teatro Malibran'],
  'early-malamocco': ['Malamoco'],
}

const medievalCityPlaces = ['arsenale', 'piazza-san-marco', 'palazzo-ducale', 'basilica-di-san-marco',
  'campanile-di-san-marco', 'santi-apostoli', 'san-pietro-di-castello', 'san-stae', 'san-giovanni-decollato']
const gothicCityPlaces = ['basilica-dei-frari', 'santi-giovanni-e-paolo']

/** @type {[number, number]} */
const torcelloArchaeology = [12.41924, 45.49854]
const tidalBank = {
  en: 'Tidal bank at San Francesco del Deserto',
  it: 'Riva di marea a San Francesco del Deserto',
}
const franciscanChapel = {
  en: 'Franciscan chapel at San Francesco del Deserto',
  it: 'Cappella francescana a San Francesco del Deserto',
}

function santaCrocePlaces(locale) {
  const { id, recordId, label, coordinate, note, camera } = santaCroce.palacePlace
  const fondaco = places.find(place => place.id === id)
  const palace = {
    ...fondaco, recordId, coordinate, camera, name: label[locale], type: 'structure',
    coordinateSource: '',
    aliases: [fondaco.name, ...fondaco.aliases],
    observations: [{ ...fondaco.observations[0], year: 1346, title: label, text: note }],
  }
  const churches = santaCroce.features.map(({ geometry, properties }) => {
    const existing = places.find(({ id }) => id === properties.placeId)
    const source = santaCroce.sources[properties.sourceIds[0]]
    return {
      id: properties.placeId,
      name: properties.label[locale],
      aliases: existing ? [existing.name, ...existing.aliases] : [],
      district: 'Santa Croce',
      coordinate: geometry.coordinates,
      coordinateSource: existing?.coordinateSource ?? source.url,
      recordId: properties.id,
      type: 'locator',
      observations: [{ year: 1346, title: properties.label, text: properties.note, source: source.title, url: source.url }],
    }
  })
  return [palace, ...churches]
}

function buildPlaceLists(locale) {
  return Object.fromEntries(earlyEditions('en').map((era) => {
    const anchors = earlyCityAnchors[era.id]
    const medieval = era.year >= 1200
    const districtPlaces = era.id === 'c1346' ? santaCrocePlaces(locale) : []
    const city = places.flatMap((place) => {
      if (districtPlaces.some(({ id }) => id === place.id)) return []
      if (era.id === 'c1200' && place.id === 'santi-apostoli') return [{ ...place, positionGrade: 'C' }]
      const entry = anchors[place.id]
      if (!entry) return medieval && (medievalCityPlaces.includes(place.id) ||
        (era.id === 'c1346' && gothicCityPlaces.includes(place.id))) ? [place] : []

      const { name, type, observation, ...placement } = entry
      return [{
        ...place, ...placement, name: name[locale], type,
        aliases: medieval ? (place.name === name[locale] ? place.aliases : [])
          : [name.en, name.it, ...(earlySearchNames[place.id] ?? [])].filter(alias => alias !== name[locale]),
        district: medieval ? place.district : 'Rivoalto',
        observations: [{
          year: era.year, title: name, text: { en: era.depiction, it: era.depictionIt },
          source: type === 'future-site' ? 'OpenStreetMap · Piazza San Marco' : era.credit,
          url: type === 'future-site' ? place.coordinateSource : era.url, ...observation,
        }],
      }]
    })
    const lagoon = earlyPlaces.flatMap((place) => {
      // The medieval atlas uses its own cathedral record at this coordinate.
      if (medieval && place.id === 'early-olivolo') return []
      // An observation with an `until` year describes no later edition.
      const observation = place.observations.findLast(({ year, until }) => year <= era.year && !(until < era.year))
      if (!observation) return []

      const entry = { ...place, district: locale === 'it' ? place.districtIt : place.district, observations: [observation] }
      if (place.id === 'early-cittanova' && era.year <= 540) {
        return [{ ...entry, name: locale === 'it' ? 'Sito di Cittanova' : 'Cittanova site' }]
      }
      if (place.id === 'early-torcello' && era.year <= 540) {
        return [{
          ...entry, coordinate: torcelloArchaeology,
          coordinateSource: 'https://www.openstreetmap.org/way/132937433',
          type: era.year === 421 ? 'locator' : 'site',
        }]
      }
      // The oath of June 1107 names the new settlement. The old town remains unlocated.
      if (place.id === 'early-malamocco') {
        const name = era.year < 1107 ? place.observations[0].title : { en: 'New Malamocco', it: 'Malamocco nuova' }
        const aliases = medieval ? place.aliases
          : [...place.aliases, name.en, name.it, ...earlySearchNames[place.id]].filter(alias => alias !== name[locale])
        return [{ ...entry, name: name[locale], aliases }]
      }
      if (place.id === 'early-murano' && era.year <= 840) return [{ ...entry, type: 'locator' }]
      if (place.id === 'early-san-francesco-del-deserto') {
        if (era.year <= 540) return [{ ...entry, name: tidalBank[locale] }]
        if (era.id === 'c1346') return [{ ...entry, name: franciscanChapel[locale] }]
        return [{ ...entry, type: 'locator' }]
      }
      if (era.year > 540 && ['early-altinum', 'early-lio-piccolo'].includes(place.id)) {
        return [{ ...entry, type: 'locator' }]
      }
      return [entry]
    })
    return [era.id, [...lagoon, ...city, ...districtPlaces]]
  }))
}

const earlyPlaceLists = { en: buildPlaceLists('en'), it: buildPlaceLists('it') }

/** @param {string | {id: string}} era @returns {Place[]} */
export function placesForEra(era, locale = 'en') {
  const id = typeof era === 'string' ? era : era.id
  return earlyEditionIds.includes(id) ? earlyPlaceLists[locale][id] : places
}

/** @param {string | {id: string}} era @returns {Place | undefined} */
export function placeForEra(era, placeId, locale = 'en', compareFrom = '') {
  const id = typeof era === 'string' ? era : era.id
  const active = placesForEra(id, locale).find((place) => place.id === placeId)
  if (active || id !== 'today' || !earlyEditionIds.includes(compareFrom)) return active
  return placesForEra(compareFrom, locale).find((place) => place.id === placeId)
}

/** @typedef {{id:string, year:number, mode:string, label:string, title:string,
 * credit:string, url:string, rights:string, thumbnail?:string,
 * accuracy?:string, accuracyIt?:string, depiction?:string, depictionIt?:string,
 * publication?:string, publicationIt?:string, rightsIt?:string,
 * registration?:{checkpoints:number, p90Meters:number}}} Edition */
// Tile and tracing feature ranges use each edition's slot (src/evidence-editions.js), not its index in this list.
/** @returns {Edition[]} */
export function legacyEditions(locale) {
  const t = copy[locale]
  return [
    {
      id: '1500',
      year: 1500,
      mode: 'print',
      label: '1500',
      title: t.woodcut,
      credit: t.printCredit,
      url: 'https://www.clevelandart.org/art/1949.565',
      rights: 'CC0',
      thumbnail: '/prints/venice-1500-thumb.webp',
    },
    // c. 1600 is built back from c. 1729 and has no plan of its own, so it shows only the 3D city. Scolari's plan is
    // its linked comparison source, the packet's first source image (research/data/period-city/c1600.json); its link and
    // rights are written here, as 1500's are, so the startup script leaves the packet's image list out
    // (test/c1600-edition.test.js checks they match).
    {
      id: 'c1600',
      year: 1600,
      mode: 'reconstruction',
      label: 'c. 1600',
      title: c1600.editionNote.title[locale].split(' · ')[1],
      credit: t.c1600Credit,
      url: 'https://www.rijksmuseum.nl/en/collection/object/Plattegrond-van-Venetie--dd80e1521e14c3b3480a11d587384621',
      rights: 'Public domain (Rijksmuseum)',
      depiction: c1600.editionNote.note.en,
      depictionIt: c1600.editionNote.note.it,
    },
    ...surveys.map((era) => ({ ...era, mode: 'survey' })),
    {
      id: 'today',
      mode: 'today',
      year: 2026,
      label: t.today,
      title: t.modern,
      credit: 'OpenStreetMap · OpenMapTiles · OpenFreeMap',
      rights: 'Open Database License 1.0',
      url: 'https://www.openstreetmap.org/copyright',
    },
  ]
}

/** @returns {Edition[]} */
export function editions(locale) {
  return [...earlyEditions(locale), ...legacyEditions(locale)]
}

export function nearestObservation(place, year) {
  return place.observations.reduce((nearest, item) =>
    Math.abs(item.year - year) < Math.abs(nearest.year - year) ? item : nearest,
  )
}
/**
 * A place's dated entries with its history, in year order. A history entry marked `card` is the long account of the
 * card entry in its year: it takes that entry's place, under the entry's title and with both sets of sources.
 * @template {{year: number, citations?: object[]}} T
 * @param {T[]} observations
 * @param {any[]} [history]
 * @returns {T[]}
 */
export function withHistory(observations, history = []) {
  const accounts = new Map(history.filter(item => item.card).map(item => [item.year, item]))
  return [
    ...observations.map(item => {
      const account = accounts.get(item.year)
      if (!account) return item
      const { text, grade, basis, pending, picture } = account
      return Object.fromEntries(Object.entries({ ...item, text, grade, basis, pending, picture,
        citations: [...(item.citations ?? []), ...(account.citations ?? [])] }).filter(([, value]) => value !== undefined))
    }),
    ...history.filter(item => !item.card),
  ].sort((a, b) => a.year - b.year)
}
/** @type {[string, number][]} */
const numerals = [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]
const roman = n => {
  let text = ''
  for (const [numeral, value] of numerals) for (; n >= value; n -= value) text += numeral
  return text
}
/** The century of a year, as the card's list heads its entries: "12th century" or "XII secolo". Negative years are BC. */
export function centuryLabel(year, locale) {
  const n = Math.ceil(Math.abs(year) / 100)
  if (locale === 'it') return `${roman(n)} secolo${year < 0 ? ' a.C.' : ''}`
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix} century${year < 0 ? ' BC' : ''}`
}
export function normalized(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/[’']/g, '')
}
