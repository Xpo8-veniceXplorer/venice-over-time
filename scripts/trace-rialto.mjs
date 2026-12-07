// Convert hand-traced vertices from the Ughi tile mosaic into review candidates.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { argv } from 'node:process'
import { URL } from 'node:url'

const sourceId = 'rialto-ughi'
const source = {
  title: 'Lodovico Ughi, Iconografica rappresentatione della inclita città di Venezia, c. 1729',
  url: 'https://www.loc.gov/item/2006629148/',
  rights: 'Library of Congress, Geography and Map Division, World Digital Library. No known restrictions on use or reuse.',
}
const uncertainty = {
  en: 'Ughi’s c. 1729 sheet places this block approximately. Across 13 held-out checks, the sheet’s P90 offset is 68 m. No local registration or building heights were established.',
  it: 'La carta di Ughi del 1729 circa colloca questo isolato in modo approssimativo. Su 13 punti di controllo indipendenti, il 90% degli scarti è entro 68 m. Mancano una registrazione locale e dati sulle altezze degli edifici.',
}
const grades = { position: 'C', footprint: 'B', height: 'D', roof: 'D', appearance: 'D', date: 'B' }

// Pixels in the 4× crop described in research/notes/city/rialto-block-pilot.md.
const traces = {
  'san-polo': [
    {
      name: 'bridgehead',
      label: { en: 'San Polo bridgehead block', it: 'Isolato presso l’imbocco di San Polo' },
      note: {
        en: 'The stepped outline turns in toward the open approach west of the bridge. The candidate follows the depicted outer edges of the built group.',
        it: 'Il perimetro a gradini svolta verso lo spazio aperto a ovest del ponte. La traccia riprende i margini esterni del gruppo edificato raffigurato.',
      },
      vertices: [[301, 158], [364, 204], [389, 190], [396, 205], [334, 267], [286, 221], [304, 198], [283, 182]],
    },
    {
      name: 'diagonal-frontage',
      label: { en: 'Diagonal row southwest of the bridge', it: 'Fila obliqua a sud-ovest del ponte' },
      note: {
        en: 'Two parallel drawn boundaries define a narrow group behind the San Polo waterfront. The narrow lane between this row and the bridgehead group remains open.',
        it: 'Due margini paralleli sulla carta delimitano un gruppo stretto alle spalle della riva di San Polo. La calle tra la fila e l’isolato d’imbocco resta libera.',
      },
      vertices: [[92, 184], [294, 310], [276, 335], [72, 201]],
    },
  ],
  'san-marco': [
    {
      name: 'fontego-side',
      label: { en: 'Block beside Rio del Fontego', it: 'Isolato presso il Rio del Fontego' },
      note: {
        en: 'The plan depicts this block just south of the Rio del Fontego label and east of the seam in the scanned sheet. The southeast edge turns at the depicted lane.',
        it: 'La carta raffigura questo isolato a sud della scritta Rio del Fontego e a est della giunzione nella scansione. Il margine sud-est svolta in corrispondenza della calle raffigurata.',
      },
      vertices: [[699, 153], [805, 175], [796, 224], [770, 246], [734, 235], [687, 214]],
    },
    {
      name: 'bridgehead-lane',
      label: { en: 'Block behind the San Marco approach', it: 'Isolato dietro l’imbocco di San Marco' },
      note: {
        en: 'The trace follows the small four-sided group separated by lanes inland from the bridge landing.',
        it: 'La traccia segue il piccolo gruppo quadrangolare separato da calli verso l’interno rispetto all’imbocco del ponte.',
      },
      vertices: [[651, 259], [694, 269], [677, 315], [637, 299]],
    },
    {
      name: 'southern-frontage',
      label: { en: 'Parallel row south of the San Marco approach', it: 'Fila parallela a sud dell’imbocco di San Marco' },
      note: {
        en: 'A narrow group south of the approach follows two parallel boundaries drawn between the wider street and inland blocks.',
        it: 'Un gruppo stretto a sud dell’imbocco segue i due margini paralleli disegnati tra la strada più ampia e gli isolati interni.',
      },
      vertices: [[673, 356], [800, 398], [791, 416], [665, 373]],
    },
  ],
}

function geographic([x, y]) {
  const world = 256 * 2 ** 16
  const tx = (35012 * 256 + 320 + x / 4) / world
  const ty = (23460 * 256 + 385 + y / 4) / world
  return [360 * tx - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * ty))) * 180 / Math.PI]
    .map(value => Number(value.toFixed(7)))
}

const directory = new URL('../research/data/district-work/', import.meta.url)
const check = argv.includes('--check')
if (!check) mkdirSync(directory, { recursive: true })
for (const [area, blocks] of Object.entries(traces)) {
  const features = blocks.map(({ name, label, note, vertices }) => {
    const ring = vertices.map(geographic).reverse()
    ring.push(ring[0])
    return {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [ring] },
      properties: {
        id: `${area}-rialto-${name}`,
        first: 1,
        last: 1,
        kind: 'block',
        height: 0,
        label,
        note: { en: `${note.en} ${uncertainty.en}`, it: `${note.it} ${uncertainty.it}` },
        grades,
        sourceIds: [sourceId],
      },
    }
  })
  const target = new URL(`rialto-${area}.json`, directory)
  const data = JSON.stringify({ area, sources: { [sourceId]: source }, features }, null, 2) + '\n'
  if (check) {
    if (readFileSync(target, 'utf8') !== data) throw new Error(`Rialto traces are out of date for ${area}`)
  } else {
    writeFileSync(target, data)
  }
}
