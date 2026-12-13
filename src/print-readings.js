// Direct readings on the Cleveland impression. Keep these in proof pixels, checked against
// the bridge and tower registers in test/print-readings.test.js, off the geographic map.
import controls from '../research/data/woodcut-controls.json' with { type: 'json' }
import names from '../research/data/woodcut-labels.json' with { type: 'json' }

const at = (x, y) => [x / controls.proof.width, y / controls.proof.height]

// K180, K182, K184, K185 and K187. The three intervening VPC records duplicate arches.
// Tassini's transcription dates the filling of this reach alone (gaps-cartography-print-and-cemetery.md).
export const campoBridges = {
  type: 'bridge', vpc: null, at: at(918, 626),
  name: { en: 'Five bridges at Campo San Polo', it: 'Cinque ponti di campo San Polo' },
  crossings: [at(919, 616), at(919, 621), at(918, 626), at(917, 630), at(916, 633)],
  note: {
    en: 'Five small arches led from the east side of the campo to the palace doors. By 27 April 1761 this stretch of canal had been filled in.',
    it: 'Cinque ponticelli ad arco collegavano il lato est del campo ai portoni dei palazzi. Il 27 aprile 1761 questo tratto del rio risultava già interrato.',
  },
}

// The transferred Santa Marta label falls in the lagoon just west of the tower.
export const printLabels = [...names.labels.map(label => label.vpc === '-KCz8ZVXwfrDl_02C1eG' ? {
  ...label, at: at(33, 759),
  note: {
    en: 'Beside the inscription “s. marta”, a tall pointed spire rises above the square bell tower at the west end of the church.',
    it: 'Accanto alla scritta «s. marta», un’alta cuspide appuntita sormonta il campanile a pianta quadrata all’estremità occidentale della chiesa.',
  },
} : label), campoBridges]
