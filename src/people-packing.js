// The build packs the people of each edition (public/city/people/*.json) into columns with exactly the same rows, and the
// readers unpack them. An id is a hash, which doesn't compress, so most give way to the number the bake hashed.
import { unitHash } from './unit-hash.js'

/** A person's row: id, activity, lng, lat, bearing, rule, anchor, the metres nudged and, for a walker, the metres walked.
 * @typedef {[string, string, number, number, number, string, string, number, number?]} PersonRow */
/** Each person's place is its step from the last one, in units of 1e-7 degrees. `id` is the number or, where none gives it, the id.
 * @typedef {{ id: (string | number)[], activity: string[], east: number[], north: number[], bearing: number[], rule: string[],
 *   anchor: string[], nudged: number[], walk: number[] }} PackedPeople */

// The bake places at most a few hundred people at one anchor.
const most = 1000

/** The id the bake gives the k-th person a rule seeks to place at an anchor.
 * @param {string} edition @param {string} rule @param {string} anchor @param {number} k */
export function seededPersonId(edition, rule, anchor, k) {
  return `${edition}-${rule}-${Math.floor(unitHash(`${edition}/${rule}/${anchor}/${k}`) * 36 ** 6).toString(36).padStart(6, '0')}`
}

/**
 * @template {{ edition: string, people: any[][] }} Baked
 * @param {Baked} baked
 * @returns {Omit<Baked, 'people'> & { people: PackedPeople }}
 */
export function packPeople(baked) {
  const { edition } = baked
  const people = /** @type {PersonRow[]} */ (baked.people)
  const steps = (/** @type {2 | 3} */ axis) => people.map((row, i) =>
    Math.round(row[axis] * 1e7) - (i && Math.round(people[i - 1][axis] * 1e7)))
  const packed = { ...baked, people: {
    id: people.map(([id, , , , , rule, anchor]) => {
      for (let k = 0; k < most; k++) if (seededPersonId(edition, rule, anchor, k) === id) return k
      return id
    }),
    activity: people.map(row => row[1]), east: steps(2), north: steps(3), bearing: people.map(row => row[4]),
    rule: people.map(row => row[5]), anchor: people.map(row => row[6]), nudged: people.map(row => row[7]),
    walk: people.map(row => row[8] ?? 0),
  } }
  // Checked as the page receives it, so a row that this form can't hold stops the build.
  if (JSON.stringify(unpackPeople(JSON.parse(JSON.stringify(packed)))) !== JSON.stringify(baked))
    throw new Error('The people of ' + edition + ' do not unpack to the baked rows')
  return packed
}

/** An edition's people with their rows, whether the build packed them or, in development, not.
 * @param {{ edition: string, record: any, people: any[][] | PackedPeople }} baked @returns {{ edition: string, record: any, people: any[][] }} */
export function unpackPeople(baked) {
  const { edition, people } = baked
  if (Array.isArray(people)) return { ...baked, people }
  let east = 0, north = 0
  return { ...baked, people: people.id.map((id, i) => {
    const rule = people.rule[i], anchor = people.anchor[i], walk = people.walk[i]
    east += people.east[i]
    north += people.north[i]
    const row = [typeof id === 'string' ? id : seededPersonId(edition, rule, anchor, id), people.activity[i], east / 1e7, north / 1e7,
      people.bearing[i], rule, anchor, people.nudged[i]]
    if (walk) row.push(walk)
    return row
  }) }
}
