import maplibregl from 'maplibre-gl'
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import { caDaMosto } from './ca-da-mosto.js'
import { ordinaryEarlyRoof } from './early-appearance.js'
import { drawsEarlyBlocks } from './early-block-groups.js'
import { earlyBlockRoofs } from './early-block-roofs.js'
import { attachBoats, hasBoats } from './boats.js'
import { attachPeople } from './people.js'
import { earlyArcadeLandmarks } from './early-arcades.js'
import { arsenaleMeshIds, earlyArsenaleLandmarks } from './early-arsenale.js'
import { earlyDonatoLandmarks } from './early-donato.js'
import { attachDucalPresence } from './ducal-presence.js'
import { earlyDucalLandmarks } from './early-ducal.js'
import { earlyPalmieriLandmarks, palmieriHouse, palmieriTowers } from './early-palmieri.js'
import { drawsEarlyRoof } from './early-roof-forms.js'
import { earlyRoofLandmarks } from './early-roof-meshes.js'
import { sanNicoloBearing, sanNicoloFront, sanNicoloId } from './early-san-nicolo.js'
import { sanNicoloBasilica } from './san-nicolo-basilica.js'
import { earlySiteFeatures } from './early-sites.js'
import { footprintGround, onRelief, reliefHeight, reliefShown } from './early-relief.js'
import { createPeriodSceneLayer as renderLandmarks } from './engraving.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { attachGroundShadows } from './ground-relief.js'
import { donatoEras, donatoId } from './murano-donato.js'
import { appearanceFor } from './period-materials.js'
import { attachPeriodGround } from './period-ground.js'

const altinumHall = 'altinum-episcopal-church'
const foundationWidth = 4
const foundationBand = 0.45

/** @returns {{id: string, coordinate: [number, number], bearing: number, pickable: boolean, build: (overview: boolean) => import('three').Group}[]} */
export function earlyAltinumLandmarks(features) {
  const hall = features.find(({ properties }) => properties.id === altinumHall)
  if (!hall) return []
  const { id, height, roofRise } = hall.properties
  // The authored hall has due east–west eaves. Fit the mesh to its map footprint.
  const [northwest, , southeast] = hall.geometry.coordinates[0]
  const west = maplibregl.MercatorCoordinate.fromLngLat(northwest)
  const east = maplibregl.MercatorCoordinate.fromLngLat(southeast)
  const centre = new maplibregl.MercatorCoordinate((west.x + east.x) / 2, (west.y + east.y) / 2, 0)
  const scale = centre.meterInMercatorCoordinateUnits()
  const width = (east.y - west.y) / scale
  const length = (east.x - west.x) / scale
  return [{
    id,
    coordinate: centre.toLngLat().toArray(),
    bearing: 90,
    pickable: true,
    build(overview) {
      const geometry = new LandmarkGeometry(overview)
      // With bearing 90, local +x is south and -y is west.
      const cornerX = (width - foundationWidth) / 2
      const cornerY = (foundationWidth - length) / 2
      geometry.box(cornerX, cornerY, 0, foundationWidth, foundationWidth, foundationBand, 'foundation')
      geometry.box(-foundationWidth / 2, 0, 0, width - foundationWidth, length, foundationBand, 'wall')
      geometry.box(cornerX, foundationWidth / 2, 0, foundationWidth, length - foundationWidth, foundationBand, 'wall')
      geometry.box(0, 0, foundationBand, width, length, height - foundationBand, 'wall')
      geometry.gable(0, 0, height, width, length, roofRise, 'wall', 'roof')
      return geometry.finish('Inferred episcopal hall at Altinum')
    },
  }]
}

/** @param {ReturnType<typeof earlySiteFeatures>['features']} features
 * @returns {ReturnType<typeof earlyAltinumLandmarks>} */
function earlySanNicoloLandmarks(features) {
  if (!features.some(({ properties }) => properties.id === sanNicoloId)) return []
  return [{
    id: sanNicoloId,
    coordinate: sanNicoloFront,
    bearing: sanNicoloBearing,
    pickable: true,
    build(overview) {
      const geometry = new LandmarkGeometry(overview)
      sanNicoloBasilica(geometry)
      return geometry.finish('Romanesque basilica of San Nicolò al Lido')
    },
  }]
}

// The first edge runs inland from the canal front. The tile roof runs along it.
/** @param {ReturnType<typeof earlySiteFeatures>['features']} features
 * @returns {ReturnType<typeof earlyAltinumLandmarks>} */
export function earlyDorsoduroRoofs(features) {
  return features.flatMap(({ geometry, properties }) => {
    const { id, height, roofRise, site } = properties
    if (geometry.type !== 'Polygon' || site !== 'medieval-dorsoduro' || !(roofRise > 0)) return []
    const [front, back, opposite, otherFront] = geometry.coordinates[0].map(
      ([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
    const centre = new maplibregl.MercatorCoordinate((front.x + opposite.x) / 2, (front.y + opposite.y) / 2, 0)
    const scale = centre.meterInMercatorCoordinateUnits()
    const width = Math.hypot(otherFront.x - front.x, otherFront.y - front.y) / scale
    const depth = Math.hypot(back.x - front.x, back.y - front.y) / scale
    const bearing = Math.atan2(otherFront.y - front.y, otherFront.x - front.x) * 180 / Math.PI
    return [{
      id,
      coordinate: centre.toLngLat().toArray(),
      bearing,
      pickable: true,
      build(overview) {
        const geometry = new LandmarkGeometry(overview)
        geometry.gable(0, 0, height, width, depth, roofRise, 'wood', 'roof')
        return geometry.finish('Inferred San Gregorio tile roof')
      },
    }]
  })
}

/**
 * @param {string} eraId
 * @param {ReturnType<typeof earlySiteFeatures>['features']} features
 * @param {string} water
 * @returns {(ReturnType<typeof earlyAltinumLandmarks>[number] & {checkExtrusions: boolean})[]}
 */
export function earlyOrdinaryRoofs(eraId, features, water = 'working') {
  return features.flatMap(({ geometry, properties }) => {
    const { id, height } = properties
    const sample = ordinaryEarlyRoof(eraId, id)
    if (!sample || (water === 'high' && sample.marshAtHigh) || geometry.type !== 'MultiPolygon') return []
    const rings = geometry.coordinates[sample.part]
    if (rings?.length !== 1 || rings[0].length !== 5) return []

    const corners = rings[0].slice(0, 4).map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
    const centre = new maplibregl.MercatorCoordinate(
      (corners[0].x + corners[2].x) / 2, (corners[0].y + corners[2].y) / 2, 0)
    const scale = centre.meterInMercatorCoordinateUnits()
    const points = corners.map(point => new Vector2((point.x - centre.x) / scale, (centre.y - point.y) / scale))
    if (ShapeUtils.isClockWise(points)) points.reverse()
    if (points[0].distanceTo(points[1]) > points[0].distanceTo(points[3])) points.push(points.shift())
    const [a, b, c, d] = points
    const [front, back] = [a.clone().lerp(b, 0.5), c.clone().lerp(d, 0.5)]
    const rise = Math.min(a.distanceTo(b) * 0.24, eraId === 'c1200' ? 1.8 : 2.2)
    const surface = vertices => {
      const positions = vertices.flatMap(point =>
        [point.x, point.y, point === front || point === back ? height + rise : height])
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
      geometry.computeVertexNormals()
      return geometry
    }
    return [{
      id,
      coordinate: centre.toLngLat().toArray(),
      bearing: 0,
      pickable: true,
      checkExtrusions: true,
      build(overview) {
        const geometry = new LandmarkGeometry(overview)
        geometry.add(surface([a, b, front, c, d, back]), 'wall')
        geometry.add(surface([b, c, back, b, back, front, d, a, front, d, front, back]), 'roof')
        return geometry.finish('Representative roof')
      },
    }]
  })
}

export function earlySceneLandmarks(eraId, features, reading, arcades = '', water = 'working') {
  return [
    // The c. 1100, c. 1120 and c. 1160 reading without the west narthex leaves out its brick façade with its site.
    ...earlyDucalLandmarks(eraId, reading).filter(({ id }) => !['c1100', 'c1120', 'c1160'].includes(eraId) || id !== 'ducal-basilica-west' ||
      features.some(({ properties }) => properties.id === id)),
    ...earlyAltinumLandmarks(features),
    ...earlySanNicoloLandmarks(features),
    ...earlyDorsoduroRoofs(features),
    ...earlyDonatoLandmarks(eraId, features),
    ...earlyArcadeLandmarks(eraId, arcades),
    ...earlyPalmieriLandmarks(features),
    ...earlyArsenaleLandmarks(features),
    ...earlyOrdinaryRoofs(eraId, features, water),
    ...earlyRoofLandmarks(eraId, features),
  ]
}

/**
 * The review grade of a part of Santi Maria e Donato's model in c. 1160, c. 1200 or c. 1346, from that edition's
 * appearance record, or undefined where the edition or the review mode has none.
 * @param {string} eraId @param {string | undefined} grade @param {string} tone
 */
export function donatoPartGrade(eraId, grade, tone) {
  if (!donatoEras.includes(eraId) || !['appearance', 'material', 'colour'].includes(grade ?? '')) return undefined
  const appearance = appearanceFor(eraId, donatoId)
  // The plain nave and aisle walls are graded with the façade, and the roofs with their covering (period-materials.js).
  if (tone === 'donato-nave') return appearance.facade.grade
  if (tone === 'donato-roof' || tone === 'donato-flanged-roof') return appearance.roof.grade
  if (grade !== 'material') return appearance.colour.grade
  return (tone === 'donato-marble' ? appearance.trim : appearance.wall).grade
}

/** @param {{eraId: string, grade?: string, reading?: string, arcades?: string, water?: 'low' | 'working' | 'high',
 *   settlement?: string, onBusy?: (busy: boolean) => void}} options */
export function createPeriodSceneLayer({ eraId, grade, reading, arcades = '', water = 'working', settlement = '', onBusy = undefined }) {
  const { features } = earlySiteFeatures(eraId, reading, arcades, { water })
  const grades = grade ? new Map(features.map(({ properties }) =>
    [properties.id, properties[grade + '_grade']])) : undefined
  // Before 900 the landmarks stand on the relief of the plain scene, and MapLibre raises each extrusion by the ground
  // under its footprint.
  const relief = reliefShown(eraId, { grade })
  // The relief levels the ground under the sites of the chosen reading (early-relief.js).
  const sites = { reading, arcades }
  const extrusionGround = relief ? footprintGround(eraId, water, sites) : undefined
  const landmarks = earlySceneLandmarks(eraId, features, reading, arcades, water)
    .map(landmark => relief ? onRelief(landmark, eraId, water, sites) : landmark)
  const hallAppearance = grade === 'appearance' && grades?.has(altinumHall) ? appearanceFor(eraId, altinumHall) : undefined
  return renderLandmarks(landmarks, grades ? (id, tone) => {
    const donatoPart = id === donatoId ? donatoPartGrade(eraId, grade, tone) : undefined
    if (donatoPart) return donatoPart
    if ((id === sanNicoloId || arsenaleMeshIds.includes(id) || ordinaryEarlyRoof(eraId, id) || drawsEarlyRoof(eraId, id)) &&
      (grade === 'material' || grade === 'colour')) {
      const appearance = appearanceFor(eraId, id)
      if (grade === 'colour') return appearance.colour.grade
      return tone === 'roof' ? appearance.roof.grade : appearance.wall.grade
    }
    if ([caDaMosto, palmieriHouse, palmieriTowers].includes(id) && ['appearance', 'material', 'colour'].includes(grade)) {
      const appearance = appearanceFor(eraId, id)
      if (tone === 'roof') return appearance.roof.grade
      if (grade === 'colour') return appearance.colour.grade
      return (tone === 'trim' ? appearance.trim : appearance.wall).grade
    }
    if (id === altinumHall && hallAppearance) {
      const member = { foundation: hallAppearance.foundation, wall: hallAppearance.wall, roof: hallAppearance.roof }[tone]
      if (member) return member.grade
    }
    return grades.get(id) ?? 'D'
  } : undefined, eraId, (map, scene, origin, scale) => {
    const ground = relief ? point => reliefHeight(eraId, water, point, sites) : undefined
    if (!grade) attachDucalPresence(map, scene, origin, scale, features, ground)
    const removeRoofs = drawsEarlyBlocks(eraId, settlement) ? earlyBlockRoofs({
      eraId, grade, water, ground, onBusy,
    })(map, scene, origin, scale) : undefined
    const removeShadows = grade ? undefined : attachGroundShadows(map, scene, origin, scale, earlyShadowCasters,
      extrusionGround, ground)
    // The boats of c. 1200 and c. 1346 float on the flat working water they were placed on, so the low and high water
    // scenarios leave them out; c. 700 and c. 840 draw theirs with the roofs.
    const removeBoats = hasBoats(eraId) && !relief && water === 'working'
      ? attachBoats(map, scene, eraId, origin, scale, { grade, waterZ: 0 }) : undefined
    // The people at work stand on the working water's ground, on the relief where it is drawn; the low and high water
    // scenarios leave them out, and the settlement's people go with its houses.
    const removePeople = water === 'working' ? attachPeople(map, scene, eraId, origin, scale, {
      grade, ground,
      settlement: drawsEarlyBlocks(eraId, settlement),
    }) : undefined
    // The medieval city's trodden ground at its true size (src/period-ground.js).
    const removeGround = grade ? undefined : attachPeriodGround(map, eraId, origin, scale)
    return () => {
      removeGround?.()
      removePeople?.()
      removeBoats?.()
      removeShadows?.()
      removeRoofs?.()
    }
  }, extrusionGround)
}

/** @type {import('./ground-relief.js').Caster[]} */
const earlyShadowCasters = [
  { layer: 'early-site-volume', source: 'early-sites' },
  { layer: 'early-block-volume', source: 'early-blocks' },
]
