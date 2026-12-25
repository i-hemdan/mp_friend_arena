import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides } from './stage.ts'
import { steel } from './structure.ts'
import { bolts, wheel, shade } from './hardware.ts'
import { pipeLoad, tarp } from './loads.ts'

const soot = 0x272326,
  frame = 0x483b36,
  rust = 0x966849,
  rim = 0xb2967b

function chassis(s: Stage, w: number, d: number) {
  s.box(0, 0.372, 0, w - 0.351, 0.596, d - 0.593, 0x0d0c11)
  // Align wheel treads with the rail gauge even on unusually wide wagons.
  for (const a of sides)
    for (const t of sides) {
      const x = a * (w / 2 - 0.883) + t * 0.396
      s.rod([x, 0.398, -0.671], [x, 0.398, 0.671], 0.103, frame)
      for (const k of sides) {
        s.rod([x, 0.398, k * 0.589], [x, 0.398, k * 0.747], 0.339, 0x463833, 'paint', 16)
        s.rod([x, 0.398, k * 0.557], [x, 0.398, k * 0.601], 0.366, 0x514946, 'paint', 16)
      }
    }
  s.box(0, 0.745, 0, w, 0.209, d, frame)
  shade(s, 0, 0, w * 1.34, d * 1.64)
  for (const k of sides) {
    s.at([0, 0, k * (d / 2 - 0.123)], k < 0 ? Math.PI : 0, () => {
      for (const a of sides) {
        const u = a * (w / 2 - 0.883)
        for (const t of sides) {
          const x = u + t * 0.396
          s.rod([x, 0.397, 0.006], [x, 0.397, 0.136 - d / 2 + 0.671], 0.262, soot, 'paint', 10)
          s.rod([x, 0.388, -0.126], [x, 0.388, 0.071], 0.34, 0x272426, 'paint', 18)
          s.ring(x, 0.388, 0.069, 0.294, 0.033, 0x786455, false, 'paint', 18)
          s.rod([x, 0.388, 0.07], [x, 0.388, 0.101], 0.164, rust, 'paint', 10)
          s.rod([x, 0.388, 0.103], [x, 0.388, 0.151], 0.093, 0x483832, 'paint', 6)
          for (let j = 0; j < 3; j++)
            s.box(u + t * 0.076, 0.361 + j * 0.062, 0.143, 0.121, 0.039, 0.055, 0x776253)
        }
        s.box(u, 0.516, 0.141, 1.188, 0.09, 0.084, frame)
        shade(s, u, 0, 2.3, 0.884)
        s.box(u, 0.299, 0.128, 0.625, 0.056, 0.107, rust)
        for (const t of sides)
          s.beam([u + t * 0.284, 0.319, 0.144], [u + t * 0.467, 0.514, 0.144], 0.072, frame, 0.089)
        s.box(u, 0.732, 0.147, 0.454, 0.072, 0.021, 0xffdb81)
        s.box(a * (w / 2 - 0.096), 0.744, 0.126, 0.166, 0.219, 0.059, 0x745441)
      }
      const span = w - 3.358
      s.box(0, 0.483, 0.005, span, 0.153, 0.134, soot)
      s.box(0, 0.233, -0.085, span, 0.259, 0.094, 0x4b3e37, 'plate')
      s.rod([-span / 2, 0.247, 0.019], [span / 2, 0.247, 0.019], 0.032, 0x996445)
      s.rod([-span * 0.396, 0.49, 0.092], [span * 0.342, 0.49, 0.092], 0.13, 0x584844, 'paint', 10)
      for (const j of sides) s.box(j * 0.241 * span, 0.443, 0.096, 0.062, 0.38, 0.279, frame)
      s.rod([-(w / 2 - 0.52), 0.604, 0.022], [w / 2 - 0.52, 0.604, 0.022], 0.036, rust)
    })
    s.at([(k * w) / 2, 0, 0], k * half, () => {
      s.box(0, 0.646, 0.027, 0.572, 0.338, 0.086, soot)
      s.cut(0, 0.661, 0.141, 0.272, 0.19, 0.217, 0.061, 0x594337)
      s.pipe(
        [
          [-0.164, 0.615, 0.116],
          [-0.171, 0.29, 0.141],
          [0.007, 0.265, 0.165],
          [0.057, 0.485, 0.16],
        ],
        0.028,
        0x392d28,
        'paint',
        6,
      )
      for (const a of sides) {
        const x = a * (d / 2 - 0.236)
        s.rod([x, 0.736, 0.019], [x, 0.736, 0.185], 0.09, frame)
        s.rod([x, 0.736, 0.177], [x, 0.736, 0.219], 0.134, 0x66544a, 'paint', 10)
      }
    })
  }
}

function tank(s: Stage, w: number, d: number, h: number, tint: number) {
  const r = Math.min(d * 0.5, (h - 0.876) / 2),
    y = r + 0.879,
    u = w * 0.5 - 0.414
  s.rod([-u, y, 0], [u, y, 0], r, tint, 'paint', 24)
  // The ends taper under rings of fasteners. Short saddle supports and a
  // steel cage fill out the corners of the car.
  for (const a of sides) {
    s.rod([a * u, y, 0], [a * (w / 2 - 0.119), y, 0], r, tint, 'paint', 24, r * 0.802)
    s.rod([a * (w / 2 - 0.119), y, 0], [a * (w / 2 - 0.02), y, 0], r * 0.802, tint, 'paint', 24, r * 0.568)
    s.rod([a * (u - 0.047), y, 0], [a * (u + 0.073), y, 0], r + 0.032, steel, 'paint', 24)
    s.rod([a * w * 0.243, y, 0], [a * w * 0.292, y, 0], r + 0.012, 0xb0411f, 'paint', 24)
    s.rod([a * w * 0.32, y, 0], [a * w * 0.34, y, 0], r + 0.039, frame, 'paint', 24)
    s.box(a * w * 0.303, 1.068, 0, 0.704, 0.448, d - 0.068, 0x483c35)
    s.at([a * (w / 2 - 0.012), y, 0], a * half, () => {
      s.rod([0, 0, -0.039], [0, 0, 0.031], r * 0.456, steel, 'paint', 16)
      s.rod([0, 0, 0.027], [0, 0, 0.064], r * 0.354, frame, 'paint', 16)
      bolts(s, 0, 0, 0.036, r * 0.409, 10, 0.043, rim)
      wheel(s, 0, 0, 0.154, 0.263, 0xe45420, 5)
      for (const t of sides) s.box(t * (d / 2 - 0.08), 0, 0.007, 0.101, r * 2, 0.115, frame)
      s.box(0, r - 0.077, 0, d, 0.139, 0.125, frame)
      s.box(0, -r + 0.289, 0.044, d - 0.07, 0.086, 0.085, rust)
    })
    s.at([0, 0, a * (d / 2 + 0.042)], a === 1 ? 0 : Math.PI, () => {
      for (const t of sides) s.rod([t * 0.287, 0.79, 0.032], [t * 0.287, h + 0.111, 0.032], 0.043, frame)
      for (let i = 0; 1.051 + i * 0.262 < h + 0.08; i++)
        s.rod([-0.294, 1.051 + i * 0.262, 0.035], [0.294, 1.051 + i * 0.262, 0.035], 0.024, rim)
      s.rod([-w / 2, 0.981, -0.014], [w / 2, 0.981, -0.014], 0.045, steel)
      // The wider flatbed leaves an inspection walk outside the cylindrical tank.
      if (d / 2 - r > 0.28) {
        for (const t of sides) {
          const length = w / 2 - 0.5
          const mid = t * (length / 2 + 0.36)
          s.box(mid, 0.878, -0.24, length, 0.05, 0.427, 0xb6a789, 'grate')
          for (const y of [1.384, 1.849])
            s.rod([t * 0.36, y, -0.11], [t * (w / 2 - 0.14), y, -0.11], 0.032, rim)
          for (let i = 0; i <= 4; i++) {
            const x = t * (0.36 + (i * length) / 4)
            s.rod([x, 0.856, -0.11], [x, 1.854, -0.11], 0.037, frame)
          }
        }
      }
      s.box(w * 0.121, y, -0.078, 0.064, 0.248, 0.171, frame)
      s.at(
        [w * 0.121, y, 0],
        0,
        () => {
          s.box(0, 0, 0, 0.424, 0.424, 0.019, 0xebd092)
          s.box(0, 0, 0.018, 0.331, 0.331, 0.019, 0xab3f25)
        },
        Math.PI / 4,
      )
    })
  }
  s.rod([0, y + r - 0.023, 0], [0, h + 0.063, 0], 0.478, frame, 'paint', 18)
  s.rod([0, h + 0.061, 0], [0, h + 0.128, 0], 0.551, 0xb0673d, 'paint', 18)
  for (const a of sides) s.box(0, y + r + 0.012, a * r * 0.739, 1.94, 0.082, 0.428, 0xe2c694, 'grate')
}

function boxcar(s: Stage, w: number, d: number, h: number, color: number, code: string) {
  const y = (h + 0.817) / 2
  s.box(0, y, 0, w - 0.059, h - 0.883, d - 0.052, color, 'siding')
  s.cut(0, h - 0.083, 0, w + 0.064, 0.167, d + 0.042, 0.072, 0x584030, 'paint', 0.052)
  const g = new T.BoxGeometry(w, 0.075, d + 0.066, 1, 1, 6)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.156 * (1 - ((p.getZ(i) * 2) / d) ** 2))
  g.computeVertexNormals()
  s.mesh(g.translate(0, h - 0.065, 0), 0x926846, 'zinc')
  for (const k of sides) {
    s.at([0, 0, (k * d) / 2], k > 0 ? 0 : Math.PI, () => {
      const width = w > 5 ? 2.721 : w * 0.49
      const panels = Math.max(6, Math.round(w / 1.14))
      for (let i = 0; i <= panels; i++) {
        const x = (i / panels - 0.5) * w
        s.box(x, y, 0.009, 0.085, h - 0.831, 0.098, color)
        for (const v of [h - 0.274, 0.998]) s.rod([x, v, 0.053], [x, v, 0.079], 0.029, 0x927965, 'paint', 6)
      }
      // A separate horizontal sliding door sits on its two guide rails.
      s.box(0, y, 0.051, width + 0.2, h - 0.976, 0.047, frame)
      s.box(0, y, 0.085, width, h - 1.111, 0.062, color, 'siding')
      for (const a of sides) {
        s.box(a * (width / 2 - 0.043), y, 0.136, 0.086, h - 1.054, 0.061, frame)
        s.box(0, y + a * (h - 1.02) * 0.498, 0.111, w - 0.112, 0.08, 0.086, 0x6f5544)
        s.box(a * w * 0.36, 0.946, 0.073, 0.251, 0.055, 0.034, 0xffdb8a)
        for (const t of sides)
          s.box(t * width * 0.361, y + a * (h - 1.019) * 0.496, 0.164, 0.22, 0.139, 0.046, steel)
      }
      s.box(0, y, 0.117, width - 0.21, 0.133, 0.041, frame)
      for (const t of sides) {
        s.box(t * width * 0.314, y, 0.135, 0.048, h - 1.217, 0.061, 0x684334)
        for (const q of sides) s.box(t * width * 0.315, y + q * 0.658, 0.166, 0.14, 0.106, 0.074, rust)
      }
      s.box(width * 0.38, 1.504, 0.156, 0.099, 0.397, 0.076, 0x4d3931)
      s.rod([width * 0.38, 1.658, 0.16], [width * 0.38, 1.658, 0.232], 0.04, 0x9d8465)
      s.rod([width * 0.38, 1.351, 0.16], [width * 0.38, 1.351, 0.232], 0.04, 0x9d8465)
      s.rod([width * 0.38, 1.346, 0.223], [width * 0.38, 1.671, 0.223], 0.033, rim)
      s.box(-width * 0.334, 1.564, 0.159, 0.065, 0.409, 0.044, 0xc19262)
      s.box(-width * 0.273, 1.573, 0.164, 0.334, 0.067, 0.051, 0x503d32)
      s.box(-w * 0.363, 1.317, 0.072, 0.527, 0.364, 0.034, 0xc4b396)
      for (let j = 0; j < 3; j++)
        s.box(-w * 0.363, 1.236 + j * 0.085, 0.098, 0.391 - 0.071 * j, 0.042, 0.011, 0x483327)
      s.sign(code, w * 0.37, h - 0.493, 0.076, w > 5 ? 1.344 : 0.794, 0.213, 0xcdb795)
      s.panel(-w * 0.306, (h + 0.885) / 2, 0.073, 0.762, h - 1.254, 0x56261a, 'leak')
    })
    s.at([(k * w) / 2, 0, 0], k * half, () => {
      for (let j = 0; j < 7; j++) s.box(0, 1.05 + (j * (h - 1.457)) / 6, 0.019, d - 0.11, 0.087, 0.104, color)
      for (const a of sides) s.box(a * (d / 2 - 0.036), y, 0.03, 0.125, h - 0.858, 0.112, frame)
      if (k < 0) {
        for (const a of sides)
          s.rod([a * 0.228, 0.809, 0.106], [a * 0.228, h - 0.145, 0.106], 0.027, 0x735442)
        for (let j = 0; j < 8; j++)
          s.box(0, 0.905 + (j * (h - 1.14)) / 7, 0.123, 0.491, 0.037, 0.059, 0x8c7261)
      } else {
        s.box(0, 1.71, 0.111, 0.334, 0.376, 0.12, frame)
        s.rod([0, 0.776, 0.136], [0, 1.78, 0.136], 0.036, 0x996c3d)
        wheel(s, 0, 1.773, 0.203, 0.296, 0xd88d32)
      }
    })
  }
}

export function freight(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  s.at([x, 0, z], 0, () => {
    chassis(s, w, d)
    if (b.model === 'tank') tank(s, w, d, h, x > 0 ? 0xe4dac1 : 0x697372)
    else if (b.model === 'flatcar' || b.model === 'pipes') {
      s.at([0, 0.846, 0], 0, () => {
        if (b.model === 'pipes') pipeLoad(s, w - 0.062, d - 0.083, h - 0.845)
        else tarp(s, w - 0.108, d - 0.091, h - 0.874, 0xf5e6bb)
        for (const k of sides) {
          s.box(0, 0.261, (k * d) / 2, w, 0.517, 0.083, 0x796c4d, 'zinc')
          for (const u of [-0.49, -0.23, 0.23, 0.49])
            s.box(w * u, 0.548, (k * d) / 2, 0.113, 1.11, 0.129, frame)
        }
      })
    } else {
      const color = z === 0 ? (x < 0 ? 0xca4124 : 0x4a7693) : x < 0 ? 0x3e6562 : 0xe0912f
      const serial = Math.round(613 + 12 * x + z)
      boxcar(s, w, d, h, color, 'SBR ' + serial)
    }
  })
}
