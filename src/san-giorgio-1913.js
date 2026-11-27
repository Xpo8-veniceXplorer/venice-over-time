import { LatheGeometry, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { sanGiorgioCrossingId } from './san-giorgio-1913-evidence.js'

export { sanGiorgioCrossingId }

// Radial sections in metres above approximate local exterior grade. The shell
// follows Mazzoleni's south elevation R0000089, checked against section R0000083.
const shell = [[7.15, 28], [7.05, 29.55], [6.5, 31.15], [5.45, 32.75],
  [4, 34.15], [2.65, 35.05], [1.75, 35.6]]
const lanternCap = [[1.45, 39.45], [1.28, 40.1], [0.87, 40.65], [0.35, 40.95], [0, 41]]

function buildCrossing(overview) {
  const g = new LandmarkGeometry()
  const sides = overview ? 16 : 40
  const skin = (section, tone) => {
    const geometry = new LatheGeometry(section.map(([radius, z]) => new Vector2(radius, z)), sides)
    g.add(geometry.rotateX(Math.PI / 2), tone)
  }
  // Join the retained 24 m crossing wall. The roof junction is approximate.
  g.round(0, 0, 23.98, 6.98, 6.98, 3.65, 'drum', sides)
  g.round(0, 0, 27.63, 7, 7.15, 0.37, 'stonework', sides)
  skin(shell, 'covering')

  g.round(0, 0, 35.6, 1.75, 1.86, 0.44, 'stonework', sides)
  g.round(0, 0, 36.04, 1.35, 1.15, 3.0, 'shadow', sides)
  if (!overview) {
    // The photographs show the light-and-dark rhythm. Pier spacing is schematic.
    for (let pier = 0; pier < 8; pier++) {
      const angle = pier * Math.PI / 4
      g.beam([1.52 * Math.cos(angle), 1.52 * Math.sin(angle), 36.04],
        [1.18 * Math.cos(angle), 1.18 * Math.sin(angle), 39.04], 0.4, 0.4, 'stonework')
    }
  }
  g.round(0, 0, 39.04, 1.38, 1.45, 0.41, 'stonework', sides)
  skin(lanternCap, 'covering')
  return g.finish('San Giorgio Maggiore crossing dome and lantern', {
    drum: '#aa9a83', stonework: '#cdbfa7', covering: '#786e63', shadow: '#706457',
  })
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const sanGiorgio1913Crossing = {
  id: sanGiorgioCrossingId, coordinate: [12.343206, 45.429410], bearing: 0,
  checkExtrusions: true, build: buildCrossing,
}
