import maplibregl from 'maplibre-gl'

export const sanNicoloId = 'medieval-lido-san-nicolo-church'
export const sanNicoloGroundId = 'medieval-lido-san-nicolo-church-ground'
export const sanNicoloEras = ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']
// The editions whose Lido shore holds the whole basilica, so that no support patch is drawn.
const shoreEras = ['c1100', 'c1120', 'c1160']
// Centre of the west front, fitted to the surviving south arcade. Local +y runs toward the apses.
export const sanNicoloFront = /** @type {[number, number]} */ ([12.381530, 45.427920])
export const sanNicoloBearing = 86
export const sanNicoloLength = 17.5
export const sanNicoloAisles = [
  { centre: 5.25, radius: 1.75 },
  { centre: 0, radius: 3.5 },
  { centre: -5.25, radius: 1.75 },
]

export function sanNicoloApse(centre, radius) {
  return Array.from({ length: 17 }, (_, step) => {
    const angle = Math.PI * step / 16
    return [centre + radius * Math.cos(angle), sanNicoloLength + radius * Math.sin(angle)]
  })
}

const front = maplibregl.MercatorCoordinate.fromLngLat(sanNicoloFront)
const bearing = sanNicoloBearing * Math.PI / 180
const metres = front.meterInMercatorCoordinateUnits()
const mapPoint = ([x, y]) => new maplibregl.MercatorCoordinate(
  front.x + metres * (x * Math.cos(bearing) + y * Math.sin(bearing)),
  front.y + metres * (x * Math.sin(bearing) - y * Math.cos(bearing)),
).toLngLat().toArray()
const outline = [[-7, 0], [7, 0], ...sanNicoloAisles.flatMap(({ centre, radius }, index) =>
  sanNicoloApse(centre, radius).slice(index === 0 ? 0 : 1)), [-7, 0]]

export const sanNicoloSurvey = {
  title: {
    en: 'Lazzaretto et al., San Nicolò del Lido (2025), pp. 2990–2993, figs. 3–6',
    it: 'Lazzaretto et al., San Nicolò del Lido (2025), pp. 2990–2993, figg. 3–6',
  },
  kind: 'study',
  url: 'https://doi.org/10.3280/oa-1430-c910',
  note: {
    en: 'Compares the 1982 excavation plan with the 2024 laser survey of surviving wall fabric.',
    it: 'Confronta la pianta dello scavo del 1982 con il rilievo laser del 2024 delle murature superstiti.',
  },
  rights: 'Citation and reported measurements only. The published figures and model retain their original rights.',
}

/** @type {Partial<import('./period-materials.js').Appearance>} */
const sanNicoloAppearance = {
  wall: { value: 'reused-roman-brick', grade: 'C', sourceIds: ['san-nicolo-survey'], note: {
    en: 'The survey identifies reused Roman brick above the surviving arcade. Its use and colour across the exterior are inferred.',
    it: 'Il rilievo identifica laterizi romani di reimpiego sopra l’arcata superstite. La loro estensione e la tinta dei prospetti sono ipotetiche.',
  } },
}

// The roof's covering in each edition. The beam seats of the survey support a higher central roof; its covering is inferred
// from the lagoon's other churches of the date: reused Roman flanged tiles before the kilns of 1197, curved clay tiles after.
/** @type {import('./period-materials.js').Appearance['roof']} */
const flangedRoof = { value: 'roman-flanged-roof-tile', grade: 'C', sourceIds: ['san-nicolo-survey', 'altinum-late-church'], note: {
  en: 'Beam seats support a higher central roof. The survey finds reused Roman brick above the arcade, and the atlas dates the curved tiles of the lagoon’s kilns from 1197, so the roof of 1053–1063 is drawn in reused Roman flanged tiles, as at Altinum’s late hall and Torcello at c. 1100. The pitch and the apse coverings are illustrative.',
  it: 'Gli appoggi delle travi indicano una copertura centrale più alta. Il rilievo trova laterizi romani di reimpiego sopra l’arcata, e l’atlante data i coppi delle fornaci lagunari dal 1197, perciò il tetto del 1053–1063 è reso con tegole romane ad alette di reimpiego, come nell’aula tarda di Altino e a Torcello intorno al 1100. Pendenza e coperture delle absidi sono indicative.',
} }
/** @type {Record<string, import('./period-materials.js').Appearance['roof']>} */
const sanNicoloRoofs = {
  c1100: flangedRoof,
  c1120: flangedRoof,
  c1160: flangedRoof,
  ...Object.fromEntries(['c1200', 'c1346'].map(eraId => [eraId, { value: 'clay-roof-tile', grade: 'C',
    sourceIds: ['san-nicolo-survey', 'torcello-cathedral-iccd'], note: {
      en: 'Beam seats support a higher central roof. From 1197 the lagoon’s kilns make curved clay tiles, which the surviving medieval churches of the lagoon carry, as the heritage catalogue records at Torcello, so the roof is drawn in them. The pitch and the apse coverings are illustrative.',
      it: 'Gli appoggi delle travi indicano una copertura centrale più alta. Dal 1197 le fornaci lagunari producono coppi, che portano le chiese medievali superstiti della laguna, come il catalogo dei beni culturali registra a Torcello, perciò il tetto è reso in coppi. Pendenza e coperture delle absidi sono indicative.',
    } }])),
}

/** The basilica's appearance in an edition. @param {string} eraId @returns {Partial<import('./period-materials.js').Appearance>} */
export const sanNicoloAppearanceFor = eraId => ({ ...sanNicoloAppearance, roof: sanNicoloRoofs[eraId] })

export const sanNicoloPacket = {
  sources: {
    'san-nicolo-survey': sanNicoloSurvey,
    'san-nicolo-history': {
      title: 'Bernardello and Merlo, Nuovi metodi per l’analisi storica (2021), pp. 69–75',
      url: 'https://ateneoveneto.org/wp-content/uploads/2023/06/Ateneo_Veneto_3_CCVIII_20_2_Bernardello-Merlo.pdf',
      note: {
        en: 'South of the basilica’s apses, an east wing probably stood. It may have housed the kitchens and refectory. A contract of 1496 called for the east wing to be extended southwards to house a refectory. The authors describe access to the garden from the north but give no plot outline for c. 1120. The map omits both the wing and the garden. They infer a western service range supplied from a nearby boathouse channel (cavana), within a phase running from the 11th to the first half of the 15th century. No dated record places the channel at c. 1100, so boat access then is a hypothesis.',
        it: 'A sud delle absidi è probabile che sorgesse un’ala orientale. Forse ospitava le cucine e il refettorio. Un contratto del 1496 prevedeva di prolungare l’ala orientale verso sud per costruirvi un refettorio. Le autrici descrivono l’accesso all’orto da nord ma non ne indicano i confini per il 1120 circa. La mappa omette sia l’ala sia l’orto. Ipotizzano un corpo occidentale di servizio rifornito da una vicina cavana, in una fase compresa tra l’XI secolo e la prima metà del XV. Nessun documento datato attesta la cavana intorno al 1100, perciò l’accesso in barca a quella data resta un’ipotesi.',
      },
      rights: 'Citation only. Text and images retain their original rights.',
    },
    'translatio-nicolai-278': {
      title: {
        en: 'Monachus anonymus Littorensis, translation of St Nicholas, chapters 44–45, pp. 278–280, with the editors’ note a on p. 280 (Recueil des historiens des croisades, Historiens occidentaux V, 1895)',
        it: 'Monachus anonymus Littorensis, traslazione di san Nicola, capitoli 44–45, pp. 278–280, con la nota a dei curatori a p. 280 (Recueil des historiens des croisades, Historiens occidentaux V, 1895)',
      },
      url: 'https://archive.org/details/ldpd_10824499_000/page/n435/mode/1up',
      note: {
        en: 'Reports a strong tower built for the relics after they arrived in December 1100. Only the chapter title gives a place, “in ecclesia S. Nicolai”. The editors doubt the tower.',
        it: 'Riferisce di una torre fortificata costruita per le reliquie dopo il loro arrivo nel dicembre 1100. Solo il titolo del capitolo indica un luogo, “in ecclesia S. Nicolai”. I curatori dubitano della torre.',
      },
      rights: 'Citation only.',
    },
    'corner-1758-san-nicolo': {
      title: {
        en: 'Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (1758), p. 57',
        it: 'Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (1758), p. 57',
      },
      url: 'https://archive.org/details/notiziestoriched00corn/page/n102/mode/1up',
      note: {
        en: 'Reports the Great Council’s repair decree of 1316 and says the works were finished before the relics were inspected on 3 May 1347. Corner names no part of the building. The decree itself has not been read.',
        it: 'Riferisce il decreto di riparazione del Maggior Consiglio del 1316 e dice i lavori conclusi prima della ricognizione delle reliquie del 3 maggio 1347. Corner non nomina alcuna parte dell’edificio. Il decreto non è stato letto.',
      },
      rights: 'Public-domain printed study. Citation only.',
    },
    'paolino-san-nicolo': {
      title: {
        en: 'Biblioteca Nazionale Marciana, Fra Paolino, Marc. Lat. Z. 399 (=1610), fol. 7r',
        it: 'Biblioteca Nazionale Marciana, fra Paolino, Marc. Lat. Z. 399 (=1610), c. 7r',
      },
      url: 'https://www.internetculturale.it/jmms/iccuviewer/iccu.jsp?id=oai%3A193.206.197.121%3A18%3AVE0049%3ACSTOR.243.14917&mode=all&teca=marciana',
      note: {
        en: 'Evidence for c. 1346 only. The label “s. Nico” marks a building with a separate tower. The drawing’s date is disputed, between the 1320s and c. 1346. It does not date a tower at c. 1200 or earlier.',
        it: 'Vale solo per il 1346 circa. La scritta “s. Nico” indica un edificio con una torre separata. La datazione del disegno è discussa, tra gli anni Venti del Trecento e il 1346 circa. Non data una torre al 1200 circa o prima.',
      },
      rights: 'Manuscript catalogue and viewer. Citation only.',
    },
    'san-nicolo-registration': {
      title: '© OpenStreetMap contributors · Monastery outline, way 140950720',
      url: 'https://www.openstreetmap.org/way/140950720',
      rights: 'Open Database License 1.0. Modern reference for the approximate position and bearing.',
    },
  },
  features: [{
    // The east end extends past the schematic precinct. Supply only the local building ground. At c. 1100, c. 1120 and c. 1160 the
    // terrain's San Nicolò shore holds the whole basilica, so the patch is drawn only with the precinct of c. 1200 and c. 1346.
    geometry: { type: 'Polygon', coordinates: [[[-9, -2], [9, -2], [9, 23], [-9, 23], [-9, -2]].map(mapPoint)] },
    properties: {
      id: sanNicoloGroundId,
      eras: sanNicoloEras.filter(eraId => !shoreEras.includes(eraId)),
      site: 'medieval-lido-mainland',
      kind: 'land',
      height: 0,
      label: { en: 'Ground beneath the Romanesque basilica', it: 'Terreno della basilica romanica' },
      note: {
        en: 'A narrow ground patch joins the surveyed basilica site to the schematic monastery ground. The historical ground level and the shape of the shore are unresolved.',
        it: 'Una stretta area di appoggio collega il sito rilevato della basilica al terreno schematico del monastero. La quota storica del suolo e il profilo della riva restano incerti.',
      },
      grades: { position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'C' },
      sourceIds: ['san-nicolo-survey', 'san-nicolo-registration'],
    },
  }, {
    geometry: { type: 'Polygon', coordinates: [outline.map(mapPoint)] },
    properties: {
      id: sanNicoloId,
      eras: sanNicoloEras,
      site: 'medieval-lido-mainland',
      kind: 'building',
      height: 11,
      label: { en: 'San Nicolò al Lido · Romanesque basilica', it: 'San Nicolò al Lido · basilica romanica' },
      note: {
        en: 'The 1982 excavation and 2024 survey locate the 11th-century basilica by its surviving south arcade, built into the north wall of the later monastery. Parts of the south and central apse foundations survive. The north apse completes the inferred plan. The same simplified form serves c. 1200 and c. 1346. For c. 1200, the only record of a tower we have found is the Lido monk’s account of one built for the relics after December 1100. Its editors doubt it, and it gives no usable position. For c. 1346, Fra Paolino’s plan marks San Nicolò with a building and a separate tower. The symbol gives no surveyed position, plan or height and is not evidence for c. 1200. No tower is drawn in either edition. Corner reports that the Great Council ordered the church and monastery repaired in 1316. The parts repaired are unknown, so the model shows no change. The portico and the rest of the monastery are omitted. The present church was built separately in 1627–1628.',
        it: 'Lo scavo del 1982 e il rilievo del 2024 localizzano la basilica dell’XI secolo grazie all’arcata meridionale superstite, inglobata nella parete nord del monastero successivo. Si conservano parti delle fondazioni dell’abside sud e di quella centrale. L’abside nord completa la pianta ipotetica. La stessa forma semplificata è proposta per il 1200 e il 1346 circa. Per il 1200 circa, l’unica notizia di una torre che abbiamo trovato è il racconto del monaco del Lido, che la dice costruita per le reliquie dopo il dicembre 1100. I curatori ne dubitano e il testo non dà una posizione utilizzabile. Per il 1346 circa, la pianta di fra Paolino indica San Nicolò con un edificio e una torre separata. Il simbolo non fornisce posizione rilevata, pianta o altezza e non vale come prova per il 1200 circa. Nessuna torre è disegnata nelle due edizioni. Corner riferisce che nel 1316 il Maggior Consiglio ordinò di riparare chiesa e monastero. Non si sa quali parti furono riparate, perciò il modello non mostra cambiamenti. Il portico e il resto del monastero sono omessi. La chiesa attuale sorse in un’altra posizione nel 1627–1628.',
      },
      grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
      sourceIds: ['san-nicolo-survey', 'san-nicolo-history', 'translatio-nicolai-278', 'corner-1758-san-nicolo', 'paolino-san-nicolo', 'san-nicolo-registration'],
    },
  }],
}
