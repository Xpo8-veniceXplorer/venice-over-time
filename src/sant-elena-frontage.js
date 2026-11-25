import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

const { MercatorCoordinate } = maplibregl

export const santElenaFrontage = {
  id: 'sant-elena-calle-bainsizza-1',
  edition: 'today',
  wallId: 'osm-1388002970-7713250e7ddb8329',
  tileKey: '35018/23464',
  // The Calle Bainsizza edge starts at the corner with Viale IV Novembre.
  edge: [[12.36037015914917, 45.427005990522304], [12.360767126083374, 45.42706246312008]],
  proxyHeight: 11,
  title: { en: 'Calle Bainsizza 1 · Sant’Elena', it: 'Calle Bainsizza 1 · Sant’Elena' },
  observation: {
    en: 'The 16 November 2019 photograph shows one upper window with dark shutters, a pale projecting sill on two brackets, and a pale moulded band below it.',
    it: 'La fotografia del 16 novembre 2019 mostra una finestra al piano superiore con imposte scure, un davanzale chiaro sporgente su due mensole e una fascia modanata chiara sottostante.',
  },
  placement: {
    en: 'The street sign and house number locate the fragment at the west end of the Calle Bainsizza face. The relief uses approximate dimensions and illustrative shades. The top of the window is cropped in the photograph.',
    it: 'La targa della calle e il numero civico collocano il frammento all’estremità occidentale del fronte su Calle Bainsizza. Il rilievo usa dimensioni approssimative e tinte indicative. La fotografia taglia la parte superiore della finestra.',
  },
  limits: {
    en: 'Exact dimensions, materials and shades remain unverified. The evidence covers this fragment in Today. The rest of the building and its appearance in 1997 remain open.',
    it: 'Restano da verificare dimensioni esatte, materiali e tinte. Il riscontro riguarda questo frammento nella veduta odierna. Il resto dell’edificio e il suo aspetto nel 1997 restano da verificare.',
  },
  sources: [
    {
      title: { en: 'GodeNehler · Calle Bainsizza, 16 November 2019', it: 'GodeNehler · Calle Bainsizza, 16 novembre 2019' },
      url: 'https://commons.wikimedia.org/w/index.php?title=File:Venedig_Calle_Bainsizza-5389.jpg&oldid=1208052595',
      rights: { en: 'Wikimedia Commons · CC BY-SA 4.0', it: 'Wikimedia Commons · CC BY-SA 4.0' },
    },
    {
      title: { en: 'OpenStreetMap · Calle Bainsizza 1', it: 'OpenStreetMap · Calle Bainsizza 1' },
      url: 'https://www.openstreetmap.org/node/13674832148/history',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
  ],
}

/** @param {maplibregl.MercatorCoordinate} origin @param {number} scale @param {number} fade */
export function santElenaFrontageMesh(origin, scale, fade) {
  const [a, b] = santElenaFrontage.edge.map(([lng, lat]) => MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const east = dx / length
  const north = dy / length
  const positions = []
  const colours = []

  // Metres along the wall from the corner, heights above atlas zero, and
  // shallow offsets toward the street. The photograph supplies no scale.
  /** @param {number} from @param {number} to @param {number} low @param {number} high
   * @param {number} offset @param {string} tone */
  function strip(from, to, low, high, offset, tone) {
    const colour = new Color(tone)
    for (const [u, z] of [[from, low], [to, low], [to, high], [from, low], [to, high], [from, high]]) {
      positions.push(x + u * east + offset * north, y + u * north - offset * east, z)
      colours.push(colour.r, colour.g, colour.b)
    }
  }

  strip(.06, 4.45, 2.78, 3.30, .04, '#c6c0b4') // Fascia above the ground level.
  strip(.06, 4.45, 3.26, 3.40, .12, '#e0d8c6') // Projecting course.
  strip(.06, 4.45, 3.23, 3.28, .13, '#a49b8a') // Shadow below the course.
  strip(2.16, 3.18, 4.05, 5.62, .045, '#424140') // Opening. The head height is illustrative.
  strip(1.76, 2.16, 4.07, 5.60, .08, '#35414a')
  strip(3.18, 3.58, 4.07, 5.60, .08, '#35414a')
  strip(1.90, 2.02, 3.86, 4.05, .09, '#bcb5a8')
  strip(3.32, 3.44, 3.86, 4.05, .09, '#bcb5a8')
  strip(1.72, 3.62, 4.01, 4.12, .17, '#e0d8c6')

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, opacity: fade })
  const mesh = new Mesh(geometry, material)
  mesh.userData.facadeId = santElenaFrontage.id
  return mesh
}
