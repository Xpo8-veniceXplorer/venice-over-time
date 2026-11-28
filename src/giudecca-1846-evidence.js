import { addReference, bilingual as bi } from './evidence-sources.js'

function combatti(frame, item) {
  return addReference(`giudecca-combatti-1846-f${frame}`, `Bernardo e Gaetano Combatti · tavola ${frame}`,
    'Bibliothèque nationale de France · Cartes et plans · GE D-25454',
    `https://commons.wikimedia.org/?curid=${item}`, {
      depiction: bi('Surveyed on site in 1846', 'Rilievo sul posto nel 1846'),
      publication: bi('1847 issue', 'Edizione del 1847'),
      scale: bi('Approximately 1:3,300', 'Circa 1:3.300'),
      rights: bi('Commons reproduction marked public domain', 'Riproduzione su Commons contrassegnata come pubblico dominio'),
      acquisition: 'inspected',
      limits: bi('Engraved ground plan. Heights, roofs, materials and colours are unresolved.',
        'Pianta incisa. Altezze, coperture, materiali e colori restano da accertare.'),
    })
}

const f2 = combatti(2, 121225963)
const f3 = combatti(3, 121225966)
const controls = addReference('giudecca-1846-osm-controls', 'OpenStreetMap · Giudecca',
  'OpenStreetMap contributors',
  'https://www.openstreetmap.org/copyright', {
    rights: bi('ODbL 1.0', 'ODbL 1.0'),
    acquisition: 'inspected',
    limits: bi('Modern bridge, bank and church positions support approximate registration.',
      'Le posizioni attuali di ponti, rive e chiese permettono un allineamento approssimativo.'),
  })

function surface(label, source, position, footprint, note, planted = false) {
  const colour = planted ? bi(
    'The hatching distinguishes planted ground. The display uses a conventional garden colour.',
    'Il tratteggio distingue il terreno coltivato. La rappresentazione usa un colore convenzionale per gli orti.',
  ) : bi(
    'The plan depicts the group from above. Façade finishes, materials and colours remain unknown.',
    'La pianta raffigura il gruppo edilizio dall’alto. Finiture, materiali e colori delle facciate restano sconosciuti.',
  )
  return {
    area: 'giudecca', first: 2, last: 2, label, note, events: [],
    sourceIds: [source, controls],
    grades: { position: 'C', footprint: 'B', height: 'D', roof: planted ? 'N' : 'D', appearance: planted ? 'B' : 'D', date: 'B' },
    attributes: {
      position: { grade: 'C', sourceIds: [source, controls], note: position },
      footprint: { grade: 'B', sourceIds: [source], note: footprint },
      height: { grade: 'D', sourceIds: [source], note: bi(
        'The plan gives no heights. This surface is drawn at ground level.',
        'La pianta non riporta quote. La superficie è rappresentata al livello del suolo.') },
      // Open planted ground has no roof (grade N).
      roof: { grade: planted ? 'N' : 'D', sourceIds: [source], note: planted ? bi(
        'The depicted ground is open, so it has no roof.', 'La pianta mostra uno spazio aperto, che non ha copertura.') : bi(
        'The plan leaves roof shapes and coverings unresolved.', 'La pianta non permette di riconoscere la forma e i materiali delle coperture.') },
      appearance: { grade: planted ? 'B' : 'D', sourceIds: [source], note: colour },
      date: { grade: 'B', sourceIds: [source], note: bi(
        'Bernardo and Gaetano Combatti surveyed the site in 1846. The plan was published in 1847.',
        'Bernardo e Gaetano Combatti rilevarono il sito nel 1846. La pianta uscì nel 1847.') },
    },
  }
}

export const giudecca1846Revisions = {
  'giudecca-1846-san-biagio-garden': surface(
    bi('Garden at San Biagio', 'Orto a San Biagio'), f2,
    bi('The garden lies outside the area bounded by the fit controls. Two withheld checks in the western sector give a maximum offset of 16.63 m.',
      'L’orto ricade oltre l’area delimitata dai punti di controllo. I due punti di verifica del settore ovest danno uno scarto massimo di 16,63 m.'),
    bi('The outline selects an interior part of the area shown as planted.', 'La sagoma delimita una porzione interna dell’area raffigurata come coltivata.'),
    bi('The 1846 survey shows planted ground behind the quay at San Biagio. The limits of the plot remain approximate.',
      'Il rilievo del 1846 mostra un terreno coltivato dietro la riva di San Biagio. I limiti dell’orto restano approssimativi.'), true),
  'giudecca-1846-convertite-quay-courts': surface(
    bi('Built group on the Convertite quay', 'Gruppo edilizio sulla riva delle Convertite'), f2,
    bi('Most of the outline lies outside the area bounded by the fit controls. The western and central-north checks give maximum offsets of 16.63 m and 11.78 m.',
      'La sagoma ricade per lo più oltre l’area delimitata dai punti di controllo. Gli scarti massimi nei settori di verifica a ovest e al centro-nord sono 16,63 m e 11,78 m.'),
    bi('The print shows a continuous quay front and an indented rear line. Small openings and internal divisions remain uncertain.',
      'La stampa mostra un fronte continuo sulla riva e un margine posteriore articolato. Restano incerti i piccoli vuoti e le divisioni interne.'),
    bi('This flat outline follows the built group shown in 1846. The raised forms that overlap or sit beside it are schematic atlas massing.',
      'La sagoma in piano segue il gruppo edilizio raffigurato nel 1846. I volumi in rilievo sovrapposti o adiacenti alla sagoma sono schematici.')),
  'giudecca-1846-palada-south-bank-east-range': surface(
    bi('Eastern range on the south bank of the Palada', 'Corpo orientale sulla riva sud della Palada'), f3,
    bi('The Palada–Redentore fit has three withheld checks, with a maximum offset of 10.40 m over 441 m.',
      'Per l’allineamento Palada–Redentore, tre punti di verifica distribuiti su 441 m danno uno scarto massimo di 10,40 m.'),
    bi('The print depicts the row on the south bank. Both ends and the internal divisions remain approximate.',
      'La stampa mostra la schiera sulla riva sud. Le estremità e le divisioni interne restano approssimative.'),
    bi('The 1846 survey distinguishes this built row from the planted interior. The raised forms that overlap or sit beside the outline are schematic atlas massing.',
      'Il rilievo del 1846 distingue la schiera di edifici dagli orti retrostanti. I volumi in rilievo sovrapposti o adiacenti alla sagoma sono schematici.')),
}
