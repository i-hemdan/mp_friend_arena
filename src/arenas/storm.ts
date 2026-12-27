import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { paving, band } from './detail.ts'
import { sequence } from './weathering.ts'
import { shell, faces, fixture, dark, steel, gold, orange } from './structure.ts'
import { rescue } from './rescue.ts'
import { offshore } from './maritime.ts'
import { pallet } from './hardware.ts'

const slate = 0x253857,
  white = 0xfffae6,
  ice = 0xc5efff,
  warning = 0xff7a21

function lampPost(s: Stage, x: number, z: number, yaw: number, h: number) {
  s.at([x, 0, z], yaw, () => {
    s.rod([0, -0.7, 0], [0, h, 0], 0.154, steel, 'metal', 10, 0.117)
    s.rod([0, -0.7, 0], [0, 1.96, 0], 0.213, gold, 'paint', 10)
    for (const side of sides) {
      s.beam([0, h - 1, 0], [side * 0.76, h, 0], 0.077, steel)
      s.box(side * 0.417, h, 0, 0.936, 0.096, 0.228, slate)
      s.at([side * 0.471, h + 0.36, 0], -0.18 * side, () => {
        const g = new T.BoxGeometry(0.914, 0.66, 0.29)
        s.mesh(g.rotateX(0.297), steel, 'metal')
        s.mesh(new T.BoxGeometry(0.798, 0.525, 0.037).translate(0, 0, 0.163).rotateX(0.297), ice, 'lamp')
        for (const dx of [-0.26, 0, 0.26]) s.box(dx, -0.051, 0.183, 0.028, 0.506, 0.049, steel)
        s.panel(0, -0.08, 0.37, 3.845, 3.01, 0x9bcbff, 'glow')
      })
    }
    s.box(0, h + 1, 0, 0.203, 0.32, 0.224, 0xff5e31, 'beacon')
    s.pool(0, 3.5, 2.11, 0xbcdbff, 8.61, 3.18)
  })
}

function rail(s: Stage, width: number) {
  s.box(0, 0.135, 0, width, 0.27, 0.27, steel, 'plate')
  s.box(0, 1.062, 0, width, 0.106, 0.147, gold)
  s.box(0, 0.625, 0, width, 0.059, 0.079, steel)
  const n = Math.floor(width / 2.35)
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * width
    s.box(x, 0.651, 0, 0.09, 0.826, 0.092, gold)
    s.box(x, 0.301, 0, 0.176, 0.24, 0.18, dark)
    if (i % 3 === 1) {
      s.cut(x, 1.194, 0, 0.172, 0.214, 0.178, 0.032, 0xff491e, 'beacon')
      s.panel(x, 1.204, 0.127, 1.27, 1.27, 0xf04e25, 'glow')
      s.pool(x, 0.671, 0.225, 0xff4d16, 2.41, 2.34)
    }
    if (i % 6 === 3) {
      // Four wrapped bands make a life ring, mounted inside the rail.
      s.ring(x, 0.727, 0.156, 0.408, 0.105, vermilion, false, 'paint', 20)
      for (let j = 0; j < 4; j++)
        s.at(
          [x, 0.727, 0.156],
          0,
          () => {
            s.rod([-0.071, 0.403, 0], [0.071, 0.403, 0], 0.118, white)
          },
          half * j + 0.22,
        )
    }
  }
}
const vermilion = 0xff521b
function deck(s: Stage) {
  paving(s, 0, 0, 45, 55, 'seaPlate', 0xf7fdff)
  for (const k of sides) {
    s.at([22.64 * k, 0, 0], -k * half, () => rail(s, 55.1))
    s.at([0, 0, 27.63 * k], k > 0 ? Math.PI : 0, () => rail(s, 45.21))
    for (const x of [-21.67, -16.46, -10.85]) {
      band(s, k * x, 0, 0.13, 54.06, x === -16.46 ? white : gold)
    }
    for (let j = -12; j <= 12; j++) {
      if (j % 3) band(s, k * 9.94, j * 1.99, 0.112, 1.92, white)
      s.cut(k * 21.98, 0.039, j * 2, 0.15, 0.129, 0.887, 0.036, slate)
      s.box(k * 21.98, 0.108, j * 2, 0.118, 0.017, 0.67, j % 4 ? 0x70bdd2 : 0xff531d, 'lamp')
    }
    band(s, 0, 26.783 * k, 43.52, 0.127, gold)
    for (let j = -12; j <= 12; j++) {
      const x = j * 1.67
      s.box(x, 0.024, 27.12 * k, 1.177, 0.049, 0.131, j % 2 ? dark : warning)
    }
    for (const z of [24, -22, 3]) lampPost(s, 22.82 * k, z, -half * k, 7.4 + (z === 3 ? 2.13 : 0))
  }
  for (let i = 0; i < 2; i++) {
    s.at([0, 0, -12.5], 0, () => {
      const r = i ? 7.446 : 7.97
      s.mesh(
        new T.RingGeometry(r, i ? r + 0.11 : r + 0.301, 80).rotateX(-half).translate(0, 0.009, 0),
        i ? 0xffa72b : white,
        'paint',
        false,
        undefined,
        true,
      )
    })
  }
  for (let i = 0; i < 20; i++) {
    s.at([0, 0, -12.5], (i * Math.PI) / 10, () => {
      const z = 8.52
      s.cut(0, 0.057, z, 0.412, 0.113, 0.279, 0.07, navy)
      s.box(0, 0.126, z, 0.312, 0.054, 0.153, i % 5 ? 0x66ffda : 0xffcc53, 'lamp')
      s.flat(0, 0.171, z, 1.43, 1.82, i % 5 ? 0x64ffe4 : 0xffcc53, 'glow')
      s.pool(0, 0.261, z, i % 5 ? 0x3affde : 0xffaf38, 1.61, 2.83)
    })
  }
  // Flush paint on the landing pad.
  for (const j of sides) band(s, j * 2.06, -12.5, 0.9, 9.62, white, 0.014)
  band(s, 0, -12.5, 3.22, 0.987, white, 0.014)
  for (const j of sides) {
    s.flat(j * 4.113, 0.013, -12.5, 8.48, 0.514, 0xffffff, 'hazard', half)
    band(s, 0, 10 + j * 3.27, 18, 0.166, gold)
    band(s, 2.044 * j, 10, 0.097, 6.31, gold)
  }
}
const navy = 0x1d2d42

function freight(s: Stage, b: Block) {
  const along = b.w > b.d,
    w = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d)
  const n = b.top > 4 ? 2 : 1,
    h = b.top / n
  s.at([b.x, 0, b.z], along ? 0 : half, () => {
    for (let i = 0; i < n; i++)
      s.at([0, i * h, 0], 0, () => {
        const bright = (b.z > 0 !== b.x > 0) !== !!i
        const color = bright ? 0xff6521 : 0x5c9b9a
        s.cut(
          0,
          h * 0.5,
          0,
          w - 0.077,
          h - 0.089,
          d - 0.074,
          0.048,
          bright ? 0xfffdf4 : 0x789fbe,
          bright ? 'cargo' : 'siding',
        )
        for (const k of sides) {
          for (const y of [0.108, h - 0.108]) s.box(0, y, k * (d / 2 - 0.054), w - 0.017, 0.171, 0.153, color)
          for (const j of sides) {
            s.box(k * (w / 2 - 0.084), h / 2, j * (d / 2 - 0.075), 0.166, h - 0.114, 0.178, color)
            for (const y of [0.101, h - 0.101]) {
              s.box(k * (w / 2 - 0.089), y, j * (d / 2 - 0.083), 0.191, 0.2, 0.216, steel)
              s.box(k * (w / 2 + 0.015), y, j * (d / 2 - 0.083), 0.021, 0.075, 0.102, dark)
            }
          }
          s.at([(k * w) / 2, 0, 0], k * half, () => {
            for (const j of sides) {
              s.box(j * d * 0.222, h / 2, 0, d * 0.408, h - 0.267, 0.089, color, 'paint')
              for (const q of sides) {
                const x = j * d * 0.222 + q * 0.277
                s.rod([x, 0.217, 0.089], [x, h - 0.176, 0.089], 0.042, steel, 'metal')
                for (let a = 0; a < 3; a++)
                  s.box(x, 0.327 + (a * (h - 0.695)) / 2, 0.093, 0.135, 0.085, 0.138, dark)
                s.box(x + j * 0.081, 0.933, 0.151, 0.247, 0.063, 0.044, white)
              }
            }
          })
          s.at([0, 0, (k * d) / 2], k > 0 ? 0 : Math.PI, () => {
            s.box(-w * 0.34, h - 0.476, 0.003, 0.841, 0.393, 0.042, white)
            s.sign(bright ? 'SH 163' : 'SR 048', -w * 0.34, h - 0.476, 0.036, 0.75, 0.238, navy)
            s.box(w * 0.361, 0.515, 0.006, 0.563, 0.56, 0.047, navy)
            s.tile(w * 0.361, 0.515, 0.032, 0.497, 0.496, 0xf0f3d6, 'hazard')
          })
        }
      })
  })
}

function freightNet(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  s.at([x, 0, z], 0, () => {
    pallet(s, w, d)
    s.cut(
      0,
      (h + 0.14) * 0.5,
      0,
      w - 0.03,
      h - 0.154,
      d - 0.03,
      0.142,
      x > 0 ? 0x829f70 : 0xc09b53,
      'paint',
      0.076,
    )
    const nx = Math.ceil(w / 0.384),
      nz = Math.ceil(d / 0.384)
    for (let i = 1; i < nx; i++) {
      const u = w * (i / nx - 0.5)
      for (const k of sides) s.box(u, (h + 0.2) / 2, k * (d / 2 - 0.01), 0.031, h - 0.26, 0.038, dark)
      s.box(u, h - 0.006, 0, 0.031, 0.024, d - 0.134, dark)
    }
    for (let i = 1; i < nz; i++) {
      const v = d * (i / nz - 0.5)
      for (const k of sides) s.box(k * (w / 2 - 0.009), (h + 0.2) / 2, v, 0.034, h - 0.26, 0.036, dark)
      s.box(0, h + 0.009, v, w - 0.147, 0.021, 0.034, dark)
    }
    for (const k of sides) {
      s.box(0, 0.687, (k * d) / 2, w - 0.064, 0.071, 0.037, dark)
      s.box((k * w) / 2, 0.686, 0, 0.036, 0.079, d - 0.124, dark)
      s.box(k * w * 0.299, h + 0.012, 0, 0.092, 0.059, d, warning)
      for (const q of sides) {
        s.box(k * w * 0.299, h * 0.54, d * q * 0.5, 0.092, h * 0.92, 0.064, warning)
        s.box(k * w * 0.299, 0.682, (d + 0.021) * q * 0.5, 0.154, 0.219, 0.089, steel)
      }
    }
  })
}

function dispatch(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  if (b.bottom) {
    shell(s, b, slate, 'plate')
    for (const k of sides) {
      s.box(0, 4.57, z + k * 3, 5, 0.27, 0.105, white, 'hazard')
      s.box(0, 5.12, z + k * 3, 5, 0.22, 0.099, orange)
    }
    s.box(0, 5.64, z, 5.12, 0.083, 6.1, dark)
    for (const j of [-1, 0, 1]) {
      s.box(0, 4.31, z + j * 1.9, 4.2, 0.174, 0.48, navy)
      s.box(0, 4.209, z + j * 1.9, 3.85, 0.059, 0.363, ice, 'lamp')
      s.flat(0, 4.16, z + j * 1.9, 6.41, 3.21, ice, 'glow')
      s.pool(0, 2.61, z + j * 1.9, 0x99eeff, 4.294, 2.3)
    }
    return
  }
  shell(s, b, 0xacb6c1, 'siding')
  s.box(x, 5.582, z, w + 0.293, 0.216, d + 0.183, slate)
  faces(s, b, (width, k, across) => {
    s.box(0, 0.502, 0.03, width, 1.01, 0.072, slate, 'metal')
    s.box(0, 3.132, 0.043, width, 0.307, 0.11, orange)
    s.box(0, 5.183, 0.033, width, 0.191, 0.096, warning)
    for (const a of sides) s.box((width / 2 - 0.132) * a, 2.766, 0.097, 0.236, 5.37, 0.187, navy, 'metal')
    if (!across && x * k < 0) {
      s.box(0, 2.29, 0.077, 4.26, 3.87, 0.187, navy)
      s.tile(0, 2.395, 0.192, 3.881, 3.61, 0xb0c6d1, 'shutter', 1.27, 1.51)
      for (const a of sides) s.rod([a * 2.47, 0, 0.094], [a * 2.47, 4.38, 0.094], 0.107, orange)
      return
    }
    for (let j = -2; j <= 2; j++) {
      s.box(j * 1.023, 4.197, 0.059, 0.999, 1.335, 0.154, navy)
      s.panel(j * 1.023, 4.197, 0.148, 0.883, 1.157, j === 2 || j === -1 ? 0x66444a : 0xffd294, 'amber')
      s.box(j * 1.023, 4.482, 0.176, 0.891, 0.056, 0.058, dark)
    }
    s.pool(0, 3.91, 0.81, 0xffaa52, 4.7, 3.3)
    if (!across || k > 0) {
      s.box(-1.46, 1.359, 0.042, 1.47, 2.718, 0.164, navy)
      s.box(-1.46, 1.327, 0.139, 1.254, 2.514, 0.079, 0xdd4428)
      s.ring(-1.46, 1.89, 0.206, 0.323, 0.052, silver)
      s.rod([-1.46, 1.89, 0.2], [-1.46, 1.89, 0.225], 0.29, navy, 'windscreen', 20)
      s.box(-0.971, 1.182, 0.223, 0.19, 0.062, 0.106, steel)
      fixture(s, -1.46, 2.931, 0.135, 1.37, ice)
      s.box(0.92, 1.68, 0.094, 1.36, 1.49, 0.204, steel)
      s.panel(0.92, 1.68, 0.204, 1.19, 1.275, white, 'breaker')
      for (const offset of [0, 0.162, 0.324])
        s.pipe(
          [
            [1 + offset, 1.29, 0.09],
            [1.26 + offset, 0.741, 0.192],
            [2.35 + offset, 0.63, 0.121],
            [2.38 + offset, 0.06, 0.073],
          ],
          0.041,
          dark,
        )
    } else {
      s.box(0, 1.467, 0.065, 4.881, 2.299, 0.15, slate)
      s.panel(0, 1.466, 0.147, 4.62, 2.031, 0xc5cdd1, 'vent')
      for (const j of [-1.15, 1.15]) fixture(s, j, 2.859, 0.104, 1.6, 0xffbe69)
    }
  })
  if (x < 0) {
    s.rod([x, h, z], [x, h + 7.48, z], 0.193, steel, 'metal', 10, 0.079)
    for (const j of [0, 1, 2]) s.box(x, h + 2.5 + j * 1.25, z, 3.68 - j * 0.41, 0.119, 0.124, white)
    s.rod([x, h + 7.49, z], [x, h + 7.92, z], 0.14, 0xff4016, 'beacon')
    s.panel(x, h + 7.61, z + 0.155, 2.83, 2.83, 0xff5227, 'glow')
    for (const k of sides) s.rod([x, h + 5.837, z], [x + k * 2.85, h, z + k * 2.847], 0.032, dark)
  } else {
    // Tracking radar and air conditioning on the dispatch roof.
    s.rod([x, h, z], [x, h + 1, z], 0.317, dark)
    s.at([x, h + 1, z], 0, () => {
      s.rotor(new T.BoxGeometry(4.131, 0.513, 0.61), white, 1.062, [0, 1, 0])
      s.rotor(new T.BoxGeometry(0.261, 0.52, 0.616).translate(-1.75, 0, 0), orange, 1.062, [0, 1, 0])
    })
    for (const k of sides) {
      s.cut(x, h + 0.52, z + k * 2, 3.56, 1.038, 1.32, 0.096, silver, 'plate')
      s.panel(x, h + 0.511, z + k * 2.67, 3.266, 0.821, white, 'vent', k > 0 ? 0 : Math.PI)
    }
  }
}
const silver = 0xaabfc6

function crossing(s: Stage, b: Block) {
  const { x, z, top: h, w, d } = b
  if (b.up) {
    shell(s, b, 0x8195a3, 'plate')
    s.at([x, 0, z], z > 0 ? Math.PI : 0, () => {
      for (let i = 1; i < 26; i++) {
        const t = i / 26
        s.box(0, h * t + 0.004, d * (t - 0.5), w - 0.179, 0.062, 0.099, i % 4 ? 0xa2b2bb : gold)
      }
      for (const k of sides) {
        const u = k * (w * 0.5 - 0.098)
        const g = new T.BoxGeometry(0.172, 0.083, Math.hypot(h, d) - 0.031)
        s.mesh(g.rotateX(-Math.atan2(h, d)).translate(u, h * 0.5 + 0.019, 0), gold)
        for (let i = 1; i <= 5; i++) {
          const t = (i - 0.39) / 5
          s.box((k * w) / 2, h * t - 0.184, d * (t - 0.5), 0.13, 0.134, 0.32, green, 'lamp')
          s.box((k * w) / 2, h * t * 0.5 - 0.14, d * (t - 0.5), 0.132, h * t - 0.269, 0.18, slate)
        }
      }
    })
  } else if (b.kind === 'deck') {
    shell(s, b, 0xced8dd, 'seaPlate')
    for (const k of sides) {
      s.box(x + k * w * 0.5, h - 0.207, 0, 0.147, 0.316, d, navy)
      s.box(x + k * (w * 0.5 - 0.101), h + 0.011, 0, 0.177, 0.052, d, gold)
      for (let j = -4; j <= 4; j++) {
        s.box(x + k * w * 0.5, h - 0.218, j * 2, 0.18, 0.133, 0.56, green, 'lamp')
        s.box(x, h - 0.381, j * 2, w + 0.033, 0.163, 0.17, dark)
      }
      s.box(x, h - 0.496, k * 3, w - 0.53, 0.093, 0.32, 0xffd587, 'lamp')
      s.pool(x, 2.08, k * 3, 0xffac52, 4.1, 2.46)
    }
  } else if (b.bottom) {
    s.cut(x, h - 0.56, z, w, 1.031, d, 0.071, slate, 'plate')
    s.box(x, h - 0.032, z, w + 0.024, 0.09, d, warning)
    for (const k of sides) {
      s.at([x + k * (w * 0.5 + 0.014), h - 0.21, z], k * half, () =>
        s.tile(0, 0, 0, d, 0.238, white, 'hazard', d * 1.9, 1),
      )
      for (let i = -2; i <= 2; i++)
        s.box(x + k * (w * 0.5 + 0.034), h - 0.67, z + i * (d * 0.19), 0.075, 0.743, 0.069, steel)
    }
  } else {
    s.cut(x, h * 0.5, z, w, h, d, 0.129, steel, 'plate')
    for (const y of [0.23, h - 0.191]) s.box(x, y, z, w + 0.071, 0.263, d + 0.071, orange)
    for (const k of sides) s.beam([x, 2.23, z + k * d * 0.5], [x, 3.056, z + k * 1.865], 0.264, dark)
  }
}
const green = 0x78ffe4

function winch(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  s.cut(x, 0.405, z, w, 0.81, d, 0.092, navy, 'plate')
  s.cut(x, 1.998, z, w - 0.17, h - 0.839, d - 0.112, 0.129, 0x47717c, 'siding')
  s.box(x, 2.84, z, w + 0.02, 0.27, d + 0.054, orange)
  faces(s, b, l => {
    s.box(0, 1.94, 0.015, l * 0.79, 1.25, 0.111, dark)
    s.panel(0, 1.94, 0.086, l * 0.759, 1.11, white, 'vent')
    fixture(s, 0, 2.843, 0.121, 1.47, 0xff9f52)
    s.box(0, 0.555, 0.022, l - 0.193, 0.299, 0.079, white, 'hazard')
  })
  for (const k of sides) {
    s.rod([x, 3.19, z + k * 1.04], [x, 3.267, z + k * 1.04], 0.903, dark, 'plate', 16)
    s.flat(x, 3.271, z + 1.04 * k, 1.3, 1.3, silver, 'grate')
  }
}

export function storm(s: Stage) {
  offshore(s)
  deck(s)
  const rand = sequence(747)
  for (const b of s.plan.blocks) {
    if (b.kind === 'edge') continue
    if (b.model === 'airframe') {
      if (b.x < 0) rescue(s, b)
    } else if (b.model === 'hangar') dispatch(s, b)
    else if (b.model === 'freight') freight(s, b)
    else if (b.model === 'cases') freightNet(s, b)
    else if (b.model === 'diesel') winch(s, b)
    else crossing(s, b)
    if (!b.bottom && !b.up && b.model !== 'airframe')
      s.flat(b.x, 0.028, b.z, b.w + 2, b.d + 2, 0x152230, 'shade')
    if (b.model === 'freight')
      s.flat(b.x, 0.034, b.z, b.w + 3.19, b.d + 3.51, 0x997655, 'scuff', rand() * 0.36)
  }
}
