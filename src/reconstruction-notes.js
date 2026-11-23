import { editions, places } from './catalog.js'

const editionNotes = {
  '1500': {
    en: 'Jacopo de’ Barbari’s woodcut shows a timber Rialto and the twin towers of the Arsenale water gate. Its bird’s-eye view guides the silhouettes.',
    it: 'La xilografia di Jacopo de’ Barbari mostra il Rialto in legno e le due torri della porta d’acqua dell’Arsenale. La veduta a volo d’uccello suggerisce le sagome.',
  },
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
    it: 'La città odierna combina i rilievi edilizi regionali con OpenStreetMap. Le sagome rilevate sono ritagliate entro l’area modellata e si riutilizzano le quote di gronda documentate. Il ponte della Costituzione collega Piazzale Roma alla stazione ferroviaria.',
  },
}

const estimatedContext = {
  en: 'Ordinary buildings use present-day footprints as a starting point, with estimated heights and roofs. Selected documented changes shape the waterways and shorelines.',
  it: 'Gli edifici comuni partono dalle sagome in pianta attuali, con altezze e tetti stimati. Alcune trasformazioni documentate definiscono il tracciato dei canali e delle rive.',
}

const cannaregioBridgeHistory = {
  url: 'https://www.conoscerevenezia.it/?p=37190',
  source: 'Conoscere Venezia',
}

/** @type {Record<string, {from: number, sourceYear?: number, evidence?: typeof cannaregioBridgeHistory, en: string, it: string}[]>} */
const landmarks = {
  'ponte-di-rialto': [
    { from: 1500, sourceYear: 1500,
      en: 'The woodcut shows sloped timber ramps and raised central leaves. Carpaccio’s 1496 painting shows enclosed shop ranges on the fixed ramps. Their depth, the deck and the timber bracing are estimated.',
      it: 'La xilografia mostra rampe di legno e le ante centrali sollevate. Nel dipinto del 1496 di Carpaccio si vedono file di botteghe chiuse sulle rampe fisse. La loro profondità, il piano di calpestio e le controventature sono stimati.',
    },
    { from: 1729, sourceYear: 1729,
      en: 'Ughi’s plan records the stairs and passages between the shop blocks. The stone arch and shop fronts are simplified in the model.',
      it: 'La pianta di Ughi documenta le scale e i percorsi tra i blocchi di botteghe. L’arcata in pietra e le facciate sono semplificate.',
    },
    { from: 1846, sourceYear: 1592,
      en: 'Pedestrians were crossing the stone arch by 1590. The model shows the shop rows completed in 1592, with simplified façades.',
      it: 'I pedoni attraversavano l’arcata in pietra già nel 1590. Il modello mostra le file di botteghe completate nel 1592, con facciate semplificate.',
    },
  ],
  'campanile-di-san-marco': [
    { from: 1500, sourceYear: 1500,
      en: 'De’ Barbari shows the detached tower in the square. The model estimates the shaft and crown before their sixteenth-century form.',
      it: 'De’ Barbari mostra la torre isolata nella piazza. Il modello stima il fusto e il coronamento anteriori all’assetto cinquecentesco.',
    },
    { from: 1514, sourceYear: 1902,
      en: 'The brick shaft, open belfry and spire represent the tower that stood until the 1902 collapse. The ornament is simplified.',
      it: 'Il fusto in mattoni, la cella campanaria aperta e la cuspide rappresentano la torre crollata nel 1902. La decorazione è semplificata.',
    },
    { from: 1912, sourceYear: 1912,
      en: 'This is the rebuilt tower, inaugurated on 25 April 1912. The model keeps its familiar shaft, belfry and spire, with simplified ornament.',
      it: 'È il campanile ricostruito e inaugurato il 25 aprile 1912. Il modello riprende fusto, cella campanaria e cuspide, con decorazioni semplificate.',
    },
  ],
  arsenale: [
    { from: 1500, sourceYear: 1500,
      en: 'The woodcut shows the land portal beside the twin water-gate towers. The model estimates their proportions and early ornament.',
      it: 'La xilografia mostra il portale di terra accanto alle torri gemelle della porta d’acqua. Il modello ne stima le proporzioni e la decorazione originaria.',
    },
    { from: 1579, sourceYear: 1500,
      en: 'The twin towers mark the water entrance beside the Porta Magna, both identifiable in the 1500 woodcut. Their later decorative details are simplified.',
      it: 'Le torri gemelle segnano l’ingresso d’acqua accanto alla Porta Magna, già riconoscibili nella xilografia del 1500. Le decorazioni successive sono semplificate.',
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
    { from: 1823, sourceYear: 1823,
      en: 'The four stone pinnacles added in 1823 mark the approaches and give the bridge its name. The parapets and steps are simplified.',
      it: 'Le quattro guglie di pietra aggiunte nel 1823 segnano gli accessi e danno nome al ponte. Parapetti e gradini sono semplificati.',
    },
  ],
  'san-stae': [
    { from: 1500, sourceYear: 1127,
      en: 'Records place a church here by 1127. Its earlier form is estimated, before the canal façade designed by Domenico Rossi in 1709.',
      it: 'Una chiesa è documentata qui già nel 1127. La forma precedente alla facciata sul canale, progettata da Domenico Rossi nel 1709, è stimata.',
    },
    { from: 1709, sourceYear: 1709,
      en: 'Domenico Rossi’s 1709 design gave San Stae its sculpted Grand Canal façade. The model simplifies the sculpture and masonry.',
      it: 'Il progetto di Domenico Rossi del 1709 diede a San Stae la facciata scolpita sul Canal Grande. Statue e muratura sono semplificate.',
    },
  ],
  'il-redentore': [
    { from: 1500, sourceYear: 1577,
      en: 'Palladio’s church is still absent from the Giudecca waterfront. Work on the Redentore began in 1577.',
      it: 'La chiesa di Palladio è ancora assente dalla riva della Giudecca. I lavori per il Redentore iniziarono nel 1577.',
    },
    { from: 1592, sourceYear: 1592,
      en: 'Completed in 1592, Palladio’s church faces the Giudecca Canal. Its temple front and dome guide the simplified model.',
      it: 'Completata nel 1592, la chiesa di Palladio si affaccia sul Canale della Giudecca. Il fronte a tempio e la cupola guidano il modello semplificato.',
    },
  ],
  'santa-maria-della-salute': [
    { from: 1500, sourceYear: 1630,
      en: 'The domed church is still absent from the mouth of the Grand Canal. Venice vowed to build it during the plague of 1630.',
      it: 'La chiesa cupolata è ancora assente all’imbocco del Canal Grande. Venezia fece voto di erigerla durante la peste del 1630.',
    },
    { from: 1687, sourceYear: 1687,
      en: 'Consecrated in 1687, the Salute marks the canal entrance. The model follows its octagonal body and great dome with simplified stonework.',
      it: 'Consacrata nel 1687, la Salute segna l’imbocco del canale. Il modello riprende il corpo ottagonale e la grande cupola, con elementi lapidei semplificati.',
    },
  ],
  'ponte-dell-accademia': [
    { from: 1500, sourceYear: 1854,
      en: 'The canal remains open here. The first footbridge, the iron Ponte della Carità, opened in 1854.',
      it: 'Qui il canale resta aperto. Il primo attraversamento pedonale, il ponte in ferro della Carità, fu aperto nel 1854.',
    },
    { from: 1854, evidence: {source: 'Rosaria Revellini · Ponte dell’Accademia, 2018, pp. 284–289', url:'https://air.iuav.it/handle/11578/275735'},
      en: 'The iron Ponte della Carità opened in 1854. Each approach has 23 steps and the central girder leaves about five metres over the water. The landing positions and latticework are estimated.',
      it: 'Il ponte in ferro della Carità fu aperto nel 1854. Ciascuna rampa conta 23 gradini e la travata centrale lascia circa cinque metri sul livello dell’acqua. La posizione degli approdi e il reticolo sono stimati.',
    },
    { from: 1986, evidence: {source: 'Rosaria Revellini · Ponte dell’Accademia, 2018, pp. 284–289', url:'https://air.iuav.it/handle/11578/275735'},
      en: 'Eugenio Miozzi’s wooden arch replaced the iron crossing in 1933. By 1986 a wood-clad steel structure carried the bridge. The model represents the visible cladding and estimates its bracing.',
      it: 'L’arco ligneo di Eugenio Miozzi sostituì il ponte in ferro nel 1933. Nel 1986 la struttura portante era stata sostituita con acciaio rivestito in legno. Il modello rappresenta il rivestimento visibile e stima la controventatura.',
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
  const landmark = Object.hasOwn(landmarks, placeId)
    ? landmarks[placeId].findLast(({ from }) => from <= era.year)
    : undefined
  const source = landmark?.evidence ?? placesById.get(placeId)?.observations.find(
    ({ year }) => year === landmark?.sourceYear,
  )
  const sourceEdition = landmark?.sourceYear === 1500 ? supportedEditions[0] : era
  return {
    edition: editionNotes[era.id][language],
    place: landmark?.[language] ?? (era.id === 'today' ? editionNotes.today[language] : estimatedContext[language]),
    url: source?.url ?? sourceEdition.url,
    credit: source?.source ?? sourceEdition.credit,
  }
}
