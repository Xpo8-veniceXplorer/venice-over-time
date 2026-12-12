import c1600Packet from '../research/data/period-city/c1600.json' with { type: 'json' }
import { editions, places } from './catalog.js'
import { arsenaleCrossings, campanile1886Photo, campanile1886Note } from './evidence-landmarks.js'
import { placeRevisions } from './place-revisions.js'
import { evidenceSources } from './evidence-sources.js'
import { campanile1913Dimensions, campanile1913Photo, salute1913DrumEvidence } from './landmark-references.js'

const editionNotes = {
  '1500': {
    en: 'Jacopo de’ Barbari’s woodcut shows a timber Rialto and the twin towers of the Arsenale water gate. Its bird’s-eye view guides the silhouettes. Ordinary bridges appear only where the woodcut shows one, as timber decks without steps, with stone only where the print draws masonry.',
    it: 'La xilografia di Jacopo de’ Barbari mostra il Rialto in legno e le due torri della porta d’acqua dell’Arsenale. La veduta a volo d’uccello suggerisce le sagome. I ponti comuni compaiono solo dove la xilografia ne mostra uno, come impalcati in legno senza gradini, in pietra solo dove la stampa disegna la muratura.',
  },
  // The edition note of the c. 1600 packet (research/data/period-city/c1600.json).
  c1600: c1600Packet.editionNote.note,
  c1729: {
    en: 'Ughi’s plan shows the shops on Rialto and the open Rio di San Leonardo, which ran east from the Cannaregio Canal.',
    it: 'La pianta di Ughi mostra le botteghe di Rialto e il Rio di San Leonardo ancora aperto, verso est dal Canale di Cannaregio.',
  },
  '1846': {
    en: 'The 1846 plan dates from after the filling of the canal along today’s Via Garibaldi and before the first Accademia bridge.',
    it: 'La pianta del 1846 è successiva all’interramento del rio lungo l’odierna Via Garibaldi e precedente al primo ponte dell’Accademia.',
  },
  c1863: {
    en: 'Ettling’s atlas dates from the age of the railway and the iron Accademia bridge. Santa Lucia church had made way for the station in 1861.',
    it: 'L’atlante di Ettling risale all’epoca della ferrovia e del ponte in ferro dell’Accademia. Nel 1861 la chiesa di Santa Lucia aveva lasciato posto alla stazione.',
  },
  c1886: {
    en: 'Wagner & Debes show Sacca Fisola separated by water from a smaller patch of reclaimed land to the south.',
    it: 'Wagner & Debes mostrano Sacca Fisola separata da un tratto d’acqua da un lembo di terra di riporto più a sud.',
  },
  '1913': {
    en: 'By the time of this Baedeker edition, the rebuilt campanile had opened and the Biennale gardens already had national pavilions.',
    it: 'All’epoca di questa edizione del Baedeker, il campanile ricostruito era già stato inaugurato e ai Giardini della Biennale erano sorti i padiglioni nazionali.',
  },
  '1997': {
    en: 'The Landsat image records the shape of the city and lagoon at 30 m per pixel. The wood-clad Accademia bridge was in use and the Constitution Bridge had yet to open.',
    it: 'L’immagine Landsat documenta la forma della città e della laguna a 30 m per pixel. Il ponte dell’Accademia rivestito in legno era in uso e il ponte della Costituzione doveva ancora aprire.',
  },
  today: {
    en: 'Today’s city combines regional building surveys with OpenStreetMap. Survey outlines are clipped to the modeled area and the atlas reuses recorded eaves heights where supported. The Constitution Bridge joins Piazzale Roma to the railway station.',
    it: 'La città odierna combina i rilievi edilizi regionali con OpenStreetMap. Le sagome rilevate sono ritagliate entro l’area modellata. L’atlante riusa le quote di gronda dove il rilievo coincide sufficientemente con il costruito cartografato. Il ponte della Costituzione collega Piazzale Roma alla stazione ferroviaria.',
  },
}

const estimatedContext = {
  en: 'Ordinary buildings use present-day footprints as a starting point, with estimated heights and roofs. Selected documented changes shape the waterways and shorelines.',
  it: 'Gli edifici comuni partono dalle sagome in pianta attuali, con altezze e tetti stimati. Alcune trasformazioni documentate definiscono il tracciato dei canali e delle rive.',
}

const cannaregioBridgeHistory = {
  url: 'https://www.conoscerevenezia.it/?p=37190',
  source: 'Giuseppe Tassini / Conoscere Venezia',
}

const guglieStudy = {
  source: 'Valeria Tatano · Atlante dell’accessibilità urbana a Venezia, 2018, scheda 10',
  url: 'https://hdl.handle.net/11578/274793',
}

const accademiaStudy = {
  source: 'Rosaria Revellini · Ponte dell’Accademia, 2018, pp. 284–289',
  url: 'https://hdl.handle.net/11578/275735',
}

const rialtoCompleted = {
  sourceYear: 1591,
  en: 'Morosini’s history and Stringa’s description of 1604 date the completed bridge and its shops to 1591, the year of the bridge’s inscription. One later account has the shops finished in 1592. The model shows the completed shop rows with simplified façades.',
  it: 'La storia di Morosini e la descrizione di Stringa del 1604 datano al 1591, l’anno dell’iscrizione sul ponte, il ponte compiuto con le sue botteghe. Un resoconto successivo pone la fine delle botteghe nel 1592. Il modello mostra le file di botteghe completate, con facciate semplificate.',
}
/** @type {Record<string, {from: number, sourceYear?: number, evidence?: typeof cannaregioBridgeHistory, en: string, it: string}[]>} */
const landmarks = {
  'ponte-di-rialto': [
    { from: 1500, sourceYear: 1500,
      en: 'The woodcut shows sloped timber ramps and the raised leaves of the drawbridge. Carpaccio’s 1496 painting shows boarded shop ranges on the fixed ramps. Neither is to scale, and no measured dimension of the bridge was found: its 46 m length follows the later stone bridge, and the width and heights of the deck, the depth of the shops and the timber bracing are estimated.',
      it: 'La xilografia mostra le rampe in legno e le due parti mobili sollevate al centro. Nel dipinto del 1496 di Carpaccio si vedono i tavolati che chiudono le file di botteghe sulle rampe fisse. Nessuna delle due vedute è in scala e non è stata trovata alcuna misura del ponte: la lunghezza di 46 m segue quella del successivo ponte in pietra, mentre larghezza e quote dell’impalcato, profondità delle botteghe e controventature sono stimate.',
    },
    // c. 1600 has no plan of its own, so its note dates the completed bridge.
    { from: 1592, ...rialtoCompleted },
    { from: 1729, sourceYear: 1729,
      en: 'Ughi’s plan records the stairs and passages between the shop blocks. The stone arch and shop fronts are simplified in the model.',
      it: 'La pianta di Ughi documenta le scale e i percorsi tra i blocchi di botteghe. L’arcata in pietra e le facciate sono semplificate.',
    },
    { from: 1846, ...rialtoCompleted },
  ],
  'campanile-di-san-marco': [
    { from: 1500, evidence: { source: 'Procuratoria di San Marco', url: 'https://www.basilicasanmarco.it/basilica/campanile-2/' },
      en: 'De’ Barbari shows the detached tower in the square. A temporary plank roof covered it after lightning struck in 1489. The model estimates the shaft and the profile of that roof.',
      it: 'De’ Barbari mostra il campanile isolato nella piazza. Dopo il fulmine del 1489 lo copriva un tetto provvisorio di tavole. Il modello stima il fusto e il profilo del tetto.',
    },
    { from: 1513, sourceYear: 1902,
      en: 'The brick shaft, open belfry and spire represent the tower that stood until the 1902 collapse. The angel was placed on the spire in 1513. The ornament is simplified.',
      it: 'Il fusto in mattoni, la cella campanaria aperta e la cuspide rappresentano la torre crollata nel 1902. L’angelo fu collocato sulla cuspide nel 1513. La decorazione è semplificata.',
    },
    { from: 1886, ...campanile1886Note,
      evidence: { source: 'Hallwylska museet · 107357', url: evidenceSources[campanile1886Photo].url },
    },
    { from: 1912, evidence: { source: 'Procuratoria di San Marco', url: 'https://www.basilicasanmarco.it/basilica/campanile-2/' },
      en: 'The rebuilt tower was inaugurated on 25 April 1912. Donghi’s dimensioned section of 1913 gives 100.06 m from the foot of the stepped base, with a 53.80 m brick shaft above 1.35 m of steps. Above the steps this matches the Procuratoria’s 98.6 m. The model follows these dimensions. The belfry, spire and angel are simplified.',
      it: 'Il campanile ricostruito fu inaugurato il 25 aprile 1912. La sezione quotata di Donghi del 1913 indica 100,06 m dal piede della base a gradoni, con una canna in laterizio di 53,80 m sopra 1,35 m di gradoni. Al di sopra dei gradoni la misura corrisponde ai 98,6 m indicati dalla Procuratoria. Il modello segue queste misure e semplifica la cella campanaria, la cuspide e l’angelo.',
    },
  ],
  'ponte-delle-guglie': [
    { from: 1500, evidence: cannaregioBridgeHistory,
      en: 'A chronicle dates the first timber bridge to 1285. The model estimates the form of the wooden span.',
      it: 'Una cronaca data al 1285 il primo ponte di legno. La forma della campata lignea è stimata.',
    },
    { from: 1580, evidence: cannaregioBridgeHistory,
      en: 'The model shows a stone arch over the Cannaregio Canal. Inscriptions date the stone bridge to 1580. The four pinnacles came later.',
      it: 'Il modello mostra un arco in pietra sul Canale di Cannaregio. Le iscrizioni datano il ponte in pietra al 1580. Le quattro guglie furono aggiunte in seguito.',
    },
    { from: 1823, evidence: guglieStudy,
      en: 'The four stone pinnacles added in 1823 mark the approaches and give the bridge its name. The parapets and steps are simplified.',
      it: 'Le quattro guglie di pietra aggiunte nel 1823 segnano gli accessi e danno nome al ponte. Parapetti e gradini sono semplificati.',
    },
    { from: 1987, evidence: guglieStudy,
      en: 'The bridge takes its name from the four stone pinnacles added in 1823. The 1987 restoration added two ramps with assisted steps on opposite sides. The model simplifies the approaches.',
      it: 'Il ponte prende il nome dalle quattro guglie di pietra aggiunte nel 1823. Il restauro del 1987 aggiunse due rampe a gradino agevolato sui lati opposti. Il modello semplifica gli accessi.',
    },
  ],
  'san-stae': [
    { from: 1500, sourceYear: 1127,
      en: 'A church is documented here by 1127. The woodcut labels S. Stai beside a crenellated tower without a roof. Read from the print, the old church ran parallel to the canal, with its façade on the salizada and its apse on the Rio de San Stae. Its earlier form is estimated: the aisle widths, heights and roofs are not recorded. Rebuilding began in 1678 to plans by Giovanni Grassi and turned the church to face the canal.',
      it: 'Una chiesa è documentata qui già nel 1127. La xilografia indica S. Stai accanto a una torre merlata senza tetto. Secondo la lettura della stampa, la chiesa antica era parallela al canale, con la facciata sulla salizada e l’abside sul Rio de San Stae. La forma dell’edificio precedente è ipotetica: larghezze delle navate, altezze e coperture non sono documentate. La ricostruzione iniziò nel 1678 su progetto di Giovanni Grassi e rivolse la chiesa al canale.',
    },
    { from: 1713, evidence: { source: 'Fulvio Lenzo · Rossi, Domenico, Dizionario Biografico degli Italiani', url: 'https://www.treccani.it/enciclopedia/domenico-rossi_(Dizionario-Biografico)/' },
      en: 'Domenico Rossi’s 1709 design gave San Stae its sculpted Grand Canal façade. The model simplifies the sculpture and masonry.',
      it: 'Il progetto di Domenico Rossi del 1709 diede a San Stae la facciata scolpita sul Canal Grande. Statue e muratura sono semplificate.',
    },
  ],
  'il-redentore': [
    { from: 1592, evidence: { source: 'Mauro Petrecca · Da Ponte, Antonio, Dizionario Biografico degli Italiani', url: 'https://www.treccani.it/enciclopedia/antonio-da-ponte_(Dizionario-Biografico)/' },
      en: 'Completed in 1592 according to the Dizionario Biografico degli Italiani, Palladio’s church faces the Giudecca Canal. The modeled nave and side chapels span 28.8 m between exterior faces, consistent with the July 1961 survey plan.',
      it: 'La chiesa di Palladio, ultimata nel 1592 secondo il Dizionario Biografico degli Italiani, si affaccia sul Canale della Giudecca. Nel modello il corpo della navata con le cappelle laterali misura 28,8 m tra i paramenti esterni, in accordo con la pianta di rilievo del luglio 1961.',
    },
  ],
  'santa-maria-della-salute': [
    { from: 1500, evidence: { source: 'Conoscere Venezia · Santissima Trinità', url: 'https://www.conoscerevenezia.it/?p=24289' },
      en: 'In 1500 the church and monastery of the Santissima Trinità, held by the Teutonic Knights, stand on the future site. The woodcut labels the precinct on its canal front. The model groups its church, convent ranges, cloister and corner tower from the print. Which range was the church, and their walls and heights, are estimated. Venice vowed to build the domed church during the plague of 1630, and the precinct was demolished for it in 1631.',
      it: 'Nel 1500 sul futuro sito sorgono la chiesa e il monastero della Santissima Trinità, tenuti dai Cavalieri Teutonici. La xilografia indica il complesso sul fronte verso il canale. Il modello raggruppa dalla stampa chiesa, corpi del convento, chiostro e torre d’angolo. Restano stimati quale corpo fosse la chiesa, i muri e le altezze. Venezia fece voto di erigere la chiesa cupolata durante la peste del 1630 e nel 1631 il complesso fu demolito per costruirla.',
    },
    { from: 1687, evidence: { source: 'Basilica della Salute · La basilica', url: 'https://basilicasalutevenezia.it/la-basilica/' },
      en: 'Consecrated in 1687, the Salute marks the canal entrance. The engraved section on plate 214 gives 71 Venetian feet (about 24.7 m) from the outer roof springing to the top of the lantern cap, and plate 213 gives 168 feet (about 58.4 m) from its base line to the same point. The model follows this upper silhouette and stands 58.0 m high to the cap.',
      it: 'Consacrata nel 1687, la Salute segna l’imbocco del canale. La sezione incisa della tavola 214 indica 71 piedi veneti (circa 24,7 m) dall’imposta del tetto esterno alla sommità del cupolino della lanterna e la tavola 213 168 piedi (circa 58,4 m) dalla linea di base allo stesso punto. Il modello riprende questo profilo e misura 58,0 m fino al cupolino.',
    },
  ],
  'ponte-dell-accademia': [
    { from: 1500, evidence: accademiaStudy,
      en: 'The canal remains open here. The first footbridge, the iron Ponte della Carità, opened in 1854.',
      it: 'Qui il canale resta aperto. Il primo attraversamento pedonale, il ponte in ferro della Carità, fu aperto nel 1854.',
    },
    { from: 1854, evidence: accademiaStudy,
      en: 'The iron Ponte della Carità opened in 1854. Each approach to the single-span bridge had 23 steps. Clearance over the water was about five metres and decreased at high tide. Photographs show tall open lattice sides on the level span and lower rails on the approaches. The landing positions and member sizes are approximate, and the original coating colour is unknown.',
      it: 'Il ponte in ferro della Carità fu aperto nel 1854. Ciascuna rampa del ponte a campata unica contava 23 gradini. Il franco sopra l’acqua era di circa cinque metri e si riduceva con l’alta marea. Le fotografie mostrano alte fiancate a traliccio aperto sulla campata orizzontale e parapetti più bassi sulle rampe. La posizione degli accessi e le sezioni degli elementi sono approssimative. Il colore originale della finitura è sconosciuto.',
    },
    { from: 1986, evidence: accademiaStudy,
      en: 'Eugenio Miozzi’s wooden arch replaced the iron crossing in 1933. The works completed in 1986 retained the profile and replaced the load-bearing structure with wood-clad steel. The model follows Miozzi’s 48 m chord and 6 m rise, represents the visible cladding and estimates the bracing.',
      it: 'L’arco ligneo di Eugenio Miozzi sostituì il ponte in ferro nel 1933. I lavori conclusi nel 1986 conservarono il profilo e sostituirono la struttura portante con una in acciaio rivestita in legno. Il modello segue la corda di 48 m e la freccia di 6 m indicate da Miozzi, rappresenta il rivestimento visibile e stima i controventi.',
    },
  ],
  'ponte-degli-scalzi': [
    { from: 1500, sourceYear: 1858,
      en: 'The canal is open at this site. Neville’s first crossing opened in 1858.',
      it: 'Il canale è aperto in questo punto. Il primo ponte di Neville fu inaugurato nel 1858.',
    },
    { from: 1858, evidence: { source: 'Photograph of both bridges, 1934 · Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Scalzi_1934.jpg' },
      en: 'Neville’s low cast-iron lattice span stood closer to the station. The 1858 opening supports its presence c. 1863, when the mark on Ettling’s map is unclear. The exact axis, width, landings and stair details are estimated.',
      it: 'La campata ribassata a traliccio in ghisa di Neville sorgeva più vicino alla stazione. L’apertura nel 1858 ne attesta la presenza nel 1863 circa, quando il segno sulla pianta di Ettling è ambiguo. Asse esatto, larghezza, approdi e dettagli delle scale sono stimati.',
    },
    { from: 1934, evidence: { source: 'Stefania Palaoro · Arch bridges, fig. 3.45c', url: 'https://hdl.handle.net/11572/367845' },
      en: 'Miozzi’s Istrian-stone arch opened in 1934. The model uses the published 40 m span and the mapped landings. Its rise, quay heights and balustrade details are approximate.',
      it: 'L’arcata in pietra d’Istria di Miozzi fu inaugurata nel 1934. Il modello segue la luce pubblicata di 40 m e gli approdi cartografati. Freccia, quote delle rive e dettagli della balaustra sono approssimativi.',
    },
  ],
  'ponte-della-costituzione': [
    { from: 1500, sourceYear: 2008,
      en: 'This stretch of the canal has no Constitution Bridge. That pedestrian crossing opened in 2008.',
      it: 'In questo tratto di canale il ponte della Costituzione è ancora assente. Il passaggio pedonale aprì nel 2008.',
    },
    { from: 2008, sourceYear: 2008,
      en: 'Opened in 2008, the footbridge links Piazzale Roma and Santa Lucia station. Its low arch is rendered with simplified railings and steps.',
      it: 'Aperto nel 2008, il ponte pedonale collega Piazzale Roma e la stazione di Santa Lucia. L’arco ribassato ha parapetti e gradini semplificati.',
    },
  ],
}

const supportedEditions = editions('en')
const placesById = new Map(places.map((place) => [place.id, place]))

/** @param {string} eraId @param {string} placeId @param {string} locale */
export function reconstructionNotes(eraId, placeId, locale) {
  const language = locale === 'it' ? 'it' : 'en'
  const era = supportedEditions.find(({ id }) => id === eraId) ?? supportedEditions.at(-1)
  if (era.mode === 'early') {
    const description = language === 'it' ? era.depictionIt : era.depiction
    return { edition: description, place: description, credit: era.credit, url: era.url }
  }
  if (era.id === '1500' && placeId === 'san-pietro-di-castello') {
    return {
      edition: editionNotes[era.id][language],
      place: language === 'it'
        ? 'Marina Niero trascrive un contratto del 1504 conservato in un fascicolo di lite del 1561. Il contratto prescrive di conservare per il riuso i coppi esistenti delle case dell’ospedale dei Santi Pietro e Paolo nella vicina Corte dei Preti, presso il rio della Tana. Restano ignoti il numero di tetti, la data di posa dei coppi e la corrispondenza con gli edifici della scena.'
        : 'Marina Niero transcribes a 1504 contract preserved in a 1561 dispute dossier. The contract calls for saving the existing clay roof tiles for reuse from the Santi Pietro e Paolo hospital’s houses at nearby Corte dei Preti, by the Rio della Tana. The number of roofs, when the tiles were laid and their correspondence to buildings in the scene are unknown.',
      url: 'https://iris.unive.it/bitstream/10579/5624/1/Def.%20EDILIZIAMINOREAVENEZIAXIIIXIVSECOLOMARINANIERO.pdf#page=310',
      credit: 'Marina Niero · Edilizia minore a Venezia, pp. 309–310 · ASVe, P.S.M. de Citra, b. 80, reg. 4, c. 17',
    }
  }
  if (era.id === '1500' && placeId === 'il-redentore') {
    const { note, sourceIds } = placeRevisions['redentore-pre-church-site']
    const source = evidenceSources[sourceIds[0]]
    return { edition: editionNotes[era.id][language], place: note[language], credit: source.archive, url: source.url }
  }
  if (era.id === 'c1729' && placeId === 'san-stae') {
    return {
      edition: editionNotes[era.id][language],
      place: language === 'it'
        ? 'L’incisione di Lovisa del 1720 circa raffigura la facciata di Domenico Rossi, progettata nel 1709 e compiuta nel 1713. Il modello riprende la cornice architettonica del portale, con due colonne minori e un timpano spezzato sopra l’arco centrale. Le proporzioni sono approssimative e i colori indicativi.'
        : 'Lovisa’s engraving of about 1720 shows Domenico Rossi’s 1709 design as built by 1713. The model depicts the architectural frame of the entrance, with two smaller columns and a broken pediment above the central arch. Proportions are approximate and colours are illustrative.',
      url: 'https://commons.wikimedia.org/wiki/File:Veduta_della_facciata_della_chiesa_di_S._Eustachio_spora_il_canal_grande_di_venetia_LCCN2003671463.jpg',
      credit: 'Domenico Lovisa · Library of Congress · LCCN 2003671463',
    }
  }
  if (era.id === '1997' && placeId === 'teatro-la-fenice') {
    const { note, sourceIds } = placeRevisions['fenice-fire-footprint']
    const source = evidenceSources[sourceIds[0]]
    return { edition: editionNotes[era.id][language], place: note[language], credit: source.archive, url: source.url }
  }
  const crossings = placeId === 'arsenale' ? arsenaleCrossings[era.id] : undefined
  if (crossings) {
    const source = evidenceSources[crossings.sourceIds[0]]
    return {
      edition: editionNotes[era.id][language],
      place: crossings.note[language],
      url: source.url,
      credit: `${source.title[language]} · ${source.archive}`,
    }
  }
  if (era.id === '1913' && placeId === 'campanile-di-san-marco') {
    const photo = evidenceSources[campanile1913Photo]
    const opening = language === 'it'
      ? 'Il campanile ricostruito fu inaugurato il 25 aprile 1912.'
      : 'The rebuilt tower was inaugurated on 25 April 1912.'
    return {
      edition: editionNotes[era.id][language],
      place: [opening, campanile1913Dimensions[language], photo.limits[language]].join(' '),
      url: photo.url,
      credit: `${photo.archive} · ${photo.record}`,
    }
  }
  const landmark = Object.hasOwn(landmarks, placeId)
    ? landmarks[placeId].findLast(({ from }) => from <= era.year)
    : undefined
  if (era.id === '1913' && placeId === 'santa-maria-della-salute') {
    const guide = evidenceSources[salute1913DrumEvidence.sourceIds[0]]
    return {
      edition: editionNotes[era.id][language],
      place: landmark[language] + ' ' + salute1913DrumEvidence.note[language],
      url: guide.url,
      credit: 'Karl Baedeker · Northern Italy · p. 408',
    }
  }
  const source = landmark?.evidence ?? placesById.get(placeId)?.observations.find(
    ({ year }) => year === landmark?.sourceYear,
  )
  const sourceEdition = landmark?.sourceYear === 1500 ? supportedEditions.find(item => item.id === '1500') : era
  return {
    edition: editionNotes[era.id][language],
    place: landmark?.[language] ?? (era.id === 'today' ? editionNotes.today[language] : estimatedContext[language]),
    url: source?.url ?? sourceEdition.url,
    credit: source?.source ?? sourceEdition.credit,
  }
}
