import { addReference, bilingual as bi } from './evidence-sources.js'

const controls = addReference('giudecca-c1863-bridge-controls', 'Giudecca · Canal crossings and junctions',
  'OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright', {
    rights: bi('ODbL 1.0', 'ODbL 1.0'),
    acquisition: 'inspected',
    limits: bi('Modern references for the approximate placement of Ettling’s plan.',
      'Riferimenti moderni per il posizionamento approssimativo della pianta di Ettling.'),
  })
const notice = addReference('giudecca-stucky-construction-1883', 'Gazzetta di Venezia · “Molino a vapore alla Giudecca”',
  '20 January 1883 · no. 19 · third edition · p. 2', 'https://archive.org/details/GV1883-01/page/n74/mode/1up', {
    acquisition: 'inspected',
    rights: bi('Public-domain newspaper text', 'Testo del giornale di pubblico dominio'),
    limits: bi('Reports the mill under construction at San Biagio in January 1883.',
      'Segnala il mulino in costruzione a San Biagio nel gennaio 1883.'),
  })
const reclamation = addReference('giudecca-sacca-fisola-reclamation-history', 'Conoscere Venezia · Sacca Fisola e Sacca San Biagio',
  'Local history', 'https://www.conoscerevenezia.it/?p=42565', {
    acquisition: 'inspected',
    limits: bi('A local account mentions plans from 1839 and 1840. The plans and the extent of any deposits remain unverified.',
      'Una ricostruzione storica locale menziona piante del 1839 e del 1840. Le piante e l’estensione di eventuali depositi restano da verificare.'),
  })
const position = bi('Three check points east of the alignment controls differ by 10 to 33 m. The western tip lies beyond those controls and has no independent accuracy estimate.',
  'Tre punti di verifica a est dei riferimenti di allineamento presentano scarti da 10 a 33 m. L’estremità occidentale è oltre quei riferimenti e manca di una stima indipendente della precisione.')
const date = bi('Ettling’s plan was published around 1863. The survey date is unknown.',
  'La pianta di Ettling fu pubblicata intorno al 1863. La data del rilievo è sconosciuta.')
const surfaceLimit = bi('The plan shows the surface in plan view. Its elevation and any roof details remain unknown.',
  'La pianta mostra la superficie vista dall’alto. Restano da verificare la sua quota e gli eventuali dettagli delle coperture.')
const groupAppearance = bi('The hatching indicates built ground. Wall materials, finishes and colours are unknown.',
  'Il tratteggio indica un’area edificata. Materiali, finiture e colori delle murature sono sconosciuti.')

function surface(label, note, footprint, appearance, sourceIds, grades) {
  const attributes = {
    position: { grade: grades.position, sourceIds: ['c1863', controls], note: position },
    footprint: { grade: grades.footprint, sourceIds, note: footprint },
    height: { grade: grades.height, sourceIds: ['c1863'], note: surfaceLimit },
    roof: { grade: grades.roof, sourceIds: ['c1863'], note: surfaceLimit },
    appearance: { grade: grades.appearance, sourceIds: ['c1863'], note: appearance },
    date: { grade: grades.date, sourceIds, note: date },
  }
  return { area: 'giudecca', first: 3, last: 3, label, note, sourceIds: [...new Set([...sourceIds, controls])],
    grades, attributes, events: [] }
}

const groundGrades = { position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'B', date: 'B' }
const groupGrades = { ...groundGrades, roof: 'D', appearance: 'D' }

export const giudecca1863Revisions = {
  'giudecca-c1863-san-biagio-shore': surface(
    bi('Western shore of San Biagio', 'Riva occidentale di San Biagio'),
    bi('Ettling shows a narrow strip with open plots south of the built compound. Its exact bank position remains uncertain.',
      'Ettling raffigura una stretta fascia di terreno con spazi aperti a sud del gruppo edilizio. La posizione esatta della riva resta incerta.'),
    bi('Ettling supplies the approximate shore outline. The selection is clipped to the existing scene’s dry ground, so the displayed bank still follows the atlas base.',
      'Ettling fornisce il contorno approssimativo della riva. La selezione è ritagliata sulla terra emersa della scena, quindi la riva visualizzata segue ancora la base dell’atlante.'),
    bi('The plan distinguishes the plots, bank and surrounding water. Display colours are conventional.',
      'La pianta distingue i lotti, la riva e le acque circostanti. I colori della mappa sono convenzionali.'),
    ['c1863', '1846', 'c1886'], groundGrades),
  'giudecca-c1863-san-biagio-front': surface(
    bi('San Biagio compound before the mill', 'Complesso di San Biagio prima del mulino'),
    bi('Ettling shows a built group and a small court. A contemporary notice reports work on Stucky’s mill in 1883.',
      'Ettling mostra un gruppo edilizio con un piccolo cortile. Una notizia dell’epoca segnala i lavori per il mulino Stucky nel 1883.'),
    bi('The hatching gives a group outline and a courtyard. The display clips the outline at the approximate water edge.',
      'Il tratteggio indica il contorno del gruppo e un cortile. La sagoma sulla mappa è ritagliata lungo il margine approssimativo dell’acqua.'),
    groupAppearance, ['c1863', notice, 'c1886'], groupGrades),
  'giudecca-c1863-convertite-front': surface(
    bi('Built group on the Convertite quay', 'Gruppo edilizio sulla riva delle Convertite'),
    bi('The quay front and its rear returns are visible in Ettling’s plan. Several adjoining atlas volumes are schematic.',
      'Il fronte sulla riva e i corpi sul retro sono visibili nella pianta di Ettling. Vari volumi adiacenti dell’atlante sono schematici.'),
    bi('The display follows the principal hatch, clipped at the water edge. Small divisions and outbuildings are unresolved.',
      'La sagoma segue il tratteggio principale, ritagliato al margine dell’acqua. Suddivisioni minori e annessi restano incerti.'),
    groupAppearance, ['c1863', '1846'], groupGrades),
  'giudecca-c1863-offshore-water': surface(
    bi('Water west of San Biagio', 'Acque a ovest di San Biagio'),
    bi('Ettling depicts open water where Wagner & Debes later shows two separate reclaimed patches. The extent and tidal exposure of deposits mentioned in a later account of 1839–1840 remain unknown.',
      'Ettling raffigura acque aperte dove Wagner e Debes mostrano in seguito due lembi di bonifica separati. L’estensione e l’esposizione alla marea dei depositi menzionati in una ricostruzione successiva per il 1839–1840 restano sconosciute.'),
    bi('The selectable area is a study window around the later patches within the existing water surface.',
      'L’area selezionabile è una finestra di studio intorno ai lembi successivi, entro la superficie d’acqua già rappresentata.'),
    bi('The two plates distinguish water from dry land at guidebook scale. The depth and tidal state remain unknown.',
      'Le due piante distinguono l’acqua dalla terra emersa alla scala di una guida. Profondità e stato della marea restano sconosciuti.'),
    ['c1863', '1846', 'c1886', reclamation], { ...groundGrades, height: 'N' }),
}
