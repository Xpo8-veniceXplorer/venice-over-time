// How the boats move: a boat under way travels its baked route (public/city/boats/<edition>.json `routes`) to one
// end, slows, turns about its centre and comes back, forever, along the route line itself both ways: no other boat
// shares its water (scripts/boats.mjs). Every pose is a pure function of one shared clock, in seconds. Points are
// planar, x east and y north, in any one unit; headings are radians anticlockwise from east, as the scene's rotation
// about its up axis.

// Near boats draw their full mesh; the rest a light one.
export const highDetailMinZoom = 17
export const highDetailReachM = 250
// The angle each arm of a ship's wake makes with its course, whatever its speed (Kelvin, 1887).
export const kelvinAngle = Math.asin(1 / 3)

/** The mesh detail for a boat this far from the map centre at this zoom. @param {number} zoom @param {number} distanceM */
export const boatDetail = (zoom, distanceM) => zoom >= highDetailMinZoom && distanceM <= highDetailReachM ? 'high' : 'low'

// Further out a boat under way moves about ten pixels a second at most and its rocking and rowing are under a pixel, so
// redrawing the whole city for them would cost a great deal and show little.
export const animateMinZoom = 16

/**
 * Whether the boats animate: never in an inspection, for a reader who asks for reduced motion or behind a hidden tab,
 * and only while the city is close enough for their motion to show.
 * @param {{grade: boolean, reducedMotion: boolean, hidden: boolean, zoom: number}} state
 */
export const boatsAnimate = ({ grade, reducedMotion, hidden, zoom }) => !grade && !reducedMotion && !hidden && zoom >= animateMinZoom

// A device that draws the city fewer times a second than this while the boats move, as one drawing in software does,
// would be left too slow to use by redrawing it for them, so its boats keep still. It is judged on its last
// `slowFrames` frames, leaving out the longest gap between them, so that one long task, however long, does not count.
export const minAnimatedRate = 12
export const slowFrames = 24

/**
 * Whether the boats are moving faster than this device can draw: over the last `slowFrames` frames drawn since they
 * began moving on a settled map, the mean gap between frames, the longest left out, is longer than `minAnimatedRate`
 * allows. Too few frames say nothing yet.
 * @param {number[]} frames The times of the frames drawn since, in milliseconds, oldest first.
 */
export function tooSlowToAnimate(frames) {
  if (frames.length < slowFrames) return false
  const recent = frames.slice(-slowFrames)
  const gaps = recent.slice(1).map((time, i) => time - recent[i])
  const typical = (recent.at(-1) - recent[0] - Math.max(...gaps)) / (gaps.length - 1)
  return typical > 1000 / minAnimatedRate
}

/** A stable share in [0, 1) from a boat's id, a different one for each salt. @param {string} id @param {number} [salt] */
export function idShare(id, salt = 0) {
  let hash = 2166136261 ^ salt
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619)
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
  return ((hash ^ (hash >>> 13)) >>> 0) / 2 ** 32
}

/** A boat's speed in metres a second: its type's, a tenth faster or slower by its id. @param {string} id @param {number} speedKmh */
export const boatSpeed = (id, speedKmh) => speedKmh / 3.6 * (0.9 + 0.2 * idShare(id, 1))
// Boats under way are drawn two and a half times faster than their type's speed, so that their motion shows on the map.
export const speedUp = 2.5

/**
 * How much a boat rocks, as a share of the most a boat rocks in open water: least in a rio, more on a canal or under
 * way, and less the longer the vessel. @param {'' | 'rio' | 'canal' | 'open'} water @param {boolean} moving
 * @param {number} lengthM
 */
export function swayShare(water, moving, lengthM) {
  const share = moving ? 0.75 : water === 'rio' ? 0.5 : water === 'open' ? 1 : 0.75
  return share * Math.min(1, 14 / lengthM)
}

/** How often a boat rocks, in hertz: a long hull rocks slower. @param {string} id @param {number} lengthM */
export const swayFrequency = (id, lengthM) =>
  Math.min(0.6, Math.max(0.12, 0.5 * Math.sqrt(10 / lengthM))) * (0.9 + 0.2 * idShare(id, 2))

// Each stroke of a Venetian oar carries the boat 5–6 m, at 10–13 strokes a minute when cruising (Cherini, Le gondole
// di Venezia), so a boat drawn faster takes its strokes faster, up to what a rower can keep up. A slow, heavy boat takes
// shorter strokes rather than fewer than ten a minute.
const strokeM = 5.5
const strokesPerMinute = [10, 20]

/**
 * The rowers' share of the way through a stroke, 0 at its start and 1 at its end, the strokes coming as often as the
 * boat's speed needs, each boat a little faster or slower than the next but always within what a rower keeps up.
 * @param {string} id @param {number} t @param {number} speed In metres a second.
 */
export function rowingInfluence(id, t, speed) {
  const wanted = 60 * speed / strokeM * (0.95 + 0.1 * idShare(id, 3))
  const frequency = Math.min(strokesPerMinute[1], Math.max(strokesPerMinute[0], wanted)) / 60
  return (1 - Math.cos(2 * Math.PI * frequency * t + 2 * Math.PI * idShare(id, 4))) / 2
}

/**
 * @typedef {object} BoatRoute
 * @property {number[][]} points
 * @property {number[]} clear How far the centre may move sideways either way at each point.
 * @property {number[]} along The distance along the route to each point.
 * @property {number} total
 * @property {number} length The boat's length.
 * @property {number} window Half the stretch of route the heading looks along.
 * @property {number} speed
 * @property {number} ramp The distance over which the boat gets under way, and slows to a stop at an end.
 * @property {number} rampTime
 * @property {number} legTime The time from one end to the other.
 * @property {number} turnTime The time a turn takes at an end.
 * @property {number} period
 * @property {number} startTime Where in its period the boat is at time 0.
 */

/**
 * A boat's route, ready to pose; none when it has no route or no speed.
 * @param {number[][] | undefined} points The route of the boat's centre.
 * @param {number[]} clear How far the centre may move sideways either way at each point.
 * @param {{length: number, speed: number | undefined, start: number[], heading: number}} boat Its length, its speed in
 *   units a second, and where it lies and faces at time 0.
 * @returns {BoatRoute | undefined}
 */
export function boatRoute(points, clear, { length, speed, start, heading }) {
  if (!points || points.length < 2 || !(speed > 0)) return
  const along = [0]
  for (let i = 1; i < points.length; i++) {
    along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  }
  const total = along.at(-1)
  if (!(total > 0)) return
  const ramp = Math.min(total / 2, length)
  const legTime = (total + 2 * ramp) / speed
  // The bow sweeps half a circle at about the boat's speed.
  const turnTime = Math.max(6, Math.PI * length / 2 / speed)
  /** @type {BoatRoute} */
  const route = {
    points, clear, along, total, length, window: length / 2, speed, ramp, rampTime: 2 * ramp / speed,
    legTime, turnTime, period: 2 * (legTime + turnTime), startTime: 0,
  }
  // It sets off from where it lies, the way its bow points along the route.
  const { distance, direction } = nearest(route, start)
  const forward = Math.cos(heading) * direction[0] + Math.sin(heading) * direction[1] >= 0
  route.startTime = forward ? timeAt(route, distance) : legTime + turnTime + timeAt(route, total - distance)
  return route
}

/** The distance along the route nearest a point, and the route's direction there. @param {BoatRoute} route @param {number[]} point */
function nearest({ points, along }, [x, y]) {
  let best = { gap: Infinity, distance: 0, direction: [1, 0] }
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [dx, dy] = [points[i][0] - ax, points[i][1] - ay]
    const length = Math.hypot(dx, dy)
    if (!length) continue
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length ** 2))
    const gap = Math.hypot(ax + u * dx - x, ay + u * dy - y)
    if (gap < best.gap) best = { gap, distance: along[i - 1] + u * length, direction: [dx / length, dy / length] }
  }
  return best
}

/** The time into a leg at which the boat has come `distance` from its start. @param {BoatRoute} route @param {number} distance */
function timeAt({ total, ramp, rampTime, legTime, speed }, distance) {
  if (distance <= ramp) return rampTime * Math.sqrt(distance / ramp)
  if (distance >= total - ramp) return legTime - rampTime * Math.sqrt((total - distance) / ramp)
  return rampTime + (distance - ramp) / speed
}

/**
 * How far the boat has come `time` into a leg, and its speed as a share of its full speed: it gathers way and slows
 * evenly over the ramp at each end. @param {BoatRoute} route @param {number} time
 */
function legAt({ total, ramp, rampTime, legTime, speed }, time) {
  if (time < rampTime) return { distance: ramp * (time / rampTime) ** 2, share: time / rampTime }
  if (time > legTime - rampTime) return { distance: total - ramp * ((legTime - time) / rampTime) ** 2, share: (legTime - time) / rampTime }
  return { distance: ramp + (time - rampTime) * speed, share: 1 }
}

/** The point `distance` along the route, with its clearance. @param {BoatRoute} route @param {number} distance */
export function pointAt({ points, clear, along }, distance) {
  let low = 0
  let high = along.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (along[middle] <= distance) low = middle
    else high = middle
  }
  const u = along[high] > along[low] ? Math.min(1, Math.max(0, (distance - along[low]) / (along[high] - along[low]))) : 0
  return {
    x: points[low][0] + u * (points[high][0] - points[low][0]),
    y: points[low][1] + u * (points[high][1] - points[low][1]),
    clear: Math.max(0, clear[low] + u * (clear[high] - clear[low])),
  }
}

/**
 * The heading along the route at `distance`: along the chord over a boat's length centred there, so that it turns
 * smoothly through each bend instead of snapping at the vertices. @param {BoatRoute} route @param {number} distance
 */
export function routeHeading(route, distance) {
  const a = pointAt(route, Math.max(0, distance - route.window))
  const b = pointAt(route, Math.min(route.total, distance + route.window))
  return Math.atan2(b.y - a.y, b.x - a.x)
}

/**
 * Where the boat is at time `t`: its centre, its heading, its speed as a share of its full speed, and the clearance at
 * its place on the route.
 * @param {BoatRoute} route @param {number} t
 * @returns {{x: number, y: number, heading: number, share: number, clear: number}}
 */
export function boatPose(route, t) {
  const { legTime, turnTime, period, total } = route
  let time = ((route.startTime + t) % period + period) % period
  if (time < legTime) return travel(route, time, 1)
  time -= legTime
  if (time < turnTime) return turn(route, total, routeHeading(route, total), time)
  time -= turnTime
  if (time < legTime) return travel(route, time, -1)
  return turn(route, 0, routeHeading(route, 0) + Math.PI, time - legTime)
}

/** @param {BoatRoute} route @param {number} time @param {number} direction 1 out along the route, -1 back. */
function travel(route, time, direction) {
  const { distance: travelled, share } = legAt(route, time)
  const distance = direction > 0 ? travelled : route.total - travelled
  const heading = routeHeading(route, distance) + (direction > 0 ? 0 : Math.PI)
  const { x, y, clear } = pointAt(route, distance)
  return { x, y, heading, share, clear }
}

/** Half a turn to port about the end's point, easing in and out. @param {BoatRoute} route @param {number} distance @param {number} from @param {number} time */
function turn(route, distance, from, time) {
  const { x, y, clear } = pointAt(route, distance)
  const heading = from + Math.PI * (1 - Math.cos(Math.PI * time / route.turnTime)) / 2
  return { x, y, heading, share: 0, clear }
}
