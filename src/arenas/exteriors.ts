import * as T from 'three'
import { tram } from './tram.ts'
import { Stage, sides, half, type XYZ } from './stage.ts'
import { dark, steel } from './structure.ts'
import { roads } from './highland.ts'

export function pines(s: Stage, axis: number, edge: number, extent: number) {
  const gaps = Math.round((extent * 2) / 2.32)
  for (let i = 0; i <= gaps; i++) {
    const x = (i / gaps - 0.5) * extent * 2
    const z = edge + Math.sign(edge) * (6 + Math.sin(i * 5) * 1.4)
    const y = 11 + Math.sin(i * 43 + axis * 12) * 3.3 + Math.cos(i * 12) * 2
    const a = axis ? z : x,
      b = axis ? x : z
    for (const angle of [0, half])
      s.panel(
        a,
        y / 2,
        b,
        y * (0.49 + 0.08 * Math.cos(i)),
        y,
        i % 3 ? 0xcee1ff : 0x91adcc,
        'pine',
        angle + Math.sin(i) * 0.64,
      )
  }
}

// A shaped reflector with an open rim, feed horn and triangulated cradle.
function dish(s: Stage, x: number, y: number, z: number, r: number, yaw: number) {
  s.at([x, y, z], yaw, () => {
    const profile = [
      new T.Vector2(0.001, 0),
      new T.Vector2(r * 0.36, r * 0.05),
      new T.Vector2(r * 0.68, r * 0.16),
      new T.Vector2(r, r * 0.37),
      new T.Vector2(r, r * 0.32),
      new T.Vector2(r * 0.68, r * 0.11),
      new T.Vector2(r * 0.36, 0),
      new T.Vector2(0.001, -r * 0.05),
    ]
    const g = new T.LatheGeometry(profile.reverse(), 32).rotateX(0.93)
    s.mesh(g, 0xffffff, 'paint')
    const edge = new T.TorusGeometry(r, 0.024 * r, 6, 32).translate(0, 0, 0.345 * r).rotateX(0.93 - half)
    s.mesh(edge, steel)
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3
      const p = new T.Vector3(Math.cos(a) * r * 0.96, r * 0.34, Math.sin(a) * r * 0.96).applyAxisAngle(
        new T.Vector3(1, 0, 0),
        0.93,
      )
      s.rod([p.x, p.y, p.z], [0, r * 0.54, r * 0.74], 0.018 * r, steel)
    }
    s.rod([0, r * 0.51, r * 0.69], [0, r * 0.61, r * 0.83], 0.087 * r, dark)
    // Radial ribs on the back of the reflector turn with the dish.
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const back = (width: number, depth: number): XYZ => {
        const u = width * Math.sin(a)
        return [
          r * width * Math.cos(a),
          r * (depth * Math.cos(0.93) - u * Math.sin(0.93)),
          r * (depth * Math.sin(0.93) + u * Math.cos(0.93)),
        ]
      }
      const knee = back(0.557, 0.026)
      s.rod(back(0.083, -0.086), knee, 0.018 * r, 0x797c74, 'paint', 5)
      s.rod(knee, back(0.992, 0.321), 0.017 * r, 0x858884, 'paint', 5)
    }
    for (const k of sides) {
      s.beam([k * 0.363 * r, -r * 0.91, -0.364 * r], [k * 0.16 * r, 0, -0.086 * r], 0.092 * r, steel)
      s.rod(
        [k * 0.348 * r, -r * 0.86, -0.328 * r],
        [k * 0.221 * r, -0.207 * r, 0.091 * r],
        0.052 * r,
        0xc07d39,
      )
      s.rod(
        [k * 0.251 * r, -0.385 * r, 0.047 * r],
        [k * 0.229 * r, -0.366 * r, 0.152 * r],
        0.028 * r,
        0xeee9ce,
      )
    }
    s.rod([-0.246 * r, 0, -0.116 * r], [0.246 * r, 0, -0.116 * r], 0.135 * r, steel, 'paint', 14)
    s.box(0, -r * 0.907, -0.375 * r, 0.91 * r, 0.116 * r, 0.46 * r, dark)
  })
}

function antenna(s: Stage, x: number, z: number, height: number) {
  const corners = (level: number): XYZ[] =>
    sides.flatMap(a =>
      sides.map(
        k => [x + a * (1.35 - 0.12 * level), (level * height) / 8, z + k * (1.35 - 0.12 * level)] as XYZ,
      ),
    )
  for (let i = 0; i < 8; i++) {
    const row = corners(i),
      next = corners(i + 1),
      color = i % 4 < 2 ? 0xe5562b : 0xf9f5dd
    for (let j = 0; j < 4; j++) {
      const k = [1, 3, 0, 2][j]
      s.rod(row[j], next[j], 0.105, color, 'paint', 6)
      s.rod(row[j], row[k], 0.073, color, 'paint', 6)
      s.rod(row[j], next[k], 0.058, color, 'paint', 6)
    }
  }
  s.rod([x, height - 0.3, z], [x, height + 1.76, z], 0.101, steel)
  s.rod([x, height + 1.76, z], [x, height + 2.09, z], 0.18, 0xff4c23, 'beacon')
  dish(s, x, height * 0.78, z - Math.sign(z) * 1.04, 1.22, z < 0 ? 0.59 : 3.79)
}

// All guy wires terminate beyond the retaining wall.
function guy(s: Stage, x: number, z: number, h: number, dx: number, dz: number) {
  const cable = (t: number): XYZ => [x + dx * t, h * (1 - t), z + dz * t]
  s.rod(cable(0), cable(1), 0.024, 0x343738, 'paint', 5)
  for (let j = 0; j < 4; j++) {
    const t = 0.145 + j * 0.009
    s.rod(cable(t), cable(t + 0.006), 0.074, 0xdfdcc8)
  }
}

function pivot(s: Stage) {
  const cream = 0xf8e2bd
  s.rod([0, 6.935, 0], [0, 7.059, 0], 1.33, steel, 'paint', 24)
  s.rod([0, 7.038, 0], [0, 7.447, 0], 1.184, dark, 'paint', 24)
  for (const y of [7.159, 7.288]) s.ring(0, y, 0, 1.167, 0.051, 0xa5ac9c, true)
  s.rod([0, 7.352, 0], [0, 7.519, 0], 1.261, 0xd7712e, 'paint', 24)
  for (let j = 0; j < 16; j++) {
    const x = 1.135 * Math.cos((j * Math.PI) / 8),
      z = 1.135 * Math.sin((j * Math.PI) / 8)
    s.rod([x, 7.501, z], [x, 7.566, z], 0.076, cream, 'paint', 6)
  }
  s.at([0, 7.456, 0], -1.11, () => {
    s.box(0.523, 0.246, -0.341, 0.824, 0.518, 0.719, 0x808187, 'plate')
    s.box(0.525, 0.49, -0.341, 0.887, 0.081, 0.756, 0xafaea3)
    s.pipe(
      [
        [0.722, 0.259, -0.337],
        [1.141, 0.466, -0.534],
        [0.681, 0.821, -0.998],
        [0.358, 1.668, -0.475],
      ],
      0.06,
      dark,
    )
    for (const k of sides) s.beam([k * 0.794, 0.049, 0.528], [k * 0.324, 1.833, -0.29], 0.131, steel)
  })
  dish(s, 0, 9.349, 0, 2.134, -1.11)
}

function windsock(s: Stage, x: number, z: number) {
  const y = 7.875
  s.rod([x, 0, z], [x, y, z], 0.078, steel, 'paint', 10, 0.049)
  s.box(x, y, z, 0.126, 0.185, 0.166, dark)
  s.rod([x, y, z], [x + 0.46, y, z], 0.039, steel)
  s.at([x + 0.466, y - 0.298, z], half, () => s.ring(0, 0, 0, 0.31, 0.036, 0x84745b))
  for (let j = 0; j < 5; j++) {
    const g = new T.CylinderGeometry(1, 1, 1, 12, 2, true)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const t = (j + p.getY(i) + 0.5) / 5,
        r = 0.315 - 0.174 * t
      p.setXYZ(i, x + 0.465 + 2.723 * t, y - 0.298 - 0.612 * t * t + p.getX(i) * r, z + p.getZ(i) * r)
      uv.setX(i, t)
    }
    g.computeVertexNormals()
    s.mesh(g, j % 2 ? 0xffefd9 : 0xff5925, 'sock', false, undefined, true)
  }
}

export function relay(s: Stage) {
  const { halfZ: Z } = s.plan
  for (const k of sides) {
    const x = k * 34.5,
      z = -k * (Z + 4),
      h = k < 0 ? 17 : 21
    antenna(s, x, z, h)
    for (const a of sides) {
      guy(s, x, z, h * 0.836, a * 13.711, -k * 3.364)
      s.box(x + a * 0.492, h * 0.633, z, 0.343, 2.412, 0.415, 0xc5c7c7)
      s.rod([x + a * 0.407, h * 0.698, z], [x + a * 0.411, h + 0.619, z], 0.048, 0x44494b)
    }
    // An elevated feed carries power out to the field beyond the logging road.
    const x1 = 6 * k,
      end = -36.72 * k,
      z1 = -k * (Z + 2.64)
    s.rod([x1, 0, z1], [x1, 9.612, z1], 0.165, 0x967657, 'wood', 9, 0.119)
    s.box(x1, 8.904, z1, 0.193, 0.151, 2.339, 0x774b37)
    s.rod([end, 0, z1 - 4.715 * k], [end, 10.87, z1 - 4.715 * k], 0.18, 0x84654b, 'wood', 9, 0.137)
    s.box(end, 10.565, z1 - 4.715 * k, 0.234, 0.161, 2.254, 0x644532)
    s.box(x, 9.13, z, 0.217, 0.188, 1.918, steel)
    for (const a of sides) {
      const zz = z1 + a * 0.869
      s.rod([x1, 8.933, zz], [x1, 9.25, zz], 0.116, 0x878276)
      s.pipe(
        [
          [x, 9.23, z + a * 0.779],
          [(x + x1) / 2, 7.478, zz - k * 0.681],
          [x1, 9.229, zz],
          [-9.647 * k, 6.884, zz - 0.919 * k],
          [end, 10.591, zz - 4.715 * k],
        ],
        0.031,
        dark,
        'paint',
        5,
        20,
      )
    }
  }
  windsock(s, -12.174, -Z - 1.67)
  tram(s)
  roads(s)
  pivot(s)
}
