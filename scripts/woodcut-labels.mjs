// Labels for the 1500 woodcut from the Venice Project Center's traced and named features of the de' Barbari view
// (VPC_Cartography, CC0). Only names and tracings are used, never their scans. Each tracing is a position on their
// scan, stored as Web-Mercator longitude and latitude of an image. This moves it onto our proof by a fit for each
// of the six sheets, from the shared points in research/data/woodcut-label-controls.json. The positions describe
// the print only and never place anything in the real world.
//
//   node scripts/woodcut-labels.mjs            write research/data/woodcut-labels.json
//   node scripts/woodcut-labels.mjs --check    print the held-out error of the transfer
/* global fetch */
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { URL, pathToFileURL } from 'node:url'

const commit = '319cba7b883454ee3f07c32db59cd1264f27d479'
const raw = 'https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/' + commit + '/data/'
export const pins = {
  items: { url: raw + 'items.csv', sha256: '16c7c98f3df68f70facaf6fddcb98852d2f1f252822bc90252e6a23426ce64b1' },
  placements: { url: raw + 'placements.csv', sha256: 'feb95b31fd8cacd5ae8b5cc53323cba943db333a74b63100755898831ad670f0' },
}
const cache = new URL('../.cache/vpc-cartography/', import.meta.url)
const controlsFile = new URL('../research/data/woodcut-label-controls.json', import.meta.url)
const labelsFile = new URL('../research/data/woodcut-labels.json', import.meta.url)

async function pinned(name) {
  const { url, sha256 } = pins[name]
  const path = new URL(name + '.csv', cache)
  let bytes
  try {
    bytes = readFileSync(path)
  } catch {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    bytes = Buffer.from(await response.arrayBuffer())
    if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('Checksum mismatch: ' + url)
    mkdirSync(cache, { recursive: true })
    writeFileSync(path, bytes)
  }
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('Checksum mismatch: ' + path.pathname)
  return bytes.toString('utf8')
}

/** Rows of a CSV with a header line, as objects. Quoted fields may hold commas, quotes and line breaks. */
export function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch !== '"') field += ch
      else if (text[i + 1] === '"') { field += '"'; i++ }
      else quoted = false
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(field); field = '' }
    else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (ch !== '\r') field += ch
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [head, ...body] = rows
  return body.map(values => Object.fromEntries(head.map((key, i) => [key, values[i] ?? ''])))
}

// Their image coordinates are Web-Mercator degrees. Undo the projection so the frame is linear in the scan.
const radians = Math.PI / 180
export const toFrame = ([lng, lat]) => [lng * radians, Math.log(Math.tan(Math.PI / 4 + lat * radians / 2))]
/** The outer ring of a tracing in the frame, closed. */
export function frameRing(geometry) {
  const ring = JSON.parse(geometry).coordinates[0].map(toFrame)
  const [first, last] = [ring[0], ring.at(-1)]
  return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first]
}

/** The area centroid of a closed ring. A ring with no area, a sliver of two points, gives the mean of its vertices. */
export function areaCentroid(ring) {
  let area = 0, x = 0, y = 0
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[i + 1]
    const cross = x0 * y1 - x1 * y0
    area += cross; x += (x0 + x1) * cross; y += (y0 + y1) * cross
  }
  if (Math.abs(area) > 1e-15) return [x / (3 * area), y / (3 * area)]
  const open = ring.slice(0, -1)
  return [0, 1].map(axis => open.reduce((sum, point) => sum + point[axis], 0) / open.length)
}

/** A point inside the ring: its centroid when that lies inside, otherwise the middle of the nearest inside span on the centroid's row. */
export function insidePoint(ring) {
  const [cx, cy] = areaCentroid(ring)
  const crossings = []
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[i + 1]
    if ((y0 > cy) !== (y1 > cy)) crossings.push(x0 + (cy - y0) * (x1 - x0) / (y1 - y0))
  }
  crossings.sort((a, b) => a - b)
  let best = null
  for (let i = 0; i + 1 < crossings.length; i += 2) {
    const [a, b] = [crossings[i], crossings[i + 1]]
    if (cx >= a && cx <= b) return [cx, cy]
    const gap = Math.min(Math.abs(cx - a), Math.abs(cx - b))
    if (!best || gap < best.gap) best = { gap, x: (a + b) / 2 }
  }
  return best ? [best.x, cy] : [cx, cy]
}

/** Least-squares affine map from frame points to proof pixels, or null when the points are collinear. */
export function affine(pairs) {
  if (pairs.length < 3) return null
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length
  const u0 = mean(pairs.map(({ frame }) => frame[0])), v0 = mean(pairs.map(({ frame }) => frame[1]))
  const p = pairs.map(({ frame, pixel }) => ({ u: frame[0] - u0, v: frame[1] - v0, pixel }))
  const uu = p.reduce((s, q) => s + q.u ** 2, 0), vv = p.reduce((s, q) => s + q.v ** 2, 0)
  const uv = p.reduce((s, q) => s + q.u * q.v, 0)
  const determinant = uu * vv - uv ** 2
  if (determinant <= uu * vv * 1e-9) return null
  const rows = [0, 1].map(axis => {
    const centre = mean(p.map(q => q.pixel[axis]))
    const uz = p.reduce((s, q) => s + q.u * (q.pixel[axis] - centre), 0)
    const vz = p.reduce((s, q) => s + q.v * (q.pixel[axis] - centre), 0)
    return [centre, (uz * vv - vz * uv) / determinant, (vz * uu - uz * uv) / determinant]
  })
  return ([u, v]) => rows.map(([centre, du, dv]) => centre + du * (u - u0) + dv * (v - v0))
}

export const sheetNames = ['top-left', 'top-middle', 'top-right', 'bottom-left', 'bottom-middle', 'bottom-right']

/** The sheet a proof pixel lies on, from the joins between the six sheets. */
export function sheetOf([x, y], { columns, rows }) {
  const column = x < columns[0] ? 0 : x < columns[1] ? 1 : 2
  return sheetNames[(y < rows[column] ? 0 : 3) + column]
}

/**
 * The transfer from their frame to our proof: an affine fit for each sheet. A sheet listed in `linearFrom`
 * takes the scale and shear of the named sheet and fits only its own offset, for controls too close together
 * to fix a sheet's scale. A sheet with fewer than four controls falls back to the fit of all of them.
 */
export function transfer(points, sheets) {
  const whole = affine(points)
  const bySheet = Object.fromEntries(sheetNames.map(name => [name, points.filter(({ pixel }) => sheetOf(pixel, sheets) === name)]))
  const fits = {}
  for (const name of sheetNames) if (!sheets.linearFrom?.[name]) fits[name] = bySheet[name].length >= 4 ? affine(bySheet[name]) : null
  for (const [name, from] of Object.entries(sheets.linearFrom ?? {})) {
    const linear = fits[from], own = bySheet[name]
    if (!linear || !own.length) continue
    const offset = [0, 1].map(axis => own.reduce((s, { frame, pixel }) => s + pixel[axis] - linear(frame)[axis], 0) / own.length)
    fits[name] = frame => linear(frame).map((value, axis) => value + offset[axis])
  }
  return frame => {
    const guess = sheetOf(whole(frame), sheets)
    const first = (fits[guess] ?? whole)(frame)
    const landed = sheetOf(first, sheets)
    return landed === guess || !fits[landed] ? first : fits[landed](frame)
  }
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b), mid = sorted.length / 2
  return sorted.length % 2 ? sorted[Math.floor(mid)] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** Leave each control out, rebuild the transfer from the rest and measure where the held-out one lands. */
export function heldOut({ points, sheets }) {
  const checks = points.map((point, i) => {
    const predict = transfer(points.filter((_, j) => j !== i), sheets)
    const [x, y] = predict(point.frame)
    return { vpc: point.vpc, sheet: sheetOf(point.pixel, sheets), dx: x - point.pixel[0], dy: y - point.pixel[1], error: Math.hypot(x - point.pixel[0], y - point.pixel[1]) }
  })
  const errors = checks.map(({ error }) => error).sort((a, b) => a - b)
  const bySheet = Object.fromEntries(sheetNames.map(name => {
    const own = checks.filter(check => check.sheet === name).map(({ error }) => error)
    return [name, { controls: own.length, median: median(own), max: Math.max(...own) }]
  }))
  return { checks, controls: errors.length, median: median(errors), p90: errors[Math.ceil(errors.length * 0.9) - 1], max: errors.at(-1), bySheet }
}

// --- Names -------------------------------------------------------------------------------------------------------

const feminine = /^(Maria|Caterina|Chiara|Giustina|Lucia|Marina|Margherita|Margarita|Fosca|Sofia|Marta|Croce|Ternita|Ana)\b/
/** Expand `S.`, `S` and `SS.` before a saint's name as Venetian usage spells it. */
export function saints(text) {
  return text
    .replace(/\bS\.\s?S\.\s*|\bSS\.\s*/g, 'Santi ')
    .replace(/\bS\.\s*G\.\s*/g, 'San Giovanni ')
    .replace(/\bS\.\s*M\.\s*/g, 'Santa Maria ')
    .replace(/\bS\.?\s+(?=[A-Z])|\bS\.(?=[A-Z])/g, (_, offset, whole) => {
      const rest = whole.slice(offset).replace(/^S\.?\s*/, '')
      if (/^Stefano/.test(rest)) return 'Santo '
      if (/^[AEIOU]/.test(rest)) return 'Sant\''
      return feminine.test(rest) ? 'Santa ' : 'San '
    })
    .replace(/\bSant'\s+/g, 'Sant\'')
}

const tidy = text => saints(text.replace(/\uFFFD/g, '\'').replace(/\s+/g, ' ').trim())

// Dedications whose Italian needs an article after "di", and their English with "the".
// The patterns end at a space or the end, since \b fails after an accented letter.
const articles = [
  [/^(Frari|Gesuiti|Carmini|Catecumeni|Templari|Crociferi)(?=\s|$)/, 'dei', 'the '],
  [/^Santi(?=\s)/, 'dei', ''],
  [/^(Muneghette|Mantellate|Vergini)(?=\s|$)/, 'delle', 'the '],
  [/^(Celestia|Ca' di Dio|Pietà|Misericordia|Madonna)(?=\s|$)/, 'della', 'the '],
  [/^Corpus Domini(?=\s|$)/, 'del', ''],
  [/^Spirito Santo(?=\s|$)/, 'dello', ''],
]
/** English and Italian forms of "{kind} of {dedication}". */
function dedicated([en, it], dedication) {
  for (const [pattern, article, the] of articles)
    if (pattern.test(dedication)) return { en: `${en} of ${the}${dedication}`, it: `${it} ${article}${article.endsWith('\'') ? '' : ' '}${dedication}` }
  return { en: `${en} of ${dedication}`, it: `${it} di ${dedication}` }
}

const lost = { en: ' (demolished)', it: { chiesa: ' (demolita)', other: ' (demolito)' } }
const withLoss = (name, kind) => ({ en: name.en + lost.en, it: name.it + (kind === 'Chiesa' ? lost.it.chiesa : lost.it.other) })

// Dedications the tracings spell differently from the usual Venetian form, or mistype.
const spellings = new Map(Object.entries({
  'I Frari': 'Frari', 'La Madonna dell\'Orto': 'Madonna dell\'Orto', 'San Geremia e Lucia': 'San Geremia',
  'Santi Lucia e Geremia': 'San Geremia', 'San Giovanni Elemonisinaro': 'San Giovanni Elemosinario',
  'Sant Trovaso': 'San Trovaso', 'San Bernardi': 'San Bernardo', 'Geminiano': 'San Geminiano',
  'Ternita': 'Santa Ternita', 'San Giovanni e Paolo': 'Santi Giovanni e Paolo', 'San Giorgio': 'San Giorgio Maggiore',
  'San Simeone Profeta, San Simeon Grando': 'San Simeone Profeta (San Simeon Grando)',
  'San Simeone e Giuda, San Simeon Piccolo': 'Santi Simeone e Giuda (San Simeon Piccolo)',
  'San Simeone e Giuda, San Simenon Piccolo': 'Santi Simeone e Giuda (San Simeon Piccolo)',
  'San Zan Novo, San Giovanni Nuovo': 'San Zan Novo (San Giovanni Nuovo)', 'San Zan Novo, San GIovanni Nuovo': 'San Zan Novo (San Giovanni Nuovo)',
  'Santa Maria di Zobenigo, Santa Maria del Giglio': 'Santa Maria Zobenigo (del Giglio)', 'Santa Maria Zobenigo': 'Santa Maria Zobenigo (del Giglio)',
  'San Zegolà, San Giovanni Decollato': 'San Zan Degolà (San Giovanni Decollato)', 'San Giustina': 'Santa Giustina',
  'Santa Maria Assunta dei Gesuiti': 'Gesuiti', 'Abbazia di Valverde': 'Santa Maria della Misericordia (Valverde)',
  'Templari': 'Templari', 'Sant\'Agostino': 'Sant\'Agostin', 'San Michele': 'San Michele in Isola',
  'Madonna del Carmine': 'Madonna del Carmine', 'Ognisanti': 'Ognissanti', 'Santa Maria de la Carita': 'Santa Maria della Carità',
  'San Francesco de la Vigna': 'San Francesco della Vigna', 'Sant\'Elena': 'Sant\'Elena', 'Santa Maria Valverde': 'Santa Maria della Misericordia (Valverde)',
  'San Giovanni in Malta': 'San Giovanni di Malta', 'Suore Mantellate': 'Mantellate',
  'pietà Santa Maria della Visitazione': 'Pietà (Santa Maria della Visitazione)', 'San Nicolò di Castello': 'San Nicolò di Castello',
  'San Nicol\' di Castello': 'San Nicolò di Castello', 'Sant\'Antonio': 'Sant\'Antonio di Castello',
  'San Angelo': 'Sant\'Angelo', 'Le Vergini': 'Vergini',
}))
const dedication = text => spellings.get(text) ?? text

// Names fixed by hand, keyed by VPC item id, for tracings whose names the rules cannot read.
const fixed = {
  '108': { en: 'Rialto Bridge', it: 'Ponte di Rialto' },
  '643': { en: 'Basilica of San Marco', it: 'Basilica di San Marco' },
  '1217': { en: 'Piazza San Marco', it: 'Piazza San Marco' },
  '1228': { en: 'Bell tower of Santa Caterina, Mazzorbo', it: 'Campanile di Santa Caterina, Mazzorbo' },
}
const fixedTypes = { '108': 'bridge', '643': 'church', '1217': 'campo', '1228': 'bell-tower' }

const canalNames = new Map(Object.entries({
  'Grand Canal': { en: 'Grand Canal', it: 'Canal Grande' }, 'The Grand Canal': { en: 'Grand Canal', it: 'Canal Grande' },
  'Canal of Cannaregio': { en: 'Cannaregio Canal', it: 'Canale di Cannaregio' },
}))
const canalSpellings = [
  [/^Rio Ca Corner$/, 'Rio de Ca\' Corner'], [/^Rio de Ca Tron$/, 'Rio de Ca\' Tron'], [/^Rio di Ca Foscari$/, 'Rio de Ca\' Foscari'],
  [/^Rio dei Mendicanti o de .*$/, 'Rio dei Mendicanti'], [/^Rio del Gesulti$/, 'Rio dei Gesuiti'],
  [/^Rio de la Luna o dei Giardinetti$/, 'Rio de la Luna'], [/^Rio dei Santi Apostoli$/, 'Rio dei Santi Apostoli'],
  [/^Rio Sant'\s*Andrea$/, 'Rio de Sant\'Andrea'], [/^Rio di sant'Alvise$/, 'Rio de Sant\'Alvise'],
  [/^Rio della Fave$/, 'Rio de la Fava'], [/^Rio del Orimani$/, 'Rio dei Orimani'], [/^Rio del Ognissanti$/, 'Rio de Ognissanti'],
  [/^Rio del Zecchini$/, 'Rio dei Zecchini'], [/^Riello /, 'Rielo de '], [/\bSan (?=[AEIOU])/g, 'Sant\''],
  [/\bSan Margherita$/, 'Santa Margherita'], [/ Della Pieta$/, ' de la Pietà'], [/ Del(la)? /, (_, la) => la ? ' de la ' : ' del '],
  [/San Toma$/, 'San Tomà'], [/San Moise$/, 'San Moisè'], [/San Nicolo$/, 'San Nicolò'], [/^Rio di Stin$/, 'Rio di San Stin'],
]
const fillSpellings = [
  [/^Rio Terà dei Savoneri$/, 'Rio Terà dei Saoneri'], [/^Rio Terà dei Catecumi$/, 'Rio Terà dei Catecumeni'],
  [/Carita$/, 'Carità'], [/San Toma$/, 'San Tomà'], [/Gesu e Maria$/, 'Gesù e Maria'],
]
const bridgeSpellings = [
  [/^Bridges del Ghetto Vecchio$/, 'Ponte del Ghetto Vecchio'], [/^Ponte Santi Apostili$/, 'Ponte Santi Apostoli'],
  [/^Ponte San'Agostin$/, 'Ponte de Sant\'Agostin'], [/^Ponte Piano va in Ruga$/, 'Ponte Piano'],
  [/^Ponte de la Sacca de la Misercordia$/, 'Ponte de la Sacca de la Misericordia'], [/^Ponte s\. Antonio$/, 'Ponte Sant\'Antonio'],
  [/^Ponte Rio de la Zecca$/, 'Ponte de la Zecca'], [/^Ponte de la Erbe$/, 'Ponte de le Erbe'],
]
const respell = (text, rules) => rules.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text)

// Placeholder names: numbered features, wellhead codes, unnamed spot heights and private bridges named by an address.
const placeholder = /^(Bridge|Campo|Church|Belltower|Squeri|Castello|Cannaregio|San Marco|Santa Croce|San Polo|Dorsoduro) K?\d+$|^Unknown |^Removed\b|^Wellhead$|^[A-Z]{2}\d{3}W$|^Q [\d.]+$|^\?+$|^Pont[eo] Privato\b/

const sameName = text => ({ en: text, it: text })

/** The label type and bilingual name for a de' Barbari tracing, or null for a layer or name the labels leave out. */
export function labelFor({ id, layer, name: rawName }) {
  const name = tidy(rawName)
  if (placeholder.test(name) || /^NIptune\b/.test(name)) return null
  if (fixed[id]) return { type: fixedTypes[id], name: fixed[id] }
  switch (layer) {
    case 'church': case 'repurposed-church': case 'demolished-church': {
      const [, kind = 'Church', rest] = name.match(/^(?:(?:Demolished|Repurposed|Former) )?(?:(Church|Convent|Hospital and Convent) (?:of )?)?(.*)$/i) ?? []
      const words = /convent/i.test(kind) ? ['Convent', 'Convento'] : ['Church', 'Chiesa']
      const result = dedicated(words, dedication(rest.replace(/^the /, '')))
      return { type: words[0] === 'Church' ? 'church' : 'convent', name: layer === 'demolished-church' ? withLoss(result, words[1]) : result }
    }
    case 'bell-tower': case 'demolished-tower': {
      const rest = name.replace(/^Bell ?tower (?:of )?/i, '')
      const result = dedicated(['Bell tower', 'Campanile'], dedication(rest))
      return { type: 'bell-tower', name: layer === 'demolished-tower' ? withLoss(result, 'Campanile') : result }
    }
    case 'Convent': {
      if (/^Church of /.test(name)) return { type: 'church', name: dedicated(['Church', 'Chiesa'], dedication(name.slice(10))) }
      const rest = name.replace(/^(Convent of|Convento (?:di|dei|della|delle|del))\s*/i, '')
      return { type: 'convent', name: dedicated(['Convent', 'Convento'], dedication(rest)) }
    }
    case 'Scuole-Grandi': return { type: 'scuola', name: sameName(name) }
    case 'campo': return { type: 'campo', name: sameName(name) }
    case 'bridge': return { type: 'bridge', name: sameName(respell(name, bridgeSpellings)) }
    case 'canals': return { type: 'canal', name: canalNames.get(name) ?? sameName(respell(name, canalSpellings)) }
    case 'rio-tera': {
      const street = respell(name.replace(/^Rio Tera\b/, 'Rio Terà'), fillSpellings)
      return { type: 'filled-canal', name: { en: `Canal, now ${street}`, it: `Canale, oggi ${street.replace(/^Rio Terà/, 'rio terà')}` } }
    }
    case 'flagstaff': return { type: 'flagstaff', name: { en: 'Flagstaff base, Campo San Luca', it: 'Pilo portabandiera, campo San Luca' } }
    case 'mountains': return { type: 'peak', name: peakName(name) }
    case 'wellheads': {
      const place = name.replace(/ \d+$/, '').replace(/^Wellhead of /, '').replace(/^Campo Do Pozzi$/, 'Campo dei Do Pozzi')
        .replace(/^Campo Rusolo o San Gallo$/, 'Campo Rusolo (San Gallo)').replace(/^Mater Domini$/, 'Santa Maria Mater Domini')
        .replace(/Margarita$/, 'Margherita').replace(/^Treato /, 'Teatro ').replace(/\bSan Giustina$/, 'Santa Giustina')
      return { type: 'wellhead', name: { en: `Wellhead, ${place}`, it: `Vera da pozzo, ${place.replace(/^(Campo|Corte)\b/, word => word.toLowerCase())}` } }
    }
    default: return null
  }
}

/** A peak's name with its height, as the tracings record it (`mt 2.336` is 2,336 m). */
export function peakName(text) {
  const heights = [...text.matchAll(/(?:mt )?(\d)\.(\d{3})/g)].map(([, thousands, rest]) => thousands + rest)
  const names = text.split('/').map(part => part.replace(/(?:mt )?\d\.\d{3}/g, '').replace(/ - Cima ovest/, ', west summit').replace(/\s+/g, ' ').trim())
    .map(part => part.replace(/^Sas\. /, 'Sas ')).filter(Boolean)
  const it = names.map(part => part.replace(', west summit', ', cima ovest')).join(' / ')
  const en = names.join(' / ')
  if (heights.length !== 1) return { en, it }
  const metres = Number(heights[0])
  return { en: `${en}, ${metres.toLocaleString('en-GB')} m`, it: `${it}, ${metres.toLocaleString('it-IT')} m` }
}

// --- Labels ------------------------------------------------------------------------------------------------------

/**
 * Tracings dropped after the check against our print, with the reason. Positions and names were read on
 * overlays of every label on the print; research/notes/city/woodcut-labels.md describes the check.
 */
export const dropped = {
  '-JZhv5QYes-tOjFJ5N7q': 'The tracing lies far above the top edge of the print, so it marks nothing on it.',
  '1225': 'Named Santa Maria Assunta, the Torcello cathedral, but it traces a tower on the islands left of the TORCELLO inscription. The tower beside the inscription is their unnamed Belltower 7.',
  '-OeSpJzY1766du9QZ4Ud': 'A second convent named San Francesco della Vigna, traced around the complex beside San Lorenzo. Their other tracing, -OeRrMN6oU4YxFOFN0LA, marks the cloisters beside the San Francesco tower.',
  '1233': 'No tower is drawn at the traced spot on the southern tip of Murano.',
  '2486': 'The tracing runs off the right edge of the print, so its label falls on the frame. The convent tracing, -Of6q2ZcNdiSBRrDKAqL, marks Sant’Elena.',
  '188': 'Named after the Stazione Marittima, which lies in western Dorsoduro. The tracing is in eastern Cannaregio near the Misericordia.',
  '-OfndWGVO3OQJoOb9auF': 'A second wellhead named Campo Rusolo, traced near San Moisè. The campo lies beside the Bacino Orseolo, where their first tracing, -OfnAdjRJ0tF_ILO6eMg, sits.',
  '158': 'Traced at the same spot as Ponte Loredan (156) under another name. The print does not settle which bridge it is.',
  '156': 'Traced at the same spot as Ponte de la Malvasia (158) under another name. The print does not settle which bridge it is.',
  '151': 'Traced at the same spot as Ponte Sant’Alvise (150), beside the Sant’Alvise church, under another name.',
  '167': 'Traced at the same spot as Ponte de la Madona de l’Orto (183), beside the Madonna dell’Orto church. The Sacca de la Misericordia lies further east.',
  '187': 'A second Ponte de la Madona de l’Orto, traced at the same spot as Ponte dei Mori (173). The first, 183, lies beside the church.',
  '184': 'Repeats Ponte dei Mori (173) at the same spot.',
  '159': 'Repeats Ponte Sant’Alvise (150) at the same spot.',
  '179': 'Repeats Ponte Sant’Antonio (175) at the same spot.',
  '459': 'Repeats Ponte del Cristo (461) at the same spot.',
  '2478': 'Repeats the Church of San Lorenzo (2481) at the same spot.',
  '2690': 'Repeats the Church of San Gregorio (-K4T6wzQ5-yGED5klTl8) at the same spot.',
  '-K5VWvuS7KHgh-_getZY': 'Repeats the Church of San Zan Degolà (2458) at the same spot.',
  '62': 'Repeats the Convent of Sant’Anna (-OdJEl-XSB7COTonbESL) at the same spot.',
  '45': 'Repeats the Convent of the Celestia (-OdJKqhf7uyyTMqgcnsJ), overlapping it.',
  '204': 'Repeats the Convent of San Giovanni Battista on the Giudecca (-OepfvU3R5-ymWSxSoPA), overlapping it.',
}

const kept = new Set(['church', 'demolished-church', 'repurposed-church', 'bell-tower', 'demolished-tower', 'Convent', 'Scuole-Grandi', 'campo', 'bridge', 'canals', 'rio-tera', 'flagstaff', 'mountains', 'wellheads'])
const round = value => Math.round(value * 1e5) / 1e5

export function buildLabels(placements, controls) {
  const { proof, sheets, points } = controls
  const predict = transfer(points, sheets)
  const labels = [], drops = [], left = {}
  for (const placement of placements) {
    if (placement.map_id !== 'debarbari') continue
    const layer = placement.layer_id || 'canals'
    const label = kept.has(layer) ? labelFor({ id: placement.item_id, layer, name: placement.item_name }) : null
    if (!label) { left[layer] = (left[layer] ?? 0) + 1; continue }
    if (dropped[placement.item_id]) { drops.push({ vpc: placement.item_id, name: tidy(placement.item_name), reason: dropped[placement.item_id] }); continue }
    const ring = frameRing(placement.geometry)
    // A peak's tracing is a bar from the summit down to the plain, so its label sits at the top of the bar.
    const anchor = label.type === 'peak' ? ring.reduce((top, point) => point[1] > top[1] ? point : top) : insidePoint(ring)
    const [x, y] = predict(anchor)
    if (!(x >= 0 && y >= 0 && x <= proof.width && y <= proof.height)) throw new Error('Label off the print: ' + placement.item_id)
    labels.push({ vpc: placement.item_id, type: label.type, name: label.name, at: [round(x / proof.width), round(y / proof.height)] })
  }
  const order = ['peak', 'canal', 'church', 'bell-tower', 'convent', 'scuola', 'campo', 'bridge', 'filled-canal', 'wellhead', 'flagstaff']
  labels.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.name.en.localeCompare(b.name.en, 'en') || a.vpc.localeCompare(b.vpc))
  return { labels, dropped: drops, left }
}

function write(result, error) {
  const counts = Object.fromEntries(Object.entries(Object.groupBy(result.labels, ({ type }) => type)).map(([type, list]) => [type, list.length]))
  const head = {
    source: `Venice Project Center, VPC_Cartography, data/items.csv and data/placements.csv at commit ${commit}, CC0-1.0. Names and tracings only.`,
    method: 'Each tracing’s area centroid, or the top of a peak’s bar, moved onto the 3400 × 1637 proof by an affine fit for each sheet from research/data/woodcut-label-controls.json. at is that point as fractions of the proof width and height. Names are present-day names.',
    heldOut: { controls: error.controls, medianPixels: Math.round(error.median * 10) / 10, p90Pixels: Math.round(error.p90 * 10) / 10, maxPixels: Math.round(error.max * 10) / 10 },
    counts,
  }
  const line = value => JSON.stringify(value)
  const text = ['{', ...Object.entries(head).map(([key, value]) => `  ${line(key)}: ${line(value)},`),
    '  "labels": [', result.labels.map(label => '    ' + line(label)).join(',\n'), '  ],',
    '  "dropped": [', result.dropped.map(drop => '    ' + line(drop)).join(',\n'), '  ]', '}'].join('\n') + '\n'
  writeFileSync(labelsFile, text)
  return counts
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const controls = JSON.parse(readFileSync(controlsFile, 'utf8'))
  const placements = parseCsv(await pinned('placements'))
  await pinned('items')
  const frames = new Map(placements.filter(p => p.map_id === 'debarbari').map(p => [p.item_id, areaCentroid(frameRing(p.geometry))]))
  for (const point of controls.points) {
    const frame = frames.get(point.vpc)
    if (!frame || Math.hypot(frame[0] - point.frame[0], frame[1] - point.frame[1]) > 1e-6) throw new Error('Control frame does not match the pinned tracing: ' + point.vpc)
  }
  const error = heldOut(controls)
  if (process.argv.includes('--check')) {
    process.stdout.write(JSON.stringify({ ...error, checks: error.checks.map(c => ({ ...c, dx: +c.dx.toFixed(1), dy: +c.dy.toFixed(1), error: +c.error.toFixed(1) })) }, null, 2) + '\n')
  } else {
    const result = buildLabels(placements, controls)
    const counts = write(result, error)
    process.stdout.write(`${result.labels.length} labels ${JSON.stringify(counts)}; ${result.dropped.length} dropped; left out ${JSON.stringify(result.left)}\n`)
  }
}
