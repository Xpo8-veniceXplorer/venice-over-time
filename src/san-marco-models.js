import { dogesPalaceWingIds } from './doges-palace.js'
import { clockTowerTodayTiles } from './piazza-today.js'
import { periodMaterials } from './period-materials.js'

// From 1500 the Doge's Palace and the Basilica di San Marco are drawn as models (src/landmark-doges-palace.js,
// src/landmark-basilica.js). The tile pieces they replace are hidden here, so the tiles need no new bake. This module
// holds data only, so the reader can name the models without loading their meshes.

export const dogesPalaceId = 'palazzo-ducale'
// The corner of the Molo and the Piazzetta. The frame's x runs east along the basin front and y north along the
// Piazzetta front, turned onto the map by the bearing.
/** @type {[number, number]} */
export const dogesPalaceAnchor = [12.3400175, 45.4335]
export const dogesPalaceBearing = -16
// The Basilica shares the early ducal centre's frame: x runs east along its axis from the anchor, y north.
export const basilicaId = 'basilica-di-san-marco'
/** @type {[number, number]} */
export const basilicaAnchor = [12.3397, 45.4345]
export const basilicaBearing = -16
// The columns of San Marco and San Todaro, from the midpoint between OpenStreetMap's two points, and the Loggetta in
// the Campanile's frame.
export const piazzettaColumnsId = 'piazzetta-columns'
/** @type {[number, number]} */
export const piazzettaColumnsAnchor = [12.339784, 45.433317]
export const loggettaId = 'loggetta-del-sansovino'
// In 1997 and Today the tiles draw the Loggetta (OpenStreetMap way 252637694) cut short by the Campanile's clearance.
const loggettaTileIds = ['osm-2526376942-ca5dff331a69e243']

// The Basilica's five outer domes and their drums (OpenStreetMap ways 397821852, 138804232 and 431003521), and the
// upper storey of its west front (way 431003619). The model draws them.
export const basilicaDomeIds = [
  'osm-3978218522-f9e5036ee1afcec6',
  'osm-1388042320-07cff2408c542e54', 'osm-1388042320-08868470cdaf4bc9',
  'osm-1388042320-4f14d7184f789f2f', 'osm-1388042320-67fb8fba2d54cb97',
  'osm-4310035210-625805bb65f483db', 'osm-4310035210-646b55f1c06dc133', 'osm-4310035210-8aaf72b8900b8d48',
  'osm-4310035210-8ce507a1911bf08b', 'osm-4310035210-98bce54a08550cdc',
  'osm-4310036192-c08fc67cd3272692',
]
// Every other tile piece inside the Basilica's outline (way 138800932) keeps its massing in the marble of the fronts,
// under the lead of its roofs.
export const basilicaBodyIds = [
  'osm-1388008450-9a045e2fcc103abd', 'osm-1388008450-f2dc27fd1b7027c9',
  'osm-1388009322-14ea0c965d17ee2d', 'osm-1388009322-61cd790f59915512', 'osm-1388009322-6a51f742850e40be',
  'osm-1388009322-9e6f14dd6018395a', 'osm-1388009322-c338dcc8fb6490db',
  'osm-1388025550-3c331bdfe55dfc09', 'osm-1388025550-5b8d08efdc32d4f2', 'osm-1388025550-7207e01a226dea42',
  'osm-1388025550-842fc5bce90d68bc', 'osm-1388025550-896f0d5c893a2990', 'osm-1388025550-a4099f7ac3db5674',
  'osm-1388040650-6130e85a78dd8992', 'osm-1388040650-9d75fbf78983816a', 'osm-1388040650-de0314bfdf2201e9',
  'osm-176512880-b7b3eb32c1406129',
  'osm-19270180-2947ba3e35e8d172', 'osm-19270180-2ac8a07cd64f752a', 'osm-19270180-4361c273319e2667',
  'osm-19270180-535f4231785af335', 'osm-19270180-578819162f12199a', 'osm-19270180-59e08e0bc789bc84',
  'osm-19270180-6128fa1814c8a659', 'osm-19270180-6413c8a8887c50ba', 'osm-19270180-677e538cfc08775f',
  'osm-19270180-ba89f1b32eab28a9', 'osm-19270180-bd29941d800bed7a',
  'roof-epfl1808-15797-block-828bba769e19bca5',
]

// The outline of OpenStreetMap way 138800932, simplified to 1 m. Roof triangles inside it take the Basilica's lead,
// and those above the drums give way to the model's domes.
/** @type {[number, number][]} */
export const basilicaOutline = [
  [12.340007, 45.434821], [12.339969, 45.434814], [12.340007, 45.434731], [12.340275, 45.434787],
  [12.340291, 45.434769], [12.340345, 45.43478], [12.340356, 45.434761], [12.340398, 45.434772],
  [12.340425, 45.434693], [12.340291, 45.434659], [12.340291, 45.434584], [12.340323, 45.434505],
  [12.340125, 45.434467], [12.340195, 45.434328], [12.339723, 45.43423], [12.33969, 45.434298],
  [12.339427, 45.434249], [12.339449, 45.434294], [12.339438, 45.434317], [12.339395, 45.434321],
  [12.339395, 45.434332], [12.339433, 45.434339], [12.339406, 45.434396], [12.339368, 45.434388],
  [12.339358, 45.434407], [12.339385, 45.434418], [12.33939, 45.434441], [12.339363, 45.43449],
  [12.33932, 45.434494], [12.339309, 45.434516], [12.339347, 45.434524], [12.339326, 45.43458],
  [12.339283, 45.43458], [12.339315, 45.434599], [12.339299, 45.434637], [12.339256, 45.434641],
  [12.339245, 45.434659], [12.339277, 45.434667], [12.339272, 45.434682], [12.339293, 45.434674],
  [12.339368, 45.434693], [12.339363, 45.434705], [12.339385, 45.434708], [12.33939, 45.434697],
  [12.339449, 45.434708], [12.33946, 45.434723], [12.33947, 45.434712], [12.339524, 45.434723],
  [12.339519, 45.434738], [12.33954, 45.434742], [12.339545, 45.434727], [12.339631, 45.434746],
  [12.339621, 45.434761], [12.339647, 45.434769], [12.339631, 45.43481], [12.339696, 45.434821],
  [12.33969, 45.434844], [12.339717, 45.434848], [12.339733, 45.434829], [12.339835, 45.434851],
  [12.339835, 45.434874], [12.339867, 45.434881], [12.339878, 45.434859], [12.33998, 45.434878],
]

const marble = periodMaterials.marble.baseColor
const lead = periodMaterials.lead.baseColor

/** Walls the models draw: the palace wings, the Basilica's domes, drums and upper west front, and the Loggetta. */
export const modelWallIds = [...dogesPalaceWingIds, ...basilicaDomeIds, ...loggettaTileIds]
/** Roof pieces the models draw. The palace wings keep their tile roofs, which already follow the wing outlines. */
export const modelRoofIds = [...basilicaDomeIds, ...loggettaTileIds]
/** Pieces that take no ordinary window grid or chimney. */
export const monumentIds = [...dogesPalaceWingIds, ...basilicaDomeIds, ...basilicaBodyIds, ...loggettaTileIds]

/** @param {string[]} ids @param {string} eraId @returns {import('maplibre-gl').ExpressionSpecification} */
export function withoutIds(ids, eraId) {
  const replaced = eraId === 'today' ? [...ids, ...clockTowerTodayTiles] : ids
  return ['!', ['in', ['get', 'building_id'], ['literal', replaced]]]
}

/**
 * Paint the Basilica's body over an ordinary wall or roof colour.
 * @param {'wall' | 'roof'} part
 * @param {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} fallback
 * @returns {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>}
 */
export function basilicaPaint(part, fallback) {
  return /** @type {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} */ (['match', ['get', 'building_id'],
    basilicaBodyIds, part === 'wall' ? marble : lead, fallback])
}

// The tile outlines of the Basilica's upper west front (way 431003619) and of the Loggetta in 1997 and Today.
/** @type {[number, number][]} */
const basilicaUpperFront = [
  [12.339368, 45.434437], [12.339427, 45.434449], [12.339417, 45.434482], [12.339411, 45.43449], [12.339352, 45.434479],
  [12.33936, 45.434458], [12.339342, 45.434501], [12.33947, 45.434528], [12.339503, 45.434437], [12.339379, 45.434415],
]
/** @type {[number, number][]} */
const loggettaTile = [
  [12.339261, 45.434076], [12.339245, 45.434072], [12.339272, 45.434019], [12.339194, 45.434002], [12.339218, 45.434008],
  [12.339204, 45.434038], [12.339204, 45.434051], [12.339197, 45.434071], [12.339186, 45.434091], [12.339169, 45.434109],
  [12.339155, 45.434135], [12.339208, 45.434147], [12.339234, 45.434095], [12.33925, 45.434099],
]

/**
 * Roof triangles the models replace, first match first. Inside a ring, triangles above `dropAbove` are left out and
 * the rest take `colour`: the Loggetta's roof goes, the upper west front's roof gives way to the model's barrels, and
 * over the rest of the Basilica the domes replace everything above the drums.
 */
export const roofMasks = [
  { ring: loggettaTile, dropAbove: -Infinity, colour: lead },
  { ring: basilicaUpperFront, dropAbove: 25.5, colour: lead },
  { ring: basilicaOutline, dropAbove: 29.5, colour: lead },
]

/** Ray crossing on a small ring. @param {number} x @param {number} y @param {number[][]} ring */
export function insideRing(x, y, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
