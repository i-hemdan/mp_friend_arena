import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { perimeter } from './front.ts'
import { paving, band } from './detail.ts'
import { sequence } from './weathering.ts'
import { shell, faces, fixture, dark, steel, gold, orange } from './structure.ts'
import { rescue } from './rescue.ts'
import { offshore } from './maritime.ts'
import { pallet } from './hardware.ts'
import { berth, ladders } from '../insertions.ts'

const slate = 0x253857,
  white = 0xfffae6,
  ice = 0xc5efff,
  warning = 0xff7a21

function lampPost(s: Stage, x: number, z: number, yaw: number, h: number) {
  s.at([x, 0, z], yaw, () => {
    // The masts sit outboard of the rails, bolted to the deck fascia.
    s.box(0, -0.26, 0.209, 0.64, 0.162, 0.876, steel, 'plate')
    for (const side of sides) s.beam([side * 0.22, -0.91, 0.41], [side * 0.22, -0.31, -0.148], 0.086, slate)
    s.rod([0, -0.72, 0], [0, -0.57, 0], 0.262, slate, 'metal', 10)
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
  // A steel kick panel and safety mesh fill the part of the guard that
  // actually catches shots, especially when firing up at the bridge.
  s.box(0, 0.427, 0, width - 0.05, 0.342, 0.058, slate, 'siding')
  s.tile(0, 0.872, 0, width - 0.06, 0.54, 0xb8cad4, 'wire', width * 0.91, 0.55)
  s.box(0, 1.168, 0, width, 0.106, 0.147, gold)
  s.box(0, 0.625, 0, width, 0.059, 0.079, steel)
  const n = Math.max(1, Math.floor(width / 2.35))
  for (let i = 0; i <= n; i++) {
    const x = (i / n - 0.5) * width
    s.box(x, 0.694, 0, 0.09, 0.946, 0.092, gold)
    s.box(x, 0.301, 0, 0.176, 0.24, 0.18, dark)
    if (i % 3 === 1) {
      s.cut(x, 1.302, 0, 0.172, 0.214, 0.178, 0.032, 0xff491e, 'beacon')
      s.panel(x, 1.318, 0.127, 1.27, 1.27, 0xf04e25, 'glow')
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
// Plating terminates at the exact water cutouts used for support. Batches
// share world UVs so the joins follow the same corrugations along both arms.
function deck(s: Stage) {
  const { halfX, halfZ, front } = s.plan
  const rows = [
    ...new Set([-halfZ, halfZ, ...front!.water.flatMap(r => [r.z - r.d / 2, r.z + r.d / 2])]),
  ].sort((a, b) => a - b)
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i],
      z = (a + b) / 2
    const blocked = front!.water.filter(r => Math.abs(z - r.z) < r.d / 2).sort((a, b) => a.x - b.x)
    let x = -halfX
    const strip = (end: number) => {
      if (end > x) paving(s, (x + end) / 2, z, end - x, b - a, 'seaPlate', 0xf7fdff)
    }
    for (const r of blocked) {
      strip(r.x - r.w / 2)
      x = r.x + r.w / 2
    }
    strip(halfX)
  }
  const skirt = (w: number) => {
    s.box(0, -0.56, 0, w, 1.09, 0.38, navy, 'siding')
    s.box(0, -0.97, -0.19, w, 0.265, 0.18, gold)
    const count = Math.ceil(w / 6)
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * w) / count - w * 0.5
      s.rod([u, -7.6, 0.64], [u, -0.19, 0.64], 0.55, slate, 'metal', 12)
      s.rod([u, -4.56, 0.64], [u, -3.44, 0.64], 0.579, orange, 'paint', 12)
      s.beam([u, -4.28, 0.4], [u + Math.min(2.3, (w / count) * 0.42), -0.69, 0.06], 0.31, steel)
    }
  }
  perimeter(s, (w, _i, _edge, p) => {
    skirt(w)
    if (p.x === berth && w === 15) {
      let end = p.z - w / 2
      for (const z of [...ladders, p.z + w / 2 + 0.65]) {
        const length = z - 0.65 - end
        s.at([end + length / 2 - p.z, 0, 0], 0, () => rail(s, length))
        end = z + 0.65
      }
      for (const z of ladders) {
        const u = z - p.z
        for (const i of sides) {
          const x = u + i * 0.382
          s.rod([x, -3.53, -0.339], [x, 0.94, -0.339], 0.049, gold)
          s.rod([x, 0.94, -0.339], [x, 1.07, -0.164], 0.049, gold)
          s.rod([x, 1.07, -0.164], [x, 0.945, 0.022], 0.049, gold)
          s.rod([x, 0.945, 0.022], [x, 0.063, 0.022], 0.049, gold)
          s.box(x, 0.061, 0.022, 0.176, 0.134, 0.184, steel, 'plate')
          for (const y of [-2.44, -0.8]) s.box(x, y, -0.144, 0.11, 0.158, 0.402, steel)
        }
        for (let j = 0; j < 11; j++)
          s.rod(
            [u - 0.37, -3.31 + j * 0.317, -0.34],
            [u + 0.37, -3.31 + j * 0.317, -0.34],
            0.033,
            j > 8 ? gold : steel,
          )
        s.box(u, 0.012, 0.374, 1.257, 0.023, 0.288, gold, 'hazard')
      }
      return
    }
    if (p.z <= -30.5 && Math.abs(p.x) <= 20.5) {
      s.box(0, 3.048, -0.109, w, 6.093, 0.352, 0x597786, 'siding')
      const n = Math.max(1, Math.floor(w / 5.15))
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) * w) / n - w * 0.5,
          l = w / n - 0.39
        s.box(u, 2.36, 0.071, l, 4.73, 0.189, navy)
        if (w > 12 && i % 2 === 0) {
          s.tile(u, 2.24, 0.172, l - 0.31, 4.48, 0xb2bfc1, 'shutter', 1, 1.5)
          s.box(u, 4.62, 0.181, l - 0.14, 0.22, 0.099, white, 'hazard')
        } else {
          const bays = Math.max(1, Math.floor((l - 0.22) / 1.18))
          for (let j = 0; j < bays; j++) {
            const span = (l - 0.21) / bays,
              a = u + span * (j - (bays - 1) / 2)
            s.box(a, 1.27, 0.214, span - 0.044, 2.38, 0.16, j % 3 === 1 ? orange : 0x6190a2, 'metal')
            s.panel(a, 2.107, 0.305, span * 0.71, 0.32, silver, 'vent')
            s.box(a - span * 0.31, 1.29, 0.332, 0.06, 0.286, 0.088, steel)
            s.box(a, 0.294, 0.301, span * 0.73, 0.062, 0.023, navy)
            s.panel(a, 1.81, 0.306, 0.268, 0.153, white, 'forms')
          }
          s.box(u, 2.581, 0.204, l - 0.11, 0.119, 0.22, orange)
          s.tile(u, 3.52, 0.187, l - 0.29, 1.37, 0xffd083, 'amber', bays)
          for (const side of sides) s.box(u + side * l * 0.223, 3.52, 0.196, 0.08, 1.46, 0.08, navy)
        }
        fixture(s, u, 4.89, 0.115, 1.19, 0xffc064)
      }
    } else {
      rail(s, w)
      band(s, 0, 0.46, w - 0.26, 0.126, gold, 0.015)
    }
  })
  s.at([0, 0, -11.5], Math.PI, () => {
    skirt(19)
    rail(s, 19)
  })
  // Rescue crew egress stripes bend around the two blind corners.
  for (const side of sides) {
    const bend = side < 0 ? -16 : 18
    const span = Math.abs(bend) - 3
    for (const edge of sides) {
      const run = span - edge * 0.77
      band(s, side * (3 + run / 2), -35 + edge * 0.77, run, 0.087, white, 0.019)
      const length = 7.52 - edge * 0.77
      band(s, bend - side * edge * 0.77, -27.48 - length / 2, 0.087, length, gold, 0.022)
    }
    const chevrons = (x: number, z: number, yaw: number) => {
      s.at([x, 0, z], yaw, () => {
        for (const j of [-0.46, 0, 0.46])
          for (const k of sides)
            s.flat(0.235 * k, 0.027, j, 0.567, 0.111, j ? gold : white, 'paint', k * 0.572)
      })
    }
    chevrons(bend - side * 3.33, -35, side * half)
    chevrons(bend, -32.14, 0)
    const rim = side < 0 ? -14.5 : 16.5
    for (const z of [-33.4, -31.61]) {
      s.box(rim + side * 0.21, 1.71, z, 0.111, 3.21, 0.094, navy)
      s.box(rim + side * 0.285, 1.72, z, 0.047, 2.99, 0.051, 0x77ffed, 'lamp')
    }
    s.pool(bend, 1.33, -32.65, 0x63ffe3, 3.87, 2.71)
  }
  for (const k of sides)
    s.at([k * 9.5, 0, -4], k * half, () => {
      skirt(15)
      rail(s, 15)
    })
  for (const k of sides) {
    for (const z of [-20, 3, 20]) {
      const bay = k > 0 && z === 3
      const rim = z === -20 ? (k > 0 ? 36.5 : 30.5) : z > 4 ? (k > 0 ? 31.5 : 33.5) : bay ? berth : 36.5
      lampPost(s, k * (rim + 0.42), bay ? 10.65 : z, -half * k, z === 3 ? 9.51 : 7.41)
    }
    const center = k < 0 ? -16.5 : 17.5
    for (const x of [-4.77, 4.77]) {
      band(s, center + x, -1, 0.13, 38.04, gold, 0.021)
      for (let j = -8; j <= 8; j++)
        if (j % 3) band(s, center + x + Math.sign(x) * 0.32, j * 1.94, 0.114, 1.84, white, 0.014)
    }
    for (let j = -12; j <= 12; j++) {
      const z = j * 1.65
      if (k === -1 && z > 12) continue
      s.cut(k * 8.87, 0.035, z - 1, 0.15, 0.113, 0.89, 0.035, slate)
      s.box(k * 8.87, 0.099, z - 1, 0.116, 0.015, 0.68, j % 4 ? 0x70bdd2 : 0xff5a32, 'lamp')
    }
  }
  for (let i = 0; i < 2; i++) {
    const r = i ? 7.44 : 7.97
    s.mesh(
      new T.RingGeometry(r, i ? r + 0.11 : r + 0.3, 80).rotateX(-half).translate(0, 0.016, -22),
      i ? 0xffa72b : white,
      'paint',
      false,
      undefined,
      true,
    )
  }
  for (let i = 0; i < 20; i++)
    s.at([0, 0, -22], (i * Math.PI) / 10, () => {
      const z = 8.52
      s.cut(0, 0.057, z, 0.412, 0.113, 0.279, 0.07, navy)
      s.box(0, 0.126, z, 0.312, 0.054, 0.153, i % 5 ? 0x66ffda : 0xffcc53, 'lamp')
      s.flat(0, 0.171, z, 1.43, 1.82, i % 5 ? 0x64ffe4 : 0xffcc53, 'glow')
      s.pool(0, 0.261, z, i % 5 ? 0x3affde : 0xffaf38, 1.61, 2.83)
    })
  for (const k of sides) {
    band(s, k * 2.06, -22, 0.9, 9.62, white, 0.021)
    s.flat(k * 4.113, 0.018, -22, 8.48, 0.514, 0xffffff, 'hazard', half)
    band(s, k * 10.23, -28.5, 13, 0.133, gold, 0.015)
  }
  band(s, 0, -22, 3.22, 0.987, white, 0.021)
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
    if (d < 2) return
    s.box(x, h - 0.13, z + d * 0.5, w, 0.264, 0.115, warning)
    const count = Math.floor(w / 5.7)
    for (let i = 0; i < count; i++) {
      const u = x + ((i + 0.5) / count - 0.5) * w
      s.box(u, 5.838, z, 0.239, 0.45, d - 0.04, steel)
      s.box(u, 5.684, z, 0.425, 0.181, d - 0.04, navy)
      for (const k of sides) {
        const v = z + k * d * 0.294
        s.box(u, 5.52, v, 3.28, 0.176, 0.439, navy)
        s.box(u, 5.397, v, 3.07, 0.083, 0.34, 0xffd087, 'lamp')
        s.flat(u, 5.33, v, 5.35, 3.21, 0xffb269, 'glow')
        s.pool(u, 3.28, v, 0xffad52, 6.44, 3.92)
      }
    }
    if (w > 30) {
      s.box(x, 5.81, z + d / 2, w, 0.56, 0.215, orange)
      for (const k of sides) {
        const u = k * 10.61
        s.box(u, 5.19, z + d / 2, 14.05, 0.73, 0.32, navy)
        s.box(u, 4.93, z + d / 2 + 0.171, 14.09, 0.17, 0.07, white, 'hazard')
        s.rod([u - 6.4, 5.78, z + d / 2 + 0.21], [u + 6.4, 5.78, z + d / 2 + 0.21], 0.069, 0xffd591, 'lamp')
        for (const v of [-4, 0, 4]) s.box(u + v, 5.61, z + d / 2, 0.219, 1.22, 0.396, steel)
      }
      s.box(0, 5.87, z + d * 0.5, 6.32, 1.46, 0.41, navy)
      s.sign('RESCUE', 0, 5.88, z + d * 0.5 + 0.223, 5.12, 0.89, 0xffdb89)
      s.box(0, 6.55, z + d * 0.5 + 0.078, 6.49, 0.138, 0.421, white)
    }
    return
  }
  shell(s, b, 0xb1c2cc, 'siding')
  s.box(x, h - 0.13, z, w + 0.23, 0.217, d + 0.19, slate)
  faces(s, b, (width, k, across) => {
    s.box(0, 0.49, 0.032, width, 0.98, 0.071, slate, 'metal')
    s.box(0, 3.017, 0.048, width, 0.285, 0.12, orange)
    for (const a of sides)
      s.box((width * 0.5 - 0.129) * a, h * 0.5, 0.075, 0.19, h - 0.07, 0.155, navy, 'metal')
    if (width < 2.1) {
      s.panel(0, 1.72, 0.044, width - 0.53, 1.21, silver, 'breaker')
      return
    }
    const count = Math.max(1, Math.floor((width - 0.61) / 1.01))
    for (let j = 0; j < count; j++) {
      const u = j - (count - 1) * 0.5,
        y = 3.87
      s.box(u, y, 0.066, 0.985, 1.13, 0.164, navy)
      s.panel(u, y, 0.157, 0.867, 1.002, j % 5 === 2 ? 0x603e46 : 0xffd080, 'amber')
      s.box(u, y + 0.23, 0.173, 0.893, 0.063, 0.054, dark)
    }
    s.pool(0, 3.61, 0.81, 0xffaa52, 4.65, 3.76)
    if (width > 6) {
      for (const side of sides)
        s.at([side * width * 0.241, 0, 0.07], 0, () => {
          s.box(0, 1.48, 0.001, width * 0.41, 2.93, 0.115, navy)
          s.tile(0, 1.44, 0.073, width * 0.4 - 0.22, 2.8, 0xc0cfdb, 'shutter')
          fixture(s, 0, 3.08, 0.129, 1.96, 0xffc788)
        })
    } else if (width >= 4.1 && (across || x * k < 0)) {
      s.box(-1.02, 1.38, 0.055, 1.47, 2.76, 0.156, navy)
      s.box(-1.02, 1.33, 0.136, 1.25, 2.54, 0.078, 0xdd4428)
      s.ring(-1.02, 1.89, 0.211, 0.323, 0.052, silver)
      s.rod([-1.02, 1.89, 0.179], [-1.02, 1.89, 0.225], 0.29, navy, 'windscreen', 20)
      s.box(-0.54, 1.19, 0.22, 0.19, 0.061, 0.112, steel)
      fixture(s, -1.02, 2.92, 0.133, 1.37, ice)
      s.box(0.82, 1.68, 0.093, 1.36, 1.49, 0.201, steel)
      s.panel(0.82, 1.68, 0.201, 1.19, 1.275, white, 'breaker')
      for (const offset of [0, 0.157, 0.314])
        s.pipe(
          [
            [0.77 + offset, 1.29, 0.09],
            [0.94 + offset, 0.71, 0.18],
            [1.63 + offset, 0.61, 0.12],
            [1.63 + offset, 0.06, 0.071],
          ],
          0.041,
          dark,
        )
    } else {
      s.box(0, 1.44, 0.064, width - 0.58, 2.39, 0.143, slate)
      s.panel(0, 1.45, 0.15, width - 0.73, 2.16, 0xc5cdd1, 'vent')
      fixture(s, 0, 2.94, 0.144, 1.62, 0xffbe69)
    }
  })
  if (h > 6 && x < -16) {
    s.rod([x, h, z], [x, h + 7.48, z], 0.193, steel, 'metal', 10, 0.079)
    for (const j of [0, 1, 2]) s.box(x, h + 2.5 + j * 1.25, z, 3.68 - j * 0.41, 0.119, 0.124, white)
    s.rod([x, h + 7.49, z], [x, h + 7.92, z], 0.14, 0xff4016, 'beacon')
    s.panel(x, h + 7.61, z + 0.155, 2.83, 2.83, 0xff5227, 'glow')
    for (const k of sides) s.rod([x, h + 5.837, z], [x + k * 2.85, h, z + k * 2.847], 0.032, dark)
  } else if (x > 22) {
    s.rod([x, h, z], [x, h + 1, z], 0.317, dark)
    s.at([x, h + 1, z], 0, () => {
      s.rotor(new T.BoxGeometry(4.131, 0.513, 0.61), white, 1.062, [0, 1, 0])
      s.rotor(new T.BoxGeometry(0.261, 0.52, 0.616).translate(-1.75, 0, 0), orange, 1.062, [0, 1, 0])
    })
  }
}
const silver = 0xaabfc6

function crossing(s: Stage, b: Block) {
  const { x, z, top: h, w, d } = b
  if (b.up) {
    shell(s, b, 0x8195a3, 'plate')
    s.at([x, 0, z], b.up === 'N' ? Math.PI : 0, () => {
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
      if (b.bottom) {
        const v = z + k * d * 0.5
        s.box(x, h - 0.224, v, w, 0.261, 0.175, navy)
        s.box(x, h - 0.116, v + k * 0.071, w, 0.091, 0.102, warning)
        const n = 12
        for (let j = 0; j < n; j++) {
          const u = x + w * ((j + 0.5) / n - 0.5)
          s.box(u, h - 0.381, z, 0.19, 0.211, d + 0.14, dark)
          s.box(u, h - 0.23, v + k * 0.096, 0.55, 0.132, 0.091, green, 'lamp')
          if (j % 4 === 1) s.pool(u, 4.07, v, 0x7ad6ff, 3.56, 1.94)
        }
        band(s, x, z + k * 2.49, w - 0.08, 0.127, gold, h + 0.016)
        for (let j = -7; j <= 7; j++) band(s, x + j * 1.65, z + k * 1.86, 1.16, 0.093, white, h + 0.019)
      } else {
        const u = x + k * w * 0.5
        s.box(u, h - 0.196, z, 0.147, 0.315, d, navy)
        s.box(u - k * 0.11, h + 0.011, z, 0.167, 0.052, d, gold)
        for (let j = -3; j <= 3; j++) s.box(u, h - 0.218, z + j * 2, 0.191, 0.129, 0.56, green, 'lamp')
      }
    }
  } else {
    s.cut(x, (h + b.bottom) * 0.5, z, w, h - b.bottom, d, 0.071, slate, 'plate')
    s.box(x, h - 0.037, z, w + 0.028, 0.091, d + 0.028, warning)
    faces(s, b, length => {
      s.tile(0, h - b.bottom - 0.23, 0.012, length, 0.217, white, 'hazard', length * 1.68)
      for (let i = -1; i <= 1; i++) s.box(length * 0.4 * i, 0.443, 0.017, 0.072, 0.771, 0.038, steel)
    })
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
    s.rod(
      [x, 3.19, z + k * Math.min(d * 0.24, 1.04)],
      [x, 3.267, z + k * Math.min(d * 0.24, 1.04)],
      Math.min(0.9, d * 0.225),
      dark,
      'plate',
      16,
    )
    s.flat(
      x,
      3.271,
      z + k * Math.min(d * 0.24, 1.04),
      Math.min(1.32, d * 0.4),
      Math.min(1.32, d * 0.4),
      silver,
      'grate',
    )
  }
}

// A smaller cutter rocks on the same swell as the supply ship. The
// platform's boarding ladder and the wake lead the eye to its stern.
function cutter(s: Stage) {
  s.mechanism('supply', () =>
    s.at([22, -5.7, 34.5], 0, () => {
      s.cut(0, 0, 0, 15.6, 2.93, 3.93, 1.72, navy)
      s.cut(-0.06, 1.379, 0, 16.24, 0.804, 4.11, 1.69, vermilion)
      s.cut(0, 1.844, 0, 16.17, 0.253, 4.32, 1.86, dark)
      s.cut(0, 2.036, 0, 16.06, 0.26, 4.21, 1.86, silver, 'plate')
      s.cut(-1.35, 3.28, 0, 5.8, 2.36, 3.28, 0.304, 0xd7e0d6)
      s.cut(-1.35, 3.87, 0, 5.87, 0.31, 3.31, 0.303, vermilion)
      s.cut(-1.35, 4.18, 0, 5.98, 0.152, 3.62, 0.33, steel)
      s.cut(-1.4, 4.84, 0, 5.54, 1.34, 3.42, 0.418, navy)
      s.cut(-1.35, 5.62, 0, 5.99, 0.274, 3.76, 0.361, 0xe7e8da)
      s.cut(-1.35, 5.78, 0, 5.81, 0.095, 3.54, 0.36, navy)
      s.cut(-1.35, 5.854, 0, 5.58, 0.081, 3.32, 0.34, 0x71858a)
      // The wheelhouse has a sloped brow, signal lights and a life raft
      // lashed to each side. All fittings move with the same waterline.
      for (const k of sides) {
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.908 - 1.412
          const warm = i !== 1 && i !== -2
          s.box(x, 4.846, 1.737 * k, 0.849, 1.055, 0.069, steel)
          s.box(x, 4.855, 1.783 * k, 0.767, 0.921, 0.047, warm ? 0xffb255 : 0x436479, 'lamp')
          s.box(x, 5.159, 1.817 * k, 0.78, 0.047, 0.042, navy)
          s.box(x, 5.278, 1.822 * k, 0.776, 0.132, 0.038, warm ? 0x975238 : 0x36475c)
          if (i < 1)
            s.rod([x - 0.321, 4.431, 1.834 * k], [x + 0.094, 5.066, 1.834 * k], 0.016, navy, 'paint', 5)
        }
        const end = -1.39 + k * 2.81
        for (const q of sides) {
          s.box(end, 4.846, q * 0.617, 0.112, 1.04, 1.123, steel)
          s.box(end + k * 0.061, 4.862, q * 0.616, 0.045, 0.929, 1.045, q === k ? 0xf8b36e : 0xa95e3f, 'lamp')
          s.box(end + k * 0.098, 5.135, q * 0.616, 0.038, 0.05, 1.067, navy)
        }
        s.cut(-2.82, 5.937, 1.19 * k, 1.947, 0.19, 0.567, 0.039, slate)
        s.rod([-3.7, 6.221, 1.19 * k], [-1.936, 6.221, 1.19 * k], 0.261, white, 'paint', 12)
        for (const x of [-3.383, -2.235]) {
          s.rod([x - 0.042, 6.221, 1.19 * k], [x + 0.042, 6.221, 1.19 * k], 0.27, vermilion, 'paint', 12)
          s.box(x, 6.044, 1.19 * k, 0.068, 0.312, 0.539, steel)
        }
        s.rod([-3.939, 5.8, k * 1.376], [-3.939, 6.046, k * 1.376], 0.112, dark)
        s.rod([-3.939, 6.04, k * 1.376], [-3.939, 6.193, k * 1.376], 0.1, k > 0 ? 0x77ffbf : 0xff532e, 'lamp')
        s.box(0.233, 6.062, k * 0.682, 1.313, 0.382, 0.891, silver)
        s.box(0.233, 6.278, k * 0.682, 1.205, 0.056, 0.762, dark)
        for (let i = -4; i <= 4; i++) s.box(0.233 + i * 0.129, 6.325, k * 0.682, 0.056, 0.047, 0.739, steel)
        s.rod([1.114, 5.846, 1.245 * k], [1.282, 7.276, 1.36 * k], 0.026, navy, 'paint', 6)
        s.rod([1.282, 7.276, 1.36 * k], [1.322, 7.707, 1.398 * k], 0.012, ice, 'paint', 5)
        s.ring(0.45, 3.125, 1.765 * k, 0.368, 0.094, vermilion, false, 'paint', 16)
        for (const side of sides) s.box(0.45, 3.125 + side * 0.366, 1.766 * k, 0.157, 0.195, 0.19, white)
        for (const x of [-3.443, -2.24, -1.038]) {
          s.rod([x, 3.186, 1.625 * k], [x, 3.186, 1.709 * k], 0.226, navy, 'paint', 12)
          s.rod([x, 3.186, 1.698 * k], [x, 3.186, 1.73 * k], 0.168, 0x3d6885, 'paint', 12)
        }
        for (let j = -3; j <= 3; j++)
          s.rod([j * 1.84, 1.07, 1.958 * k], [j * 1.84, 1.07, 2.24 * k], 0.42, dark, 'metal', 12)
        s.rod([-6.33, 2.89, k * 1.663], [6.66, 2.89, k * 1.663], 0.054, silver)
        for (let j = -4; j <= 4; j++) s.box(j * 1.56, 2.51, k * 1.663, 0.082, 0.73, 0.073, white)
        s.box(4.69, 2.81, k * 0.82, 2.2, 1.27, 1.34, orange, 'cargo')
        for (const q of sides) {
          s.box(4.69 + q * 0.764, 2.82, k * 0.82, 0.095, 1.32, 1.381, navy)
          s.box(4.69, 3.471, k * 0.82 + q * 0.536, 2.21, 0.041, 0.05, vermilion)
        }
        for (let i = -4; i <= 4; i++) s.box(4.69 + i * 0.219, 2.814, 1.505 * k, 0.08, 1.155, 0.033, vermilion)
      }
      s.cut(-0.84, 6.096, 0, 1.042, 0.419, 1.366, 0.117, white)
      s.rod([-0.84, 5.72, 0], [-0.84, 9.57, 0], 0.116, silver, 'paint', 8, 0.069)
      for (const k of sides) {
        s.rod([-0.84, 6.229, 0.592 * k], [-0.84, 8.282, 0], 0.053, white, 'paint', 7)
        s.rod([-0.84 + k * 1.5, 5.927, 0], [-0.84, 8.9, 0], 0.016, dark, 'paint', 5)
        s.rod([-0.84, 7.46, 0], [-0.84, 8.222, k * 0.94], 0.042, steel)
        s.rod(
          [-0.84, 8.347, k * 0.907],
          [-0.84, 8.498, k * 0.907],
          0.077,
          k < 0 ? 0xff4a2b : 0x79ffc8,
          'lamp',
        )
      }
      s.box(-0.84, 8.276, 0, 0.306, 0.139, 2.101, white)
      s.rod([-0.84, 8.523, 0], [-0.84, 8.873, 0], 0.267, navy, 'paint', 12)
      s.box(-0.84, 8.91, 0, 2.59, 0.138, 0.275, white)
      s.box(-0.84, 8.923, 0.146, 2.32, 0.071, 0.026, vermilion)
      s.rod([-0.84, 9.466, 0], [-0.84, 9.64, 0], 0.17, navy)
      s.rod([-0.84, 9.638, 0], [-0.84, 9.925, 0], 0.115, 0xff5c26, 'lamp')
      s.rod([-0.84, 9.916, 0], [-0.84, 9.974, 0], 0.142, steel)
      s.rod([-6, 2.119, 0], [-6, 2.671, 0], 0.389, dark, 'metal', 12)
      for (const h of [2.29, 2.41, 2.53]) s.ring(-6, h, 0, 0.411, 0.066, 0xc5a05f, true, 'paint', 16)
    }),
  )
  for (const x of [18.6, 19.38]) s.rod([x, -3.91, 30.78], [x, 1.27, 30.78], 0.058, gold)
  for (let i = 0; i < 11; i++) s.box(18.99, -3.8 + i * 0.392, 30.78, 0.782, 0.061, 0.09, steel)
}

function lift(s: Stage) {
  s.at([-17.3, 0, 38.3], 0, () => {
    s.box(0, 0.004, 0, 14, 0.016, 6.77, dark, 'plate')
    for (const k of sides) {
      s.flat(0, 0.029, k * 3.14, 13.8, 0.32, white, 'hazard')
      s.box(6.81 * k, 0.022, 0, 0.192, 0.026, 5.91, orange)
      s.box(k * 7.79, 4.88, 4.57, 0.72, 13.06, 0.81, orange, 'siding')
      s.box(k * 7.79, 5.62, 4.09, 0.29, 11.23, 0.086, steel)
      for (let j = 0; j < 10; j++) s.box(k * 7.79, j + 1, 3.982, 0.56, 0.096, 0.126, dark)
      s.rod([k * 6.84, 11.1, 4.38], [k * 6.84, -0.81, 4.38], 0.073, steel)
      s.box(k * 7.79, 11.78, 4.57, 0.26, 0.71, 0.283, 0xff5218, 'beacon')
      s.box(0, 11.04 + k * 0.74, 4.57, 16.49, 0.434, 0.78, warning)
    }
    for (let j = 0; j < 10; j++)
      s.beam([-7.71 + j * 1.55, 10.31, 4.57], [-6.18 + j * 1.55, 11.83, 4.57], 0.19, steel)
    s.box(0, 11.07, 4.14, 4.64, 1.31, 0.52, navy)
    s.at([0, 11.07, 3.86], Math.PI, () => s.sign('LIFT  03', 0, 0, 0.012, 3.72, 0.67, white))
  })
}

export function storm(s: Stage) {
  offshore(s)
  cutter(s)
  deck(s)
  lift(s)
  const rand = sequence(747)
  for (const b of s.plan.blocks) {
    if (b.kind === 'edge') continue
    if (b.model === 'rail') {
      if (b.bottom) s.at([b.x, b.bottom, b.z], b.z > 1 ? Math.PI : 0, () => rail(s, b.w))
      continue
    }
    if (b.model === 'airframe') {
      if (b.x < 0) rescue(s, b)
    } else if (b.model === 'hangar') dispatch(s, b)
    else if (b.model === 'freight') {
      if (b.w > 10) {
        const w = b.w / 2 - 0.044
        for (const k of sides) freight(s, { ...b, x: b.x + (k * b.w) / 4, w })
      } else freight(s, b)
    } else if (b.model === 'cases') freightNet(s, b)
    else if (b.model === 'diesel') winch(s, b)
    else crossing(s, b)
    if (!b.bottom && !b.up && b.model !== 'airframe' && b.kind !== 'deck') {
      const width = b.w + 1.65,
        depth = b.d + 1.65
      if (
        !s.plan.front!.water.some(
          p => Math.abs(p.x - b.x) < (p.w + width) / 2 && Math.abs(p.z - b.z) < (p.d + depth) / 2,
        )
      )
        s.flat(b.x, 0.029, b.z, width, depth, 0x152230, 'shade')
      if (b.model === 'freight')
        s.flat(b.x, 0.034, b.z, b.w + 0.28, b.d + 0.29, 0x997655, 'scuff', rand() * 0.059)
    }
  }
}
