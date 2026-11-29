import { BoxGeometry, Color, ExtrudeGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const tile = { x: 35014, y: 23461 }
const grid = (x, y) => /** @type {[number, number]} */ ([tile.x * 4096 + x, tile.y * 4096 + y])

export const calleOrbiFrontage = {
  edition: 'c1863',
  tileKey: `${tile.x}/${tile.y}`,
  campoEnd: grid(2856, 3916),
  corner: grid(2972, 4088),
  canalEnd: grid(3088, 3980),
  // The wall stands at the 15.5 m that the parcel pipeline estimates for 1808 parcel 8602 (bake-i4-corrections.json).
  proxyHeight: 15.5,
  // Cecchini depicts the upper pair sharing a rail and the lower balcony turning the corner.
  // Moro corroborates the form. His catalogue date does not establish an earlier edition.
  form: { grade: 'B', source: 'https://www.europeana.eu/item/447/GEO0002960',
    corroboration: 'https://www.europeana.eu/item/447/GEO0002889', review: 'a31c36f7' },
  placement: { parcel: '3587', lot: '497', bridge: 'Ponte de Ruga Giuffa',
    source: 'https://asve.arianna4.cloud/patrimonio/e4853284-b19a-453d-bae9-ca39c805a4bc' },
  // Metres above the foot of the wall. Along-wall distances start at the bridge corner.
  // The last generic bay falls within the schematic 6 m campo fragment.
  dimensions: { grade: 'C', historicalMeasurementGrade: 'D', campoSpan: 6,
    upper: { centres: [2.45, 4.25], radius: 0.60, sill: 2.75, height: 1.30,
      from: 1.65, to: 5.09, projection: 0.38, railHeight: 0.44 },
    lower: { campoRun: 2.40, canalRun: 2.20, level: 1.20, projection: 0.78, railHeight: 0.59 } },
  colour: { grade: 'D', value: 'undetermined' },
}

// These tones distinguish the opening, deck and railing in the model.
const aperture = new Color('#514d47')
const relief = new Color('#c4bdb0')
const rails = new Color('#645c55')

/** @param {number[]} a @param {number[]} b */
export function sameGridPoint(a, b) {
  return a[0] === b[0] && a[1] === b[1]
}

/** @param {[number, number][]} ring */
export function containsCalleOrbiCorner(ring) {
  const { campoEnd, corner, canalEnd } = calleOrbiFrontage
  const at = ring.findIndex(point => sameGridPoint(point, corner))
  if (at < 0) return false
  const prior = ring[at === 0 ? ring.length - 2 : at - 1]
  const next = ring[at + 1]
  return (sameGridPoint(prior, campoEnd) && sameGridPoint(next, canalEnd)) ||
    (sameGridPoint(prior, canalEnd) && sameGridPoint(next, campoEnd))
}

/** @param {number} originX @param {number} originY @param {number} metresPerUnit @param {number} fade */
export function calleOrbiMesh(originX, originY, metresPerUnit, fade) {
  const { campoEnd, corner, canalEnd, dimensions: { upper, lower } } = calleOrbiFrontage
  const campo = new Vector2(campoEnd[0] - corner[0], corner[1] - campoEnd[1]).normalize()
  const canal = new Vector2(canalEnd[0] - corner[0], corner[1] - canalEnd[1]).normalize()
  const campoOut = new Vector2(-campo.y, campo.x)
  const canalOut = new Vector2(canal.y, -canal.x)
  /** @type {import('three').BufferGeometry[]} */
  const parts = []

  /** @param {import('three').BufferGeometry} geometry @param {Color} colour */
  function add(geometry, colour) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry
    if (part !== geometry) geometry.dispose()
    const count = part.getAttribute('position').count
    const colours = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colour.toArray(colours, i * 3)
    part.setAttribute('color', new Float32BufferAttribute(colours, 3))
    parts.push(part)
  }

  for (const centre of upper.centres) {
    const spring = upper.sill + upper.height - upper.radius
    const position = campo.clone().multiplyScalar(centre)
    // The semicircle is a surface over the stock wall, as in the Paradiso frontage.
    const angle = Math.atan2(-campo.y, -campo.x)
    for (const [border, offset, colour] of /** @type {[number, number, Color][]} */ (
      [[0.075, 0.06, relief], [0, 0.08, aperture]]
    )) {
      const radius = upper.radius + border
      const outline = new Shape()
      outline.moveTo(-radius, upper.sill - border)
      outline.lineTo(radius, upper.sill - border)
      outline.absarc(0, spring, radius, 0, Math.PI)
      outline.closePath()
      add(new ShapeGeometry(outline, 6).rotateX(Math.PI / 2).rotateZ(angle)
        .translate(position.x + campoOut.x * offset, position.y + campoOut.y * offset, 0), colour)
    }
  }

  /** @param {Vector2[]} outline @param {Vector2[]} guard @param {number} level @param {number} height */
  function balcony(outline, guard, level, height) {
    const thickness = 0.14
    add(new ExtrudeGeometry(new Shape(outline), { depth: thickness, bevelEnabled: false })
      .translate(0, 0, level - thickness), relief)
    const posts = [guard[0]]
    for (let i = 1; i < guard.length; i++) {
      const a = guard[i - 1]
      const b = guard[i]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const length = Math.hypot(dx, dy)
      const middle = a.clone().lerp(b, 0.5)
      add(new BoxGeometry(length + 0.05, 0.05, 0.05).rotateZ(Math.atan2(dy, dx))
        .translate(middle.x, middle.y, level + height), rails)
      const spaces = Math.ceil(length / 0.25)
      for (let j = 1; j < spaces; j++) posts.push(a.clone().lerp(b, j / spaces))
      posts.push(b)
    }
    for (const p of posts) {
      add(new BoxGeometry(0.042, 0.042, height).translate(p.x, p.y, level + height / 2), rails)
    }
  }

  const upperBack = [upper.from, upper.to].map(distance => campo.clone().multiplyScalar(distance))
  const upperFront = upperBack.map(point => point.clone().addScaledVector(campoOut, upper.projection))
  balcony([...upperBack, ...upperFront.toReversed()],
    [upperBack[0], ...upperFront, upperBack[1]], upper.sill, upper.railHeight)

  const campoBack = campo.clone().multiplyScalar(lower.campoRun)
  const canalBack = canal.clone().multiplyScalar(lower.canalRun)
  const campoFront = campoBack.clone().addScaledVector(campoOut, lower.projection)
  const canalFront = canalBack.clone().addScaledVector(canalOut, lower.projection)
  // Intersect the equally offset front and return so the deck and rail each turn once.
  const mitre = campoOut.clone().add(canalOut).normalize()
  mitre.multiplyScalar(lower.projection / mitre.dot(campoOut))
  balcony([new Vector2(), campoBack, campoFront, mitre, canalFront, canalBack],
    [campoBack, campoFront, mitre, canalFront, canalBack], lower.level, lower.railHeight)

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: fade })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'calle-orbi-c1863-frontage'
  mesh.position.set((corner[0] - originX) * metresPerUnit, (originY - corner[1]) * metresPerUnit, 0)
  return mesh
}
