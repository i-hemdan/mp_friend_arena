import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides } from './stage.ts'
import { dark, steel, faces } from './structure.ts'
import { luggage } from './rollingStock.ts'
import { sequence } from './weathering.ts'

export const walnut = 0x7d4732,
  gilding = 0xfbc475,
  ivory = 0xffeac1,
  emerald = 0x195d59,
  wine = 0x9f2434
const nickel = 0xb2c2c8,
  china = 0xfffaf1

export function bellLamp(s: Stage, x: number, y: number, z: number) {
  s.rod([x, y, z], [x, y + 0.046, z], 0.15, gilding, 'brass', 12, 0.102)
  s.rod([x, y + 0.046, z], [x, y + 0.405, z], 0.027, gilding, 'brass')
  s.rod([x, y + 0.298, z], [x, y + 0.552, z], 0.223, 0xffd989, 'lamp', 12, 0.132)
  s.ring(x, y + 0.303, z, 0.216, 0.014, gilding, true, 'paint', 12)
  s.rod([x, y + 0.55, z], [x, y + 0.612, z], 0.042, gilding, 'brass')
  s.pool(x, y + 0.456, z, 0xffb03f, 1.661, 1.93)
}

export function lounge(s: Stage, b: Block) {
  const w = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d),
    h = b.top - b.bottom
  const color = b.bottom ? 0x157778 : Math.abs(b.x) < 22 ? 0x15716d : wine
  const yaw = b.w > b.d ? (b.z < 0 ? 0 : Math.PI) : b.x < 0 ? half : -half
  s.at([b.x, b.bottom, b.z], yaw, () => {
    s.flat(0, 0.036, 0, w + 0.87, d + 0.93, 0x150e12, 'shade')
    s.cut(0, 0.118, 0, w - 0.14, 0.213, d - 0.12, 0.12, walnut, 'wood')
    s.cut(0, 0.27, 0, w, 0.253, d, 0.15, color, 'paint', 0.059)
    s.cut(0, 0.192, 0, w + 0.011, 0.048, d + 0.01, 0.156, gilding, 'paint')
    s.cut(0, h / 2 + 0.188, -d * 0.37, w - 0.066, h - 0.38, 0.26 * d, 0.113, color, 'paint', 0.076)
    const n = Math.round(w / 0.802)
    for (let j = 0; j < n; j++) {
      const width = (w - 0.48) / n,
        x = (j + 0.5 - n / 2) * width
      s.cut(x, 0.476, 0.108, width - 0.018, 0.184, d * 0.697, 0.078, color, 'paint', 0.053)
      s.cut(x, h * 0.5 + 0.24, -d * 0.23, width - 0.022, h - 0.512, 0.238, 0.063, color, 'paint', 0.071)
      for (const k of sides)
        s.rod(
          [x + 0.136 * k, h - 0.213, -0.23 * d + 0.116],
          [x + 0.136 * k, h - 0.213, -0.23 * d + 0.137],
          0.027,
          gilding,
          'brass',
          6,
        )
    }
    for (const k of sides) {
      const x = (w * 0.5 - 0.132) * k
      s.cut(x, 0.551, 0.075, 0.268, 0.521, d - 0.177, 0.084, color, 'paint', 0.081)
      s.rod([x, 0.68, d * 0.45], [x, 0.68, d * 0.474], 0.093, gilding, 'brass', 10)
      s.cut(x, 0.392, d * 0.467, 0.139, 0.358, 0.036, 0.014, walnut, 'wood')
    }
    if (!b.bottom) {
      s.at(
        [w * 0.27, 0.745, 0.102],
        -0.27,
        () => s.cut(0, 0, 0, 0.48, 0.482, 0.178, 0.078, ivory, 'carpet', 0.061),
        -0.349,
      )
      s.flat(-w * 0.19, 0.572, 0.17, 0.407, 0.277, 0xfff2d1, 'forms', 0.266)
    } else {
      for (let j = 0; j < 2; j++)
        s.cut(-0.86, 0.599 + j * 0.064, 0.276, 0.548, 0.062, 0.374, 0.034, ivory, 'paint')
    }
  })
}

export function counter(s: Stage, b: Block) {
  const w = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d),
    h = b.top
  const front = b.x === 0
  s.at([b.x, 0, b.z], front ? Math.PI : b.x > 0 ? -half : half, () => {
    s.cut(0, h * 0.5, 0, w - 0.16, h - 0.167, d - 0.134, 0.196, walnut, 'wood')
    s.cut(0, 0.122, 0, w - 0.12, 0.221, d - 0.101, 0.175, 0x412b2b, 'wood')
    s.cut(0, h - 0.109, 0, w - 0.012, 0.085, d - 0.011, 0.135, gilding, 'brass')
    s.cut(0, h - 0.051, 0, w, 0.102, d, 0.123, ivory, 'marble')
    const n = Math.round(w / 1.34)
    for (const k of sides)
      s.at([0, 0, (d / 2 - 0.067) * k], k > 0 ? 0 : Math.PI, () => {
        for (let j = 0; j < n; j++) {
          const width = (w - 0.561) / n,
            x = (j + 0.5 - n * 0.5) * width
          s.box(x, 0.639, 0.009, width - 0.044, 0.758, 0.05, gilding, 'brass')
          s.box(x, 0.639, 0.043, width - 0.122, 0.676, 0.025, 0x452a23, 'wood')
          if (front) {
            for (const side of sides)
              s.at(
                [x, 0.639, 0.055],
                0,
                () => {
                  s.box(0, 0, 0, 0.028, 0.56, 0.017, gilding)
                },
                side * 0.876,
              )
            s.rod([x, 0.64, 0.076], [x, 0.64, 0.101], 0.084, gilding, 'brass', 8)
          }
        }
      })
    if (front) {
      for (const k of sides) {
        bellLamp(s, k * 3.925, h, 0.15)
        s.cut(k * 2, h + 0.079, -0.114, 0.784, 0.158, 0.614, 0.056, 0x493733, 'wood')
        s.box(k * 2, h + 0.321, -0.231, 0.488, 0.421, 0.264, 0x262427, 'blued')
        for (let j = 0; j < 4; j++)
          s.box(k * 2 - 0.148 + j * 0.098, h + 0.165, 0.109, 0.077, 0.047, 0.052, ivory)
        s.flat(k * 2.76, h + 0.006, 0.127, 0.638, 0.414, china, 'forms', k * 0.251)
      }
      s.rod([0, h, 0.377], [0, h + 0.044, 0.377], 0.151, 0x282027, 'paint', 14)
      s.mesh(
        new T.SphereGeometry(0.137, 12, 6, 0, Math.PI * 2, 0, half).translate(0, h + 0.044, 0.377),
        gilding,
        'brass',
      )
      s.rod([0, h + 0.176, 0.377], [0, h + 0.215, 0.377], 0.029, walnut)
      s.box(-0.748, h + 0.034, 0.071, 0.728, 0.059, 0.478, 0x4c2220, 'wood')
      s.flat(-0.748, h + 0.067, 0.071, 0.669, 0.423, ivory, 'forms')
    } else {
      bellLamp(s, 0.907, h, 0)
      s.rod([-0.649, h, 0], [-0.649, h + 0.036, 0], 0.398, nickel, 'metal', 20)
      for (let j = 0; j < 3; j++) {
        const u = -0.648 + Math.sin(2.09 * j) * 0.202,
          v = Math.cos(2.09 * j) * 0.202
        s.rod([u, h + 0.032, v], [u, h + 0.22, v], 0.067, 0xcba462, 'brass', 10, 0.092)
        s.ring(u, h + 0.227, v, 0.092, 0.012, gilding, true)
      }
    }
  })
}

export function reception(s: Stage) {
  s.at([0, 0, 24.5], Math.PI, () => {
    s.box(0, 3.567, 0.105, 12.134, 7.123, 0.21, 0x4d2326, 'wood')
    for (let i = -6; i <= 6; i++) {
      const w = 0.834
      s.box(i * w, 3.555, 0.243, 0.788, 6.891, 0.123, 0x174c48)
      s.box(i * w, 3.555, 0.304, 0.067, 6.746, 0.049, gilding, 'brass')
    }
    s.box(0, 4.812, 0.377, 9.416, 1.76, 0.198, walnut, 'wood')
    s.box(0, 4.812, 0.489, 9.31, 1.626, 0.079, gilding, 'brass')
    s.box(0, 4.812, 0.551, 9.19, 1.524, 0.064, 0x214441)
    s.sign('THE GRAND', 0, 4.823, 0.604, 8.237, 1.172, 0xffda86)
    for (const k of sides) {
      const x = 3.06 * k
      s.box(x, 2.243, 0.404, 3.37, 2.818, 0.213, gilding, 'brass')
      s.tile(x, 2.24, 0.517, 3.263, 2.66, 0xffdec0, 'keys')
      for (let j = 1; j < 8; j++) s.box(x, 0.911 + j * 0.332, 0.535, 3.367, 0.027, 0.058, walnut, 'wood')
      s.box(x, 3.64, 0.568, 3.425, 0.079, 0.227, 0xffd090, 'lamp')
      s.pool(x, 2.925, 1.097, 0xffb168, 3.732, 2.3)
      luggage(s, 6.01 * k, 0, 0.517, k * 0.32, 0x7b4636)
      luggage(s, 6.759 * k, 0, 0.471, k * 0.5, 0x446566, 0.84)
    }
    s.ring(0, 3.183, 0.39, 0.55, 0.078, gilding, false, 'brass')
    s.rod([0, 3.183, 0.37], [0, 3.183, 0.403], 0.51, 0xffe5a8, 'lamp', 28)
    s.beam([0, 3.183, 0.415], [-0.27, 3.27, 0.415], 0.041, dark)
    s.beam([0, 3.183, 0.416], [0.136, 3.54, 0.416], 0.021, dark)
    s.pool(0, 4.649, 1.895, 0xffc266, 5.67, 3.4)
    s.box(0, 7.711, 0.277, 4.311, 4.235, 0.377, gilding, 'brass')
    s.panel(0, 7.711, 0.472, 4.118, 4.107, 0xffe9cc, 'peacock')
    s.pool(0, 7.14, 1.712, 0xffe3be, 3.83, 1.737)
  })
}

function coldstore(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  s.cut(x, h / 2, z, w, h, d, 0.143, steel, 'zinc')
  faces(s, b, (length, k, across) => {
    if (!across) return
    if (k === -1) {
      s.panel(0, 1.893, 0.011, length * 0.71, 0.673, steel, 'vent')
      s.panel(-1, 1.089, 0.012, 0.291, 0.351, white, 'forms')
      return
    }
    for (const a of sides) {
      const width = length * 0.5 - 0.136,
        u = length * 0.24 * a
      s.cut(u, 1.238, 0.049, width, 2.289, 0.089, 0.036, 0xb8bac2, 'plate')
      s.box(a * 0.176, 1.252, 0.135, 0.057, 0.733, 0.135, dark)
      s.box(a * 0.176, 1.254, 0.208, 0.072, 0.676, 0.089, nickel)
      s.box(u, 2.48, 0.061, 0.405, 0.166, 0.081, dark)
      s.box(u, 2.485, 0.11, 0.201, 0.086, 0.029, 0x72ffd8, 'lamp')
      for (const y of [0.323, 1.924]) s.box(a * (length * 0.5 - 0.168), y, 0.093, 0.091, 0.237, 0.105, steel)
    }
  })
}
const white = 0xf8f9fe

export function kitchen(s: Stage, b: Block) {
  if (b.model === 'coldstore') return coldstore(s, b)
  const { x, z, w, d, top: h } = b,
    cooking = z < -21,
    rand = sequence(Math.round(x + 30))
  s.at([x, 0, z], 0, () => {
    s.cut(0, h * 0.5, 0, w - 0.076, h - 0.13, d - 0.081, 0.079, steel, 'plate')
    s.cut(0, h - 0.067, 0, w, 0.134, d, 0.051, 0xcbd6db, 'zinc')
    const units = Math.round(w / 1.338)
    for (const side of sides)
      s.at([0, 0, (side * d) / 2], side > 0 ? 0 : Math.PI, () => {
        for (let i = 0; i < units; i++) {
          const width = (w - 0.169) / units,
            u = width * (i + 0.5 - units / 2)
          s.box(u, h * 0.455, 0.006, width - 0.035, h * 0.728, 0.057, nickel, 'metal')
          s.box(u, h - 0.252, 0.046, width * 0.697, 0.046, 0.064, dark)
          if (cooking) {
            s.panel(u, 0.463, 0.038, width * 0.781, 0.403, 0x60596a, 'windscreen')
            for (const k of sides)
              s.rod([u + k * 0.183, 0.786, 0.037], [u + k * 0.183, 0.786, 0.088], 0.051, steel)
          }
        }
      })
    if (cooking) {
      s.cut(0, 3.304, 0, w + 0.11, 0.581, 2.37, 0.091, nickel, 'plate')
      s.box(0, 3.978, 0, w - 0.453, 0.86, 1.851, steel, 'zinc')
      s.panel(0, 3.301, 1.194, w - 0.13, 0.385, white, 'vent')
      s.box(0, 3.024, 0.726, w - 0.343, 0.092, 0.37, 0xfdffdf, 'lamp')
      s.pool(0, 1.94, 1.12, 0xd5ffff, 4.48, 3.5)
      for (let i = 0; i < units; i++)
        for (const k of sides) {
          const u = (i + 0.5 - units / 2) * 1.218,
            v = k * 0.48
          s.ring(u, h + 0.031, v, 0.316, 0.046, 0x332d2c, true, 'blued', 14)
          s.rod([u, h, v], [u, h + 0.046, v], 0.206, dark, 'paint', 14)
          if (rand() < 0.35) continue
          const size = 0.178 + rand() * 0.27
          s.rod([u, h + 0.071, v], [u, h + size + 0.079, v], 0.291, nickel, 'plate', 14, 0.349)
          s.rod([u, h + size + 0.081, v], [u, h + size + 0.086, v], 0.311, 0x38291e, 'paint', 14)
          s.box(u + 0.426, h + size + 0.027, v, 0.332, 0.059, 0.077, dark)
        }
    } else {
      for (let j = 0; j < 3; j++) {
        const u = j * 1.656 - 1.656
        if (j === 1) {
          s.cut(u, h + 0.038, 0, 0.93, 0.079, 0.65, 0.04, 0xa37859, 'wood')
          s.box(u, h + 0.091, 0.079, 0.367, 0.025, 0.091, white, 'metal')
          s.box(u - 0.263, h + 0.091, 0.079, 0.197, 0.039, 0.063, dark)
          continue
        }
        for (let i = 0; i < 3 + rand() * 4; i++)
          s.rod([u, h + i * 0.047, -0.22], [u, h + (i + 1) * 0.047, -0.22], 0.247, china, 'paint', 14, 0.31)
        s.rod([u + 0.384, h, 0.338], [u + 0.384, h + 0.376, 0.338], 0.152, nickel, 'plate', 12)
        for (let i = 0; i < 6; i++)
          s.rod(
            [u + 0.384, h + 0.27, 0.338],
            [u + 0.274 + rand() * 0.221, h + 0.587 + rand() * 0.1, 0.238 + rand() * 0.184],
            0.02,
            silver,
          )
      }
      s.box(0, 4.76, 0, w + 0.387, 0.31, 1.46, steel, 'metal')
      for (const k of sides) {
        s.rod([k * 1.647, 4.858, 0], [k * 1.647, 6.425, 0], 0.04, dark)
        s.box(0, 4.58, k * 0.518, w - 0.13, 0.124, 0.271, 0xe5f9ff, 'lamp')
      }
      s.pool(0, 2.299, 0, 0x9bd7ff, 5.731, 2.56)
    }
  })
}
const silver = 0xcdd1dc
