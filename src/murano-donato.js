import maplibregl from 'maplibre-gl'

const bi = (en, it) => ({ en, it })
export const donatoId = 'medieval-murano-donato-apse'
export const donatoBlocksId = 'medieval-murano-donato-blocks'
/** @type {[number, number]} */
export const donatoAnchor = [12.357391, 45.4574686]
export const donatoBearing = 89.7
// Plan of the body behind the apse, in metres: x across the church, y along its axis, the apse plinth at 0. The transept
// does not project beyond the aisles (Rahtgens 1903, p. 42). The width follows the standing outline (survey of 2010) and
// takes in the buttresses: his fig. 3 reads about 22.3 m between the aisle wall faces and 23.9 m over the transept
// buttresses. Length and transept follow figs. 3a and 5 within a metre (research/notes/city/islands-murano.md).
export const naveWidth = 24.1
export const naveLength = 37.6
/** @type {[number, number]} */
export const donatoTransept = [-17.8, -8.9]
// The high choir ends about 6.3 m behind the plinth's front, against 4.35 m for the side chapels: a reading of
// Forcellini's drawings of 1862 (Rahtgens, figs. 3a and 5a-7a), carried back at C. The editions from 1500 keep one plane.
export const donatoChoir = { half: 6.1, east: -1.95 }
// Wall heads and ridges above the ground, read on Rahtgens' figs. 4 and 4a (p. 16). They equal the editions from 1500
// (murano-donato-editions.js); the building of 1141 keeps them by inference.
export const donatoLevels = {
  aisleEaves: 7.1, aisleRidge: 10, naveEaves: 14.3, naveApex: 17.1, transeptEaves: 14.2, transeptApex: 17,
}
export const donatoBrickColour = '#a28761'
export const donatoEras = ['c1160', 'c1200', 'c1346']

export const donato1200Note = bi(
  'The Romanesque apse has seven lower blind niches and an open upper gallery. Position and date (C) carry the surviving apse back: the outline is registered on the standing church, and Dorigo assigns the apse arcading to the Romanesque rebuilding. Ruskin recorded yellow and red brick, marble shafts and the pattern of the lower inlaid band before the nineteenth-century works. The model simplifies the trim and uses approximate colours and heights. Rahtgens assigns the nave, choir and transept to one building of the first half of the twelfth century. The 24.1 × 37.6 m body takes the standing outline, buttresses included. His elevations give aisle walls of 7.1 m, nave walls of 14.3 m and a transept of 14.2 m, which does not project beyond the aisles (height C). The high choir gable stands about 1.95 m behind the chapel fronts, and the apse roof runs back to it, as read on the survey of 1862 (C). The roofs follow the surveyed gables and lean-tos (roof C); he dates the roof timbers to the fourteenth or fifteenth century, so the first pitch is inferred. He also records early blind arches, windows and a zigzag frieze on the transept; the model leaves these walls plain (appearance C). The original finish of the upper band and the medieval railing remain uncertain.',
  'L’abside romanica presenta sette nicchie cieche inferiori e una loggia aperta. Posizione e data (C) riportano indietro l’abside conservata: il perimetro è collocato sulla chiesa esistente e Dorigo attribuisce la partitura ad archi dell’abside alla ricostruzione romanica. Prima dei lavori ottocenteschi Ruskin documentò i laterizi gialli e rossi, i fusti marmorei e la disposizione degli intarsi della fascia inferiore. Il modello semplifica i dettagli decorativi e usa tinte e altezze indicative. Rahtgens attribuisce navata, coro e transetto a un’unica costruzione della prima metà del XII secolo. Il corpo di 24,1 × 37,6 m riprende il perimetro attuale, contrafforti compresi. I suoi prospetti danno muri di 7,1 m nelle navatelle e di 14,3 m nella navata, e un transetto di 14,2 m che non sporge dalle navatelle (altezza C). Il timpano del coro alto è arretrato di circa 1,95 m rispetto alle fronti delle cappelle e la copertura dell’abside vi si appoggia, come si legge nel rilievo del 1862 (C). Le coperture seguono le falde rilevate (copertura C); egli data le capriate al XIV o XV secolo, perciò la pendenza originaria è dedotta. Documenta inoltre arcate cieche, finestre e un fregio a zigzag antichi sul transetto; il modello lascia lisci questi muri (aspetto C). Restano incerte la finitura originaria della fascia superiore e la balaustra medievale.',
)
export const donatoPavement = {
  label: bi('Interior mosaic pavement', 'Pavimento musivo interno'),
  note: bi(
    'The inscription dates the pavement to September 1141. Its presence around 1200 is documented (B). The pavement includes opus sectile and opus tessellatum in coloured stone and glass paste. It was lifted and relaid in sections in 1973–1978. The complete medieval layout and level remain uncertain. The scene depicts the exterior, dated from architectural evidence.',
    'L’iscrizione data il pavimento al settembre 1141. La sua presenza intorno al 1200 è documentata (B). Il pavimento comprende opus sectile e opus tessellatum in pietre colorate e pasta vitrea. Fu rimosso e ricollocato in sezioni fra il 1973 e il 1978. Restano incerti l’impianto medievale completo e la quota del pavimento. La scena mostra l’esterno, datato sulla base delle testimonianze architettoniche.',
  ),
}

// Ruskin measured each plinth face. Plate I, fig. 6 turns the faces through
// roughly one sixteenth of a circle at each joint. Coordinates are x across
// the church and y along its axis, with the canal at positive y.
export const donatoPlinth = [[0, 0]]
for (const [i, inches] of [79, 91, 89, 94, 89, 92, 82].entries()) {
  const turn = (3 - i) * Math.PI / 8
  const [x, y] = donatoPlinth.at(-1)
  donatoPlinth.push([x + inches * 0.0254 * Math.cos(turn), y + inches * 0.0254 * Math.sin(turn)])
}
const centreX = (donatoPlinth[3][0] + donatoPlinth[4][0]) / 2
for (const point of donatoPlinth) point[0] -= centreX

const halfWidth = naveWidth / 2
const outline = [[-halfWidth, -naveLength], [halfWidth, -naveLength],
  [halfWidth, 0], ...[...donatoPlinth].reverse(), [-halfWidth, 0], [-halfWidth, -naveLength]]
const origin = maplibregl.MercatorCoordinate.fromLngLat(donatoAnchor)
const scale = origin.meterInMercatorCoordinateUnits()
const angle = donatoBearing * Math.PI / 180
const footprint = outline.map(([x, y]) => new maplibregl.MercatorCoordinate(
  origin.x + (x * Math.cos(angle) + y * Math.sin(angle)) * scale,
  origin.y + (x * Math.sin(angle) - y * Math.cos(angle)) * scale,
).toLngLat().toArray())

/**
 * Nave, choir, aisles and transept of the twelfth-century church as plain walls and roofs, behind the apse of early-donato.js.
 * @param {import('./landmark-geometry.js').LandmarkGeometry} model @param {string} wall @param {string} roof
 */
export function donatoBody(model, wall, roof) {
  const { aisleEaves, aisleRidge, naveEaves, naveApex, transeptEaves, transeptApex } = donatoLevels
  const [west, east] = donatoTransept
  const nave = donatoChoir.half
  model.box(0, -naveLength / 2, 0, naveWidth, naveLength, aisleEaves, wall)
  // The main ridge runs unbroken from the west front to the choir gable (Rahtgens, figs. 5–7) and crosses the transept's.
  model.gable(0, (donatoChoir.east - naveLength) / 2, naveEaves, nave * 2 + 0.6, naveLength + donatoChoir.east, naveApex - naveEaves, wall, roof)
  // The nave lies west of the transept and the choir east of it. The choir's high walls stop short of its chapels.
  for (const [start, end] of [[-naveLength, west], [east, 0]]) {
    const centre = (start + end) / 2
    const length = end - start
    const highEnd = Math.min(end, donatoChoir.east)
    model.box(0, (start + highEnd) / 2, aisleEaves, nave * 2, highEnd - start, naveEaves - aisleEaves, wall)
    for (const side of [-1, 1]) {
      model.profile([[side * nave, aisleEaves], [side * (halfWidth + 0.3), aisleEaves], [side * nave, aisleRidge]], centre, length, wall, roof)
    }
  }
  model.box(0, (west + east) / 2, aisleEaves, naveWidth, east - west, transeptEaves - aisleEaves, wall)
  // The transept ridge runs across the church.
  model.profile([[west - 0.3, transeptEaves], [east + 0.3, transeptEaves], [(west + east) / 2, transeptApex]],
    0, naveWidth + 0.6, wall, roof, Math.PI / 2)
}

const citeOnly = bi('Citation only.', 'Solo citazione.')
export const donatoPacket = {
  sources: {
    dorigo: {
      title: bi('Wladimiro Dorigo · The Romanesque apse', 'Wladimiro Dorigo · L’abside romanica'),
      url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      rights: citeOnly,
      note: bi('Attributes the superimposed arches of the external apse to the Romanesque rebuilding.',
        'Attribuisce alla ricostruzione romanica la partitura ad archi sovrapposti dell’abside esterna.'),
    },
    ruskin: {
      title: bi('John Ruskin · Stones of Venice, II (1853), ch. III, §§13–33, pl. I and appendix 6',
        'John Ruskin · Le pietre di Venezia, II (1853), cap. III, §§13–33, tav. I e appendice 6'),
      url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/texts/vol10/vol10p47.html',
      rights: citeOnly,
      note: bi('Records seven plinth faces of 2.01–2.39 m, lower marble shafts about 1.68 m tall, and two orders of brick arches. The lower frieze carries marble inlay. The original finish of the upper recesses was already uncertain.',
        'Registra sette lati del basamento di 2,01–2,39 m, fusti marmorei inferiori alti circa 1,68 m e due ordini di archi in laterizio. Il fregio inferiore ha intarsi marmorei. La finitura originaria degli incavi superiori era già incerta.'),
    },
    rahtgens: {
      title: bi('Hugo Rahtgens · S. Donato zu Murano (1903), pp. 11, 14–24, 42–44, 51, 60, 71–75 and 96',
        'Hugo Rahtgens · S. Donato zu Murano (1903), pp. 11, 14–24, 42–44, 51, 60, 71–75 e 96'),
      url: 'https://archive.org/details/sdonatozumuranou00raht',
      rights: citeOnly,
      note: bi('Prints Forcellini’s survey of 1862 beside the church after the works of 1858–1873, which rebuilt the nave and much of the transept. Finds nave, choir and transept inseparable in date. The early apse follows the 1862 elevations (figs. 5a–7a), with a gallery floor about 5.6 m and a cornice about 9.7 m above the ground.',
        'Pubblica il rilievo di Forcellini del 1862 accanto alla chiesa dopo i lavori del 1858–1873, che ricostruirono la navata e gran parte del transetto. Giudica navata, coro e transetto inseparabili per datazione. L’abside delle prime edizioni segue i prospetti del 1862 (figg. 5a–7a), con il piano della loggia a circa 5,6 m e il cornicione a circa 9,7 m dal suolo.'),
    },
    ponti: {
      title: bi('Carlo Ponti · Apse of Santi Maria e Donato, 1860–70 (Getty Museum)',
        'Carlo Ponti · Abside dei Santi Maria e Donato, 1860–70 (Getty Museum)'),
      url: 'https://www.getty.edu/art/collection/object/104AYM',
      rights: citeOnly,
      note: bi('The photograph falls around the nineteenth-century works. The editions from 1500 use the shaft height to estimate about 5 m to the gallery floor and 9 m to the cornice.',
        'La fotografia risale agli anni dei lavori ottocenteschi. Nelle edizioni dal 1500 l’altezza dei fusti serve a stimare circa 5 m fino al piano della loggia e 9 m fino al cornicione.'),
    },
    rossi: {
      title: bi('Maria Cristina Rossi · The nineteenth-century restorations (journal record)',
        'Maria Cristina Rossi · I restauri ottocenteschi (scheda della rivista)'),
      url: 'https://www.olschki.it/libro/A12202201/toc/9063',
      rights: citeOnly,
    },
    pavement: {
      title: bi('Save Venice · The mosaic pavement', 'Save Venice · Il mosaico pavimentale'),
      url: 'https://www.savevenice.org/project/mosaic-floor-of-the-church-of-santa-maria-and-san-donato',
      rights: citeOnly,
      note: bi('The inscription dates the pavement to September 1141. The dating of the exterior follows the architectural evidence.',
        'L’iscrizione data il pavimento al settembre 1141. La datazione dell’esterno si basa sulle testimonianze architettoniche.'),
    },
    locator: {
      title: bi('OpenStreetMap · Present church outline', 'OpenStreetMap · Sagoma attuale della chiesa'),
      url: 'https://www.openstreetmap.org/way/142023249',
      rights: bi('© OpenStreetMap contributors; Open Database License 1.0.', '© contributori OpenStreetMap; Open Database License 1.0.'),
      note: bi('Registers the church axis and the outer edge of the apse against the surviving plan.',
        'Colloca l’asse della chiesa e il limite esterno dell’abside sulla pianta conservata.'),
    },
  },
  features: [{
    geometry: { type: 'Polygon', coordinates: [footprint] },
    properties: {
      id: donatoId,
      eras: donatoEras,
      kind: 'building',
      height: donatoLevels.naveApex,
      label: bi('Santi Maria e Donato · Canal-facing apse', 'Santi Maria e Donato · Abside sul canale'),
      note: bi(
        'Both editions show the Romanesque apse with seven lower niches and an open upper gallery. Position and date (C) carry the surviving apse back: the outline is registered on the standing church, and Dorigo assigns the apse arcading to the Romanesque rebuilding. Brick and marble are documented (B). The ochre, red and pale tones are approximate (C). Rahtgens assigns the nave, choir and transept to one building of the first half of the twelfth century. The 24.1 × 37.6 m body takes the standing outline, buttresses included. His elevations give aisle walls of 7.1 m, nave walls of 14.3 m and a transept of 14.2 m, which does not project beyond the aisles (height C). The high choir gable stands about 1.95 m behind the chapel fronts, and the apse roof runs back to it, as read on the survey of 1862 (C). The roofs follow the surveyed gables and lean-tos (roof C); he dates the roof timbers to the fourteenth or fifteenth century, so the first pitch is inferred. He records early blind arches and windows on the transept, which the model leaves plain (appearance C). Gallery railing and individual inlays are unresolved in these editions.',
        'Entrambe le edizioni mostrano l’abside romanica con sette nicchie inferiori e una loggia aperta. Posizione e data (C) riportano indietro l’abside conservata: il perimetro è collocato sulla chiesa esistente e Dorigo attribuisce la partitura ad archi dell’abside alla ricostruzione romanica. Laterizio e marmo sono documentati (B). I toni ocra, rossi e chiari sono indicativi (C). Rahtgens attribuisce navata, coro e transetto a un’unica costruzione della prima metà del XII secolo. Il corpo di 24,1 × 37,6 m riprende il perimetro attuale, contrafforti compresi. I suoi prospetti danno muri di 7,1 m nelle navatelle e di 14,3 m nella navata, e un transetto di 14,2 m che non sporge dalle navatelle (altezza C). Il timpano del coro alto è arretrato di circa 1,95 m rispetto alle fronti delle cappelle e la copertura dell’abside vi si appoggia, come si legge nel rilievo del 1862 (C). Le coperture seguono le falde rilevate (copertura C); egli data le capriate al XIV o XV secolo, perciò la pendenza originaria è dedotta. Documenta arcate cieche e finestre antiche sul transetto, che il modello lascia liscio (aspetto C). Balaustra della loggia e singoli intarsi restano incerti per queste date.',
      ),
      grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
      sourceIds: ['dorigo', 'ruskin', 'rahtgens', 'ponti', 'rossi', 'pavement', 'locator'],
      site: 'medieval-murano-glass',
    },
  }],
}
