import maplibregl from 'maplibre-gl'
import { ExtrudeGeometry, Shape } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { giustinianRecanatiGate } from './giustinian-recanati-1913.js'

function buildGate() {
  const g = new LandmarkGeometry()
  // Positive Y points toward the canal. Set the opening just in front of
  // the proxy wall. The shadow panel sits behind the projecting jambs.
  const sill = 1.08
  const span = 1.86
  const radius = span / 2
  const spring = 3.55
  const trim = .19
  g.archedPanel(0, .15, sill, span, spring + radius - sill)
  g.arch(0, .30, spring, span, radius, trim, .22)
  for (const side of [-1, 1]) {
    g.box(side * (radius + trim / 2), .30, sill, trim, .22, spring - sill, 'trim')
  }

  // Fit the visible flight within the small projection in the mapped bank.
  // The plate supplies the stepped form. Run, rise and widths are schematic.
  const treads = 6
  const rise = sill / treads
  for (let i = 0; i < treads; i++) {
    const fraction = (treads - i) / treads
    const front = .04 + 2.12 * fraction
    const halfWidth = 1.05 + 1.25 * fraction
    const tread = new Shape()
    tread.moveTo(-1.05, .04)
    tread.lineTo(1.05, .04)
    tread.lineTo(halfWidth, front)
    tread.lineTo(-halfWidth, front)
    tread.closePath()
    g.add(new ExtrudeGeometry(tread, { depth: rise, bevelEnabled: false }).translate(0, 0, i * rise), 'stone')
  }
  return g.finish('Palazzo Giustinian Recanati water gate and steps')
}

export function giustinianGateFor(eraId, grade) {
  const { id, edition, face, alongFace } = giustinianRecanatiGate
  if (eraId !== edition || (grade && grade !== 'appearance')) return
  const [a, b] = face.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const dx = b.x - a.x
  const dy = b.y - a.y
  const { lng, lat } = new maplibregl.MercatorCoordinate(a.x + dx * alongFace, a.y + dy * alongFace).toLngLat()
  return {
    id, coordinate: /** @type {[number, number]} */ ([lng, lat]), bearing: Math.atan2(dy, dx) * 180 / Math.PI,
    pickable: true, checkExtrusions: true, build: buildGate,
  }
}
