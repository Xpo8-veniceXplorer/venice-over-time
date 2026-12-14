import maplibregl from 'maplibre-gl'

const bi = (en, it) => ({ en, it })
export const donatoId = 'medieval-murano-donato-apse'
export const donatoBlocksId = 'medieval-murano-donato-blocks'
/** @type {[number, number]} */
export const donatoAnchor = [12.357391, 45.4574686]
export const donatoBearing = 89.7
export const naveWidth = 23
export const naveLength = 37
export const donatoBrickColour = '#a28761'
export const donatoEras = ['c1160', 'c1200', 'c1346']

export const donato1200Note = bi(
  'The Romanesque apse has seven lower blind niches and an open upper gallery. Position and date (C) carry the surviving apse back: the outline is registered on the standing church, and Dorigo assigns the apse arcading to the Romanesque rebuilding. Ruskin recorded yellow and red brick, marble shafts and the pattern of the lower inlaid band before the nineteenth-century works. The model simplifies the trim and uses approximate colours and heights. Behind the apse the 23 × 37 m body is drawn as the three-aisled basilica that Ruskin’s plan identifies, its walls plain masses in the apse’s brick, since no record gives their doors and windows in 1141 or by 1200 (appearance C). Its roofs are carried back from the standing church (roof C): the low cone over the apse, a gable over the nave and lean-tos over the aisles, the roofs of the lagoon’s three-aisled churches. The window arrangement, the original finish of the upper band and the medieval railing remain uncertain.',
  'L’abside romanica presenta sette nicchie cieche inferiori e una loggia aperta. Posizione e data (C) riportano indietro l’abside conservata: il perimetro è collocato sulla chiesa esistente e Dorigo attribuisce la partitura ad archi dell’abside alla ricostruzione romanica. Prima dei lavori ottocenteschi Ruskin documentò i laterizi gialli e rossi, i fusti marmorei e la disposizione degli intarsi della fascia inferiore. Il modello semplifica i dettagli decorativi e usa tinte e altezze indicative. Dietro l’abside il corpo di 23 × 37 m è disegnato come la basilica a tre navate che la pianta di Ruskin individua, con i muri come masse lisce nel laterizio dell’abside, perché nessuna fonte ne dà porte e finestre nel 1141 o entro il 1200 (aspetto C). Le coperture sono riportate indietro dalla chiesa conservata (copertura C): il basso cono sopra l’abside, un tetto a due falde sulla navata e spioventi sulle navatelle, le coperture delle chiese lagunari a tre navate. Restano incerti la disposizione delle finestre, la finitura originaria della fascia superiore e la balaustra medievale.',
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
    ponti: {
      title: bi('Carlo Ponti · Apse of Santi Maria e Donato, 1860–70 (Getty Museum)',
        'Carlo Ponti · Abside dei Santi Maria e Donato, 1860–70 (Getty Museum)'),
      url: 'https://www.getty.edu/art/collection/object/104AYM',
      rights: citeOnly,
      note: bi('The photograph falls around the nineteenth-century works. The model uses the shaft height to estimate about 5 m to the gallery floor and 9 m to the cornice.',
        'La fotografia risale agli anni dei lavori ottocenteschi. L’altezza dei fusti serve a stimare circa 5 m fino al piano della loggia e 9 m fino alla gronda.'),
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
      height: 14.1,
      label: bi('Santi Maria e Donato · Canal-facing apse', 'Santi Maria e Donato · Abside sul canale'),
      note: bi(
        'Both editions show the Romanesque apse with seven lower niches and an open upper gallery. Position and date (C) carry the surviving apse back: the outline is registered on the standing church, and Dorigo assigns the apse arcading to the Romanesque rebuilding. Brick and marble are documented (B). The ochre, red and pale tones are approximate (C). The nave and aisle walls are plain masses in the apse’s brick, since no record gives their doors and windows (appearance C). Their roofs are carried back from the standing church and the three-aisled basilica that Ruskin’s plan identifies (roof C): the low cone over the apse, a gable over the nave and lean-tos over the aisles. Window openings, gallery railing and individual inlays are unresolved in these editions.',
        'Entrambe le edizioni mostrano l’abside romanica con sette nicchie inferiori e una loggia aperta. Posizione e data (C) riportano indietro l’abside conservata: il perimetro è collocato sulla chiesa esistente e Dorigo attribuisce la partitura ad archi dell’abside alla ricostruzione romanica. Laterizio e marmo sono documentati (B). I toni ocra, rossi e chiari sono indicativi (C). I muri della navata e delle navatelle sono masse lisce nel laterizio dell’abside, perché nessuna fonte ne dà porte e finestre (aspetto C). Le loro coperture sono riportate indietro dalla chiesa conservata e dalla basilica a tre navate che la pianta di Ruskin individua (copertura C): il basso cono sopra l’abside, un tetto a due falde sulla navata e spioventi sulle navatelle. Finestre, balaustra della loggia e singoli intarsi restano incerti per queste date.',
      ),
      grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
      sourceIds: ['dorigo', 'ruskin', 'ponti', 'rossi', 'pavement', 'locator'],
      site: 'medieval-murano-glass',
    },
  }],
}
