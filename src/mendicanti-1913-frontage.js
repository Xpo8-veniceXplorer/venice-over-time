import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

export const mendicantiFrontage = {
  id: 'cannaregio-mendicanti-house-1913',
  edition: '1913',
  wallId: 'osm-18041640-8190a9f3167c9a8f',
  tileKey: '35014/23461',
  // The baked canal edge runs south to north, opposite the ring winding.
  edge: [[12.340736389160156, 45.43899573784353], [12.340806126594543, 45.439142535290046]],
  span: [.60, .97],
  proxyHeight: 19,
  title: { en: 'House on the Cannaregio bank of the Rio dei Mendicanti', it: 'Casa sulla sponda di Cannaregio del Rio dei Mendicanti' },
  findings: [
    {
      label: { en: 'Date', it: 'Data' },
      grade: 'B',
      note: {
        en: 'Auguste Léon’s October 1912 autochrome records the state used for the 1913 edition. The exact exposure day and the dates of alterations remain unknown.',
        it: 'L’autocromia di Auguste Léon dell’ottobre 1912 documenta lo stato adottato per l’edizione del 1913. Restano ignoti il giorno esatto dello scatto e le date delle modifiche.',
      },
    },
    {
      label: { en: 'Visible form and appearance', it: 'Forma e aspetto visibili' },
      grade: 'B',
      note: {
        en: 'The plate shows a pale balustrade over deep brackets, an arched water door, a light horizontal band and smaller dark openings. The lower wall has mottled warm grey and brown tones. The model uses approximate dimensions and illustrative tints.',
        it: 'La lastra mostra una balaustra chiara su mensole aggettanti, una porta d’acqua ad arco, una fascia orizzontale chiara e aperture scure più piccole. Il muro inferiore presenta toni screziati grigio caldo e bruni. Il modello usa dimensioni approssimative e tinte indicative.',
      },
    },
    {
      label: { en: 'Position and footprint', it: 'Posizione e sagoma in pianta' },
      grade: 'C',
      note: {
        en: 'Flip the digitized plate horizontally to match the view north from Ponte Rosso. The Scuola Grande di San Marco and the campo landing line up on the Castello bank to the right, with the arch of Ponte Cavallo ahead. The house is across the canal from the campo, on the left. The mapped wall and the 1808 Cannaregio parcel 3460 support an approximate fit to the northern portion of its east face.',
        it: 'Ribaltando orizzontalmente la lastra digitalizzata si ritrova la veduta verso nord da Ponte Rosso. La Scuola Grande di San Marco e la riva del campo coincidono sulla sponda di Castello a destra, con l’arco di Ponte Cavallo di fronte. La casa è sulla sponda opposta al campo, a sinistra. Il muro cartografato e la particella 3460 del catasto del 1808 a Cannaregio permettono di collocare approssimativamente il tratto settentrionale del prospetto est.',
      },
    },
    {
      label: { en: 'Height and roof', it: 'Altezza e tetto' },
      grade: 'D',
      note: {
        en: 'The atlas uses a 19 m wall proxy. The photograph crops the upper façade and roof. Historical height, roof form, balcony depth, exact materials and shades remain unresolved.',
        it: 'Il modello dell’atlante usa un muro schematico di 19 m. La fotografia taglia il registro superiore e il tetto. Restano da accertare l’altezza storica, la forma del tetto, l’aggetto del balcone, i materiali e le tinte esatte.',
      },
    },
  ],
  sources: [
    {
      title: { en: 'Auguste Léon · Canal des Medicanti et Scuola Grande, A 4 021 / IF56348', it: 'Auguste Léon · Canal des Medicanti et Scuola Grande, A 4 021 / IF56348' },
      url: 'https://opendata.hauts-de-seine.fr/explore/dataset/archives-de-la-planete/table/?q=IF56348',
      rights: { en: 'Musée départemental Albert-Kahn, Archives de la Planète · Public domain', it: 'Musée départemental Albert-Kahn, Archives de la Planète · Pubblico dominio' },
    },
    {
      title: { en: 'Conoscere Venezia · Repeat view from Ponte Rosso', it: 'Conoscere Venezia · Veduta di confronto da Ponte Rosso' },
      url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/Rio-dei-Mendicanti/DSC_0577.jpg',
      rights: { en: 'Published photograph · DSC_0577', it: 'Fotografia pubblicata · DSC_0577' },
    },
    {
      title: { en: '1808 cadastre · Cannaregio parcel 3460', it: 'Catasto del 1808 · Particella 3460 di Cannaregio' },
      url: 'https://doi.org/10.5281/zenodo.16761169',
      rights: { en: 'EPFL digital edition · Archivio di Stato di Venezia, Sommarioni, reg. 2, p. 143', it: 'Edizione digitale EPFL · Archivio di Stato di Venezia, Sommarioni, reg. 2, p. 143' },
    },
    {
      title: { en: 'OpenStreetMap · Modern footprint, way 447751912 v2', it: 'OpenStreetMap · Sagoma attuale, way 447751912 v2' },
      url: 'https://www.openstreetmap.org/way/447751912/history/2',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
  ],
}

/** @param {maplibregl.MercatorCoordinate} origin @param {number} scale */
export function mendicantiFrontageMesh(origin, scale) {
  const { edge, span: [south, north] } = mendicantiFrontage
  const { MercatorCoordinate } = maplibregl
  const [a, b] = edge.map(([lng, lat]) => MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  // The face uses fractions of the baked edge and illustrative model metres.
  /** @param {number[][]} outline @param {Color} tone */
  function face(outline, tone) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [u, z, depth] of [outline[0], outline[i], outline[i + 1]]) {
        positions.push(x + u * dx + depth * dy / length, y + u * dy - depth * dx / length, z)
        colours.push(tone.r, tone.g, tone.b)
      }
    }
  }

  function rectangle(from, to, low, high, depth) {
    return [[from, low, depth], [to, low, depth], [to, high, depth], [from, high, depth]]
  }

  function relief(front, depth, tone) {
    const back = front.map(([u, z]) => [u, z, depth])
    face(front, tone)
    face(back.slice().reverse(), tone)
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length
      face([front[i], back[i], back[j], front[j]], tone)
    }
  }

  const warmGrey = new Color('#a39586')
  const masonry = new Color('#807267')
  const course = new Color('#c1b39d')
  const shadow = new Color('#39332c')
  const trim = new Color('#cec2ad')
  face(rectangle(south, north, 0, 6.35, .09), warmGrey)
  face(rectangle(south, north, 0, 3.45, .11), masonry)
  face(rectangle(south, north, 3.40, 3.63, .15), course)

  function arch(halfWidth, low, spring, rise, depth, tone) {
    const centre = .706
    const outline = [[centre - halfWidth, low, depth], [centre + halfWidth, low, depth]]
    for (let i = 0; i <= 12; i++) {
      const angle = Math.PI * i / 12
      outline.push([centre + halfWidth * Math.cos(angle), spring + rise * Math.sin(angle), depth])
    }
    face(outline, tone)
  }

  arch(.054, .02, 2.35, .78, .16, course)
  arch(.043, .02, 2.35, .63, .18, shadow)
  face(rectangle(.833, .869, 2.38, 3.18, .14), shadow)
  face(rectangle(.899, .921, 1.19, 2.16, .14), shadow)
  face(rectangle(.810, .852, 4.92, 6.30, .13), new Color('#465045'))

  for (const u of [.647, .710, .773]) {
    // Taper the brackets back to the wall below the projecting slab.
    relief([[u - .009, 3.91, .24], [u + .009, 3.91, .24],
      [u + .014, 4.72, .72], [u - .014, 4.72, .72]], .09, course)
  }
  relief(rectangle(.621, .801, 4.69, 4.90, .82), .08, trim)
  relief(rectangle(.621, .801, 5.63, 5.77, .83), .65, trim)
  for (const u of [.631, .663, .695, .727, .759, .791]) {
    relief(rectangle(u - .006, u + .006, 4.90, 5.63, .79), .69, trim)
  }
  for (const u of [.621, .785]) {
    relief(rectangle(u, u + .016, 4.90, 5.63, .79), .10, trim)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  // Write depth so the inferred opening layer cannot show through the sourced strip.
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .95 })
  const mesh = new Mesh(geometry, material)
  mesh.userData.facadeId = mendicantiFrontage.id
  return mesh
}
