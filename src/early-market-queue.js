// Four customers of the early market walk in along their own lanes, wait in a queue and leave again.
import { MathUtils } from 'three'

const cycleS = 44
const turnS = 1.3
// By place in the queue: the bearing faced while waiting, the seconds at which the turns inward and away begin, and
// the walking speed in metres per second.
const places = [
  { face: 312, arrive: 0, leave: 24, speed: 1 },
  { face: 310, arrive: 3, leave: 26, speed: 0.9 },
  { face: 314, arrive: 6, leave: 28, speed: 1.05 },
  { face: 311, arrive: 8.5, leave: 30, speed: 0.95 },
]

/** One customer's step. The figure is baked at its place in the queue, facing out along its lane.
 * @param {number} index Place in the queue, from 0. @param {number} bearing The lane's bearing, outward.
 * @param {number} walkM The lane's length, in whole metres so that each walk ends with the feet together.
 * @param {number | null} time Seconds, or null for a queue standing still.
 * @returns {{distance: number, turn: number, stride: number}} Metres out along the lane, radians added to the baked
 *   rotation, and the swing of the legs, as in `walkingPose`. */
export function queueStep(index, bearing, walkM, time) {
  const { face, arrive, leave, speed } = places[index]
  const queued = MathUtils.degToRad(bearing - face)
  if (time === null) return { distance: 0, turn: queued, stride: 0 }
  const t = time % cycleS
  /** @param {number} start */
  const turned = start => MathUtils.smoothstep(t, start, start + turnS)
  /** @param {number} start */
  const walked = start => MathUtils.clamp((t - start) * speed, 0, walkM)
  const walkedIn = walked(arrive + turnS)
  const walkedOut = walked(leave + turnS)
  return {
    distance: walkM - walkedIn + walkedOut,
    // Half a turn inward, on to the head of the queue, then back to the lane. The turns sum to nothing over a cycle.
    turn: -Math.PI * turned(arrive) + (Math.PI + queued) * turned(arrive + turnS + walkM / speed) - queued * turned(leave),
    stride: Math.sin(2 * Math.PI * (walkedIn + walkedOut)),
  }
}
