import { LandmarkGeometry } from './landmark-geometry.js'

// The woodcut labels the precinct "trinita" on its Grand Canal front, at about
// x 828, y 1017 of the 3,400-pixel proof. Its ranges are read from the print
// and fitted to the open 1500 site between the Rio della Salute and the
// customs block. Every dimension is an estimate.
export const trinita1500Id = 'santa-maria-della-salute'

/** A gable whose ridge runs along local X. Points are [y, z] pairs. */
function alongX(g, points, x, length, tone) {
  g.profile(points, -x, length, tone, tone, Math.PI / 2)
}

function range(g, x, y, length, width, eaves, rise) {
  g.box(x, y, 0, length, width, eaves, 'brick')
  alongX(g, [[y - width / 2 - 0.3, eaves], [y + width / 2 + 0.3, eaves], [y, eaves + rise]], x, length + 0.6, 'roof')
}

function buildPrecinct(overview) {
  const g = new LandmarkGeometry(overview)

  // West range with its gable on the canal, read as the church.
  g.box(-22.5, 30, 0, 11, 32, 11.5, 'brick')
  g.gable(-22.5, 30, 11.5, 11.6, 32.6, 4.6)
  g.archedPanel(-22.5, 46.12, 0, 2.6, 5.2)
  g.archedPanel(-22.5, 46.12, 7.4, 1.3, 2.6)

  // Cloister walks on three sides of an open court beside the church.
  range(g, -11.5, 44.5, 11, 3.2, 4.6, 1.1)
  range(g, -11.5, 31.6, 11, 3.2, 4.6, 1.1)
  g.box(-7.6, 38, 0, 3.2, 9.8, 4.6, 'brick')
  g.gable(-7.6, 38, 4.6, 3.8, 9.8, 1.1)

  // Canal range with chimneys, the open court and the inner ranges behind it.
  range(g, 7, 42.5, 26, 11, 10.5, 3.6)
  range(g, 7, 23.5, 26, 7, 8, 2.8)
  range(g, -2, 12.5, 30, 9, 9, 3.2)
  g.box(26.5, 30, 0, 13, 22, 8.5, 'brick')
  g.gable(26.5, 30, 8.5, 13.6, 22.6, 3.4)

  // Slender tower at the corner beside the inscription.
  g.box(22.75, 44.75, 0, 3.6, 3.6, 16.5, 'brick')
  g.round(22.75, 44.75, 16.5, 2.8, 0.2, 3.4, 'roof', 4, Math.PI / 4)

  if (!overview) {
    for (const x of [-2, 5, 12, 18]) g.box(x, 45.2, 10.5, 0.8, 0.8, 3.3, 'brick')
    for (const x of [1, 7, 13]) g.archedPanel(x, 48.12, 0, 1.9, 3.4)
  }
  return g.finish('Santissima Trinità precinct, 1500')
}

/** @type {{id: string, coordinate: [number, number], bearing: number, build: (overview: boolean) => import('three').Group}} */
export const trinita1500 = {
  id: trinita1500Id,
  coordinate: [12.33472, 45.43057],
  bearing: 0,
  build: buildPrecinct,
}
