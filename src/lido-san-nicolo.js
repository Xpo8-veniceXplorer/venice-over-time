// San Nicolò al Lido from 1500 to Today, the Lido's detailed site (research/notes/registers/islands-lido.md).
// The model keeps the frame of the c. 1346 basilica (src/early-san-nicolo.js): local +y runs toward its apses at
// bearing 86°, local +x across it toward the monastery. Plans come from the 2010 survey outlines of the church
// (OpenStreetMap way 140950703) and the monastery (relation 1907176), expressed in that frame.
import { ConeGeometry, ExtrudeGeometry, Matrix4, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { sanNicoloBearing, sanNicoloFront } from './early-san-nicolo.js'
import { sanNicoloBasilica } from './san-nicolo-basilica.js'

// src/lido-evidence.js keys the three forms' records by these IDs.
export const lidoSanNicoloIds = { romanesque: 'lido-san-nicolo-1500', cloister: 'lido-san-nicolo-1600', church: 'lido-san-nicolo' }
// The state each edition draws, as research/data/islands/lido.json records it for the bake. c. 1600 draws the basilica
// with the monastery of 1530 and 1584, before the church of 1627 (research/data/period-city/c1600-build.json).
export const lidoSanNicoloStates = {
  1500: 'romanesque-church', c1600: 'romanesque-cloister', c1729: 'church-1627', 1846: 'church-1627', c1863: 'church-1627', c1886: 'church-1627',
  1913: 'church-1627', 1997: 'church-1627', today: 'church-1627',
}
// The 2008 LiDAR eaves of the two survey outlines (research/data/period-city/island-stock.geojson.gz).
export const lidoSanNicoloEaves = { church: 12.47, monastery: 12.12 }
// Levi (1890, p. 88): “circa 38 metri”.
export const lidoSanNicoloTowerHeight = 38
// The two medieval blocks before the dormitory was raised under the contract of 1584: two storeys.
export const lidoSanNicoloBlockEaves1500 = 8

/** A pitched roof whose ridge runs along local x, from x0 to x1 over y0–y1. */
function roofAlongX(g, x0, x1, y0, y1, z, rise) {
  const shape = new Shape([new Vector2(y0, 0), new Vector2(y1, 0), new Vector2((y0 + y1) / 2, rise)])
  const geometry = new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false })
  // Shape x becomes local y, shape y the height and the extrusion local x.
  geometry.applyMatrix4(new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)).translate(x0, 0, z)
  g.add(geometry, 'roof')
}

/** A range of the monastery: walls to the eaves and a pitched roof along its longer side. */
function range(g, x0, x1, y0, y1, eaves, rise) {
  g.box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, eaves, 'wall')
  if (x1 - x0 >= y1 - y0) roofAlongX(g, x0, x1, y0, y1, eaves, rise)
  else g.gable((x0 + x1) / 2, (y0 + y1) / 2, eaves, x1 - x0, y1 - y0, rise, 'roof')
}

function chimneys(g, points, eaves) {
  for (const [x, y] of points) g.box(x, y, eaves + 1.5, 0.9, 0.9, 2.6, 'brick')
}

/** The church of 1627–1628 with its apse, the bell tower on its north flank and the monastery around the cloister. */
function church1627(g) {
  const eaves = lidoSanNicoloEaves.church
  // Nave and the wider chancel bay from the survey outline; the apse closes it to the east.
  g.box(-4.7, -58.9, 0, 20.6, 36.2, eaves, 'wall')
  g.gable(-4.7, -58.9, eaves, 20.6, 36.2, 4.2, 'roof')
  g.box(-2.8, -36.35, 0, 24.4, 8.9, eaves, 'wall')
  roofAlongX(g, -15, 9.4, -40.8, -31.9, eaves, 3.4)
  const apse = new Shape([new Vector2(-10.2, -31.9), new Vector2(-0.2, -31.9),
    ...Array.from({ length: 13 }, (_, step) => {
      const angle = Math.PI * step / 12
      return new Vector2(-5.2 + 5 * Math.cos(angle), -31.9 + 5 * Math.sin(angle))
    })])
  g.add(new ExtrudeGeometry(apse, { depth: eaves - 2, bevelEnabled: false }), 'wall')
  g.add(new ConeGeometry(5, 2.4, 16, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(-5.2, -31.9, eaves - 0.8), 'roof')
  // West front: pediment, door and round window.
  g.profile([[-15, eaves], [5.6, eaves], [-4.7, eaves + 4.6]], -77.25, 0.5, 'stone')
  g.box(-4.7, -77.15, eaves - 0.5, 21.2, 0.7, 0.6, 'trim')
  g.archedPanel(-4.7, -77.15, 0, 2.6, 5.2)
  g.box(-4.7, -77.2, eaves - 4.4, 1.8, 0.2, 1.8, 'ink')
  // Window rows along both flanks of the nave.
  for (let y = -73; y <= -45; y += 5.6) {
    for (const x of [-15.15, 5.75]) g.box(x, y, 6.2, 0.2, 1.4, 3.4, 'ink')
  }
  // The bell tower, about 38 m with its belfry (Levi, p. 88), at the round cap on the church's north flank.
  const [tx, ty] = towerAt
  const belfry = towerBelfry
  towerShaft(g)
  g.box(tx, ty, belfry, 6.8, 6.8, 0.6, 'trim')
  g.box(tx, ty, belfry + 0.6, 6.2, 6.2, 4.6, 'brick')
  for (const side of [-1, 1]) {
    g.box(tx + side * 3.12, ty, belfry + 1.4, 0.12, 2.4, 2.8, 'ink')
    g.box(tx, ty + side * 3.12, belfry + 1.4, 2.4, 0.12, 2.8, 'ink')
  }
  g.box(tx, ty, belfry + 5.2, 6.8, 6.8, 0.6, 'trim')
  g.round(tx, ty, belfry + 5.8, 2.9, 2.9, 1.2, 'stone', 16)
  g.round(tx, ty, belfry + 7, 2.9, 0.15, lidoSanNicoloTowerHeight - belfry - 7, 'lead', 16)
  cloister(g, true)
}

// The bell tower stands where the 2012 orthophoto shows its round cap. Levi (p. 88) dates its shaft to the fifteenth
// century up to the belfry, and the belfry and top above to the seventeenth.
const towerAt = [-14.2, -44.4]
const towerBelfry = 28

/** The bell tower's shaft, to the belfry. @param {LandmarkGeometry} g */
function towerShaft(g) {
  const [tx, ty] = towerAt
  g.box(tx, ty, 0, 6.2, 6.2, towerBelfry, 'brick')
}

/**
 * The monastery: the four ranges round the cloister of 1530 and the west range, raised as the dormitory in 1584. Once the
 * basilica is gone, its surviving south arcade stands in the north wing. Beside the basilica, in c. 1600, the east range
 * stops clear of its south aisle, as the blocks of 1500 do, and the north range, whose present form dates from about
 * 1620 (Bernardello and Merlo, p. 75), is held.
 * @param {LandmarkGeometry} g @param {boolean} arcade @param {boolean} [beside]
 */
function cloister(g, arcade, beside = false) {
  const monastery = lidoSanNicoloEaves.monastery
  if (!beside) range(g, 4, 13.3, -16.4, 12.6, monastery, 3.4)
  range(g, 4, 82.5, -31.9, -16.4, monastery, 4.2)
  range(g, beside ? 7.2 : 4, 82.1, 12.6, 25.5, monastery, 3.8)
  range(g, 42.4, 57, -16.4, 12.6, monastery, 4)
  if (arcade) range(g, 4, 32.2, 25.5, 28.9, 9.5, 1.4)
  chimneys(g, [[20, -24], [50, -24], [70, -24], [30, 19], [60, 19], ...(beside ? [] : [[8.6, 0]]), [49.7, -6]], monastery)
  // Window rows on the cloister and outer faces.
  for (let x = 16; x <= 40; x += 4.8) {
    for (const y of [-16.3, 12.5]) g.box(x, y, 7.4, 1.2, 0.2, 2.2, 'ink')
  }
  for (let x = 8; x <= 80; x += 5.2) g.box(x, -32, 7.4, 1.2, 0.2, 2.2, 'ink')
}

/** The Romanesque basilica with the eastern and western blocks of 1500, at their two storeys before 1584. */
function monastery1500(g) {
  sanNicoloBasilica(g)
  const eaves = lidoSanNicoloBlockEaves1500
  // The eastern block, which survives in the east wing, south of the basilica; its southern extension, the refectory
  // begun in 1496, is held.
  range(g, 7.2, 42.4, 12.6, 25.5, eaves, 3.2)
  // The western block, extended as the dormitory with its south front after 1451 and before 1496.
  range(g, 4, 82.5, -31.9, -16.4, eaves, 3.6)
  chimneys(g, [[20, 19], [35, 19], [20, -24], [50, -24], [70, -24]], eaves)
  for (let x = 10; x <= 78; x += 6) g.box(x, -32, 4.6, 1.1, 0.2, 1.9, 'ink')
}

/** The detailed site that the edition draws, or none before 1500. */
export function lidoSanNicolo(eraId) {
  const state = lidoSanNicoloStates[/** @type {keyof typeof lidoSanNicoloStates} */ (eraId)]
  if (!state) return undefined
  const romanesque = state === 'romanesque-church'
  const cloistered = state === 'romanesque-cloister'
  return {
    id: romanesque ? lidoSanNicoloIds.romanesque : cloistered ? lidoSanNicoloIds.cloister : lidoSanNicoloIds.church,
    coordinate: sanNicoloFront,
    bearing: sanNicoloBearing,
    // A click on the model opens its card (src/lido-evidence.js) through the landmark picker.
    pickable: true,
    build: (/** @type {boolean} */ overview) => {
      const g = new LandmarkGeometry(overview)
      if (romanesque) monastery1500(g)
      else if (cloistered) {
        sanNicoloBasilica(g)
        cloister(g, false, true)
        // The fifteenth-century shaft, under a plain cap: the belfry and top of 1600 are not recorded.
        towerShaft(g)
        g.round(towerAt[0], towerAt[1], towerBelfry, 4.4, 0.15, 4, 'roof', 4, Math.PI / 4)
      } else church1627(g)
      return g.finish(romanesque ? 'San Nicolò al Lido in 1500' : cloistered ? 'San Nicolò al Lido in 1600' : 'San Nicolò al Lido, church of 1627–1628')
    },
  }
}
