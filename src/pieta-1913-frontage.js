import maplibregl from 'maplibre-gl'
import { Group } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'

const archiveCredit = 'Archives de la Planète · Musée départemental Albert-Kahn · CC0'
const comparisonCredit = 'Abxbay · CC BY-SA 4.0'

export const pieta1913Frontage = {
  id: 'castello-rio-pieta-arched-frontage-1913',
  edition: '1913',
  wallId: 'osm-19269730-9eeceed61e81c698',
  // West face of the 1913 east-bank block in 16/35015/23462, south to north.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.345918416976929, 45.435024533809354], [12.345993518829346, 45.43524286318686],
  ]),
  // The front aligns with the canal range of CTRN unit 2854607. End the
  // panel just inside the north bend of the shipped edge.
  clip: [.35, .98],
  title: {
    en: 'Arched house front on the Rio della Pietà',
    it: 'Prospetto con finestre ad arco sul Rio della Pietà',
  },
  depicted: {
    en: 'Auguste Léon’s October 1912 autochrome shows a warm-toned canal front with two rows of round-arched bays, a projecting balcony and narrow openings near the water. The 1913 scene shows the visible canal-facing portion.',
    it: 'L’autocromia di Auguste Léon dell’ottobre 1912 mostra un fronte sul rio dai toni caldi, con due ordini di aperture ad arco a tutto sesto, un balcone sporgente e aperture strette vicino all’acqua. La scena del 1913 mostra il tratto visibile del prospetto sul rio.',
  },
  registration: {
    en: 'The view looks north toward Ponte de Sant’Antonin, with its bell tower to the right. Later photographs and the modern bank place this front approximately on a 16 m stretch of a larger mapped block.',
    it: 'La veduta guarda a nord verso il ponte de Sant’Antonin, con il campanile sulla destra. Le fotografie successive e la sponda attuale consentono di collocare il prospetto su un tratto di circa 16 m di un isolato cartografato più esteso.',
  },
  limits: {
    en: 'The scene compresses the visible openings into a schematic 5 m wall. Exact heights, opening dimensions, finishes, roof form and the remaining faces are unresolved. The October 1912 appearance is carried forward approximately to 1913.',
    it: 'Nella scena le aperture visibili sono adattate a un muro schematico di 5 m. Restano da verificare le altezze esatte, le dimensioni delle aperture, le finiture, la forma del tetto e gli altri prospetti. L’aspetto dell’ottobre 1912 è riproposto in via indicativa per il 1913.',
  },
  sources: [
    {
      title: { en: 'Auguste Léon · October 1912 · A 4 015 (IF56342)', it: 'Auguste Léon · ottobre 1912 · A 4 015 (IF56342)' },
      url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/rio-della-pieta-et-campanile-sant-antonin/617a7a43cf8b8968b337e725',
      rights: { en: archiveCredit, it: archiveCredit },
    },
    {
      title: { en: 'Abxbay · Canal frontage and bell tower, 2021', it: 'Abxbay · Prospetto sul rio e campanile, 2021' },
      url: 'https://commons.wikimedia.org/wiki/File:Rio_pieta_chiesa_sant_antonin.jpg',
      rights: { en: comparisonCredit, it: comparisonCredit },
    },
    {
      title: { en: 'Modern building outline and bank', it: 'Sagoma dell’isolato e sponda attuali' },
      url: 'https://www.openstreetmap.org/way/138803935',
      rights: { en: 'OpenStreetMap contributors · ODbL', it: 'Contributori di OpenStreetMap · ODbL' },
    },
  ],
}

// Relative tones from the autochrome. Opening positions and sizes are
// approximate and the two southern upper bays read as blind in the plate.
const tones = { render: '#aa7b64', plinth: '#96694f', jamb: '#cab59c', blind: '#896752', shutter: '#474f42', rail: '#56493e' }

export function pietaFrontageFor(eraId) {
  const { id, edition, edge, clip } = pieta1913Frontage
  if (eraId !== edition) return
  const [a, b] = edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const dx = b.x - a.x
  const dy = b.y - a.y
  const centre = (clip[0] + clip[1]) / 2
  const anchor = new maplibregl.MercatorCoordinate(a.x + centre * dx, a.y + centre * dy)
  const { lng, lat } = anchor.toLngLat()
  const width = Math.hypot(dx, dy) * (clip[1] - clip[0]) / anchor.meterInMercatorCoordinateUnits()

  return {
    id, coordinate: /** @type {[number, number]} */ ([lng, lat]),
    bearing: Math.atan2(dy, dx) * 180 / Math.PI, pickable: true, checkExtrusions: true,
    build(overview) {
      if (overview) return new Group()
      const g = new LandmarkGeometry()
      const x = u => (u - .5) * width
      g.box(0, .06, .1, width, .09, 4.85, 'render')
      g.box(0, .10, .1, width, .04, 1.23, 'plinth')
      g.box(0, .11, .24, width, .06, .12, 'jamb')
      g.box(0, .12, 4.84, width, .13, .09, 'jamb')

      for (const u of [.12, .34, .46, .81]) {
        g.box(x(u), .125, .42, .52, .041, .82, 'jamb')
        g.box(x(u), .142, .48, .37, .04, .70, 'shutter')
      }

      for (const bottom of [1.53, 3.39]) {
        for (const u of [.10, .26, .43, .66, .75, .84]) {
          const blind = bottom > 3 && u < .3
          const radius = .30
          const spring = bottom + .77
          g.archedPanel(x(u), .048, bottom, radius * 2, 1.07, blind ? 'blind' : 'shutter')
          if (blind) continue
          g.arch(x(u), .145, spring, radius * 2, radius, .05, .045, 'jamb')
          for (const side of [-1, 1]) g.box(x(u) + side * .325, .145, bottom, .05, .045, .77, 'jamb')
          g.box(x(u), .145, bottom - .04, .74, .085, .05, 'jamb')
        }
      }

      const balcony = width * .225
      g.box(x(.75), .19, 1.43, balcony, .36, .10, 'jamb')
      g.box(x(.75), .36, 1.78, balcony, .045, .045, 'rail')
      for (const u of [.65, .70, .75, .80, .85]) g.box(x(u), .36, 1.53, .034, .035, .25, 'rail')
      return g.finish(pieta1913Frontage.title.en, tones)
    },
  }
}
