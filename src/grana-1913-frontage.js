import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

export const grana1913Frontage = {
  id: 'castello-grana-1913-a1',
  edition: '1913',
  wallId: 'osm-19269730-87304d160c7b11de',
  // A1 runs northwest from the bridge-side corner. The edge is identical in z14–16.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.348069548606873, 45.435284270387314],
    [12.348015904426575, 45.43532567755736],
  ]),
  title: {
    en: 'Ponte de la Grana · Southwest house front',
    it: 'Ponte de la Grana · Prospetto sud-ovest della casa',
  },
  depicted: {
    en: 'Auguste Léon’s October 1912 autochrome shows five upper bays in pale surrounds. From the far end towards the bridge-side corner, three appear shuttered and closed, followed by two darker openings whose shutter leaves are unresolved. The 1913 view carries forward that observation.',
    it: 'L’autocromia di Auguste Léon dell’ottobre 1912 mostra cinque aperture al piano superiore con cornici chiare. Dall’estremità verso l’angolo presso il ponte, tre sembrano avere gli scuri chiusi, seguite da due aperture più scure in cui la posizione delle ante resta incerta. La vista del 1913 riprende questa osservazione.',
  },
  registration: {
    en: 'A photograph from 2021 corroborates the order of the bays and the corner beside the bridge. The five centres are placed approximately along the 6.2 m southwest face of the atlas wall.',
    it: 'Una fotografia del 2021 conferma la sequenza delle aperture e l’angolo presso il ponte. I cinque centri sono collocati in modo approssimativo lungo il prospetto sud-ovest di 6,2 m del muro dell’atlante.',
  },
  limits: {
    en: 'The 5 m wall height, opening dimensions, relief and colours are schematic. The return window, foreground windows, threshold behind the parapet and chimney placement remain unresolved.',
    it: 'L’altezza di 5 m del muro, le dimensioni delle aperture, gli aggetti e le tinte sono schematici. Restano da verificare la finestra sul risvolto, quelle in primo piano, la soglia dietro il parapetto e la posizione del comignolo.',
  },
  sources: [
    {
      title: { en: 'Auguste Léon · Rio San Martin et pont de la grana (A 4 017 / IF56344)', it: 'Auguste Léon · Rio San Martin et pont de la grana (A 4 017 / IF56344)' },
      url: 'https://opendata.hauts-de-seine.fr/explore/dataset/archives-de-la-planete/table/?q=IF56344',
      rights: {
        en: 'October 1912 · Musée départemental Albert-Kahn, Archives de la Planète · CC0 1.0',
        it: 'Ottobre 1912 · Musée départemental Albert-Kahn, Archives de la Planète · CC0 1.0',
      },
    },
    {
      title: { en: 'Abxbay · Bridge and corner, 2021', it: 'Abxbay · Ponte e angolo della casa, 2021' },
      url: 'https://commons.wikimedia.org/wiki/File:Salizada_del_Pignater_Venice_07.jpg',
      rights: { en: 'CC BY-SA 4.0', it: 'CC BY-SA 4.0' },
    },
  ],
}

const surround = new Color('#c1b69d')
const shutter = new Color('#736d5e')
const opening = new Color('#383531')

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachGranaFrontage(map, scene, eraId, origin, scale) {
  if (eraId !== grana1913Frontage.edition) return
  const [a, b] = grana1913Frontage.edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)

  function panel(from, to, low, high, offset) {
    return [[from, low], [to, high], [to, low], [from, low], [from, high], [to, high]]
      .flatMap(([u, z]) => [x + u * dx - offset * dy / length, y + u * dy + offset * dx / length, z])
  }

  const positions = []
  const colours = []
  /** @param {Color} colour */
  function paint(centre, halfWidth, low, high, offset, colour) {
    positions.push(...panel(centre - halfWidth, centre + halfWidth, low, high, offset))
    for (let i = 0; i < 6; i++) colours.push(colour.r, colour.g, colour.b)
  }

  /** @param {Color} fill */
  function bay(centre, width, fill) {
    paint(centre, width, 2.85, 4.38, .06, surround)
    paint(centre, width - .009, 2.93, 4.30, .08, fill)
  }

  // Documented stations, from the seam towards the corner. Widths and
  // elevations fit the existing wall as proxies. Each dark bay is one plane.
  for (const centre of [.89, .685, .525]) bay(centre, .045, shutter)
  bay(.355, .045, opening)
  bay(.10, .057, opening)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  const material = new MeshBasicMaterial({ vertexColors: true })
  const frontage = new Mesh(geometry, material)

  // The spaces between bays select the same upper face. Only the bay
  // treatments draw, and the southwest-facing triangles reject back hits.
  const face = new BufferGeometry()
  face.setAttribute('position', new Float32BufferAttribute(panel(.01, .99, 2.75, 4.48, .08), 3))
  const pickMaterial = new MeshBasicMaterial({ visible: false })
  const pickSurface = new Mesh(face, pickMaterial)
  pickSurface.userData.facadeId = grana1913Frontage.id
  frontage.add(pickSurface)
  function update() {
    frontage.visible = map.getZoom() >= 14
  }
  update()
  map.on('zoom', update)
  scene.add(frontage)
  return () => {
    map.off('zoom', update)
    scene.remove(frontage)
    geometry.dispose()
    material.dispose()
    face.dispose()
    pickMaterial.dispose()
  }
}
