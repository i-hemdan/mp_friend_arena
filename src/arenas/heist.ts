import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides } from './stage.ts'
import { dark, steel, shell, fixture } from './structure.ts'
import { bolts, shade } from './hardware.ts'
import { sequence } from './weathering.ts'

const gilt = 0xffce75,
  bronze = 0x917046,
  iron = 0x424750,
  scar = 0x211917

// A walk-through sill. The straight jambs meet a segmented crown above
// head height. The circular locking tracks disappear under the sill.
function breach(s: Stage) {
  s.at([0, 1.64, -16.695], 0, () => {
    for (const [r, width, depth, tint] of [
      [2.12, 0.12, 0.09, iron],
      [2.03, 0.064, 0.14, gilt],
      [1.95, 0.046, 0.15, scar],
      [1.85, 0.077, 0.17, 0x9d9c8f],
    ]) {
      const arc = Math.asin(1.63 / r)
      const g = new T.TorusGeometry(r, width, 8, 60, Math.PI + 2 * arc)
      s.mesh(g.rotateZ(-arc).translate(0, 0, depth), tint, 'paint')
    }
    // Fill the upper corners around the circular throat. The lower
    // track is recessed into the floor like a modern walk-in safe.
    for (const sign of sides) {
      const wedge = new T.Shape()
      wedge.moveTo(0, 1.74)
      wedge.lineTo(sign * 1.61, 1.74)
      for (let i = 0; i <= 12; i++) {
        const x = 1.61 * (1 - i / 12)
        wedge.lineTo(sign * x, Math.sqrt(1.74 ** 2 - x * x))
      }
      const bevel = new T.ExtrudeGeometry(wedge, { depth: 0.609, bevelEnabled: false })
      s.mesh(bevel.translate(0, 0, -0.604), 0x565550, 'blued')
    }
    // Socket recesses on the collar. Omit the ones torn out on the left.
    for (let i = -4; i <= 20; i++) {
      if (i === 16 || i === 17) continue
      s.at(
        [0, 0, 0],
        0,
        () => {
          s.box(1.88, 0, 0.235, 0.254, 0.265, 0.116, steel)
          s.rod([1.88, 0, 0.287], [1.88, 0, 0.305], 0.094, 0x121415, 'paint', 10)
          s.rod([2.106, 0, 0.196], [2.106, 0, 0.235], 0.049, gilt, 'paint', 6)
        },
        (i * Math.PI) / 16,
      )
    }
  })
  for (const k of sides) {
    s.box(1.606 * k, 1.688, -16.999, 0.077, 3.372, 0.644, 0xb5a77b, 'brass')
    s.box(1.573 * k, 1.67, -17.27, 0.046, 3.34, 0.045, iron)
    for (let i = 0; i < 9; i++)
      s.rod(
        [k * 1.575, 0.204 + i * 0.371, -17],
        [k * 1.553, 0.204 + i * 0.371, -17],
        0.094,
        dark,
        'paint',
        12,
      )
    s.box(2.23 * k, 3.97, -16.641, 0.83, 0.115, 0.152, bronze)
    // Lamps behind the door throw warm light back into the approach.
    fixture(s, k * 2.36, 3.652, -20.823, 1.91, 0xffd07e)
    s.pool(k * 1.25, 2.23, -19.329, 0xffad53, 3.19, 1.21)
    s.box(k * 1.526, 0.014, -17.03, 0.107, 0.023, 1.06, gilt, 'brass')
    s.box(k * 1.52, 3.53, -17.336, 0.12, 0.263, 0.127, bronze)
  }
  s.box(0, 0.011, -16.992, 3.08, 0.022, 0.86, 0xb4a48a, 'metal')
  for (const k of sides) s.box(0, 0.014, -17 + k * 0.473, 3.21, 0.026, 0.082, gilt, 'brass')
  s.box(0, 3.385, -16.993, 3.2, 0.05, 0.678, steel)
  s.box(0, 4.042, -16.61, 2.78, 0.34, 0.195, scar)
  s.sign('DUAL CUSTODY', 0, 4.046, -16.5, 1.98, 0.187, 0xffdda0)
  s.box(0, 3.631, -20.813, 1.373, 0.406, 0.164, scar)
  for (const k of sides) {
    const x = k * 0.398
    s.rod([x, 3.63, -20.738], [x, 3.63, -20.556], 0.16, 0xff2e13, 'beacon', 16)
    s.panel(x, 3.63, -20.497, 3.3, 2.73, 0xff3416, 'glow')
  }
  // Blowout at the lock, with exposed copper, a hanging escutcheon
  // and a scorched fan on the stone beside the opening.
  s.panel(-2.126, 1.518, -16.293, 2.53, 2.23, 0x150f0d, 'dirt')
  s.panel(-2.05, 1.025, -16.311, 1.78, 1.77, 0x2c150a, 'leak')
  s.at(
    [-2.143, 1.46, -16.417],
    -0.12,
    () => {
      s.cut(0, 0, 0, 0.595, 0.836, 0.242, 0.057, iron, 'blued')
      s.box(0, 0, 0.119, 0.512, 0.741, 0.034, 0x141415)
      s.rod([0, 0.149, 0.148], [0, 0.149, 0.214], 0.151, 0x9b8171, 'paint', 12)
      s.rod([0, 0.149, 0.212], [0, 0.149, 0.22], 0.104, 0x100d0c)
      bolts(s, 0, 0.149, 0.215, 0.131, 8, 0.014, gilt)
      for (const a of sides)
        s.pipe(
          [
            [0, -0.1, 0.137],
            [0.19 * a, -0.225, 0.23],
            [0.036 * a, -0.63, 0.29],
            [-0.12 * a, -0.86 + 0.122 * a, 0.12],
          ],
          0.014,
          a < 0 ? 0xbc3a13 : 0x191516,
        )
      s.box(-0.13, -0.646, 0.241, 0.532, 0.507, 0.032, 0x6b5b51, 'blued')
    },
    -0.28,
  )
  s.pool(-2.467, 2.26, -15.97, 0xff411a, 3.97, 6)
  s.pool(0.15, 2.09, -17.354, 0xff4923, 3.86, 4.2)
}

export function strongroomFace(s: Stage, b: Block) {
  if (b.top < s.plan.height) {
    // Recessed mounting plate behind the displaced circular door.
    s.box(b.x, 1.912, b.z - 0.29, b.w, b.top, 0.116, 0x302c2e, 'blued')
    for (const k of sides) s.box(b.x, 1.91 + k * 1.786, b.z - 0.156, b.w, 0.212, 0.313, iron)
    return
  }
  shell(s, b, 0x918b83, 'blued')
  if (b.bottom) return breach(s)
  if (b.d > b.w) return
  for (const k of sides) {
    s.box(b.x + k * 1.866, 2.259, -16.654, 0.156, 4.521, 0.143, bronze, 'brass')
    s.box(b.x, 2.171 + k * 2.063, -16.681, b.w, 0.118, 0.1, bronze, 'brass')
  }
  s.box(b.x, 2.24, -17.306, 3.78, 3.74, 0.017, steel, 'blued')
  for (let i = 0; i < 6; i++) s.box(b.x - 1.62 + i * 0.648, 2.307, -17.338, 0.06, 4.52, 0.046, bronze)
}

function notes(s: Stage, x: number, y: number, z: number, yaw: number, bundle = true) {
  s.at([x, y, z], yaw, () => {
    const h = bundle ? 0.059 : 0.002
    s.box(0, h / 2, 0, 0.198, h, 0.094, 0xebe5c0)
    s.box(0, h + 0.001, 0, 0.183, 0.002, 0.081, 0x677d57)
    s.box(0, h + 0.002, 0, 0.159, 0.002, 0.066, 0x9caf77)
    s.rod([0, h + 0.003, 0], [0, h + 0.004, 0], 0.031, 0x46543e, 'paint', 10)
    if (bundle) s.box(0.024, h / 2 + 0.003, 0, 0.039, h + 0.007, 0.098, 0xefb450)
  })
}

function drill(s: Stage) {
  s.at([-1.766, 0.079, -15.703], 0.31, () => {
    shade(s, 0, 0, 1.15, 0.41, -0.075)
    s.cut(0, 0.032, 0, 0.379, 0.206, 0.158, 0.041, 0xff8d14)
    for (let i = 0; i < 5; i++) s.box(-0.126 + i * 0.037, 0.053, 0.078, 0.012, 0.081, 0.011, dark)
    s.box(-0.093, 0.025, 0.163, 0.114, 0.124, 0.277, dark)
    s.box(-0.093, 0.026, 0.307, 0.174, 0.146, 0.062, 0xf49017)
    s.rod([0.162, 0.028, 0], [0.331, 0.028, 0], 0.088, steel, 'paint', 12, 0.054)
    s.rod([0.331, 0.028, 0], [0.638, 0.028, 0], 0.022, 0xb7b3a6)
  })
  s.cut(-2.944, 0.217, -16.09, 0.229, 0.416, 0.197, 0.031, 0xb53b25)
  for (const [x, h, tint] of [
    [-2.812, 0.91, 0x286c6f],
    [-2.553, 0.72, 0xa5391c],
  ]) {
    s.rod([x, 0.014, -16.174], [x, h, -16.174], 0.115, tint, 'paint', 12)
    s.rod([x, h, -16.174], [x, h + 0.113, -16.174], 0.115, tint, 'paint', 12, 0.05)
    s.box(x, h + 0.142, -16.174, 0.081, 0.095, 0.092, gilt)
    s.rod([x, h + 0.152, -16.17], [x, h + 0.152, -16.041], 0.048, steel)
    s.rod([x, h + 0.152, -16.04], [x, h + 0.152, -16.023], 0.038, 0xfbeac1)
    s.pipe(
      [
        [x, h + 0.156, -16.2],
        [x - 0.18, h * 0.49, -15.85],
        [x - 0.072, 0.05, -15.541],
        [-2.316, 0.038, -15.216],
        [-2.491, 0.027, -14.76],
        [-3.17, 0.024, -15.106],
      ],
      0.017,
      tint,
    )
  }
  s.rod([-3.335, 0.041, -15.039], [-2.873, 0.041, -15.191], 0.031, bronze)
  s.rod([-2.873, 0.041, -15.191], [-2.78, 0.056, -15.285], 0.022, steel)
}

export function heist(
  s: Stage,
  b: Block,
  bullion: (s: Stage, x: number, y: number, z: number, w: number, d: number) => void,
) {
  if (b.model === 'bullion') {
    s.cut(0, 0.394, b.z, b.w, 0.787, b.d, 0.093, 0x333e37, 'blued')
    for (const y of [0.103, 0.717]) s.box(0, y, b.z, 3.63, 0.112, 1.163, 0xc88436, 'brass')
    for (let i = -3; i <= 3; i++) s.box(i * 0.531, 0.407, -19.83, 0.073, 0.562, 0.041, bronze)
    for (let i = 0; i < 5; i++) {
      bullion(s, -0.524, 0.79 + i * 0.102, -20.392, 2.41 - 0.245 * i, 1.02)
      for (let j = 0; j < 3 - (i % 2); j++)
        notes(s, 0.623 + 0.218 * j, 0.788 + i * 0.064, -20.008, 0.03 * j - 0.072)
    }
    // Felt-lined carrying case, its lid propped up against the drawers.
    // Keep the handle and latches inside the stone counter footprint.
    s.at([1.273, 0.791, -20.386], -0.076, () => {
      s.cut(0, 0.062, 0, 0.894, 0.121, 0.487, 0.041, scar, 'blued')
      s.box(0, 0.124, 0, 0.818, 0.009, 0.421, 0x67332c)
      for (const k of sides) {
        s.box(k * 0.314, 0.097, 0.248, 0.073, 0.104, 0.025, gilt)
        s.box(k * 0.121, 0.073, 0.271, 0.031, 0.044, 0.069, bronze)
      }
      s.rod([-0.128, 0.073, 0.304], [0.128, 0.073, 0.304], 0.024, iron)
      s.mesh(
        new T.BoxGeometry(0.891, 0.425, 0.062).rotateX(-0.052).translate(0, 0.322, -0.218),
        0x333536,
        'blued',
      )
      s.mesh(new T.BoxGeometry(0.814, 0.359, 0.031).rotateX(-0.052).translate(0, 0.322, -0.178), 0x763f35)
      for (const k of sides) s.box(k * 0.286, 0.142, -0.227, 0.129, 0.082, 0.084, bronze)
      for (let k = -1; k <= 1; k++)
        for (let j = 0; j < 2; j++) {
          notes(s, k * 0.239, 0.131 + j * 0.063, -0.042, 0.092 * k)
          notes(s, k * 0.239, 0.131 + j * 0.063, 0.087, -0.036 * k)
        }
    })
    for (let i = 0; i < 7; i++)
      notes(
        s,
        1.37 + 0.29 * Math.sin(i * 3.81),
        0.003 + i * 0.0027,
        -19.571 + 0.97 * Math.abs(Math.sin(i * 2.125)),
        i * 0.93,
        false,
      )
    s.pool(0, 1.92, -19.461, 0xffc171, 2.35, 1.04)
    return
  }
  // The cart has rolled onto its back. Its open shelf faces the Pump.
  s.at([b.x, 0, b.z], 0, () => {
    s.box(0, 0.39, -0.332, 1.593, 0.779, 0.11, 0x144439)
    for (const a of sides) {
      s.box(a * 0.786, 0.405, 0.013, 0.074, 0.811, 0.791, bronze)
      for (const k of sides) {
        const x = a * 0.648,
          y = 0.408 + k * 0.276
        s.box(x, y, 0.12, 0.073, 0.062, 0.697, bronze)
        s.rod([x - 0.061, y, 0.481], [x + 0.061, y, 0.481], 0.114, dark, 'paint', 14)
        s.rod([x - 0.064, y, 0.481], [x + 0.064, y, 0.481], 0.073, gilt, 'paint', 10)
      }
      const y = a < 0 ? 0.044 : 0.742
      s.box(0, y, 0, 1.59, 0.084, 0.82, 0x125241)
      s.box(0, y, 0.42, 1.663, 0.079, 0.051, gilt, 'brass')
    }
    s.pipe(
      [
        [-0.82, 0.134, 0.263],
        [-1.035, 0.138, 0.263],
        [-1.04, 0.621, 0.263],
        [-0.824, 0.621, 0.263],
      ],
      0.033,
      gilt,
    )
    s.box(-0.088, 0.424, 0.032, 0.046, 0.693, 0.742, bronze)
    for (let i = 0; i < 2; i++) bullion(s, 0.269, 0.091 + i * 0.102, 0.042, 0.73 - i * 0.122, 0.781)
  })
  for (const [x, z, yaw] of [
    [-3.94, -15.583, 0.44],
    [-3.723, -15.433, -0.18],
    [-3.093, -15.272, 0.89],
    [-4.213, -15.094, 1.05],
  ]) {
    s.at([x, 0, z], yaw, () => {
      shade(s, 0, 0, 0.397, 0.486)
      bullion(s, 0, 0, 0, 0.232, 0.377)
    })
  }
  drill(s)
  const rng = sequence(449)
  for (let i = 0; i < 32; i++) {
    const x = -4.12 + rng() * 3.27,
      z = -15.568 + rng() * 1.825
    notes(s, x, 0.006 + i * 0.00061, z, rng() * 5.9, i % 6 === 0)
  }
  for (let i = 0; i < 17; i++) {
    const x = -2.028 + rng() * 0.761,
      z = -16.438 + rng() * 0.68
    s.at([x, 0.023, z], rng() * 5, () =>
      s.box(0, 0, 0, 0.052 + rng() * 0.117, 0.046, 0.078, i % 3 ? scar : bronze),
    )
  }
}
