import { bilingual as bi } from '../evidence-sources.js'
import groupEvidence from '../../research/data/district-work/giudecca-1500-group-evidence.json' with { type: 'json' }
import stuckyPhase from '../../research/data/district-work/giudecca-c1886-stucky-phase.json' with { type: 'json' }

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'giudecca-ponte-piccolo-317-upper',
    edition: 'today',
    slot: 'card',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-20804210-023678542676b5e3',
      facade: 'giudecca-ponte-piccolo-317-upper',
    },
    title: bi('Fondamenta del Ponte Piccolo · House no. 317', 'Fondamenta del Ponte Piccolo · Casa al civico 317'),
    recordId: 'osm-20804210-023678542676b5e3 / giudecca-ponte-piccolo-317-upper',
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Wolfgang Moroder’s photograph of 24 May 2017 shows five rectangular upper windows with open dark green shutters, pale surrounds and projecting sills on a warm plaster face. The first four windows from the west form a close group. Abxbay’s 16 August 2013 photograph shows the junction with the brick front of no. 319.',
          'La foto di Wolfgang Moroder del 24 maggio 2017 mostra cinque finestre rettangolari al piano superiore, con scuri aperti di colore verde scuro, cornici chiare e davanzali sporgenti su un prospetto intonacato di tonalità calda. Le prime quattro finestre da ovest sono ravvicinate. La foto di Abxbay del 16 agosto 2013 mostra il raccordo con il fronte in mattoni del civico 319.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'Mapped doors at nos. 317 and 318 locate the photographed frontage within the atlas block. The model fits the upper row to part of the north wall. Opening dimensions, relief and colour swatches are approximate. The wall height comes from the existing schematic block.',
          'Gli accessi cartografati ai civici 317 e 318 situano il prospetto fotografato nel corpo edilizio dell’atlante. Il modello adatta il registro superiore a un tratto del muro nord. Le misure delle aperture, gli aggetti e le tinte sono indicativi. L’altezza del muro deriva dal volume schematico esistente.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'Plaster composition, sill stone and exact paint colours remain unresolved. The lower floors and roof lie outside this reconstruction. The 1997 aerial evidence does not establish the appearance of this wall in September 1997. The parcel façades of 1500 and c. 1729 remain unresolved.',
          'Restano da verificare la composizione dell’intonaco, la pietra dei davanzali e le tinte esatte. I piani inferiori e la copertura esulano da questa ricostruzione. Le riprese aeree di riferimento per il 1997 non documentano l’aspetto di questo muro nel settembre 1997. I prospetti delle singole particelle nel 1500 e nel 1729 circa restano da accertare.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Wolfgang Moroder · Waterfront houses nos. 315–319',
          'Wolfgang Moroder · Case di riva ai civici 315–319',
        ),
        url: 'https://commons.wikimedia.org/wiki/File:Giudecca_Fondamenta_Ponte_Piccolo_a_Venezia.jpg',
        rights: bi('24 May 2017 · CC BY-SA 3.0', '24 maggio 2017 · CC BY-SA 3.0'),
      },
      {
        title: bi('Abxbay · Junction with no. 319', 'Abxbay · Raccordo con il civico 319'),
        url: 'https://commons.wikimedia.org/wiki/File:319_Fondamenta_Ponte_Piccolo_Giudecca.JPG',
        rights: bi('16 August 2013 · CC BY-SA 3.0', '16 agosto 2013 · CC BY-SA 3.0'),
      },
      {
        title: bi('OpenStreetMap · No. 317', 'OpenStreetMap · Civico 317'),
        url: 'https://www.openstreetmap.org/node/13745886987',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
      {
        title: bi('OpenStreetMap · No. 318', 'OpenStreetMap · Civico 318'),
        url: 'https://www.openstreetmap.org/node/13745886979',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
    ],
  },
  ...Object.entries(groupEvidence).map(/** @returns {import('./index.js').EvidenceCard} */ ([trace, group]) => ({
    id: 'giudecca-1500-group-' + trace,
    edition: '1500',
    slot: 'trace',
    match: { trace },
    marker: 'giudecca-1500-group-evidence',
    title: bi('The group in the 1500 woodcut', 'Il gruppo nella xilografia del 1500'),
    blocks: [
      { grade: 'B', label: 'depicted', text: group.depicted },
      { text: group.limits },
      { link: { label: bi('Open the woodcut detail (Cleveland, CC0)', 'Apri il dettaglio della xilografia (Cleveland, CC0)'),
        path: '/prints/1500-v1/details/' + trace + '.png' } },
    ],
  })),
  {
    id: 'giudecca-molini-stucky-c1886-phase',
    edition: 'c1886',
    slot: 'trace',
    match: { trace: 'giudecca-molini-stucky-block-c1886' },
    marker: 'historical-note',
    title: stuckyPhase.title,
    blocks: [{ paragraphs: stuckyPhase.note }],
    sources: stuckyPhase.sources,
  },
]
