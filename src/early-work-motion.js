// A shared clock for the few people taking part in each recorded scene. Positions are along the
// walks checked at bake time. Time is in seconds, or null for the still view and evidence colours.
import { MathUtils } from 'three'
import { queueStep } from './early-market-queue.js'
import { sharesLoad } from './people-evidence.js'

const { clamp, smoothstep } = MathUtils

/** Only the first participant draws the shared load, even when it has changed hands.
 * @param {{action: string, index: number}} work
 * @returns {import('./early-work-loads.js').WorkLoadKind | undefined} */
export function workLoad({ action, index }) {
  if (index || action === 'queue' || action === 'dress-stone') return
  if (action === 'carry-stone') return 'stone'
  if (action === 'gather' || action === 'fodder') return 'fodder'
  return action === 'basket' || action === 'fish' ? action : 'bale'
}

/** Three blows, with a slower lift and a short fall. Rest the mallet on the chisel between runs.
 * @param {number} t */
function chisel(t) {
  if (t >= 3.6) return 1
  const phase = t % 1.2
  return 1 - smoothstep(phase, 0.1, 0.75) + smoothstep(phase, 0.8, 1.05)
}

/** @param {{action: string, index: number}} work
 * @param {{bearing: number, walkM: number}} placement
 * @param {number | null} time */
export function workStep({ action, index }, { bearing, walkM }, time) {
  const still = time === null
  const frame = { distance: 0, turn: 0, stride: 0, stroke: 0, release: 0, transfer: 0 }
  if (action === 'queue') return { ...frame, ...queueStep(index, bearing, walkM, time) }

  if (sharesLoad(action)) {
    // The partners face each other 1.08 m apart. Each holds the near side of a handle, 4 cm
    // from the centre. The empty hands drop away only once the other person has taken the weight.
    const t = (time ?? 0) % 12
    const pass = still ? 0 : 2 * (smoothstep(t, 1, 5) - smoothstep(t, 7, 11)) - 1
    frame.transfer = 0.11 * pass
    frame.stroke = -(0.04 + Math.abs(frame.transfer)) / 0.15
    frame.release = smoothstep(index ? -pass : pass, 0.05, 0.85)
  } else if (action === 'gather' || action === 'fodder') {
    const garden = action === 'gather'
    const t = ((time ?? 0) + (garden ? 0 : 2)) % 8
    // Hoe first, then gather the cuttings. At the pen the helper puts down a bundle beside the herder.
    const lift = smoothstep(t, 2, 3.8) - smoothstep(t, 5, 7)
    frame.stroke = index ? (still ? 0 : (1 - Math.cos(t * Math.PI * (garden ? 1 : 0.5))) / 2)
      : still ? (garden ? 0.5 : -1) : (garden ? 1 : -1) * (2 * lift - 1)
  } else if (action === 'dress-stone') {
    // At the Frari the second mason brushes the neighbouring block in the pause between runs.
    const t = (time ?? 0) % 8
    frame.stroke = index ? smoothstep(t, 3.7, 5) - smoothstep(t, 5.6, 7) : chisel(t)
  } else if (action === 'carry-stone') {
    // The palace mason stops cutting as the carrier arrives. Set the stone down before lifting it for the return.
    const t = (time ?? 7) % 18
    if (index) frame.stroke = chisel(t >= 12 ? t - 12 : t)
    else {
      const out = clamp(t - 1, 0, walkM), back = clamp(t - 12.5, 0, walkM)
      frame.distance = out - back
      if (!still) frame.stride = Math.sin(2 * Math.PI * (out + back))
      frame.stroke = 2 * (smoothstep(t, 5, 7) - smoothstep(t, 9, 11)) - 1
      frame.turn = Math.PI * (smoothstep(t, 11, 12.5) + smoothstep(t, 16, 17.5))
    }
  } else if (action === 'rest') {
    const t = (time ?? 0) % 11
    frame.stroke = still ? 1 : 2 * (smoothstep(t, 1, 3) - smoothstep(t, 6, 8)) - 1
  } else {
    // At the market the first porter rests a bale while a shopper passes (1100), or
    // picks it up as another carrier returns empty (1120). Both lanes end on whole strides.
    const collect = action === 'collect'
    const t = (time ?? 0) % 22
    if (!index) {
      const lift = collect ? smoothstep(t, 1, 3) - smoothstep(t, 17.6, 19.6)
        : 1 - smoothstep(t, 2, 4) + smoothstep(t, 9, 11)
      frame.stroke = still ? 1 : 1 - 2 * lift
    }
    if (walkM && !still) {
      const out = collect ? 3 : 1
      const back = collect ? 10.3 : 12
      const a = clamp(t - out, 0, walkM), b = clamp(t - back, 0, walkM)
      frame.distance = a - b
      frame.stride = Math.sin(2 * Math.PI * (a + b))
      frame.turn = Math.PI * (smoothstep(t, out + walkM, out + walkM + 1.3) +
        smoothstep(t, back + walkM, back + walkM + 1.3))
    }
  }
  return frame
}
