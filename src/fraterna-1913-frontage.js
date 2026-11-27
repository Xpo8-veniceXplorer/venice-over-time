import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

export const fraternaFrontage = {
  id: 'castello-fraterna-1913-west-fragment',
  edition: '1913',
  editionIndex: 5,
  wallId: 'osm-20223010-4d073c9cbcd833a1',
  tileKey: '35015/23462',
  proxyHeight: 15,
  // Tile 16/35015/23462, north to south from [1516, 1224] to [1524, 1324].
  edge: [[12.345172762870789, 45.43585643950098], [12.345183491706848, 45.43576233313746]],
  title: {
    en: 'Campiello de la Fraterna · Fragment of the west façade',
    it: 'Campiello de la Fraterna · Frammento del prospetto ovest',
  },
  depicted: {
    en: 'Auguste Léon’s October 1912 autochrome shows two complete round-headed openings and part of a third, with muted blue shutters below the darker grey-green shutters of the rectangular openings above. The upper wall is light grey to grey-beige with a faint violet cast. The pale, warmer ground-floor wall carries the Trattoria alla R. Marina sign, which identifies the business at the time of the exposure. The lower-right edge of the plate cuts through a separate rectangular opening. Its use and survival into 1913 are unknown, and the model leaves that part of the wall plain.',
    it: 'L’autocromia di Auguste Léon dell’ottobre 1912 mostra due aperture a tutto sesto complete e parte di una terza, con scuri azzurri smorzati. Più in alto, le aperture rettangolari hanno scuri grigio-verdi più scuri. La parete superiore ha toni dal grigio chiaro al grigio-beige, con una lieve dominante violacea. Sulla parete chiara e più calda del piano terra, l’insegna della Trattoria alla R. Marina identifica l’attività al momento dello scatto. Il margine inferiore destro della lastra taglia un’altra apertura rettangolare. La sua funzione e la sua permanenza nel 1913 restano incerte. Il modello lascia liscia questa parte della parete.',
  },
  registration: {
    en: 'The wellhead, the lane beside the house and the stacked openings match the 2018 repeat. They place the photographed fragment on the west face of Castello 3347–3348. The 1913 scene carries the October 1912 observation onto the existing schematic wall. The placement and scale within the face are approximate.',
    it: 'La vera da pozzo, la calle accanto alla casa e la disposizione delle aperture corrispondono alla fotografia di confronto del 2018. Il frammento fotografato si trova sul prospetto ovest di Castello 3347–3348. La scena del 1913 riporta l’osservazione dell’ottobre 1912 sul muro schematico esistente. Posizione e scala sul prospetto sono approssimative.',
  },
  limits: {
    en: 'The exact exposure day and any repainting or alterations between October 1912 and 1913 are unknown. The 15 m wall is a model proxy. Opening dimensions, recess depths, exact colours and finish materials remain unresolved, along with the full historic bay count, eaves, roof and other elevations.',
    it: 'Il giorno esatto dello scatto ed eventuali ridipinture o modifiche tra l’ottobre 1912 e il 1913 restano ignoti. Il muro di 15 m è schematico. Restano da accertare le dimensioni e la profondità delle aperture, le tinte esatte e i materiali delle finiture, oltre al numero complessivo delle campate storiche, alla gronda, al tetto e agli altri prospetti.',
  },
  sources: [
    {
      title: {
        en: 'Auguste Léon · Trattoria (alla R. Marina) place de la Fraterna (A 4 033 / IF56361)',
        it: 'Auguste Léon · Trattoria (alla R. Marina) place de la Fraterna (A 4 033 / IF56361)',
      },
      url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/trattoria-alla-r-marina-place-de-la-fraterna/617a7a43cf8b8968b337e737',
      rights: {
        en: 'October 1912 · Archives de la Planète · Musée départemental Albert-Kahn / Département des Hauts-de-Seine · CC0 1.0',
        it: 'Ottobre 1912 · Archives de la Planète · Musée départemental Albert-Kahn / Département des Hauts-de-Seine · CC0 1.0',
      },
    },
    {
      title: { en: 'Abxbay · Repeat photograph, 11 August 2018', it: 'Abxbay · Fotografia di confronto, 11 agosto 2018' },
      url: 'https://commons.wikimedia.org/wiki/File:Campiello_fraterna_venezia_01.jpg',
      rights: { en: 'CC BY-SA 4.0', it: 'CC BY-SA 4.0' },
    },
  ],
}

/** @param {Record<string, unknown>} properties */
export function isFraternaWall(properties) {
  const { wallId, editionIndex, proxyHeight } = fraternaFrontage
  return properties.building_id === wallId && properties.tier === 'wall' &&
    properties.first === editionIndex && properties.last === editionIndex &&
    properties.base === 0 && properties.height === proxyHeight
}

/** @param {maplibregl.MercatorCoordinate} origin @param {number} scale */
export function fraternaFrontageMesh(origin, scale) {
  const [a, b] = fraternaFrontage.edge.map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []
  // Fit the photographed crop to the proxy. Fractions, heights and tints are illustrative.
  const north = .015
  const crop = .59
  const wall = new Color('#aaa3a4')
  const ground = new Color('#cabba2')
  const opening = new Color('#3c3836')
  const surround = new Color('#bdb4aa')
  const blue = new Color('#596b88')
  const green = new Color('#4f564a')

  /** @param {number[][]} outline @param {Color} colour */
  function face(outline, depth, colour) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx + depth * dy / length, y + u * dy - depth * dx / length, z)
        colours.push(colour.r, colour.g, colour.b)
      }
    }
  }

  /** @param {Color} colour */
  function strip(left, right, bottom, top, depth, colour) {
    const end = Math.min(right, crop)
    if (left < end) face([[left, bottom], [end, bottom], [end, top], [left, top]], depth, colour)
  }

  /** @param {Color} colour */
  function arch(centre, halfWidth, bottom, spring, rise, depth, colour) {
    const end = Math.min(centre + halfWidth, crop)
    const startAngle = end === crop ? Math.acos((end - centre) / halfWidth) : 0
    const outline = [[centre - halfWidth, bottom], [end, bottom]]
    for (let i = 0; i <= 12; i++) {
      const angle = startAngle + (Math.PI - startAngle) * i / 12
      outline.push([centre + halfWidth * Math.cos(angle), spring + rise * Math.sin(angle)])
    }
    face(outline, depth, colour)
  }

  strip(north, crop, 3.1, 10.25, .035, wall)
  strip(north, crop, .06, 3.1, .035, ground)
  for (const centre of [.14, .42, .60]) {
    arch(centre, .055, 3.52, 5.08, .60, .05, surround)
    arch(centre, .043, 3.61, 5.06, .48, .065, opening)
    strip(centre - .071, centre - .043, 3.61, 5.05, .065, blue)
    strip(centre + .043, centre + .071, 3.61, 5.05, .065, blue)
    strip(centre - .055, centre + .055, 7.12, 9.04, .05, surround)
    strip(centre - .043, centre + .043, 7.21, 8.95, .065, opening)
    strip(centre - .071, centre - .043, 7.21, 8.95, .065, green)
    strip(centre + .043, centre + .071, 7.21, 8.95, .065, green)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .95 }))
  mesh.userData.facadeId = fraternaFrontage.id
  return mesh
}
