import { BoxGeometry, CubicBezierCurve, CylinderGeometry, ExtrudeGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const castello5136Frontage = {
  id: 'castello-5136-ruskin-1846',
  edition: '1846',
  wallId: 'osm-20223010-0028a9aabbad89c6',
  tileKey: '35014/23461',
  proxyHeight: 15,
  // Global z16/4096 coordinates, west to east, opposite the baked ring winding.
  edge: [[143420996, 96100124], [143421280, 96100088]],
  span: [0, .253],
  // Schematic height of the main-storey relief and its selectable band, in model metres.
  band: [4.6, 8.9],
  title: { en: 'Castello 5136 · Palazzo Donà-Ottoboni', it: 'Castello 5136 · Palazzo Donà-Ottoboni' },
  inference: {
    en: 'The relief infers that two pointed arch profiles, the visible fragment of a third and two shafts already survived in 1846. They occupy the western 7.6 m of the south wall on Calle Larga San Lorenzo. Their elevations, dimensions and tone are schematic. The atlas represents the wall as a solid 15 m mass.',
    it: 'Il rilievo ipotizza che nel 1846 si conservassero già due profili di archi a sesto acuto, il frammento visibile di un terzo e due fusti di colonna. Occupano i 7,6 m occidentali del muro sud su Calle Larga San Lorenzo. Quote, dimensioni e tonalità sono schematiche. L’atlante rappresenta il muro come un volume pieno di 15 m.',
  },
  observation: {
    en: 'Ruskin’s House Book 2 (1849–50) records three surviving arches, a fourth trace, brick blocking, circles with beasts and a foliate band. The 2002 and 2006 photographs show two complete heads, part of the third and two shafts at civic number 5136. The 1808 cadastre and the Austrian survey locate the built corner.',
    it: 'Nel taccuino House Book 2 (1849–50) Ruskin annota tre archi superstiti, la traccia di un quarto, la tamponatura in mattoni, tondi con animali e una fascia a foglie. Le fotografie del 2002 e del 2006 mostrano due archi completi, parte del terzo e due fusti al civico 5136. Il catasto del 1808 e il rilievo austriaco localizzano l’edificio d’angolo.',
  },
  limits: {
    en: 'The 1846 state of the brick blocking and the exposure and exact positions of the circles and foliate band are unresolved. The model omits these details. Stone type, wall finish, historical height and roof form also remain unresolved.',
    it: 'Restano da accertare lo stato della tamponatura in mattoni nel 1846, la visibilità e la posizione esatta dei tondi e della fascia a foglie. Il modello omette questi dettagli. Restano da accertare anche il tipo di pietra, la finitura del muro, l’altezza storica e la forma del tetto.',
  },
  sources: [
    {
      title: { en: 'John Ruskin · House Book 2, pp. 36L–36', it: 'John Ruskin · House Book 2, pp. 36L–36' },
      url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p36t.html',
      rights: { en: 'Lancaster University transcription · RF1996P1618', it: 'Trascrizione della Lancaster University · RF1996P1618' },
    },
    {
      title: { en: 'Lancaster University · House No. 75 and repeat photographs', it: 'Lancaster University · Casa n. 75 e fotografie di confronto' },
      url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2houseno75.html',
      rights: { en: 'Published identification and photographs, 2002 and 2006', it: 'Identificazione e fotografie pubblicate, 2002 e 2006' },
    },
    {
      title: { en: '1808 cadastre · San Severo parcel 3840', it: 'Catasto del 1808 · San Severo, particella 3840' },
      url: 'https://doi.org/10.5281/zenodo.16761169',
      rights: { en: 'EPFL digital edition · CC BY 4.0', it: 'Edizione digitale EPFL · CC BY 4.0' },
    },
    {
      title: { en: 'Austrian cadastre · Castello III, lot 1621', it: 'Catasto austriaco · Castello III, particella 1621' },
      url: 'https://asve.arianna4.cloud/patrimonio/19befcbb-a930-46eb-856c-74d1c25c7da8',
      rights: { en: 'Archivio di Stato di Venezia · ASVE_MA_003237, series 1838–46', it: 'Archivio di Stato di Venezia · ASVE_MA_003237, serie 1838–46' },
    },
  ],
}

/** @param {number} originX @param {number} originY @param {number} metresPerUnit @param {number} fade */
export function castello5136Meshes(originX, originY, metresPerUnit, fade) {
  const { edge: [[ax, ay], [bx, by]], span: [west, east], band: [bottom, top] } = castello5136Frontage
  const dx = bx - ax
  const dy = ay - by
  const length = Math.hypot(dx, dy) * metresPerUnit
  const bearing = Math.atan2(dy, dx)
  const origin = [(ax - originX) * metresPerUnit, (originY - ay) * metresPerUnit]
  const spring = 7.55
  const sill = 4.85
  const moulding = .12
  /** @type {import('three').BufferGeometry[]} */
  const parts = []

  // The profile picks lie within the two photographic registrations. The third head
  // stops just east of its point, at the break visible above the modern window.
  for (const [centre, halfSpan, arm] of [[.082, .0245, 1], [.131, .0245, 1], [.180, .0245, .22]]) {
    const half = length * halfSpan
    /** @param {number} rim @param {number} side @param {number} extent */
    function outline(rim, side, extent) {
      const curve = new CubicBezierCurve(new Vector2(side * (half + rim), spring),
        new Vector2(side * (half + rim) * .89, spring + .65),
        new Vector2(side * half * .38, spring + .61), new Vector2(0, spring + 1.12 + rim))
      return Array.from({ length: 11 }, (_, i) => curve.getPoint(1 - extent * i / 10))
    }
    const shape = new Shape([
      ...outline(moulding / 2, -1, 1).reverse(), ...outline(moulding / 2, 1, arm).slice(1),
      ...outline(-moulding / 2, 1, arm).reverse(), ...outline(-moulding / 2, -1, 1).slice(1),
    ])
    parts.push(new ExtrudeGeometry(shape, { depth: .14, bevelEnabled: false })
      .rotateX(Math.PI / 2).translate(centre * length, -.012, 0))
  }

  for (const fraction of [.1065, .1555]) {
    const x = fraction * length
    const shaft = new CylinderGeometry(.075, .09, spring - sill - .30, 10)
      .rotateX(Math.PI / 2).translate(x, -.065, (sill + spring) / 2)
    const base = new BoxGeometry(.24, .19, .15).translate(x, -.065, sill + .075)
    const capital = new BoxGeometry(.26, .22, .15).translate(x, -.065, spring - .075)
    for (const part of [shaft, base, capital]) {
      parts.push(part.toNonIndexed())
      part.dispose()
    }
  }

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const relief = new Mesh(geometry, new MeshStandardMaterial({ color: '#c4b8a7', roughness: 1, transparent: true, opacity: fade }))
  relief.name = castello5136Frontage.id
  // Select the wall between the relief pieces with a front-facing, render-invisible plane.
  const pickBand = new Mesh(new PlaneGeometry((east - west) * length, top - bottom)
    .rotateX(Math.PI / 2).translate((east + west) * length / 2, -.025, (top + bottom) / 2),
  new MeshBasicMaterial({ visible: false }))
  for (const mesh of [relief, pickBand]) {
    mesh.position.set(origin[0], origin[1], 0)
    mesh.rotation.z = bearing
  }
  return { relief, pickBand }
}
