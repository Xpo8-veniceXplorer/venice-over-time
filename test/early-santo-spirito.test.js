import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = path => readFileSync(new URL(`../research/data/early-lagoon/${path}`, import.meta.url), 'utf8')
const mask = JSON.parse(read('bathymetry-2002.json'))
const entry = read('bathymetry.py').match(/\("santo-spirito", (\d+), \[([\s\S]*?)\]\)/)

const reach = [[12.3315, 45.387], [12.3303, 45.391], [12.3314, 45.397], [12.3319, 45.402], [12.3351, 45.407]]
const kept = {
  'east of Poveglia': [12.334, 45.382],
  'west of Poveglia': [12.3283, 45.382],
  'towards Malamocco': [12.333, 45.3765],
  'Canal Orfano': [12.341, 45.415],
  'Orfano junction': [12.3382, 45.412],
  'north of San Clemente': [12.334, 45.412],
  'west of San Clemente': [12.328, 45.411],
}

const perDegree = 111195
const metres = ([lng, lat]) => [lng * perDegree * Math.cos(45.4 * Math.PI / 180), lat * perDegree]
const distance = (point, line) => {
  const [x, y] = metres(point)
  return Math.min(...line.slice(1).map((end, i) => {
    const [ax, ay] = metres(line[i])
    const [bx, by] = metres(end)
    const [dx, dy] = [bx - ax, by - ay]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(x - ax - t * dx, y - ay - t * dy)
  }))
}
const inMask = ([x, y]) => mask.channels.coordinates.flat().reduce((inside, ring) => ring.slice(1).reduce((odd, [bx, by], i) => {
  const [ax, ay] = ring[i]
  return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay) ? !odd : odd
}, inside), false)

test('the Santo Spirito exclusion covers its reach and spares the channels at both ends', () => {
  assert.ok(entry)
  const halfWidth = Number(entry[1])
  const line = [...entry[2].matchAll(/\(([\d.]+), ([\d.]+)\)/g)].map(([, lng, lat]) => [Number(lng), Number(lat)])
  for (const point of reach) assert.ok(distance(point, line) < halfWidth, `${point}`)
  for (const [name, point] of Object.entries(kept)) assert.ok(distance(point, line) > halfWidth, name)
})

test('the deep basin of the 1966 San Leonardo oil port is excluded beside the ship canal', () => {
  assert.ok(mask.method.dredged.includes('san-leonardo-oil-port'))
  for (const point of [[12.2445, 45.3547], [12.248, 45.355], [12.2501, 45.3565]]) {
    assert.ok(!inMask(point), `${point}`)
  }
})

test('the compiled 2002 channels omit Santo Spirito and keep the channels at both ends', () => {
  assert.ok(mask.method.dredged.includes('santo-spirito'))
  for (const point of reach) assert.ok(!inMask(point), `${point}`)
  for (const [name, point] of Object.entries(kept)) assert.ok(inMask(point), name)
})
