import { PlaneGeometry } from 'three'
import { eufemiaBellTower1500, giudeccaEarlyFrontage } from './giudecca-early-frontages.js'
import { carminiEdition, carminiLandmark } from './carmini-1846.js'
import { sanLorenzoBridge } from './san-lorenzo-1500.js'
import { editions } from './catalog.js'
import { accademia, costituzione, guglie, stoneRialto, timberRialto } from './landmark-bridges.js'
import { redentore, salute, sanStae } from './landmark-churches.js'
import { fondaco } from './landmark-fondaco.js'
import { fondacoTurchiEdition, fondacoTurchiLandmark } from './fondaco-turchi-c1863.js'
import { scalziDefinition } from './landmark-scalzi.js'
import { medievalProcuratie, procuratie1500Anchor, procuratie1500Bearing, procuratie1500Id, procuratieToday } from './landmark-procuratie.js'
import { alaNapoleonica1886Landmark, alaNapoleonicaLandmark } from './landmark-ala-napoleonica.js'
import { clockTower1500, clockTowerToday } from './landmark-clock-tower.js'
import { dogesPalace } from './landmark-doges-palace.js'
import { basilica } from './landmark-basilica.js'
import { loggetta, piazzettaColumns } from './landmark-piazzetta.js'
import { basilicaAnchor, basilicaBearing, basilicaId, dogesPalaceAnchor, dogesPalaceBearing, dogesPalaceId, loggettaId,
  piazzettaColumnsAnchor, piazzettaColumnsId } from './san-marco-models.js'
import { trinita1500 } from './trinita-1500.js'
import { sanPoloMarketC1729 } from './san-polo-market-c1729.js'
import { railwayApproach1846 } from './railway-1846-approach.js'
import { frari1913Edition, frari1913Landmark } from './frari-1913.js'
import { sanGiorgio1913Crossing } from './san-giorgio-1913.js'
import { minorIslandsLandmarks } from './minor-islands-landmarks.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { muranoDonatoLandmarks } from './murano-donato-editions.js'
import { arsenaleGate } from './scene-location.js'
import { buranoTorcelloLandmarks } from './burano-torcello-sites.js'
import { santAndreaFort } from './sant-andrea-fort.js'
import { santErasmoWorks } from './sant-erasmo-works.js'
import { lidoSanNicolo } from './lido-san-nicolo.js'

const years = new Map(editions('en').map(({ id, year }) => [id, year]))

/** @typedef {{ id: string, coordinate: [number, number], bearing: number, model: import('three').Group }} Landmark */

function campanile(year, overview = false, piazza1886 = false) {
  const g = new LandmarkGeometry(overview)
  const medieval = year < 1513
  const rebuilt = year >= 1912
  // Donghi's 1913 section measures the rebuilt tower from the foot of its
  // five-step base: 1.35 m of steps, a 53.80 m brick shaft and 100.06 m in all.
  // Above the steps these agree with the Procuratoria's 53.75 m and 98.6 m.
  const base = rebuilt ? 1.35 : 1.4
  const shaft = rebuilt ? base + 53.8 : 52.7
  const shaftWidth = rebuilt ? 12 : 11.85
  g.box(0, 0, 0, 12.9, 12.9, base, 'stone')
  g.box(0, 0, base, shaftWidth, shaftWidth, shaft - base, 'brick')
  for (const edge of [-5.1, 5.1]) {
    for (const side of [-1, 1]) {
      g.box(edge, side * 5.93, 2.0, 0.64, 0.32, shaft - 2.0, 'brick')
      g.box(side * 5.93, edge, 2.0, 0.32, 0.64, shaft - 2.0, 'brick')
    }
  }
  const belfry = shaft + 1.8
  const gallery = belfry + (medieval ? 7 : 8.8)
  g.box(0, 0, shaft, 13.3, 13.3, 1.8, 'trim')
  g.box(0, 0, belfry, 3.6, 3.6, gallery - belfry, 'ink')
  for (const side of [-1, 1]) {
    const y = side * 5.5
    for (const x of [-5.5, -1.85, 1.85, 5.5]) {
      g.box(x, y, belfry, 0.96, 0.96, gallery - belfry, 'trim')
    }
    if (side === 1 || (!piazza1886 && year !== 1913)) {
      for (const x of [-1.85, 1.85]) g.box(side * 5.5, x, belfry, 0.96, 0.96, gallery - belfry, 'trim')
    }
    for (const x of [-3.675, 0, 3.675]) g.arch(x, y, gallery - 2.0, 2.75, 1.55, 0.45, 0.85)
  }
  if (piazza1886) {
    // Hallwyl 107357 looks east along the Piazza. With the existing model
    // bearing the broad photographed face is local -X.
    const spring = gallery - 2.6
    // A one-sided shadow recess reads through all four openings from the Piazza.
    g.add(new PlaneGeometry(10.6, gallery - belfry).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2)
      .translate(-4.9, 0, (gallery + belfry) / 2), 'ink')
    for (const y of [-2.75, 0, 2.75]) g.box(-5.5, y, belfry, .96, .40, spring - belfry, 'trim')
    const profile = [[-5.5, gallery], [-5.5, spring]]
    const steps = overview ? 8 : 16
    for (const bay of [-4.125, -1.375, 1.375, 4.125]) {
      for (let step = steps; step >= 0; step--) {
        const angle = Math.PI * step / steps
        profile.push([bay + 1.175 * Math.cos(angle), spring + 1.35 * Math.sin(angle)])
      }
    }
    profile.push([5.5, spring], [5.5, gallery])
    g.profile(profile, 5.5, .96, 'trim', 'trim', Math.PI / 2)
  }
  g.box(0, 0, gallery, 13.2, 13.2, 1.45, 'trim')
  if (year === 1913) {
    // The 1912 Piazza photograph shows four bays on the local -X face.
    const spring = gallery - 2.6
    for (const y of [-2.75, 0, 2.75]) g.box(-5.5, y, belfry, 0.96, 0.40, spring - belfry, 'trim')
    const profile = [[-5.5, gallery], [-5.5, spring]]
    const steps = overview ? 8 : 16
    for (const bay of [-4.125, -1.375, 1.375, 4.125]) {
      for (let step = steps; step >= 0; step--) {
        const angle = Math.PI * step / steps
        profile.push([bay + 1.175 * Math.cos(angle), spring + 1.35 * Math.sin(angle)])
      }
    }
    profile.push([5.5, spring], [5.5, gallery])
    g.profile(profile, 5.5, 0.96, 'trim', 'trim', Math.PI / 2)
  }
  if (medieval) {
    g.round(0, 0, gallery + 1.45, 9.2, 0.7, 3.2, 'wood', 4, Math.PI / 4)
    return g.finish('Campanile with its temporary timber cap')
  }
  const attic = 9.1
  g.box(0, 0, gallery + 1.45, 11.5, 11.5, attic, 'stone')
  for (const side of [-1, 1]) {
    g.profile([[-3.5, gallery + 3.2], [3.5, gallery + 3.2], [3.5, gallery + 8.4], [-3.5, gallery + 8.4]], side * 5.76, 0.14, 'trim')
    g.box(0, side * 5.9, gallery + 4.85, 3.8, 0.19, 2.15, 'brick')
  }
  if (piazza1886) {
    for (const z of [gallery + 3.0, gallery + 8.3]) g.box(-5.77, 0, z, .14, 9, .24, 'trim')
    for (const y of [-4.38, 4.38]) g.box(-5.77, y, gallery + 3.24, .14, .24, 5.06, 'trim')
  }
  const roof = gallery + 1.45 + attic
  g.box(0, 0, roof, 12.9, 12.9, 0.9, 'trim')
  const angelHeight = rebuilt ? 3.1 : 2.7
  const spire = rebuilt ? 100.06 - roof - 1.55 - angelHeight : 21.1
  g.round(0, 0, roof + 0.9, 9.05, 0.55, spire, 'lead', 4, Math.PI / 4)
  g.round(0, 0, roof + spire + 0.9, 0.55, 0.42, 0.65, 'trim', 8)
  g.box(0, 0, roof + spire + 1.55, 0.66, 0.65, angelHeight, 'trim')
  g.beam([-1.2, 0, roof + spire + 2.95], [1.05, 0, roof + spire + 3.87], 0.37, 0.29, 'trim')
  return g.finish(rebuilt ? 'Campanile rebuilt in 1912' : 'Campanile before the 1902 collapse')
}

function arsenaleCrossing(g, y, width, deck, tone) {
  const underside = deck.slice(1, -1).reverse().map(([x, z]) => [x, z - 0.35])
  g.profile([...deck, ...underside], y, width, tone)
  if (g.overview) return

  for (const edge of [y - width / 2 + 0.08, y + width / 2 - 0.08]) {
    for (let i = 1; i < deck.length; i++) {
      const [startX, startZ] = deck[i - 1]
      const [endX, endZ] = deck[i]
      g.beam([startX, edge, startZ + 0.84], [endX, edge, endZ + 0.84], 0.11, 0.11, tone)
      const bays = Math.ceil((endX - startX) / 2)
      for (let bay = 0; bay < bays; bay++) {
        const t = bay / bays
        const x = startX + t * (endX - startX)
        const z = startZ + t * (endZ - startZ)
        g.box(x, edge, z, 0.11, 0.11, 0.84, tone)
      }
    }
    const [x, z] = deck.at(-1)
    g.box(x, edge, z, 0.11, 0.11, 0.84, tone)
  }
}

function arsenale(year, overview = false) {
  const g = new LandmarkGeometry(overview)
  const victoryMonuments = year >= 1571
  for (const [x, height] of [[-10, 16.4], [10, 14.9]]) {
    g.box(x, 0, 0, 4.3, 4.4, height, 'brick')
    g.box(x, 0, 0, 4.7, 4.85, 1.35)
    g.box(x, 0, height - 1.2, 4.65, 4.9, 0.48, 'trim')
    g.box(x, 0, height, 4.96, 5.06, 0.45, 'brick')
    for (const delta of [-1.7, 0, 1.7]) {
      for (const side of [-1, 1]) {
        g.box(x + delta, side * 2.15, height + 0.45, 0.92, 0.68, 1.0, 'brick')
        g.box(x + side * 2.15, delta, height + 0.45, 0.68, 0.92, 1.0, 'brick')
      }
    }
    if (year === 1913 && x < 0) {
      // Ponti and Naya, corroborated by Cotterill plate 35, show the west tower dial.
      const dialHeight = height - 5.75
      const rim = Array.from({ length: 8 }, (_, i) => {
        const angle = (i + 0.5) * Math.PI / 4
        return [x + 1.25 * Math.cos(angle), dialHeight + 1.25 * Math.sin(angle)]
      })
      g.profile(rim, -2.24, 0.12, 'trim')
      g.beam([x, -2.32, dialHeight], [x + 0.47, -2.32, dialHeight + 0.28], 0.10, 0.08, 'iron')
      g.beam([x, -2.32, dialHeight], [x - 0.30, -2.32, dialHeight + 0.72], 0.08, 0.08, 'iron')
    } else if (year === 1886 && x < 0) {
      // Ponti, Naya and the LOC photochrom bound the dial relative to the campo face.
      const dial = Array.from({ length: 24 }, (_, i) => {
        const angle = i * Math.PI / 12
        return [x + 1.2 * Math.cos(angle), height - 3.8 + 1.2 * Math.sin(angle)]
      })
      g.profile(dial, -2.24, 0.12, 'trim')
    } else {
      g.archedPanel(x, -2.24, height - 6.9, 1.2, 2.3)
    }
    g.archedPanel(x, 2.24, height - 6.9, 1.2, 2.3)
    g.box(x - 0.65, -2.24, height - 10.4, 0.3, 0.12, 1.8, 'ink')
    g.gable(x, 0, height + 0.38, 3.73, 3.74, 1.8)
  }

  // The Porta Magna is west of the separate water gate and faces the campo.
  const portalX = -26
  const panel = [[-7, 0], [7, 0], [7, 10.25], [-7, 10.25]].map(([x, z]) => [x + portalX, z])
  g.profile(panel, 2.4, 3.1)
  g.archedPanel(portalX, 0.79, 0.48, 4.25, 7.7)
  g.arch(portalX, 0.74, 6.27, 4.25, 1.92, 0.6, 0.62)
  for (const side of [-1, 1]) {
    const x = portalX + side * 4.7
    g.round(x, 0.5, 0, 0.89, 0.89, 1.07)
    g.round(x, 0.5, 1.07, 0.61, 0.49, 7.85)
    g.box(x, 0.5, 8.92, 1.6, 1.66, 0.7, 'trim')
  }
  g.box(portalX, 2.3, 10.15, 14.9, 3.69, 1.1, 'trim')
  g.box(portalX, 2.35, 11.25, 11.2, 2.6, 2.3, 'brick')
  g.gable(portalX, 2.35, 13.55, 12.0, 2.8, 2.5, 'trim')
  g.box(portalX, 0.88, 11.45, 4.8, 0.52, 1.42, 'trim')
  if (victoryMonuments) g.round(portalX, 2.35, 16.05, 0.64, 0.25, 1.85, 'trim', 8)
  if (year >= 1687) {
    for (const x of [-4.95, 4.95]) {
      g.box(portalX + x, -3.9, 0, 1.38, 2.26, 0.84, 'stone')
      g.box(portalX + x, -3.85, 0.84, 0.97, 1.67, 0.72, 'trim')
      g.round(portalX + x, -4.47, 1.25, 0.44, 0.34, 0.79, 'trim', 8)
    }
  }
  // Mapped bank-to-bank axes and dated views are documented in arsenale-crossings.md.
  if (year === 1729 || year >= 1997) {
    const y = -27.9
    arsenaleCrossing(g, y, 2.7, [[-12.3, 0], [0, 2.75], [12.4, 0]], 'wood')
    if (year >= 1997) {
      // The Miozzi bridge has stone abutments below the timber approaches.
      g.profile([[-9.7, 0], [-7.9, 0], [-7.9, 0.88], [-9.7, 0.53]], y, 2.6)
      g.profile([[7, 0], [9.1, 0], [9.1, 0.66], [7, 1.07]], y, 2.6)
    }
  }
  if (year >= 1863 && year <= 1913) {
    arsenaleCrossing(g, 3.6, 2.5, [[-10.6, 0], [-7, 1.05], [-3.5, 1.55], [0, 1.75],
      [3.5, 1.55], [7, 1.05], [10.8, 0]], 'iron')
  }
  if (year >= 1997) {
    const y = 3.6
    arsenaleCrossing(g, y, 2.5, [[-10.6, 0], [-6.4, 1.75], [6.4, 1.75], [10.8, 0]], 'wood')
    if (!overview) {
      for (const x of [-6.4, 6.4]) {
        for (const edge of [y - 1, y + 1]) g.box(x, edge, 0, 0.45, 0.45, 1.4, 'wood')
      }
    }
  }
  return g.finish('Arsenale water gate and Porta Magna')
}

function vittorioEmanueleMonument() {
  // OSM supplies the site axis. The Library of Congress photochroms show the
  // stepped plinth, horse, rider and lower bronze groups. The 2011 restoration
  // record gives a 4.50 m statue and 10.00 m overall, so the pedestal rises to
  // 5.50 m and the bronze group drawn from 5.14 m to 8.72 m is scaled to 4.50 m.
  const g = new LandmarkGeometry()
  g.box(0, 0, 0, 8.9, 6.2, 0.28)
  g.box(0, 0, 0.28, 8.35, 5.65, 0.28)
  g.box(0, 0, 0.56, 7.75, 5.1, 0.28)
  g.box(0, 0, 0.84, 4.85, 3.72, 0.36)
  g.box(0, 0, 1.2, 4.3, 3.2, 3.84)
  g.box(0, 0, 5.04, 4.72, 3.58, 0.24, 'trim')
  g.box(0, 0, 5.28, 4.98, 3.8, 0.22, 'trim')
  const scale = 4.5 / (8.72 - 5.14)
  const lift = ([x, y, z]) => [x * scale, y * scale, 5.5 + (z - 5.14) * scale]
  const bronze = (points, depth) => g.profile(points.map(([x, z]) => {
    const [px, , pz] = lift([x, 0, z])
    return [px, pz]
  }), 0, depth * scale, 'bronze')
  const limb = (a, b, width, thickness) => g.beam(lift(a), lift(b), width * scale, thickness * scale, 'bronze')

  // The horse faces west along the quay. Keep the open space between its legs.
  bronze([[-1.62, 7.32], [-1.23, 7.67], [-0.9, 7.92], [-0.85, 7.53],
    [-0.53, 6.8], [0.65, 6.69], [1.19, 6.4], [1.36, 5.96],
    [0.98, 5.69], [0.26, 5.64], [-0.58, 5.89], [-0.92, 6.38],
    [-1.18, 7.08], [-1.67, 7.08]], 0.83)
  limb([-0.63, -0.33, 6.06], [-1.19, -0.38, 5.14], 0.26, 0.29)
  limb([-0.64, 0.33, 6.15], [-1.26, 0.48, 5.81], 0.25, 0.24)
  limb([-1.26, 0.48, 5.81], [-1.13, 0.48, 5.56], 0.19, 0.2)
  limb([0.95, -0.33, 6], [0.63, -0.45, 5.14], 0.26, 0.26)
  limb([1, 0.32, 5.98], [1.06, 0.43, 5.14], 0.26, 0.26)
  limb([1.2, 0, 6.24], [1.87, 0.07, 5.68], 0.24, 0.24)
  bronze([[-0.39, 6.5], [-0.37, 6.96], [-0.2, 7.62], [-0.27, 7.98],
    [-0.14, 8.22], [0.18, 8.23], [0.33, 8.05], [0.24, 7.77],
    [0.49, 7.56], [0.51, 6.93], [0.27, 6.52]], 0.68)
  limb([-0.09, 0.2, 7.49], [-0.72, 0.65, 7.82], 0.24, 0.25)
  limb([-0.72, 0.65, 7.82], [-0.85, 0.7, 8.72], 0.1, 0.1)

  g.profile([[-4.05, 0.84], [-3.86, 1.41], [-3.2, 1.52], [-2.85, 2.31],
    [-2.54, 2.64], [-2.27, 2.32], [-2.16, 1.48], [-2.33, 0.84]], 0, 1.9, 'bronze')
  g.profile([[2.16, 0.84], [2.24, 2.2], [2.52, 2.57], [2.84, 2.34],
    [3.16, 1.48], [3.82, 1.46], [4.03, 0.84]], 0, 1.84, 'bronze')
  return g.finish('Monument to Vittorio Emanuele II')
}

/**
 * Detailed landmarks in local meters, with east, north and vertical axes.
 * Positive bearings rotate clockwise around the anchor.
 * @returns {{id:string,coordinate:[number,number],bearing:number,pickable?:boolean,checkExtrusions?:boolean,build:(overview:boolean)=>import('three').Group}[]}
 */
export function landmarkDefinitions(eraId) {
  const year = years.get(eraId)
  // Editions before 1500 use the early renderer. The Arsenale model includes the c. 1460 Porta Magna.
  if (!year || year < 1500) return []
  /** @type {ReturnType<typeof landmarkDefinitions>} */
  const landmarks = [
    { id: 'fondaco-dei-tedeschi', coordinate: [12.33669, 45.438257], bearing: -75, build: overview => fondaco(year, overview) },
    // The CTRN shop-row outlines' long edges average 130.1° and the OSM outline 129.9°, so the stone bridge's axis is 130°.
    { id: 'ponte-di-rialto', coordinate: [12.335939, 45.438053], bearing: year < 1592 ? 42 : 40, build: overview => year < 1592 ? timberRialto(overview) : stoneRialto(overview, eraId === 'today') },
    { id: 'campanile-di-san-marco', coordinate: [12.33905, 45.43404], bearing: -20, build: overview => campanile(year, overview, eraId === 'c1886') },
    { id: 'ponte-delle-guglie', coordinate: [12.325543, 45.443652], bearing: -22, build: overview => guglie(year, overview) },
    { id: 'san-stae', coordinate: [12.33064, 45.44132], bearing: 34, build: overview => sanStae(year < 1709, overview, eraId === 'c1729') },
    { id: 'arsenale', coordinate: arsenaleGate, bearing: 6, build: overview => arsenale(year, overview) },
    { id: dogesPalaceId, coordinate: dogesPalaceAnchor, bearing: dogesPalaceBearing, build: overview => dogesPalace(year, overview) },
    { id: basilicaId, coordinate: basilicaAnchor, bearing: basilicaBearing, build: basilica },
    { id: piazzettaColumnsId, coordinate: piazzettaColumnsAnchor, bearing: 0, build: piazzettaColumns },
  ]
  // Sansovino's Loggetta, built in 1537–1549 against the Campanile, shares the tower's frame.
  if (year >= 1549) landmarks.push({ id: loggettaId, coordinate: [12.33905, 45.43404], bearing: -20, build: overview => loggetta(year, overview) })
  if (eraId === '1500') landmarks.push(sanLorenzoBridge, eufemiaBellTower1500)
  if (eraId === '1500') landmarks.push({ id: procuratie1500Id, coordinate: procuratie1500Anchor,
    bearing: procuratie1500Bearing, build: medievalProcuratie })
  if (eraId === '1500') landmarks.push(clockTower1500)
  if (eraId === 'today') landmarks.push(clockTowerToday, procuratieToday)
  // The Santissima Trinità stood until 1631 and the Fabbriche Nuove from 1554–1556, so c. 1600 draws both
  // (research/data/period-city/c1600-build.json).
  if (['1500', 'c1600'].includes(eraId)) landmarks.push(trinita1500)
  if (['c1600', 'c1729'].includes(eraId)) landmarks.push(sanPoloMarketC1729)
  if (eraId === carminiEdition) landmarks.push(carminiLandmark)
  if (eraId === fondacoTurchiEdition) landmarks.push(fondacoTurchiLandmark)
  if (eraId === '1846') landmarks.push(railwayApproach1846)
  if (eraId === 'c1886') landmarks.push(alaNapoleonica1886Landmark)
  if (eraId === '1913') landmarks.push(alaNapoleonicaLandmark, sanGiorgio1913Crossing)
  if (eraId === frari1913Edition) landmarks.push(frari1913Landmark)
  if (year >= 1592) landmarks.push({ id: 'il-redentore', coordinate: [12.33238, 45.42495], bearing: 9,
    build: overview => redentore(overview, Boolean(giudeccaEarlyFrontage(eraId, 'il-redentore'))) })
  if (year >= 1687) landmarks.push({ id: 'santa-maria-della-salute', coordinate: [12.33472, 45.43057], bearing: 1,
    build: overview => salute(overview, eraId === 'c1729', eraId === '1913' || eraId === 'today') })
  if (year >= 1854) landmarks.push({ id: 'ponte-dell-accademia', coordinate: [12.328944, 45.431685], bearing: -62, build: overview => accademia(year < 1933, overview) })
  if (year >= 1887) landmarks.push({ id: 'vittorio-emanuele-ii-monument', coordinate: [12.3433444, 45.433896], bearing: -4.4,
    pickable: true, build: vittorioEmanueleMonument })
  const scalzi = scalziDefinition(year)
  if (scalzi) landmarks.push(scalzi)
  // The Lido's detailed site (research/data/islands/lido.json, landmarks).
  const sanNicolo = lidoSanNicolo(eraId)
  if (sanNicolo) landmarks.push(sanNicolo)
  if (year >= 2008) landmarks.push({ id: 'ponte-della-costituzione', coordinate: [12.319437, 45.438842], bearing: -52, build: overview => costituzione(overview) })
  landmarks.push(...buranoTorcelloLandmarks(eraId))
  landmarks.push(...minorIslandsLandmarks(eraId))
  landmarks.push(...muranoDonatoLandmarks(eraId))
  // The Sant'Andrea fort, the sant-erasmo area's detailed site, and its named structures, in the forms its dated input records.
  const fort = santAndreaFort(eraId)
  if (fort) landmarks.push(fort)
  landmarks.push(...santErasmoWorks(eraId))
  return landmarks
}

/** @returns {Landmark[]} */
export function landmarkModels(eraId) {
  return landmarkDefinitions(eraId).map(({id,coordinate,bearing,build}) => ({
    id, coordinate, bearing, model:build(false),
  }))
}
