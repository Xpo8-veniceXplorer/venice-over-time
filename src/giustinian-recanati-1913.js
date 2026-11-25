const credit = 'Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0'

export const giustinianRecanatiGate = {
  id: 'giustinian-recanati-water-gate',
  edition: '1913',
  wallId: 'osm-18047380-4ec99163f30016a9',
  // Canal edge of the dated wall in 16/35011/23463, west to east.
  face: /** @type {[[number, number], [number, number]]} */ ([
    [12.324015498161316, 45.43072553160022], [12.324315905570984, 45.43062765208052],
  ]),
  // Centre of the stair where the modern shoreline projection meets that face.
  alongFace: .602,
  title: {
    en: 'Palazzo Giustinian Recanati water gate and steps',
    it: 'Porta d’acqua e gradini di Palazzo Giustinian Recanati',
  },
  depicted: {
    en: 'Auguste Léon’s October 1912 autochrome shows a tall round-headed water gate and steps descending into Rio degli Ognissanti, just west of Ponte Trevisan. The 1913 comparison covers the gate and the visible part of its stair.',
    it: 'L’autocromia di Auguste Léon dell’ottobre 1912 mostra una porta d’acqua alta con arco a tutto sesto e gradini che scendono nel Rio degli Ognissanti, poco a ovest di Ponte Trevisan. Il confronto per il 1913 riguarda la porta e la parte visibile della scala.',
  },
  registration: {
    en: 'The mapped canal-facing wall and the projection in the modern shoreline locate the fragment approximately.',
    it: 'Il muro cartografato sul rio e la sporgenza nella linea di riva attuale consentono di localizzare il frammento in modo approssimativo.',
  },
  limits: {
    en: 'Opening dimensions, tread depths and elevations, submerged steps, stone type and exact colours remain unresolved. The model uses schematic dimensions and colours.',
    it: 'Restano da verificare le dimensioni dell’apertura, le pedate e le quote dei gradini, i gradini sommersi, il tipo di pietra e le tinte esatte. Nel modello le dimensioni e le tinte sono indicative.',
  },
  sources: [
    {
      title: { en: 'Auguste Léon, Un canal · A 71 253 (IF59413)', it: 'Auguste Léon, Un canal · A 71 253 (IF59413)' },
      url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-canal/617a7a43cf8b8968b337f6e4',
      rights: { en: credit, it: credit },
    },
    {
      title: { en: 'Modern shoreline registration', it: 'Riferimento cartografico della riva attuale' },
      url: 'https://www.openstreetmap.org/way/1232484228',
      rights: { en: 'OpenStreetMap contributors · ODbL', it: 'Contributori di OpenStreetMap · ODbL' },
    },
  ],
}
