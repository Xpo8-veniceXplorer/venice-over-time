import maplibregl from 'maplibre-gl'
import { Group } from 'three'
import { evidenceCard } from './evidence-cards/index.js'
import { LandmarkGeometry } from './landmark-geometry.js'

const id = 'castello-rio-pieta-arched-frontage-1913'
const { title, sources } = evidenceCard(id)

export const pieta1913Frontage = {
  id,
  edition: '1913',
  wallId: 'osm-19269730-9eeceed61e81c698',
  // West face of the 1913 east-bank block in 16/35015/23462, south to north.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.345918416976929, 45.435024533809354], [12.345993518829346, 45.43524286318686],
  ]),
  // The front aligns with the canal range of CTRN unit 2854607. End the
  // panel just inside the north bend of the shipped edge.
  clip: [.35, .98],
  title,
  sources,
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
