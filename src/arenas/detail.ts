import * as T from 'three'
import { Stage, half, sides, type XYZ } from './stage.ts'
import type { Finish } from './materials.ts'
import { sequence } from './weathering.ts'

// A level floor tiled at the same world scale as the matching walls. Split
// large spans for baked light and occlusion without layering several floors.
export function paving(
  s: Stage,
  x: number,
  z: number,
  w: number,
  d: number,
  key: Finish,
  tint = 0xffffff,
  y = 0,
) {
  const g = new T.PlaneGeometry(w, d, Math.ceil(w * 2.25), Math.ceil(d * 2.25))
  s.mesh(g.rotateX(-half).translate(x, y, z), tint, key, true)
}
export function band(s: Stage, x: number, z: number, w: number, d: number, tint: number, y = 0.008) {
  s.box(x, y - 0.008, z, w, 0.016, d, tint)
}

// Sample a curved cloth, roof or leaf on a UV grid. Both sides of thin
// cloth are lit by their own normals. No scene-wide double-sided material.
export function sheet(
  s: Stage,
  columns: number,
  rows: number,
  sample: (u: number, v: number) => XYZ,
  tint: number,
  key: Finish,
  both = false,
  repeat = 1,
) {
  for (let side = 0; side <= (both ? 1 : 0); side++) {
    const g = new T.PlaneGeometry(1, 1, columns, rows)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const u = side ? 1 - uv.getX(i) : uv.getX(i),
        v = uv.getY(i)
      position.setXYZ(i, ...sample(u, v))
      uv.setXY(i, u * repeat, v)
    }
    g.computeVertexNormals()
    s.mesh(g, tint, key, false, undefined, true)
  }
}

// Individual arch stones share radial cuts. Separating them by a shallow
// mortar joint keeps the outline legible even from across a large room.
export function arch(
  s: Stage,
  spring: number,
  span: number,
  rise: number,
  width: number,
  depth: number,
  tint: number,
  finish: Finish,
  count = 19,
) {
  const step = Math.PI / count
  for (let i = 0; i < count; i++) {
    const shape = new T.Shape()
    const keystone = i === (count - 1) / 2
    const r = span / 2,
      h = keystone ? width * 1.28 : width
    for (const [a, b] of [
      [i * step + 0.002, 0],
      [(i + 1) * step - 0.002, 0],
      [(i + 1) * step - 0.002, h],
      [i * step + 0.002, h],
    ].entries()) {
      const [angle, d] = b
      const x = Math.cos(angle) * (r + d),
        y = spring + Math.sin(angle) * (rise + d)
      if (a === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    shape.closePath()
    const thick = depth + (keystone ? 0.1 : 0) + (i % 3) * 0.006
    const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2)
    const c = new T.Color(tint).multiplyScalar(1 - ((i * 11) % 7) * 0.019)
    s.mesh(g, c.getHex(), finish)
  }
}

// Curled date palm leaves. Individual leaflets fan out, droop more towards
// the tip and are staggered to avoid a solid flat canopy.
export function palm(s: Stage, x: number, z: number, h: number, seed: number, scale = 1, base = 0) {
  const rand = sequence(seed)
  const dx = (rand() - 0.5) * h * 0.28,
    dz = (rand() - 0.5) * h * 0.34
  const court = s.plan.id === 'court'
  // Beyond the canyon only the crown breaks the skyline. Keep its curved
  // outline without drawing hundreds of individual leaflets at that range.
  const distant = court && base < 0
  const n = distant ? 4 : Math.max(5, Math.ceil(h / 0.37))
  const trunk = (i: number): XYZ => [x + dx * (i / n) ** 1.5, base + (i / n) * h, z + (dz * i) / n]
  for (let i = 0; i < n; i++)
    s.rod(
      trunk(i),
      trunk(i + 1),
      (0.31 - (0.12 * i) / n) * scale,
      i % 3 ? 0x886346 : 0x765136,
      'wood',
      8,
      (0.35 - (0.11 * i) / n) * scale,
    )
  const center = trunk(n)
  for (let i = 0; i < 12; i++) {
    const len = (2.4 + rand() * 1.95) * scale
    const rise = scale * (0.2 + rand() * 1.3),
      fall = scale * (0.8 + rand() * 2.55)
    const palette =
      base > 0
        ? [0x2e6033, 0x22644c, 0x345b2d, 0x274f43, 0x495326]
        : [0x729636, 0x568547, 0x98a939, 0x406839, 0x697e24]
    const green = palette[Math.floor(rand() * 5)]
    s.at(center, 2.4 * i + seed, () => {
      const mid = (u: number) => rise * 4 * u * (1 - u) - fall * u * u + (i < 3 ? u * 2.5 * scale : 0)
      const p = (u: number): XYZ => [0, mid(u), len * u]
      if (distant) {
        sheet(
          s,
          1,
          5,
          (u, v) => {
            const span = Math.sin(v * Math.PI) * 0.61 * scale
            return [(2 * u - 1) * span, mid(v) - span * 0.17, v * len]
          },
          green,
          'paint',
          true,
        )
        return
      }
      s.pipe([p(0), p(0.25), p(0.5), p(0.8), p(1)], 0.036 * scale, 0x90923e, 'paint', 4, 8)
      const verts: number[] = [],
        indices: number[] = []
      for (const side of sides)
        for (let j = 0; j < 16; j++) {
          const t = (j + rand() * 0.35) / 17,
            ew = (0.29 + 0.39 * Math.sin(Math.PI * t) + rand() * 0.14) * scale
          const i = verts.length / 3,
            off = (rand() - 0.5) * scale * 0.23,
            tip = mid(t) - ew * 0.61 + off
          verts.push(
            ...p(t),
            side * ew * 0.58,
            mid(t) - 0.06 * scale,
            len * t + 0.33 * scale,
            side * ew,
            tip,
            len * t + 0.75 * scale,
            ...p(t + 0.106),
          )
          for (const k of [0, 1, 3, 1, 2, 3, 0, 3, 1, 1, 3, 2]) indices.push(i + k)
        }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((verts.length / 3) * 2), 2))
      g.setIndex(indices)
      // Give the thin overlapping leaves a shared upward bias.
      const normals = new T.BufferAttribute(new Float32Array(verts.length), 3)
      for (let v = 0; v < normals.count; v++) normals.setXYZ(v, v % 2 ? 0.38 : -0.38, 0.91, 0)
      g.setAttribute('normal', normals)
      if (court) {
        // The two roots of each leaflet stay pinned to the stem.
        const uv = g.attributes.uv
        for (let v = 0; v < uv.count; v++) uv.setX(v, v % 4 === 2 ? 1 : v % 4 === 1 ? 0.36 : 0)
      }
      s.mesh(g, green, court ? 'frond' : 'paint')
    })
  }
}
