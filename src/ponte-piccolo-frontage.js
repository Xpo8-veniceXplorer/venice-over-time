import maplibregl from 'maplibre-gl'
import { BoxGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pontePiccoloFrontage = {
  id: 'giudecca-ponte-piccolo-317-upper',
  edition: 'today',
  wallId: 'osm-20804210-023678542676b5e3',
  // The north edge of the continuous atlas block, z16/35012/23464.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.327808141708374, 45.42607983185829],
    [12.328024059534073, 45.42603371177154],
  ]),
  // Register the no. 317 frontage between the brick front of no. 319 and
  // the lower house to its east. The seams are estimates from the photograph.
  span: [.39, .91],
  wallHeight: 11,
  title: {
    en: 'Fondamenta del Ponte Piccolo · House no. 317',
    it: 'Fondamenta del Ponte Piccolo · Casa al civico 317',
  },
  depicted: {
    en: 'Wolfgang Moroder’s photograph of 24 May 2017 shows five rectangular upper windows with open dark green shutters, pale surrounds and projecting sills on a warm plaster face. The first four windows from the west form a close group. Abxbay’s 16 August 2013 photograph shows the junction with the brick front of no. 319.',
    it: 'La foto di Wolfgang Moroder del 24 maggio 2017 mostra cinque finestre rettangolari al piano superiore, con scuri aperti di colore verde scuro, cornici chiare e davanzali sporgenti su un prospetto intonacato di tonalità calda. Le prime quattro finestre da ovest sono ravvicinate. La foto di Abxbay del 16 agosto 2013 mostra il raccordo con il fronte in mattoni del civico 319.',
  },
  registration: {
    en: 'Mapped doors at nos. 317 and 318 locate the photographed frontage within the atlas block. The model fits the upper row to part of the north wall. Opening dimensions, relief and colour swatches are approximate. The wall height comes from the existing schematic block.',
    it: 'Gli accessi cartografati ai civici 317 e 318 situano il prospetto fotografato nel corpo edilizio dell’atlante. Il modello adatta il registro superiore a un tratto del muro nord. Le misure delle aperture, gli aggetti e le tinte sono indicativi. L’altezza del muro deriva dal volume schematico esistente.',
  },
  limits: {
    en: 'Plaster composition, sill stone and exact paint colours remain unresolved. The lower floors and roof lie outside this reconstruction. The 1997 aerial evidence does not establish the appearance of this wall in September 1997. The parcel façades of 1500 and c. 1729 remain unresolved.',
    it: 'Restano da verificare la composizione dell’intonaco, la pietra dei davanzali e le tinte esatte. I piani inferiori e la copertura esulano da questa ricostruzione. Le riprese aeree di riferimento per il 1997 non documentano l’aspetto di questo muro nel settembre 1997. I prospetti delle singole particelle nel 1500 e nel 1729 circa restano da accertare.',
  },
  sources: [
    {
      title: { en: 'Wolfgang Moroder · Waterfront houses nos. 315–319', it: 'Wolfgang Moroder · Case di riva ai civici 315–319' },
      url: 'https://commons.wikimedia.org/wiki/File:Giudecca_Fondamenta_Ponte_Piccolo_a_Venezia.jpg',
      rights: { en: '24 May 2017 · CC BY-SA 3.0', it: '24 maggio 2017 · CC BY-SA 3.0' },
    },
    {
      title: { en: 'Abxbay · Junction with no. 319', it: 'Abxbay · Raccordo con il civico 319' },
      url: 'https://commons.wikimedia.org/wiki/File:319_Fondamenta_Ponte_Piccolo_Giudecca.JPG',
      rights: { en: '16 August 2013 · CC BY-SA 3.0', it: '16 agosto 2013 · CC BY-SA 3.0' },
    },
    {
      title: { en: 'OpenStreetMap · No. 317', it: 'OpenStreetMap · Civico 317' },
      url: 'https://www.openstreetmap.org/node/13745886987',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
    {
      title: { en: 'OpenStreetMap · No. 318', it: 'OpenStreetMap · Civico 318' },
      url: 'https://www.openstreetmap.org/node/13745886979',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
  ],
}

const plaster = new Color('#c8a78f')
const surround = new Color('#d1c5af')
const windowShadow = new Color('#28302c')
const shutter = new Color('#3f5149')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachPontePiccoloFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== pontePiccoloFrontage.edition) return
  const { edge, span: [west, east], wallHeight } = pontePiccoloFrontage
  const [a, b] = edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const angle = Math.atan2(dy, dx)
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  /** @type {BoxGeometry[]} */
  const parts = []

  // Distances outward are perpendicular to the mapped wall, towards the canal.
  function box(from, to, low, high, back, front, colour) {
    const t = west + ((from + to) / 2) * (east - west)
    const depth = (back + front) / 2
    const geometry = new BoxGeometry((to - from) * (east - west) * length, front - back, high - low)
      .rotateZ(angle)
      .translate(x + t * dx - depth * dy / length, y + t * dy + depth * dx / length, (low + high) / 2)
    const count = geometry.attributes.position.count
    const colours = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colour.toArray(colours, i * 3)
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
    parts.push(geometry)
  }

  // Finish only the upper storey. The dated photograph fixes the five bays
  // and their spacing. Depths and sill levels are illustrative model metres.
  box(0, 1, 7.7, wallHeight, 0, .08, plaster)
  for (const centre of [.10, .23, .36, .52, .86]) {
    box(centre - .051, centre + .051, 8.44, 10.02, .08, .105, surround)
    box(centre - .041, centre + .041, 8.51, 9.95, .105, .122, windowShadow)
    box(centre - .064, centre - .043, 8.51, 9.95, .105, .158, shutter)
    box(centre + .043, centre + .064, 8.51, 9.95, .105, .158, shutter)
    box(centre - .055, centre + .055, 8.39, 8.50, .08, .265, surround)
  }

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .92 })
  const mesh = new Mesh(geometry, material)
  mesh.userData.facadeId = pontePiccoloFrontage.id
  function update() {
    // Use the close view, where the render uses the registered z16 edge.
    mesh.visible = map.getZoom() >= 17
  }
  update()
  scene.add(mesh)
  map.on('zoom', update)
  return () => {
    map.off('zoom', update)
    scene.remove(mesh)
    geometry.dispose()
    material.dispose()
  }
}
