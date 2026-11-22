import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'

const text = (value) => typeof value === 'string' && !!value.trim()
const https = (value) => text(value) && /^https:\/\//.test(value)
const point = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 85
function asset(url) {
  assert.ok(
    text(url) && url.startsWith('/') && !url.includes('..'),
    'Expected a local asset path: ' + url,
  )
  assert.ok(existsSync(path.join('public', url)), 'Missing local asset: ' + url)
}
function ids(records) {
  assert.ok(records.length)
  assert.equal(
    new Set(records.map((r) => r.id)).size,
    records.length,
    'Duplicate catalog ID',
  )
  for (const r of records) assert.match(r.id, /^[a-z0-9][a-z0-9-]*$/)
}
export function validateCatalog(eras, places) {
  ids(eras)
  ids(places)
  let year = -Infinity
  for (const era of eras) {
    assert.ok(
      Number.isInteger(era.year) && era.year > year,
      'Edition dates must be chronological',
    )
    year = era.year
    assert.ok(
      [era.label, era.title, era.credit, era.rights].every(text) &&
        https(era.url),
      'Incomplete source record: ' + era.id,
    )
    if (era.thumbnail) asset(era.thumbnail)
    if (era.mode !== 'survey') continue
    const b = era.bounds
    assert.ok(
      Array.isArray(b) &&
        b.length === 4 &&
        point(b.slice(0, 2)) &&
        point(b.slice(2)) &&
        b[0] < b[2] &&
        b[1] < b[3],
      'Invalid coverage: ' + era.id,
    )
    assert.ok(text(era.accuracy), 'Missing alignment evidence: ' + era.id)
    assert.ok(
      Array.isArray(era.footprint) &&
        era.footprint.length >= 3 &&
        era.footprint.every(point),
      'Invalid footprint: ' + era.id,
    )
    assert.ok(
      era.tiles?.length &&
        era.tiles.every((url) =>
          ['{z}', '{x}', '{y}'].every((token) => url.includes(token)),
        ),
      'Missing tiles: ' + era.id,
    )
    const project = (lng, lat, z) => [
      Math.floor(((lng + 180) / 360) * 2 ** z),
      Math.floor(
        ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) *
          2 ** z,
      ),
    ]
    for (let z = era.minzoom; z <= era.maxzoom; z++) {
      const [left, bottom] = project(b[0], b[1], z),
        [right, top] = project(b[2], b[3], z)
      for (let x = left; x <= right; x++)
        for (let y = top; y <= bottom; y++)
          asset(
            era.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y),
          )
    }
  }
  for (const p of places) {
    assert.ok(
      point(p.coordinate) &&
        text(p.name) &&
        text(p.district) &&
        Array.isArray(p.aliases),
      'Invalid place: ' + p.id,
    )
    assert.ok(
      new Set(p.observations.map((o) => o.year)).size >= 2,
      'Missing dated observations: ' + p.id,
    )
    for (const o of p.observations)
      assert.ok(
        Number.isInteger(o.year) &&
          https(o.url) &&
          text(o.source) &&
          ['en', 'it'].every(
            (lang) => text(o.title[lang]) && text(o.text[lang]),
          ),
        'Invalid observation: ' + p.id,
      )
  }
}
