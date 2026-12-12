// The evidence records of Santi Maria e Donato and its bell tower from 1500 to Today, which src/murano-donato-editions.js
// draws, kept apart from the meshes so the reader loads none (research/notes/city/islands-murano.md).
import { addReference, bilingual as bi } from './evidence-sources.js'

export const muranoDonatoId = 'murano-donato'
export const muranoCampanileId = 'murano-donato-campanile'
export const muranoLighthouseId = 'murano-lighthouse'
// The stone tower stands from 1934–1936; the iron one of 1912 is held until a dated plan or photograph places it.
export const muranoLighthouseEras = ['1997', 'today']
/** The state of the site in each edition, as research/data/islands/murano.json records it; Today keeps the restored form. */
export const muranoDonatoStates = /** @type {const} */ ({
  1500: 'medieval', c1600: 'before-south-range', c1729: 'pre-restoration', 1846: 'pre-restoration', c1863: 'pre-restoration',
  c1886: 'restored', 1913: 'restored', 1997: 'restored', today: 'restored',
})

const rights = bi('Public domain', 'Pubblico dominio')
const rahtgens = addReference('rahtgens-san-donato-1903', 'Rahtgens · S. Donato zu Murano (1903)', 'Internet Archive',
  'https://archive.org/details/sdonatozumurano00rahtgoog', {
    record: '1903 · pp. 12–22, 92–95; figs. 3, 3a, 4, 4a, 8, 8a, 99', publication: bi('1903', '1903'), acquisition: 'inspected', rights,
    limits: bi('Figures 3a to 8a copy Forcellini’s survey of 1862; the others are Rahtgens’ own of about 1900–1903, at 1:250. The scan keeps a measured drawing of the tower on p. 93 that the model has not yet used (open question islands-murano-build-campanile-storeys).',
      'Le figure da 3a a 8a copiano il rilievo di Forcellini del 1862; le altre sono di Rahtgens, del 1900–1903 circa, in scala 1:250. La scansione conserva a p. 93 un disegno misurato della torre che il modello non ha ancora usato (questione aperta islands-murano-build-campanile-storeys).'),
  })
const outline = addReference('edifici-veneto-murano', 'Regione del Veneto · Edifici del Veneto over Murano (2010 update)', 'Regione del Veneto',
  'https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=rv:edifici_veneto_feb2022&bbox=45.4505,12.3430,45.4635,12.3650,urn:ogc:def:crs:EPSG::4326&outputFormat=application/json&count=2000', {
    record: 'CTRN 1:5000 footprints', publication: bi('2010', '2010'), acquisition: 'inspected', rights: bi('IODL 2.0', 'IODL 2.0'),
    limits: bi('The surveyed outlines of the church (904 m²) and of the bell tower (8.5 × 8.1 m). The OpenStreetMap outline of the church measures about 1,088 m².',
      'Le sagome rilevate della chiesa (904 m²) e del campanile (8,5 × 8,1 m). La sagoma OpenStreetMap della chiesa misura circa 1.088 m².'),
  })
const woodcut = addReference('de-barbari-murano', 'de’ Barbari · View of Venice (1497–1500), Murano section', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Jacopo_de%27_barbari,_veduta_di_venezia_a_volo_d%27uccello,_1497-1500,_xilografia_(museo_correr)_05_murano.jpg', {
    record: 'Correr impression, photograph by Sailko', publication: bi('1500', '1500'), acquisition: 'inspected', rights: bi('CC BY-SA 4.0 (photograph)', 'CC BY-SA 4.0 (fotografia)'),
    limits: bi('Shows the church and its bell tower with a balustrade and a tall spire, at the horizon of the view. Not fitted with held-out points.',
      'Mostra la chiesa e il campanile con una balaustra e un’alta cuspide, all’orizzonte della veduta. Non adattata con punti di controllo.'),
  })
const naya = addReference('naya-donato-apse', 'Carlo Naya · Murano, Abside S. Donato (n. 216, 1880s)', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Naya,_Carlo_(1816-1882)_-_n._216_-_Murano_-_Abside_S._Donato_-_1880s.jpg', {
    publication: bi('1880s', 'anni 1880'), acquisition: 'inspected', rights,
    limits: bi('Shows the apse after the restoration; black and white, so it grades form and material, not colour.',
      'Mostra l’abside dopo il restauro; in bianco e nero, quindi documenta forma e materiale, non il colore.'),
  })
const ruskin = addReference('ruskin-donato-apse', 'Ruskin · The Stones of Venice, II (1853), ch. III, pl. I', 'Lancaster University Ruskin Library',
  'https://www.lancaster.ac.uk/fass/ruskin/eSoV/texts/vol10/vol10p47.html', {
    record: '1853 · §§13–33', publication: bi('1853', '1853'), acquisition: 'inspected', rights,
    limits: bi('Measures the seven faces of the apse plinth and describes the brick and marble; gives no overall heights.',
      'Misura i sette lati del basamento dell’abside e descrive laterizio e marmo; non dà altezze complessive.'),
  })
const locator = addReference('osm-donato-outline', 'OpenStreetMap · Santi Maria e Donato', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/142023249', {
    record: 'way 142023249', acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Registers the axis and the apse of the c. 1346 model, which these editions share.',
      'Colloca l’asse e l’abside del modello del 1346 circa, che queste edizioni condividono.'),
  })

const sentences = {
  footprint: bi('The plan is the church’s 2010 survey outline, 24.1 m across, with its transept and west front where Forcellini’s plan of 1862 puts them, within about a metre; the apse is Ruskin’s measured plinth.',
    'La pianta è la sagoma rilevata nel 2010, larga 24,1 m, con transetto e facciata ovest dove li pone la pianta di Forcellini del 1862, entro circa un metro; l’abside è il basamento misurato da Ruskin.'),
  height: bi('Aisle eaves at 7.1 m, the clerestory at 14.3 m and the gable at 17.1 m are read at 1:250 on Rahtgens’ west elevation and on Forcellini’s of 1862, which agree; the restoration rebuilt the nave on its old lines and kept the roof construction.',
    'Le gronde delle navate laterali a 7,1 m, il cleristorio a 14,3 m e il colmo a 17,1 m sono letti in scala 1:250 sul prospetto ovest di Rahtgens e su quello di Forcellini del 1862, che concordano; il restauro ricostruì la navata sulle linee antiche e conservò la struttura del tetto.'),
}

/** @param {string} eraId */
function churchRecord(eraId) {
  const state = muranoDonatoStates[/** @type {keyof typeof muranoDonatoStates} */ (eraId)]
  const survey1862 = eraId === 'c1863'
  const restored = state === 'restored'
  // c. 1600 holds the south range, which may postdate 1600, while the old baptistery still stood (c1600-build.json).
  const annexes = state === 'before-south-range'
    ? bi(' The old baptistery in front of the west side, repaired in 1535 and 1653 and pulled down in 1719 (Rahtgens, after the parish archive), still stood, but its form is not recorded, so it is not drawn. The south annex with the sacristy, which Rahtgens says seems to have been built in the sixteenth or seventeenth century, may postdate 1600, so it is held.',
      ' L’antico battistero davanti al lato ovest, riparato nel 1535 e nel 1653 e demolito nel 1719 (Rahtgens, dall’archivio parrocchiale), era ancora in piedi, ma la sua forma non è documentata, perciò non è disegnato. L’annesso sud con la sacrestia, che secondo Rahtgens sembra costruito nel Cinque o nel Seicento, può essere posteriore al 1600, perciò è tenuto in sospeso.')
    : state === 'pre-restoration'
    ? bi(` The sacristy and baptistery range along the south side, of the sixteenth or seventeenth century, stands as Forcellini measured it${eraId === 'c1729' ? '' : ', with the Cappella Filomena of 1838 beside the south aisle'}.`,
      ` Il corpo della sacrestia e del battistero lungo il lato sud, del Cinque o Seicento, è come lo misurò Forcellini${eraId === 'c1729' ? '' : ', con la cappella Filomena del 1838 accanto alla navata sud'}.`)
    : restored ? bi(' The restoration of 1858–1873 cleared the south side; the sacristy and baptistery chapel it built on the north side are drawn as ordinary buildings.',
      ' Il restauro del 1858–1873 liberò il lato sud; la sacrestia e la cappella battesimale costruite sul lato nord sono disegnate come edifici ordinari.')
      : bi(' The old baptistery west of the church, pulled down in 1719, has no recorded form and is not drawn; the south annexes came later.',
        ' L’antico battistero a ovest della chiesa, demolito nel 1719, non ha forma documentata e non è disegnato; gli annessi a sud vennero dopo.')
  const form = bi(restored ? 'Santi Maria e Donato · restored form' : state === 'medieval' ? 'Santi Maria e Donato' : 'Santi Maria e Donato · before the restoration',
    restored ? 'Santi Maria e Donato · forma restaurata' : state === 'medieval' ? 'Santi Maria e Donato' : 'Santi Maria e Donato · prima del restauro')
  const note = bi(
    `${survey1862 ? 'The church as Forcellini surveyed it in 1862. It was closed and shored from 1858 and the works were let only in February 1866, so the state he measured is the state of c. 1863.' : restored ? 'The church as Rahtgens surveyed it about 1900–1903, carried to this edition: the restoration was finished in 1873.' : 'The church carried back from Forcellini’s survey of 1862.'}${annexes.en}`,
    `${survey1862 ? 'La chiesa come la rilevò Forcellini nel 1862. Era chiusa e puntellata dal 1858 e i lavori furono appaltati solo nel febbraio 1866, perciò lo stato che misurò è quello del 1863 circa.' : restored ? 'La chiesa come la rilevò Rahtgens verso il 1900–1903, riportata a questa edizione: il restauro finì nel 1873.' : 'La chiesa riportata indietro dal rilievo di Forcellini del 1862.'}${annexes.it}`)
  const persist = bi(survey1862 ? ' Measured by Forcellini in 1862, the bracketing survey of this edition, when the church stood closed and unchanged between the works of 1858 and those of 1866.' : ' Carried from the nearest survey by persistence.',
    survey1862 ? ' Misurato da Forcellini nel 1862, il rilievo che delimita questa edizione, quando la chiesa era chiusa e immutata fra i lavori del 1858 e quelli del 1866.' : ' Riportato dal rilievo più vicino per persistenza.')
  const join = (/** @type {{en: string, it: string}} */ a, /** @type {{en: string, it: string}} */ b) => bi(a.en + b.en, a.it + b.it)
  const attributes = {
    position: { grade: 'C', sourceIds: [outline, locator], note: bi('Placed on the standing church’s surveyed outline and on the c. 1346 model’s axis.', 'Collocata sulla sagoma rilevata della chiesa esistente e sull’asse del modello del 1346 circa.') },
    footprint: { grade: 'C', sourceIds: [outline, rahtgens, ruskin], note: sentences.footprint },
    height: { grade: survey1862 ? 'A' : 'C', sourceIds: [rahtgens], note: join(sentences.height, persist) },
    roof: { grade: survey1862 ? 'A' : 'C', sourceIds: [rahtgens], note: join(bi('The roof form: gabled nave, choir and transept and lean-to aisles, as the west elevations and sections show. Its covering is graded with the appearance.', 'La forma del tetto: navata, coro e transetto a capanna e navate laterali a spiovente, come mostrano prospetti e sezioni. Il manto è valutato con l’aspetto.'), persist) },
    appearance: restored && eraId === 'c1886'
      ? { grade: 'C', sourceIds: [naya, ruskin, rahtgens], note: bi('Naya’s photograph of the 1880s shows the restored apse only, so the apse’s form and its brick and marble are B. The other fronts, which it does not show, rest on Ruskin’s and Rahtgens’ descriptions (C), and the colours and the tile covering of the roof, which no source read names, are inferred (C); the appearance as a whole is therefore C.', 'La fotografia di Naya degli anni 1880 mostra solo l’abside restaurata, perciò la forma dell’abside e il suo laterizio e marmo sono B. Gli altri prospetti, che non mostra, si basano sulle descrizioni di Ruskin e di Rahtgens (C), e i colori e il manto in coppi del tetto, che nessuna fonte letta nomina, sono dedotti (C); l’aspetto nel suo insieme è quindi C.') }
      : { grade: 'C', sourceIds: [ruskin, rahtgens], note: bi(`Brick walls with marble trim, as Ruskin and Rahtgens describe; colours and window detail are inferred.${restored ? '' : ' The side walls are drawn without openings, because no measured drawing places those of this date.'} The roof covering is not named in any source read and is drawn as tile, from type.`, `Muri in laterizio con finiture in marmo, come li descrivono Ruskin e Rahtgens; colori e dettagli delle finestre sono dedotti.${restored ? '' : ' I fianchi sono disegnati senza aperture, perché nessun disegno misurato colloca quelle di questa data.'} Il manto del tetto non è nominato da alcuna fonte letta ed è reso in coppi, per tipo.`) },
    date: state === 'medieval'
      ? { grade: 'B', sourceIds: [woodcut], note: bi('The woodcut of about 1500 shows the church.', 'La xilografia del 1500 circa mostra la chiesa.') }
      : state === 'before-south-range'
      ? { grade: 'C', sourceIds: [woodcut, rahtgens], note: bi('The woodcut shows the church in 1500, carried to c. 1600. Rahtgens dates the south annex only to the sixteenth or seventeenth century and the baptistery’s demolition to 1719, from the parish archive.', 'La xilografia mostra la chiesa nel 1500, riportata al 1600 circa. Rahtgens data l’annesso sud solo al Cinque o al Seicento e la demolizione del battistero al 1719, dall’archivio parrocchiale.') }
      : { grade: survey1862 ? 'A' : 'C', sourceIds: [rahtgens], note: bi(survey1862 ? 'Forcellini’s survey fixes the state in 1862; the works were let only in February 1866.' : 'The annexes and the restoration are dated from the parish archive and the restoration files that Rahtgens read.', survey1862 ? 'Il rilievo di Forcellini fissa lo stato nel 1862; i lavori furono appaltati solo nel febbraio 1866.' : 'Gli annessi e il restauro sono datati dall’archivio parrocchiale e dagli atti del restauro letti da Rahtgens.') },
  }
  return { form, note, attributes }
}

/** @param {string} eraId */
function campanileRecord(eraId) {
  const state = muranoDonatoStates[/** @type {keyof typeof muranoDonatoStates} */ (eraId)]
  const medieval = state === 'medieval'
  const form = bi('Campanile of Santi Maria e Donato', 'Campanile dei Santi Maria e Donato')
  // The clock fitted in 1673 belongs to the editions from c. 1729.
  const clock = !medieval && eraId !== 'c1600'
  const note = bi(medieval
    ? 'The bell tower as the woodcut shows it about 1500: a balustrade over the belfry, a drum set back behind it and a tall spire, before the cube of the sixteenth century.'
    : 'The bell tower as Rahtgens measured it about 1903, about 45 m high: three storeys of blind arches, the belfry, the cube above it and a plain pyramid roof, renewed in 1837 and untouched by the restoration of 1858–1873.',
  medieval
    ? 'Il campanile come lo mostra la xilografia verso il 1500: una balaustra sopra la cella, un tamburo arretrato dietro di essa e un’alta cuspide, prima del dado cinquecentesco.'
    : 'Il campanile come lo misurò Rahtgens verso il 1903, alto circa 45 m: tre ordini di archi ciechi, la cella, il dado sopra di essa e un semplice tetto a piramide, rifatto nel 1837 e lasciato intatto dal restauro del 1858–1873.')
  const attributes = {
    position: { grade: 'C', sourceIds: [outline, rahtgens], note: bi('On the surveyed outline, 8.5 m from the church’s south-west corner and turned against its axis, as Rahtgens describes.', 'Sulla sagoma rilevata, a 8,5 m dall’angolo sud-ovest della chiesa e ruotato rispetto al suo asse, come descrive Rahtgens.') },
    footprint: { grade: 'C', sourceIds: [outline, rahtgens], note: bi('The 2010 survey outline, 8.5 × 8.1 m, which matches the 8.07 m belfry plan of fig. 99.', 'La sagoma rilevata nel 2010, 8,5 × 8,1 m, che corrisponde alla pianta della cella di 8,07 m della fig. 99.') },
    height: { grade: 'C', sourceIds: [rahtgens], note: medieval
      ? bi('The shaft and belfry are carried back from the 1903 survey; the balustrade, drum and spire are scaled from Rahtgens’ sketch of the woodcut (p. 94), bringing the top to 48.75 m.', 'Fusto e cella sono riportati indietro dal rilievo del 1903; balaustra, tamburo e cuspide sono scalati sullo schizzo della xilografia di Rahtgens (p. 94), che porta la cima a 48,75 m.')
      : bi('The 45 m total is Rahtgens’ measurement of about 1903, carried to this edition by persistence; the storey, belfry and cube levels are scaled from the type.', 'L’altezza totale di 45 m è la misura di Rahtgens del 1903 circa, riportata a questa edizione per persistenza; le quote di piani, cella e dado sono scalate dal tipo.') },
    roof: medieval
      ? { grade: 'B', sourceIds: [woodcut, rahtgens], note: bi('Rahtgens sketches the woodcut’s tower top on p. 94: a balustrade over the belfry, a narrower drum set back behind it and a tall spire, which the woodcut photograph also shows. The model is scaled from the sketch at the belfry’s 8.1 m width: the balustrade 1.9 m high with sixteen balusters to a face, as he draws them; the drum 6.2 m across and 1.8 m above the rail; the spire 9.2 m. The octagonal drum and spire are Rahtgens’ reading: he calls the top octagonal or conical (“achteckiger oder kegelförmiger Aufsatz”), and the woodcut is too small to count its faces.',
        'Rahtgens schizza la cima della torre nella xilografia a p. 94: una balaustra sopra la cella, un tamburo più stretto e arretrato e un’alta cuspide, che mostra anche la fotografia della xilografia. Il modello è scalato sullo schizzo alla larghezza di 8,1 m della cella: la balaustra alta 1,9 m con sedici colonnine per lato, come le disegna; il tamburo largo 6,2 m e alto 1,8 m sopra il corrimano; la cuspide 9,2 m. Tamburo e cuspide ottagonali sono la lettura di Rahtgens: egli dice la cima ottagonale o conica («achteckiger oder kegelförmiger Aufsatz»), e la xilografia è troppo piccola per contarne i lati.') }
      : { grade: 'C', sourceIds: [rahtgens], note: bi('A plain pyramid roof over the cube, of the 1837 repair; before 1837 the same form is inferred from the type.', 'Un semplice tetto a piramide sul dado, della riparazione del 1837; prima del 1837 la stessa forma è dedotta dal tipo.') },
    appearance: { grade: 'C', sourceIds: [rahtgens], note: bi(`Brick with marble steps, cornices and belfry columns, as Rahtgens describes; colours are inferred.${medieval ? ' The balustrade is drawn in stone and the drum in brick, by type.' : ''}${clock ? ' The clock fitted in 1673 is not drawn: no source read gives its position or size, and the measured drawing of the tower on p. 93 of the Rahtgens scan shows none on the face it draws.' : ''}`,
      `Laterizio con gradini, cornici e colonnine della cella in marmo, come descrive Rahtgens; i colori sono dedotti.${medieval ? ' La balaustra è resa in pietra e il tamburo in laterizio, per tipo.' : ''}${clock ? ' L’orologio installato nel 1673 non è disegnato: nessuna fonte letta ne dà posizione o dimensioni, e il disegno misurato della torre a p. 93 della scansione di Rahtgens non ne mostra alcuno sul lato che rappresenta.' : ''}`) },
    date: medieval
      ? { grade: 'B', sourceIds: [woodcut], note: bi('The woodcut of about 1500 shows the tower; its first record is a repair of 1536.', 'La xilografia del 1500 circa mostra la torre; il primo documento è una riparazione del 1536.') }
      : { grade: 'C', sourceIds: [rahtgens], note: bi('Repairs of 1536, the clock of 1673, the stairs of 1719 and the roof of 1837, from the parish archive as Rahtgens reports it.', 'Riparazioni del 1536, l’orologio del 1673, le scale del 1719 e il tetto del 1837, dall’archivio parrocchiale come riferisce Rahtgens.') },
  }
  return { form, note, attributes }
}

const wikipediaFaro = addReference('faro-di-murano-wikipedia', 'Wikipedia (it) · Faro di Murano', 'Wikipedia',
  'https://it.wikipedia.org/wiki/Faro_di_Murano', {
    acquisition: 'inspected', rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
    limits: bi('Gives the stone tower 35 m, its Istrian stone, the black bands near the top and the glass lantern, and has it working in 1934; it cites no survey for the height.',
      'Dà alla torre in pietra 35 m, la pietra d’Istria, le fasce nere verso la sommità e la lanterna di vetro, e la dice in funzione nel 1934; non cita un rilievo per l’altezza.'),
  })
const burFaro = addReference('bur-faro-murano', 'Regione Veneto · Venezia, Isola di Murano, Faro (BUR no. 8, 2020)', 'Regione del Veneto',
  'https://bur.regione.veneto.it/BurvServices/pubblica/burvGalleryDettaglio.aspx?id=1057', {
    acquisition: 'inspected',
    limits: bi('Dates the timber, iron (1912) and stone (1936) towers; the encyclopedia has the stone tower working in 1934.',
      'Data le torri in legno, in ferro (1912) e in pietra (1936); l’enciclopedia dice la torre in pietra in funzione nel 1934.'),
  })

function lighthouseRecord() {
  const form = bi('Murano lighthouse', 'Faro di Murano')
  const note = bi('The Istrian-stone lighthouse that the engineer Mario Moro built in 1934–1936 on the bank facing the lagoon, farther out than the iron tower of 1912, whose site is not known and which is not drawn.',
    'Il faro in pietra d’Istria costruito dall’ingegnere Mario Moro nel 1934–1936 sulla riva verso la laguna, più in fuori della torre in ferro del 1912, il cui sito non è noto e che non è disegnata.')
  const attributes = {
    position: { grade: 'C', sourceIds: [outline, wikipediaFaro], note: bi('On the 2010 survey outline of the tower.', 'Sulla sagoma del rilievo del 2010 della torre.') },
    footprint: { grade: 'C', sourceIds: [outline], note: bi('The round 5.8 m outline of the 2010 survey.', 'La sagoma rotonda di 5,8 m del rilievo del 2010.') },
    height: { grade: 'C', sourceIds: [wikipediaFaro], note: bi('35 m in all, as the encyclopedia gives it without a survey; the levels of the gallery and lantern are scaled from its description.', '35 m in tutto, come li dà l’enciclopedia senza un rilievo; le quote del ballatoio e della lanterna sono scalate dalla sua descrizione.') },
    roof: { grade: 'C', sourceIds: [wikipediaFaro], note: bi('A glass lantern under a low cap, from the encyclopedia’s description.', 'Una lanterna di vetro sotto una bassa copertura, dalla descrizione dell’enciclopedia.') },
    appearance: { grade: 'C', sourceIds: [wikipediaFaro], note: bi('Istrian stone with two black bands near the top, as described; their exact heights and the reliefs over the door are not drawn.', 'Pietra d’Istria con due fasce nere verso la sommità, come descritto; le quote esatte delle fasce e i rilievi sopra la porta non sono disegnati.') },
    date: { grade: 'C', sourceIds: [wikipediaFaro, burFaro], note: bi('Built in 1934–1936: the encyclopedia has it working in 1934 and the regional record dates it 1936.', 'Costruito nel 1934–1936: l’enciclopedia lo dice in funzione nel 1934 e la scheda regionale lo data 1936.') },
  }
  return { form, note, attributes }
}

/** The evidence record of the church, the tower or the lighthouse in an edition from 1500 to Today. */
export function muranoDonatoEvidence(/** @type {string} */ eraId, /** @type {string} */ id) {
  if (id === muranoLighthouseId && muranoLighthouseEras.includes(eraId)) {
    const { form, note, attributes } = lighthouseRecord()
    const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
    return { id, area: 'murano', state: 'present', events: [], form, note, attributes, sourceIds }
  }
  if (!Object.hasOwn(muranoDonatoStates, eraId) || ![muranoDonatoId, muranoCampanileId].includes(id)) return undefined
  const { form, note, attributes } = id === muranoDonatoId ? churchRecord(eraId) : campanileRecord(eraId)
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'murano', state: 'present', events: [], form, note, attributes, sourceIds }
}
