import { bilingual as bi } from '../evidence-sources.js'
import { barbarigoFrontage } from '../barbarigo-1913-evidence.js'
import { dieciSaviChimney } from '../dieci-savi-chimney.js'

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'san-polo-barbarigo-1913-rio-front',
    edition: '1913',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: barbarigoFrontage.wallId,
    },
    marker: 'barbarigo-1913-evidence',
    title: bi(
      'Palazzo Barbarigo della Terrazza on the Rio di San Polo',
      'Palazzo Barbarigo della Terrazza sul Rio di San Polo',
    ),
    blocks: [
      {
        text: bi(
          'Auguste Léon’s October 1912 autochrome shows the lower main façade looking inland along the rio. The plate provides a comparison for the 1913 edition. The atlas uses a larger block at the 12.4 m that the pipeline estimates for the 1808 parcel beneath it, and draws the photographed ensemble on its lowest 5 m.',
          'L’autocromia di Auguste Léon dell’ottobre 1912 mostra la parte bassa del prospetto principale, guardando lungo il rio verso l’interno. La lastra offre un confronto per l’edizione del 1913. L’atlante rappresenta un isolato più esteso, alto 12,4 m secondo la stima della pipeline per la particella del 1808 sottostante, e disegna l’insieme fotografato nei suoi 5 m inferiori.',
        ),
      },
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The visible details include the arched water portal, flanking oval openings, bracketed balcony, pale trim, muted grey-brown wall finish and dark grilles.',
          'Nei tratti visibili si vedono il portale ad arco sull’acqua, le aperture ovali ai lati, il balcone su mensole, le cornici chiare, la finitura grigio-bruna smorzata e le grate scure.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Exact colours, material composition, height and appearance in 1913 remain unresolved. The upper façade, the roof and the Grand Canal wing are outside the frame.',
          'Restano da verificare le tinte esatte, la composizione dei materiali, l’altezza e l’aspetto nel 1913. La parte alta del prospetto, la copertura e l’ala sul Canal Grande sono fuori campo.',
        ),
      },
      {
        text: bi(
          'At close zoom the model shows the forms and contrasts of the visible section along the rio. The rendered shades and vertical layout are illustrative.',
          'A distanza ravvicinata il modello riprende forme e contrasti del tratto visibile sul rio. Le tinte e le quote del disegno sono indicative.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Auguste Léon · October 1912 · A 4 020 S (IF56347)',
          'Auguste Léon · ottobre 1912 · A 4 020 S (IF56347)',
        ),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337e72a',
        rights: bi('Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0', 'Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0'),
      },
      {
        title: bi(
          'A 71 252 XS (IF59412) · second record of the same exposure',
          'A 71 252 XS (IF59412) · seconda scheda della stessa ripresa',
        ),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337f6e3',
        rights: bi('Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0', 'Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0'),
      },
      {
        title: bi(
          'Didier Descouens · 11 May 2015 · comparison of the Rio di San Polo façade',
          'Didier Descouens · 11 maggio 2015 · confronto del prospetto sul Rio di San Polo',
        ),
        url: 'https://commons.wikimedia.org/wiki/File:Palazzo_Barbarigo_della_Terrazza_(Venice)_rio_san_Polo.jpg',
        rights: bi('Wikimedia Commons', 'Wikimedia Commons'),
      },
    ],
  },
  {
    id: 'san-polo-dieci-savi-roof',
    edition: ['1500', 'c1729'],
    slot: 'appearance',
    match: { feature: 'ordinary-building', building: dieciSaviChimney.featureId },
    periodRoof: bi(
      'The selected roof slopes use the clay tiles inferred for this edition. The historical covering at this footprint is unknown.',
      'Le falde selezionate usano i coppi ipotizzati per questa edizione. Il manto storico in questo punto resta sconosciuto.',
    ),
  },
]
