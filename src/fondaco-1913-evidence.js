import { addReference, bilingual as bi } from './evidence-sources.js'

const electa = 'https://www.electa.it/prodotto/il-fondaco-dei-tedeschi-a-venezia/'
const appearanceNote = bi(
  'Tomaso Filippi’s September 1908 photograph shows five canal arches, two end balconies, paired and single upper windows, shutters and plain capped chimney stacks (B for the photograph). The 1913 view carries these features forward schematically (C). Exact opening sizes, arcade infill, shutter and stack counts, and finishes remain uncertain (D).',
  'La fotografia di Tomaso Filippi del settembre 1908 mostra cinque arcate sul canale, due balconi alle estremità, finestre superiori singole e accoppiate, imposte e semplici comignoli con cappello (B per la fotografia). La veduta del 1913 ripropone questi elementi in forma schematica (C). Restano incerti le dimensioni delle aperture, i tamponamenti delle arcate, il numero di imposte e comignoli e le finiture (D).',
)
const roofNote = bi(
  'An iron-and-glass skylight covered the court by 1913. Its presence and approximate extent are grade C. Its exact profile, height, supports, glazing pattern and installation date remain uncertain (D).',
  'Nel 1913 la corte era già coperta da un lucernario in ferro e vetro. La presenza e l’estensione approssimativa sono di grado C. Restano incerti il profilo esatto, la quota, i sostegni, la disposizione delle vetrate e la data di posa (D).',
)
const filippi = addReference('fondaco-1913-filippi',
  'Tomaso Filippi · Fondaco dei Tedeschi · Electa (2016), p. 45',
  'Fondo Fotografico Tomaso Filippi', electa, {
    record: 'Il Fondaco dei Tedeschi, Venezia, OMA (Electa, 2016), p. 45 · ISBN 9788891809889',
    depiction: bi('September 1908', 'Settembre 1908'), publication: bi('2016', '2016'), acquisition: 'inspected',
    rights: bi('I.R.E. Venezia ©, as credited in the published caption. Bibliographic citation.',
      'I.R.E. Venezia ©, come indicato nella didascalia pubblicata. Citazione bibliografica.'),
    limits: appearanceNote,
  })
const molteni = addReference('fondaco-1913-molteni',
  'Elisabetta Molteni · Venezia, Fondaco dei Tedeschi. Le ricostruzioni di un edificio nel cuore della città · Electa (2016), p. 46 and note 92',
  'Electa', electa, {
    title: bi(
      'Elisabetta Molteni · Venezia, Fondaco dei Tedeschi. Le ricostruzioni di un edificio nel cuore della città · Electa (2016), p. 46 and note 92',
      'Elisabetta Molteni · Venezia, Fondaco dei Tedeschi. Le ricostruzioni di un edificio nel cuore della città · Electa (2016), p. 46 e nota 92',
    ),
    record: 'Il Fondaco dei Tedeschi, Venezia, OMA (Electa, 2016), p. 46 and note 92 · ISBN 9788891809889',
    publication: bi('2016', '2016'), acquisition: 'inspected', limits: roofNote,
  })

export const fondaco1913Evidence = {
  note: bi(
    'The 1913 view uses Filippi’s September 1908 photograph for the canal front and shows a schematic iron-and-glass cover over the court. The cover’s profile and installation date remain uncertain.',
    'La veduta del 1913 riprende il prospetto sul canale dalla fotografia di Filippi del settembre 1908 e rappresenta in modo schematico il lucernario in ferro e vetro sopra la corte. Restano incerti il profilo e la data di posa.',
  ),
  attributes: {
    height: { grade: 'C', sourceIds: ['arpav-ctrn-edifici', filippi], note: bi(
      'The walls keep the model’s 21.8 m eaves in every edition from c. 1729. CTRN record 2848228, wholly within the mapped outline, and record 2848960, about 87% within it, measure the standing building at 21.06 m and 20.08 m from foot to eaves, and Filippi’s September 1908 photograph shows its canal front before this edition, so the height is carried to 1913 at C. Window levels and arch heights are schematic.',
      'I muri mantengono la gronda del modello a 21,8 m in tutte le edizioni dal 1729 circa. La scheda CTRN 2848228, interamente compresa nella sagoma cartografata, e la scheda 2848960, compresa per circa l’87%, misurano l’edificio esistente a 21,06 m e 20,08 m dal piede alla gronda, e la fotografia di Filippi del settembre 1908 ne mostra il prospetto sul canale prima di questa edizione, perciò l’altezza è riportata al 1913 con grado C. Le quote delle finestre e delle arcate sono schematiche.',
    ) },
    roof: { grade: 'C', sourceIds: [molteni], note: roofNote },
    appearance: { grade: 'C', sourceIds: [filippi], note: appearanceNote },
  },
}
