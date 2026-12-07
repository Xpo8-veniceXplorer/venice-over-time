import process from 'node:process'
import { pathToFileURL } from 'node:url'
import controls from '../research/data/woodcut-controls.json' with { type: 'json' }

const radians = Math.PI / 180
const metresPerDegree = 6371008.8 * radians

function toMetres([lng, lat], [originLng, originLat]) {
  return [(lng - originLng) * Math.cos(originLat * radians) * metresPerDegree, (lat - originLat) * metresPerDegree]
}

export function affineFit(points) {
  if (points.length < 3) return null
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length
  const x = mean(points.map(({ pixel }) => pixel[0]))
  const y = mean(points.map(({ pixel }) => pixel[1]))
  const p = points.map(({ pixel, meters }) => ({ x: pixel[0] - x, y: pixel[1] - y, meters }))
  const xx = p.reduce((s, point) => s + point.x ** 2, 0)
  const yy = p.reduce((s, point) => s + point.y ** 2, 0)
  const xy = p.reduce((s, point) => s + point.x * point.y, 0)
  const determinant = xx * yy - xy ** 2
  if (determinant <= xx * yy * 1e-9) return null
  const coefficients = [0, 1].map((axis) => {
    const centre = mean(p.map(({ meters }) => meters[axis]))
    const xz = p.reduce((s, point) => s + point.x * (point.meters[axis] - centre), 0)
    const yz = p.reduce((s, point) => s + point.y * (point.meters[axis] - centre), 0)
    return [centre, (xz * yy - yz * xy) / determinant, (yz * xx - xz * xy) / determinant]
  })
  return ([u, v]) => coefficients.map(([centre, slopeX, slopeY]) => centre + slopeX * (u - x) + slopeY * (v - y))
}

export function heldOutErrors(points) {
  if (points.length < 4) return { status: 'insufficient-controls', controls: points.length, checks: [] }
  const checks = []
  for (const point of points) {
    const training = points.filter(({ id }) => id !== point.id)
    const predict = affineFit(training)
    if (!predict) return { status: 'degenerate-fold', controls: points.length, failedCheck: point.id, checks }
    const [east, north] = predict(point.pixel)
    const eastMeters = east - point.meters[0]
    const northMeters = north - point.meters[1]
    checks.push({
      id: point.id, fitIds: training.map(({ id }) => id),
      eastMeters, northMeters, meters: Math.hypot(eastMeters, northMeters),
    })
  }
  const errors = checks.map(({ meters }) => meters).sort((a, b) => a - b)
  const mid = Math.floor(errors.length / 2)
  return {
    status: points.length === 4 ? 'minimal-control-network' : 'sparse-control-network',
    controls: points.length, checks,
    medianMeters: (errors[mid] + errors[Math.ceil(errors.length / 2) - 1]) / 2,
    p90Meters: errors[Math.ceil(errors.length * 0.9) - 1],
    maxMeters: errors.at(-1),
  }
}

export function woodcutAlignment(input = controls) {
  const points = new Map(input.points.map((point) => [point.id, {
    id: point.id, pixel: point.pixel, meters: toMetres(point.coordinate, input.origin),
  }]))
  if (points.size !== input.points.length) throw new Error('Duplicate control ID')
  return Object.fromEntries(Object.entries(input.regions).map(([region, ids]) => {
    if (new Set(ids).size !== ids.length || ids.some((id) => !points.has(id))) throw new Error(`Invalid control list for ${region}`)
    return [region, heldOutErrors(ids.map((id) => points.get(id)))]
  }))
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  process.stdout.write(JSON.stringify(woodcutAlignment(), null, 2) + '\n')
}
