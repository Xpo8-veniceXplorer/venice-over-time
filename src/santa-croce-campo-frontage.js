import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

export const campo1501Frontage = {
  id: 'santa-croce-campo-1501',
  edition: 'today',
  wallId: 'osm-20223010-fe01fa54505a6669',
  tileKey: '35012/23461',
  // Along the campo edge from Calle de la Vida towards the red adjoining house.
  edge: [[12.327749133110046, 45.440459931178054], [12.327845692634583, 45.44045240328893]],
  wallHeight: 15,
  title: { en: 'Santa Croce 1501 · Campo San Giacomo dall’Orio', it: 'Santa Croce 1501 · Campo San Giacomo dall’Orio' },
  observation: {
    en: 'Manfred Heyde’s photograph of 21 September 2006 shows a yellow-ochre, plaster-like finish on the house above the Capitan Uncino awning. The upper openings are rectangular, with dark green shutters and pale stone-like trim. Two taller openings are visible immediately above the awning.',
    it: 'La fotografia di Manfred Heyde del 21 settembre 2006 mostra una finitura giallo ocra, dall’aspetto di intonaco, sulla casa sopra la tenda del Capitan Uncino. Le aperture superiori sono rettangolari, con imposte verde scuro e finiture chiare dall’aspetto lapideo. Subito sopra la tenda si vedono due aperture più alte.',
  },
  placement: {
    en: 'The mapped entrance and parcel corners identify the same campo face in the current atlas. Today uses the 2006 window pattern as a continuity inference, with approximate proportions and colours fitted to the atlas wall. The present condition of the finish is unverified.',
    it: 'L’ingresso cartografato e gli angoli della sagoma individuano lo stesso fronte sul campo nell’atlante odierno. La veduta odierna ripropone lo schema delle finestre del 2006 come ipotesi di continuità, con proporzioni e colori indicativi adattati al muro dell’atlante. Lo stato attuale della finitura resta da verificare.',
  },
  limits: {
    en: 'Trees partly obscure the upper storeys and the awning hides the door and shopfront. The exact dimensions, render composition, stone type, other faces and the attribution of roof fittings remain unresolved. The frontage appearance on 17 September 1997 also remains unresolved.',
    it: 'Gli alberi nascondono parte dei piani superiori e la tenda copre la porta e la vetrina. Restano da verificare le dimensioni esatte, la composizione dell’intonaco, il tipo di pietra, gli altri prospetti e l’attribuzione degli elementi sul tetto. Anche l’aspetto del fronte al 17 settembre 1997 resta da verificare.',
  },
  sources: [
    {
      title: {
        en: 'Manfred Heyde · Campo San Giacomo dall’Orio, 21 September 2006',
        it: 'Manfred Heyde · Campo San Giacomo dall’Orio, 21 settembre 2006',
      },
      url: 'https://commons.wikimedia.org/wiki/File:Venice_Campo_S._Giacomo_dell_Orio.jpg',
      rights: { en: 'Wikimedia Commons · CC BY-SA 4.0', it: 'Wikimedia Commons · CC BY-SA 4.0' },
    },
    {
      title: { en: 'OpenStreetMap · building outline', it: 'OpenStreetMap · sagoma dell’edificio' },
      url: 'https://www.openstreetmap.org/way/331813870/history/2',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
    {
      title: { en: 'OpenStreetMap · entrance at Santa Croce 1501', it: 'OpenStreetMap · ingresso al civico 1501 di Santa Croce' },
      url: 'https://www.openstreetmap.org/node/762194307/history/5',
      rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
    },
  ],
}

/**
 * @param {maplibregl.MercatorCoordinate} origin
 * @param {number} scale
 * @param {number} fade
 */
export function campo1501Mesh(origin, scale, fade) {
  const [a, b] = campo1501Frontage.edge.map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
  const x = (a.x - origin.x) / scale
  const y = (origin.y - a.y) / scale
  const dx = (b.x - a.x) / scale
  const dy = (a.y - b.y) / scale
  const length = Math.hypot(dx, dy)
  const positions = []
  const colours = []

  /** @param {number[][]} corners @param {string} tone */
  function quad(corners, tone) {
    const colour = new Color(tone)
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [u, z, depth] = corners[i]
      positions.push(x + u * dx + depth * dy / length, y + u * dy - depth * dx / length, z)
      colours.push(colour.r, colour.g, colour.b)
    }
  }

  /** @param {number} left @param {number} right @param {number} bottom @param {number} top
   * @param {number} depth @param {string} tone */
  function panel(left, right, bottom, top, depth, tone) {
    quad([[left, bottom, depth], [right, bottom, depth], [right, top, depth], [left, top, depth]], tone)
  }

  // Position along the photographed wall as a fraction of the edge. Heights fit
  // the atlas extrusion, with the patch ending above the hidden shopfront.
  panel(.006, .994, 3.25, 14.92, .045, '#cfb377')
  const rows = [
    { centres: [.33, .76], bottom: 3.85, top: 6.05, halfWidth: .062 },
    { centres: [.15, .39, .63, .85], bottom: 7.25, top: 9.25, halfWidth: .057 },
    { centres: [.15, .39, .63, .85], bottom: 10.95, top: 12.9, halfWidth: .054 },
  ]
  for (const { centres, bottom, top, halfWidth } of rows) {
    for (const centre of centres) {
      const left = centre - halfWidth
      const right = centre + halfWidth
      panel(left - .012, right + .012, bottom - .09, top + .09, .062, '#e0d8c5')
      panel(left, right, bottom, top, .077, '#303632')
      panel(left - .035, left, bottom, top, .095, '#4a5647')
      panel(right, right + .035, bottom, top, .095, '#4a5647')
      // Projecting sill with a top return visible from above.
      panel(left - .017, right + .017, bottom - .12, bottom, .16, '#ddd3bb')
      quad([[left - .017, bottom, .16], [right + .017, bottom, .16],
        [right + .017, bottom, .045], [left - .017, bottom, .045]], '#e6dcc8')
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshStandardMaterial({
    vertexColors: true, roughness: .9, transparent: true, depthWrite: false, opacity: fade,
  }))
  mesh.userData.facadeId = campo1501Frontage.id
  return mesh
}
