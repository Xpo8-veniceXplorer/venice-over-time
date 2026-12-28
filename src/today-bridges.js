// The Doge’s Palace draws the Ponte dei Sospiri and the Arsenale draws both water-gate bridges.
// Leave their outlines out of the fill and its derived decks, even though the landmark anchors are inland.
// The ids are from the transportation layer of the shipped OpenFreeMap extract.
/** @type {import('maplibre-gl').ExpressionSpecification} */
export const todayBridgeFilter = ['!', ['in', ['number', ['id'], -1], ['literal', [1388032252, 5558388762, 5558394832]]]]

// The Ponte dei Tre Archi, which has three arches in every edition that draws it: Carlevarijs shows them in 1703.
export const treArchiId = 5565517692

// Present-day exceptions only. The earlier editions have their own records of each bridge’s form.
/** @param {unknown} id */
export function todayBridgeForm(id) {
  // Ponte Chiodo in Cannaregio and Ponte del Diavolo on Torcello.
  // Conoscere Venezia on Torcello https://www.conoscerevenezia.it/?p=99638
  if (id === 5561190222 || id === 4917832302) return { parapets: 'none' }
  // Tre Archi’s brick parapets and stone coping https://www.conoscerevenezia.it/?p=37394
  if (id === treArchiId) return { parapets: 'walls', treArchi: true }
  return { parapets: 'walls' }
}
