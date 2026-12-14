// The people aboard the early boats under way, c. 700 to c. 1160: each crew of research/data/early-boat-crews.json,
// found by its boat's type and the edition, drawn by src/boat-crew.js on a hull frame read from the boat's own outline
// (src/early-boats.js) and set in the boat's place in local east/north metres. The early boats lie still, so each crew is
// fixed at one point of its stroke. Moored and drawn-up boats, the moored ships and the editions without boats carry no
// one (the record's `none`). early-block-roofs.js gathers the crews into one mesh beside the hulls.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'
import record from '../research/data/early-boat-crews.json' with { type: 'json' }
import { crewTriangles } from './boat-crew.js'
import { createBuilder } from './boat-mesh.js'
import { notApplicableColour } from './early-block-groups.js'
import { gradeColors } from './grade-colors.js'

/** @typedef {{grade: string, reason: {en: string, it: string}, sourceIds: string[]}} CrewGrade */
/**
 * @typedef {{id: string, type: string, editions: string[], crew: {at: number, side: number,
 *   pose: import('./boat-forms.js').Pose, oarSide?: number}[], colours: {crew: string}, grades: Record<string, CrewGrade>}} EarlyCrew
 */

/**
 * The crew of a boat of `type` drawn as `item` in `edition`, if its evidence gives it one.
 * @param {string} edition @param {string | undefined} item @param {string | undefined} type
 * @returns {EarlyCrew | undefined}
 */
export function earlyCrew(edition, item, type) {
  if (item !== record.item) return
  return /** @type {EarlyCrew[]} */ (record.crews).find(crew => crew.type === type && crew.editions.includes(edition))
}

// The crew's attribute that an inspection of each of the map's attributes shows: where the crew is aboard, the reach of
// its oars, its stance, its dress and its date. A person has no roof.
/** @type {Record<string, string>} */
const inspected = {
  position: 'position', footprint: 'oars', height: 'stance', appearance: 'appearance', material: 'appearance', colour: 'appearance',
  date: 'date',
}

/** The crew's grade for an inspected attribute; its weakest when the attribute is none of the map's. @param {EarlyCrew} crew @param {string} attribute */
export function earlyCrewGrade(crew, attribute) {
  if (attribute === 'roof') return 'N'
  const key = inspected[attribute]
  if (key) return crew.grades[key].grade
  return Object.values(crew.grades).reduce((weakest, { grade }) => grade > weakest ? grade : weakest, 'A')
}

/**
 * A hull frame (src/boat-mesh.js) read from an early boat's gunwale outline, bow first and stern halfway round, as
 * src/early-boats.js draws it: the gunwale at `freeboard` all round and the floor at 0.35 of it. `toLocal` takes a point
 * of the frame's model space, x from the stern to the bow, y to port and z up from the water, to local metres.
 * @param {number[][]} outline @param {number} freeboard
 */
export function outlineFrame(outline, freeboard) {
  const [bow, stern] = [outline[0], outline[Math.floor(outline.length / 2)]]
  const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const u = [(bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length]
  const v = [-u[1], u[0]]
  const middle = [(bow[0] + stern[0]) / 2, (bow[1] + stern[1]) / 2]
  // Each side's gunwale from the stern to the bow: how far along the keel line each corner lies, and how far out.
  const sides = [1, -1].map(side => [[-length / 2, 0], ...outline
    .map(([x, y]) => [(x - middle[0]) * u[0] + (y - middle[1]) * u[1], (x - middle[0]) * v[0] + (y - middle[1]) * v[1]])
    .filter(([, across]) => Math.sign(across) === side)
    .map(([along, across]) => [along, Math.abs(across)])
    .sort((a, b) => a[0] - b[0]), [length / 2, 0]])
  /** @param {number} t @param {number} [side] */
  const half = (t, side = 1) => {
    const line = sides[side < 0 ? 1 : 0]
    const along = (t - 0.5) * length
    const i = line.findIndex(([at], k) => k > 0 && along <= at)
    if (i < 0) return 0
    const [[a, from], [b, to]] = [line[i - 1], line[i]]
    return Math.max(0, b > a ? from + (to - from) * (along - a) / (b - a) : to)
  }
  /** @type {import('./boat-mesh.js').HullFrame} */
  const frame = {
    length, beam: half(0.5) + half(0.5, -1), open: true, x: t => (t - 0.5) * length, half,
    gunwale: () => freeboard, deck: () => 0.35 * freeboard,
  }
  const toLocal = (/** @type {number[]} */ [x, y, z]) => [middle[0] + u[0] * x + v[0] * y, middle[1] + u[1] * x + v[1] * y, z]
  return { frame, toLocal }
}

/**
 * The crew's triangles on a boat of this outline and freeboard, in local metres above the water, fixed at the record's
 * point of the stroke, with a linear RGB colour for each corner.
 * @param {EarlyCrew} crew @param {number[][]} outline @param {number} freeboard
 */
export function earlyCrewTriangles(crew, outline, freeboard) {
  const { frame, toLocal } = outlineFrame(outline, freeboard)
  const builder = createBuilder()
  const form = /** @type {import('./boat-forms.js').BoatForm} */ ({
    hull: 'flat', lengthM: frame.length, beamM: frame.beam, freeboardM: freeboard, crew: crew.crew, colours: { hull: '#000000', ...crew.colours },
  })
  crewTriangles(builder, form, frame, { detail: 'high' })
  const share = record.pose.stroke
  /** @type {number[]} */
  const positions = []
  for (let i = 0; i < builder.positions.length; i += 3) {
    positions.push(...toLocal([0, 1, 2].map(k => builder.positions[i + k] * (1 - share) + builder.stroke[i + k] * share)))
  }
  return { positions, colours: builder.colours }
}

/**
 * The crews of an edition's boats under way, gathered for one mesh: each triangle names its boat's record, and in an
 * inspection takes the colour of the crew's grade.
 * @param {string} edition @param {string} [grade] The inspected attribute, if any.
 */
export function earlyCrewBatch(edition, grade = '') {
  /** @type {number[]} */ const positions = []
  /** @type {number[]} */ const colours = []
  /** @type {number[]} */ const owners = []
  return {
    positions,
    /**
     * The crew of one boat, if it has one, on its outline in local metres; `base` is the height of the water under it.
     * @param {Record<string, any>} properties @param {number[][]} outline @param {number} owner @param {number} [base]
     */
    add(properties, outline, owner, base = 0) {
      const crew = earlyCrew(edition, properties.item, properties.boat)
      if (!crew) return
      const drawn = earlyCrewTriangles(crew, outline, Number(properties.height))
      const graded = grade && earlyCrewGrade(crew, grade)
      const tint = graded && new Color(graded === 'N' ? notApplicableColour : gradeColors[graded] ?? gradeColors.D).toArray()
      for (let i = 0; i < drawn.positions.length; i += 3) {
        positions.push(drawn.positions[i], drawn.positions[i + 1], drawn.positions[i + 2] + base)
        colours.push(...(tint || drawn.colours.slice(i, i + 3)))
      }
      for (let k = 0; k < drawn.positions.length / 9; k++) owners.push(owner)
    },
    /** One mesh of every crew added, each triangle naming its boat among `ids`. @param {string[]} ids */
    mesh(ids) {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
      geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
      geometry.computeVertexNormals()
      geometry.userData.faceRecords = { ids, faces: Uint32Array.from(owners) }
      const material = new MeshStandardMaterial({
        vertexColors: true, roughness: 0.85, metalness: 0, flatShading: true, side: DoubleSide, name: 'early-boat-crews',
      })
      return Object.assign(new Mesh(geometry, material), { name: 'early-boat-crews' })
    },
  }
}
