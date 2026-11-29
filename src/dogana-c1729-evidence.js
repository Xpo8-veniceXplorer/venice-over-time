import { addReference, bilingual as bi } from './evidence-sources.js'
import { grandCanalMouthSource } from './grand-canal-mouth.js'

const reverse = addReference('dogana-canaletto-400520',
  'The Grand Canal with Santa Maria della Salute looking towards the Riva degli Schiavoni',
  'Royal Collection Trust', 'https://col.rct.uk/collection/400520', {
    record: 'RCIN 400520',
    depiction: bi('Canaletto, c. 1729–30', 'Canaletto, 1729–30 circa'),
    acquisition: 'inspected',
    limits: bi('The companion painting shows the tower and globe beyond the warehouse roof from the west.',
      'Il dipinto gemello mostra da ovest la torre e il globo oltre il tetto dei magazzini.'),
  })
const history = addReference('dogana-pinault-history', 'Punta della Dogana',
  'Pinault Collection', 'https://www.pinaultcollection.com/palazzograssi/en/punta-della-dogana', {
    acquisition: 'inspected',
    limits: bi('The building history records the 1682 completion of the warehouses and identifies the tower sculpture.',
      'La storia dell’edificio ricorda il completamento dei magazzini nel 1682 e identifica il gruppo scultoreo sulla torre.'),
  })
const views = [grandCanalMouthSource.id, reverse]
const placement = {
  grade: 'C', sourceIds: ['c1729', 'cadastre-1808', '1846', 'today'],
  note: bi(
    'Ughi labels the customs wedge. The 1808 cadastre (San Gregorio parcel 15183) and the 1846 plan show the later warehouse plot. The belvedere aligns approximately with the present-day projection used by the ordinary atlas. The c. 1729 tower’s wall lines and orientation remain unmeasured.',
    'Ughi indica il lotto a cuneo della dogana. Il catasto del 1808 (mappale 15183 di San Gregorio) e la pianta del 1846 mostrano il lotto dei magazzini in epoca successiva. Il belvedere è allineato in modo approssimativo alla sporgenza attuale usata nell’atlante. Restano da misurare i muri e l’orientamento della torre intorno al 1729.',
  ),
}

export const doganaEvidence = {
  id: 'punta-della-dogana',
  edition: 'c1729',
  label: bi('Dogana da Mar · belvedere and crown', 'Dogana da Mar · belvedere e coronamento'),
  note: bi(
    'Canaletto depicts the belvedere and sculptural crown above the loggia at the customs point. The atlas models the upper tower over the schematic warehouse mass.',
    'Canaletto raffigura il belvedere e il coronamento scultoreo sopra la loggia della punta doganale. L’atlante modella la parte alta della torre sopra il volume schematico dei magazzini.',
  ),
  attributes: {
    position: placement,
    footprint: placement,
    height: {
      grade: 'D', sourceIds: views,
      note: bi(
        'The model uses a platform about 7 m across. It stands on the warehouse wall, which takes the 12.4 m that the parcel pipeline estimates for the 1808 parcel, and reaches about 31 m above atlas zero. The surveyed eaves of the present warehouse are about 9 m (CTRN), so the tower may stand about 3.4 m too high. The painted proportions are approximate. Historical heights, widths and levels remain unmeasured.',
        'Nel modello il basamento è largo circa 7 m. Poggia sul muro dei magazzini, alto 12,4 m secondo la stima della pipeline particellare per la particella del 1808, e il coronamento raggiunge circa 31 m sopra lo zero dell’atlante. La gronda rilevata dei magazzini attuali è di circa 9 m (CTRN): la torre potrebbe quindi risultare più alta di circa 3,4 m. Le proporzioni ricavate dai dipinti sono approssimative. Altezze, larghezze e quote storiche restano da misurare.',
      ),
    },
    roof: {
      grade: 'B', sourceIds: views,
      note: bi(
        'The views show a concave cap rising to the sculpture plinth. Its profile is simplified and the covering remains unresolved. The visible warehouse roofs belong to the atlas’s schematic massing.',
        'Le vedute mostrano un coronamento concavo che sale al piedistallo del gruppo scultoreo. Il profilo è semplificato e il materiale di copertura resta da verificare. I tetti visibili dei magazzini fanno parte del volume schematico dell’atlante.',
      ),
    },
    appearance: {
      grade: 'B', sourceIds: [...views, history],
      note: bi(
        'RCIN 400519 shows a pale tower, a dark arched opening and Falcone’s two bronze Atlantes carrying a gilded globe topped by Fortuna and her sail. The render uses illustrative colours and simplified figures. The masonry material, exact historical colours and sculptural dimensions remain unresolved.',
        'RCIN 400519 mostra una torre chiara, un’apertura ad arco scura e i due atlanti bronzei di Falcone che reggono un globo dorato sormontato dalla Fortuna con la vela. Le tinte sono indicative e le figure semplificate. Restano da verificare il materiale della muratura, i colori storici esatti e le dimensioni delle sculture.',
      ),
    },
    date: {
      grade: 'B', sourceIds: [...views, history],
      note: bi(
        'The Pinault Collection dates completion of Benoni’s warehouse complex to 1682. The paired views are dated c. 1729–30 and show the crown in place.',
        'La Pinault Collection data al 1682 il completamento dei magazzini di Benoni. Le vedute gemelle sono datate al 1729–30 circa e mostrano il coronamento in opera.',
      ),
    },
  },
}
