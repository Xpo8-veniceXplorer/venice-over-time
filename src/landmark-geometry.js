import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, Quaternion, Shape, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const palette = {
  stone: 0xddd0b7,
  wall: 0xa99e90,
  foundation: 0x645f59,
  facade: 0xa99e90,
  undetermined: 0x9a8b7c,
  trim: 0xeee0c5,
  tread: 0x535658,
  brick: 0x9d846b,
  roof: 0x988572,
  lead: 0x81786c,
  glass: 0xa3afb0,
  wood: 0xad9274,
  iron: 0x655a4a,
  bronze: 0x575c4f,
  gilt: 0xb49a58,
  'dial-blue': 0x315473,
  ink: 0x40372d,
}

const up = new Vector3(0, 0, 1)

export class LandmarkGeometry {
  /** @type {Map<string, import('three').BufferGeometry[]>} */
  parts = new Map()

  constructor(overview = false) {
    this.overview = overview
  }

  add(geometry, tone, upperTone = tone) {
    if (this.overview) {
      geometry.computeBoundingBox()
      const lengths = geometry.boundingBox.getSize(new Vector3()).toArray().sort((a,b) => b-a)
      if (lengths[0] < 3 || (lengths[0] < 14 && lengths[1] < 0.65)) {
        geometry.dispose()
        return
      }
    }
    if (geometry.index) {
      const indexed = geometry
      geometry = geometry.toNonIndexed()
      indexed.dispose()
    }
    if (upperTone === tone) {
      if (!this.parts.has(tone)) this.parts.set(tone, [])
      this.parts.get(tone).push(geometry)
      return
    }

    // Preserve the authored triangles. Only upward-facing surfaces take the covering.
    const normal = geometry.getAttribute('normal')
    for (const finish of [tone, upperTone]) {
      const surface = new BufferGeometry()
      for (const name of ['position', 'normal', 'uv']) {
        const { array, itemSize, count } = geometry.getAttribute(name)
        const values = []
        for (let vertex = 0; vertex < count; vertex += 3) {
          const material = normal.getZ(vertex) > 1e-6 ? upperTone : tone
          if (material === finish) values.push(...array.slice(vertex * itemSize, (vertex + 3) * itemSize))
        }
        surface.setAttribute(name, new Float32BufferAttribute(values, itemSize))
      }
      if (!this.parts.has(finish)) this.parts.set(finish, [])
      this.parts.get(finish).push(surface)
    }
    geometry.dispose()
  }

  box(x, y, z, width, depth, height, tone = 'stone', upperTone = tone) {
    this.add(new BoxGeometry(width, depth, height).translate(x, y, z + height / 2), tone, upperTone)
  }

  /** Small boxes such as merlons as one part, so the overview keeps them while together they are large. */
  boxes(list, tone = 'stone') {
    const parts = list.map(([x, y, z, width, depth, height]) => new BoxGeometry(width, depth, height).translate(x, y, z + height / 2))
    this.add(mergeGeometries(parts), tone)
    for (const part of parts) part.dispose()
  }

  round(x, y, z, bottom, top, height, tone = 'trim', sides = 16, angle = 0) {
    const shape = new CylinderGeometry(top, bottom, height, this.overview ? Math.min(12, sides) : sides)
    shape.rotateX(Math.PI / 2).rotateZ(angle).translate(x, y, z + height / 2)
    this.add(shape, tone)
  }

  profile(points, y, depth, tone = 'stone', upperTone = tone, rotation = 0) {
    const shape = new Shape(points.map(([x, z]) => new Vector2(x, z)))
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
    geometry.rotateX(Math.PI / 2).translate(0, y + depth / 2, 0)
    if (rotation) geometry.rotateZ(rotation)
    this.add(geometry, tone, upperTone)
  }

  beam(a, b, width, thickness, tone = 'wood') {
    const start = new Vector3(...a)
    const end = new Vector3(...b)
    const axis = end.clone().sub(start)
    const turn = new Quaternion().setFromUnitVectors(up, axis.clone().normalize())
    const middle = start.lerp(end, 0.5)
    const geometry = new BoxGeometry(width, thickness, axis.length())
    geometry.applyQuaternion(turn).translate(middle.x, middle.y, middle.z)
    this.add(geometry, tone)
  }

  gable(x, y, z, width, depth, rise, tone = 'roof', upperTone = tone) {
    this.profile([[x - width / 2, z], [x + width / 2, z], [x, z + rise]], y, depth, tone, upperTone)
  }

  arch(x, y, base, span, rise, thickness, depth, tone = 'trim', steps = 16) {
    const points = []
    for (let i = 0; i <= steps; i++) {
      const angle = Math.PI * i / steps
      points.push([x + Math.cos(angle) * (span / 2 + thickness), base + Math.sin(angle) * (rise + thickness)])
    }
    for (let i = steps; i >= 0; i--) {
      const angle = Math.PI * i / steps
      points.push([x + Math.cos(angle) * span / 2, base + Math.sin(angle) * rise])
    }
    this.profile(points, y, depth, tone)
  }

  archedPanel(x, y, base, width, height, tone = 'ink') {
    const r = width / 2
    const spring = base + height - r
    const points = [[x - r, base], [x + r, base]]
    for (let i = 0; i <= 10; i++) {
      const angle = Math.PI * i / 10
      points.push([x + r * Math.cos(angle), spring + r * Math.sin(angle)])
    }
    this.profile(points, y, 0.24, tone)
  }

  dome(x, y, z, radius, height, tone = 'lead') {
    const points = Array.from({ length: 13 }, (_, step) => {
      const angle = Math.PI * step / 24
      return new Vector2(radius * Math.cos(angle), height * Math.sin(angle))
    })
    const geometry = new LatheGeometry(points, this.overview ? 12 : 32)
    // The lathe's top and wall use a vertical Y axis.
    this.add(geometry.rotateX(Math.PI / 2).translate(x, y, z), tone)
  }

  /** @param {string} name @param {Record<string, import('three').ColorRepresentation>} [colors] */
  finish(name, colors = palette) {
    const group = new Group()
    group.name = name
    const batches = new Map()
    for (const [key, parts] of this.parts) {
      const [tone, surface] = key.split(':')
      if (!batches.has(tone)) batches.set(tone, [])
      batches.get(tone).push({ surface, parts })
    }
    for (const [tone, entries] of batches) {
      const parts = entries.flatMap(entry => entry.parts)
      const merged = mergeGeometries(parts)
      if (entries.some(entry => entry.surface)) {
        let start = 0
        merged.userData.surfaceRanges = entries.map(({ surface, parts }) => {
          const count = parts.reduce((sum, part) => sum + part.getAttribute('position').count, 0)
          const range = { surface, start, count }
          start += count
          return range
        })
        const colour = new Color(colors[tone])
        const colours = new Float32Array(start * 3)
        for (let i = 0; i < start; i++) colour.toArray(colours, i * 3)
        merged.setAttribute('color', new Float32BufferAttribute(colours, 3))
      }
      for (const part of parts) part.dispose()
      const material = new MeshStandardMaterial({ color: colors[tone], roughness: 1 })
      material.name = 'landmark-' + tone
      group.add(new Mesh(merged, material))
    }
    return group
  }
}
