// A boat's fittings on its hull: deckhouses and cabins, funnels, paddle boxes and the gondola's ferro, sized from the
// type's form (src/boat-forms.js). Model space as there.
import { box, rgb } from './boat-mesh.js'

/**
 * @param {import('./boat-mesh.js').Builder} builder @param {import('./boat-forms.js').BoatForm} form
 * @param {import('./boat-mesh.js').HullFrame} frame @param {{detail: 'high' | 'low'}} options
 */
// eslint-disable-next-line no-unused-vars
export function fittingTriangles(builder, form, frame, { detail }) {
  const { x, deck, half } = frame
  for (const house of form.deckhouses ?? []) {
    const span = Array.from({ length: 15 }, (_, i) => i / 14).filter(t => t >= house.from && t <= house.to)
    const narrowest = Math.min(...[house.from, house.to, ...span].map(t => half(t) * 2))
    const width = Math.max(0.2, narrowest * house.widthShare)
    const base = Math.max(deck(house.from), deck(house.to))
    box(builder, [x(house.from), -width / 2, base], [x(house.to), width / 2, base + house.heightM], rgb(house.colour))
  }
  for (const funnel of form.funnels ?? []) {
    const base = deck(funnel.at)
    const radius = funnel.diameterM / 2
    const ring = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * radius, Math.sin(k * Math.PI / 4) * radius])
    const colour = rgb(funnel.colour)
    for (let k = 0; k < 8; k++) {
      const [p, q] = [ring[k], ring[(k + 1) % 8]]
      builder.face([[x(funnel.at) + p[0], p[1], base], [x(funnel.at) + q[0], q[1], base],
        [x(funnel.at) + q[0], q[1], base + funnel.heightM], [x(funnel.at) + p[0], p[1], base + funnel.heightM]], colour)
    }
    builder.face(ring.map(([u, v]) => [x(funnel.at) + u, v, base + funnel.heightM]), colour)
  }
}
