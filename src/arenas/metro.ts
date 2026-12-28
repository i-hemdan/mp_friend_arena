import * as T from 'three'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { paving, band, sheet } from './detail.ts'
import { sequence } from './weathering.ts'
import { perimeter } from './front.ts'
import { dark, steel, faces, shell, fixture } from './structure.ts'
import { carriage, luggage } from './rollingStock.ts'
import { trainX } from '../insertions.ts'
import type { Block } from '../maps/plan.ts'

const enamel = 0xf9f0cf,
  jade = 0x237e7c,
  navy = 0x213748,
  amber = 0xffac34,
  green = 0x85fff3
const iron = 0x424a50,
  silver = 0xa6acad

function clock(s: Stage, x: number, y: number, z: number) {
  s.rod([x, y, z - 0.17], [x, y, z + 0.17], 0.86, navy, 'paint', 32)
  for (const k of sides)
    s.at([x, y, z + 0.172 * k], k > 0 ? 0 : Math.PI, () => {
      s.rod([0, 0, 0], [0, 0, 0.036], 0.766, 0xffedb1, 'lamp', 42)
      s.ring(0, 0, 0.046, 0.803, 0.057, amber, false, 'paint', 36)
      for (let i = 0; i < 60; i++)
        s.at(
          [0, 0, 0],
          0,
          () => {
            s.box(0, 0.663, 0.056, i % 5 ? 0.014 : 0.047, i % 5 ? 0.063 : 0.144, 0.024, navy)
          },
          (i * Math.PI) / 30,
        )
      // The two platform clocks agree, including for late arrivals.
      const hand = (length: number, width: number, z: number, period: number, tint: number) => {
        const angle = (-2 * Math.PI) / period
        const start = 10 * 3600 + 11 * 60 + 27
        s.rotor(
          new T.BoxGeometry(width, length, 0.012).translate(0, length / 2, z).rotateZ(angle * start),
          tint,
          angle,
        )
      }
      hand(0.417, 0.068, 0.077, 43200, navy)
      hand(0.54, 0.049, 0.095, 3600, navy)
      hand(0.631, 0.025, 0.114, 60, 0xc73922)
      s.rod([0, 0, 0.112], [0, 0, 0.133], 0.066, 0xb0352a)
    })
  s.pool(x, y - 0.4, z, 0xffce83, 3.2, 1.1)
}

function lamp(s: Stage, x: number, y: number, z: number, len: number, color: number) {
  s.box(x, y, z, len, 0.16, 0.42, navy)
  for (const side of sides) {
    s.rod(
      [x - len * 0.47, y - 0.113, z + side * 0.105],
      [x + len * 0.47, y - 0.113, z + side * 0.105],
      0.057,
      color,
      'lamp',
    )
    s.box(x + side * (len * 0.5 - 0.06), y - 0.101, z, 0.09, 0.18, 0.38, silver)
  }
  s.flat(x, y - 0.191, z, len * 1.61, 2.66, color, 'glow')
  for (const side of sides)
    s.panel(x, y - 0.109, z + 0.213 * side, len * 1.42, 1.03, color, 'glow', side > 0 ? 0 : Math.PI)
}

// The barrel vault runs along the passenger line. At the south wall a
// shallower, warmer industrial shed turns ninety degrees into the freight hall.
function vault(s: Stage) {
  s.at([0, 0, -13.5], 0, () => {
    const roof = (t: number, x: number): XYZ => [
      x,
      7.55 + 3.38 * Math.sin(t * Math.PI),
      10.6 * Math.cos(t * Math.PI),
    ]
    sheet(s, 60, 24, (u, v) => roof(v, 47.5 - 95 * u), 0x859aa5, 'shutter', false, 26)
    for (const k of sides) {
      const span = k > 0 ? 13.4 : 6.4
      s.box(0, 7.63, k * (10.6 + span * 0.5), 95, 0.19, span, iron, 'plate')
      s.box(0, 7.32, k * 10.55, 95, 0.63, 0.31, jade)
      for (const [i, y] of [6.97, 6.68, 6.4].entries())
        s.rod(
          [k > 0 ? -26.25 : -47.45, y, k * 10.91],
          [47.45, y, k * 10.91],
          0.118,
          i === 1 ? 0xba5727 : steel,
          'paint',
          8,
        )
      for (const z of [2.1, 4.1, 8.4]) {
        const h = 7.55 + Math.sqrt(1 - (z / 10.6) ** 2) * 3.38
        s.box(0, h - 0.23, k * z, 95, 0.28, 0.2, navy, 'metal')
      }
      for (let j = -9; j <= 9; j++) {
        const x = j * 5
        if (k < 0 || x > -28) s.beam([x, 6.63, 10.48 * k], [x, 8.72, 9.18 * k], 0.175, jade)
        s.box(x, 7.41, k * (10.58 + span * 0.5), 0.18, 0.31, span, navy)
        for (let a = 0; a < 2; a++) {
          const z = k * (7.9 + a * 0.21)
          s.pipe(
            [
              [x - 2.5, 9.35, z],
              [x - 0.93, 8.87, z],
              [x + 0.82, 8.87, z],
              [x + 2.5, 9.35, z],
            ],
            0.045,
            a ? iron : dark,
            'paint',
            5,
            9,
          )
        }
      }
      for (let i = -6; i <= 6; i++) {
        const x = 7.1 * i
        for (const d of sides) s.rod([x + d * 1.22, 7.06, 6 * k], [x + d * 1.22, 10.28, 6 * k], 0.032, steel)
        lamp(s, x, 7.1, 6 * k, 4.21, i === 3 && k > 0 ? 0xff934e : green)
        if (k > 0 && x < 24 && x > -29) {
          lamp(s, x, 6.38, 16.6, 3.02, 0xffd797)
          s.box(x, 6.99, 16.6, 0.079, 1.17, 0.09, navy)
        }
      }
    }
    for (let j = -9; j <= 9; j++) {
      const x = j * 5
      for (const [u, t, c] of [
        [0, 0.16, navy],
        [0.173, 0.061, 0x518f87],
        [-0.173, 0.061, 0x518f87],
      ]) {
        const path = Array.from({ length: 25 }, (_, i) => roof(i / 24, x + u))
        s.pipe(path, t, c, 'paint', 6, 28)
      }
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * 7.1
      lamp(s, x, 8.79, 0, 4.44, 0xffedc7)
      for (const k of sides) s.rod([x + 1.45 * k, 8.83, 0], [x + 1.45 * k, 10.9, 0], 0.041, iron)
    }
  })
  // One clock suspended over the junction. The hands run in match time.
  s.at([-8.5, 0, -10.5], half, () => {
    clock(s, 0, 6.11, 0)
    s.rod([0, 6.95, 0], [0, 10.72, 0], 0.092, navy)
    for (const k of sides) {
      s.beam([0, 7.36, 0], [4 * k, 8.04, 0], 0.147, navy)
      s.box(k * 2.589, 6.31, 0, 2.82, 0.94, 0.199, navy)
      s.box(k * 2.59, 5.868, 0, 2.84, 0.086, 0.208, k > 0 ? 0xec6530 : jade)
      for (const a of sides)
        s.at([k * 2.59, 6.37, 0.102 * a], a > 0 ? 0 : Math.PI, () => {
          s.sign(k > 0 ? '02   CENTRAL' : '06   HARBOR', 0, 0, 0.026, 2.48, 0.398, enamel)
        })
      for (const d of [1.52, 3.74]) s.rod([k * d, 6.74, 0], [k * d, 9.89, 0], 0.036, iron)
    }
  })
  s.box(10, 7.65, 20.5, 37, 0.23, 20, 0x494457, 'zinc')
  for (let i = 0; i < 7; i++) {
    const x = -7.5 + 5.75 * i
    s.box(x, 7.02, 20.5, 0.27, 0.91, 20.04, navy, 'plate')
    s.box(x, 6.54, 20.5, 0.52, 0.16, 20.04, 0x8f5137)
    for (const k of sides) s.beam([x, 6.37, 20.5], [x, 5.12, 20.5 + k * 8.8], 0.105, iron)
  }
  for (const z of [11.1, 20.5, 29.8]) {
    s.box(10, 5.88, z, 36.94, 0.26, 0.27, dark)
    for (let j = 0; j < 12; j++) {
      s.beam([-8 + j * 3, 5.96, z], [-5 + j * 3, 7.3, z], 0.116, steel)
      s.box(-8 + j * 3, 6.71, z, 0.112, 1.52, 0.14, iron)
    }
    for (const x of [-2, 9, 21]) {
      lamp(s, x, 5.6, z, 4.38, 0xffaf6a)
      s.pool(x, 3.72, z, 0xff7936, 6.32, 2.6)
    }
  }
}
function poster(s: Stage, x: number, y: number, w: number, h: number, route: boolean) {
  s.box(x, y, 0.054, w + 0.168, h + 0.168, 0.108, navy)
  s.box(x, y, 0.119, w + 0.087, h + 0.084, 0.038, silver)
  s.panel(x, y, 0.146, w, h, 0xfff4e9, route ? 'lines' : 'travel')
  s.box(x, y + h * 0.5 + 0.12, 0.174, w + 0.29, 0.146, 0.279, steel)
  s.box(x, y + h * 0.5 + 0.048, 0.228, w, 0.045, 0.153, 0xffe6b7, 'lamp')
  s.pool(x, y + 0.37, 0.72, 0xffe2bc, 2.55, 2.45)
}

function stationWalls(s: Stage) {
  perimeter(s, (w, index, _edge, mid) => {
    const freight = mid.z > 6,
      west = mid.x < -29.5
    const y = west ? 3.3 : 0
    s.box(0, 5.5, -0.28, w, 11, 0.557, freight ? 0xa78e7b : 0xfffaf4, freight ? 'floodwall' : 'ceramic', true)
    s.at([0, y, 0], 0, () => {
      const paint = freight ? 0xc16632 : west ? jade : 0xd4422a
      s.box(0, 0.43, 0.034, w, 0.86, 0.071, navy, 'ceramic')
      s.box(0, 0.108, 0.082, w, 0.198, 0.072, iron)
      s.box(0, 1.01, 0.054, w, 0.263, 0.075, paint)
      s.box(0, 3.27, 0.044, w, 0.49, 0.098, navy)
      s.box(0, 3.604, 0.061, w, 0.116, 0.105, paint)
      if (!west)
        for (const h of [4.66, 4.935, 5.211])
          s.rod([-w * 0.5, h, 0.124], [w * 0.5, h, 0.124], 0.106, h < 4.8 ? 0xaf522d : steel, 'paint', 8)
      const n = Math.max(1, Math.floor(w / 6.51))
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w,
          d = w / n
        s.box(x - d / 2 + 0.195, 2.54, 0.102, 0.19, 5.08, 0.18, jade)
        if ((mid.x === -47.5 && i === 2) || (mid.z === -26.5 && i === 2)) {
          s.box(x, 2.049, 0.101, 5.38, 1.19, 0.118, navy)
          s.sign('LAST STOP', x, 2.08, 0.177, 4.82, 0.837, enamel)
          fixture(s, x, 3.19, 0.12, 2.49, green)
        } else if (freight || mid.x === 47.5 || (index + i) % 4 === 1) {
          const width = Math.min(d - 1.08, 4.7)
          if (width < 1.5) continue
          s.box(x, 1.56, 0.125, width, 3.11, 0.215, dark)
          s.tile(x, 1.5, 0.238, width - 0.22, 3.01, 0xab9f95, 'shutter')
          s.box(x, 2.99, 0.239, width - 0.22, 0.184, 0.08, amber, 'hazard')
          fixture(s, x, 3.34, 0.17, 1.24, freight ? 0xff6c3d : amber)
        } else if (d > 3.1) poster(s, x, 2.125, 2.26, 1.812, index % 2 === 0)
      }
    })
  })
}
function pier(s: Stage, b: Block) {
  const { x, z, top: h, w } = b
  s.cut(x, h / 2, z, w, h, w, 0.095, 0xceddcd, 'ceramic')
  s.cut(x, 0.64, z, w + 0.075, 1.28, w + 0.075, 0.07, jade, 'ceramic')
  s.cut(x, 0.13, z, w + 0.18, 0.26, w + 0.18, 0.09, iron, 'concrete')
  for (const y of [1.298, 1.44, h - 0.274]) s.cut(x, y, z, w + 0.126, 0.092, w + 0.126, 0.09, amber)
  s.cut(x, h - 0.137, z, w + 0.334, 0.274, w + 0.334, 0.11, jade)
  if (h < 5) return
  for (const k of sides) {
    s.beam([x, 6.34, z], [x + 1.63 * k, 7.85, z], 0.217, jade, 0.335)
    if (x === -8.86 || x === 19.14)
      s.at([x, 0, z + k * w * 0.5], k > 0 ? 0 : Math.PI, () => {
        s.box(0, 2.944, 0.03, 0.975, 1.3, 0.09, navy)
        s.sign(z < 0 ? '02' : '06', 0, 3.004, 0.089, 0.746, 0.666, enamel)
        s.box(0, 2.51, 0.09, 0.935, 0.12, 0.027, z < 0 ? 0xff7641 : green, 'lamp')
        fixture(s, 0, 4.07, 0.015, 0.86, 0xffda85)
      })
  }
}

type Shop = 'ticket' | 'news' | 'coffee' | 'closed'
function counter(s: Stage, width: number) {
  const w = Math.min(width * 0.23, 1.09)
  s.cut(-w * 0.63, 1.546, 0.047, w, 0.614, 0.319, 0.038, 0x9e3321, 'metal')
  s.box(-w * 0.63, 1.55, 0.186, w * 0.91, 0.341, 0.061, dark)
  s.box(-w * 0.63, 1.718, 0.229, w * 0.99, 0.083, 0.067, silver)
  for (const side of sides) {
    const x = w * (-0.63 + 0.212 * side)
    s.rod([x, 1.601, 0.201], [x, 1.689, 0.201], 0.065, silver, 'metal', 8)
    s.rod([x, 1.65, 0.208], [x, 1.678, 0.302], 0.027, iron, 'paint', 6)
    for (let j = 0; j < 3; j++) {
      const u = w * 0.87 + j * 0.153
      s.rod([u, 1.241, 0.11 * side], [u, 1.597 - j * 0.064, 0.11 * side], 0.054, enamel, 'paint', 8, 0.069)
    }
  }
  s.box(w * 0.627, 2.19, 0.028, w * 0.96, 0.822, 0.065, 0xa67039, 'wood')
  s.panel(w * 0.627, 2.19, 0.068, w * 0.86, 0.736, 0x757872, 'forms')
  s.box(0, 1.218, 0.13, width, 0.086, 0.37, 0xae7744, 'wood')
}
function office(s: Stage, b: Block, shop: Shop) {
  const { x, z, w, d, top: h } = b
  const ticket = shop === 'ticket'
  s.cut(x, h * 0.5, z, w - 0.157, h, d - 0.157, 0.195, navy)
  s.cut(
    x,
    0.57,
    z,
    w,
    1.14,
    d,
    0.208,
    ticket ? jade : shop === 'coffee' ? 0x793320 : shop === 'closed' ? iron : 0xa64e2b,
    'ceramic',
  )
  s.cut(x, 1.176, z, w + 0.11, 0.124, d + 0.11, 0.215, enamel, 'zinc')
  s.cut(x, 3.114, z, w + 0.276, 0.599, d + 0.276, 0.24, navy)
  s.cut(x, 3.414, z, w + 0.302, 0.145, d + 0.302, 0.246, amber)
  s.cut(x, 2.8, z, w + 0.28, 0.066, d + 0.28, 0.184, 0xffdfa4, 'lamp')
  if (d >= 3.14 && w >= 3.14)
    for (const k of sides) {
      s.cut(x + 0.61 * k, h + 0.045, z - 0.79, 0.988, 0.14, 1.68, 0.04, steel, 'metal')
      s.flat(x + 0.61 * k, h + 0.119, z - 0.79, 0.895, 1.51, 0xbcbdba, 'vent')
    }
  if (w > 2.6 && d > 3.42)
    s.pipe(
      [
        [x - 1.23, h + 0.04, z + 1.6],
        [x + 0.36, h + 0.035, z + 1.61],
        [x + 0.76, h + 0.05, z + 0.28],
      ],
      0.045,
      iron,
    )
  faces(s, b, (length, side, along) => {
    const width = length - 0.585
    const wide = along === b.w > b.d
    if (shop === 'closed' && wide) {
      s.tile(0, 2.012, 0.008, width, 1.49, 0x95a3a9, 'shutter', Math.max(1, Math.round(width / 2)))
      s.box(0, 1.331, 0.032, width, 0.107, 0.058, silver)
      s.box(0, 1.443, 0.089, 0.371, 0.098, 0.072, navy)
      s.box(0, 1.43, 0.129, 0.117, 0.159, 0.035, amber)
      s.panel(0, 3.071, 0.156, width, 0.28, 0x8a9aa7, 'vent')
      return
    }
    if (along && side < 0 && !ticket) {
      poster(s, 0, 1.98, width * 0.64, 1.395, true)
      return
    }
    const n = Math.floor(width / 1.15)
    for (let i = 0; i < n; i++) {
      const l = width / n,
        u = (i + 0.5) * l - width / 2
      s.panel(u, 1.992, -0.051, l - 0.051, 1.45, i === 1 ? 0x8c889a : 0xf5cb9f, 'glass')
      s.box(u - l / 2, 1.992, 0, 0.07, 1.58, 0.113, silver)
      s.box(u, 2.384, 0.008, l, 0.055, 0.103, navy)
      s.box(u, 1.459, 0.025, l - 0.114, 0.397, 0.063, steel, 'grille')
      if (shop === 'news') {
        for (const j of [-1, 0, 1])
          s.panel(u + 0.291 * j, 1.526, 0.064, 0.266, 0.395, 0xfff4e9, (j + i) % 2 ? 'travel' : 'lines')
      } else if (ticket) {
        s.box(u, 1.356, 0.104, 0.253, 0.234, 0.157, dark)
        s.box(u, 1.402, 0.186, 0.15, 0.045, 0.017, green, 'lamp')
      }
    }
    s.box(width * 0.5, 1.992, 0, 0.063, 1.58, 0.113, silver)
    if (shop === 'coffee' && wide && width > 2.98) counter(s, width)
    if (width >= 2.6 && wide && shop !== 'closed')
      s.sign(
        ticket ? 'TICKETS' : shop === 'coffee' ? 'COFFEE' : 'NEWS',
        0,
        3.078,
        0.159,
        Math.min(width * 0.76, 3.21),
        0.36,
        0xffdd89,
      )
    else {
      s.panel(0, 3.07, 0.151, width, 0.32, 0xbebcb4, 'vent')
      s.box(0, 2.793, 0.182, width - 0.33, 0.052, 0.038, 0xffd27e, 'lamp')
    }
    s.pool(0, 2.064, 0.83, 0xffc96c, 3.49, 1.29)
  })
}

function seat(s: Stage, b: Block) {
  s.at([b.x, 0, b.z], b.z > 0 ? 0 : Math.PI, () => {
    const w = b.w
    s.cut(0, 0.244, 0, w, 0.46, b.d, 0.097, navy, 'metal')
    s.cut(0, 0.788, 0.042, w - 0.09, 0.812, 0.24, 0.076, iron)
    for (const k of sides)
      s.at([0, 0, k * 0.134], k > 0 ? 0 : Math.PI, () => {
        for (let j = 0; j < 5; j++) {
          const width = (w - 0.24) / 5,
            x = (j - 2) * width
          const color = b.x > 8 ? 0xd45628 : 0x36a7a9
          s.cut(x, 0.508, 0.236, width - 0.039, 0.138, 0.516, 0.066, color)
          s.cut(x, 0.864, 0.03, width - 0.039, 0.576, 0.142, 0.051, color)
          s.box(x, 0.898, 0.101, width * 0.53, 0.034, 0.016, 0x9cafa6)
          if (j % 2 === 0)
            s.pipe(
              [
                [x - 0.24, 0.5, 0.4],
                [x - 0.24, 0.733, 0.4],
                [x - 0.24, 0.773, 0.28],
                [x - 0.24, 0.771, 0],
              ],
              0.027,
              silver,
            )
        }
      })
    luggage(s, w * 0.25, 0.573, -0.395, 0.1, 0xac5a2a, 0.737)
  })
}

function vending(s: Stage, b: Block) {
  const w = Math.max(b.w, b.d),
    d = Math.min(b.w, b.d)
  s.at([b.x, 0, b.z], b.w > b.d ? 0 : b.x > 0 ? -half : half, () => {
    s.cut(0, b.top / 2, 0, w, b.top, d, 0.103, steel, 'metal')
    for (const k of sides)
      s.at([(k * w) / 2, 0, 0], k * half, () => {
        s.box(0, 0.244, 0.022, d - 0.2, 0.428, 0.052, navy)
        s.box(0, 2.765, 0.024, d - 0.17, 0.177, 0.063, jade)
        s.box(0, 2.944, 0.033, d - 0.16, 0.043, 0.06, amber)
        s.panel(0, 0.882, 0.043, d - 0.44, 0.585, 0x9cafb8, 'vent')
        const width = Math.min(1.78, d - 0.51)
        s.panel(0, 1.926, 0.046, width, 1.254, 0xd2dad3, k > 0 ? 'lines' : 'travel')
        for (const side of sides) s.box(0, 1.926 + side * 0.639, 0.049, width + 0.072, 0.047, 0.061, silver)
      })
    s.at([0, 0, d / 2 - 0.699], 0, () => {
      for (const k of sides) {
        const h = b.top
        s.cut(k * 0.69, h * 0.5, 0, 1.36, h - 0.025, 1.4, 0.093, navy, 'zinc')
        s.panel(k * 0.69, 0.75, -d + 0.682, 0.984, 0.672, silver, 'vent', Math.PI)
        s.panel(k * 0.69, 2.12, -d + 0.682, 0.784, 0.448, steel, 'radio', Math.PI)
        s.box(k * 0.69, 1.42, 0.712, 1.25, 2.38, 0.081, k < 0 ? 0xc23e25 : jade)
        s.panel(k * 0.69, 2.257, 0.759, 1.109, 0.461, 0xffe3c5, 'travel')
        s.box(k * 0.69, 1.441, 0.759, 1.118, 1.035, 0.075, dark)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 5; j++)
            s.box(
              k * 0.69 + (j - 2) * 0.212,
              1.082 + i * 0.24,
              0.821,
              0.146,
              0.175,
              0.067,
              [0x66d9c8, 0xf37845, 0xe6b540, 0xd2d8e6][(i * 3 + j) % 4],
            )
        s.box(k * 0.69, 0.669, 0.758, 0.88, 0.336, 0.039, dark)
        s.box(k * 0.69, 0.766, 0.789, 0.714, 0.052, 0.035, silver)
        s.box(k * 0.69, 2.534, 0.788, 1.14, 0.072, 0.056, 0xffe9c7, 'lamp')
        s.pool(k * 0.69, 1.88, 1.12, 0xffdcb7, 2.38, 2)
      }
    })
  })
}
function concourse(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  if (b.up) {
    shell(s, b, silver, 'plate')
    const span = b.up === 'W' ? d : w
    s.at([x, 0, z], { W: 0, N: -half, S: half, E: Math.PI }[b.up], () => {
      for (let i = 0; i < 28; i++) {
        const u = (i + 0.5) / 28,
          run = 10 * (0.5 - u)
        s.box(run, h * u - 0.035, 0, 0.354, 0.175, span - 0.09, iron, 'metal')
        s.box(run + 0.153, h * u + 0.031, 0, 0.051, 0.058, span - 0.12, i % 4 ? 0xb7b7b4 : amber)
      }
      for (const k of sides) {
        const v = k * (span / 2 - 0.108)
        s.beam([4.91, 0.044, v], [-4.91, h + 0.044, v], 0.184, amber)
        for (let j = 0; j < 5; j++) {
          const u = j / 5 + 0.1
          s.box(10 * (0.5 - u), h * u - 0.149, k * (span / 2 + 0.009), 0.31, 0.122, 0.04, green, 'lamp')
        }
      }
    })
  } else if (b.kind === 'deck') {
    shell(s, b, 0xdaebe1, b.bottom ? 'plate' : 'ceramic')
    for (const k of sides) {
      const u = x + (k * w) / 2
      s.box(u, h - 0.147, z, 0.082, 0.235, d - 0.04, navy)
      s.box(u + k * 0.045, h - 0.099, z, 0.066, 0.058, d - 0.04, amber)
    }
    if (!b.bottom) {
      for (const k of sides) band(s, x + 3.54 + k * 0.18, z, 0.129, d, jade, h + 0.023)
      return
    }
    for (const k of sides) {
      lamp(s, x, h - 0.54, z + k * 1.86, 5.71, 0xffd780)
      s.pool(x, 1.91, z + k * 1.4, 0xffa34e, 4.12, 2.11)
      for (let i = -1; i <= 1; i++)
        s.rod(
          [x - w / 2, h - 0.514, z + k * 2.52 + i * 0.179],
          [x + w / 2, h - 0.514, z + k * 2.52 + i * 0.179],
          0.069,
          i === 1 ? amber : iron,
        )
      s.box(x, h - 0.142, z + (k * d) / 2, w, 0.241, 0.114, navy)
      s.box(x, h - 0.21, z + k * (d / 2 + 0.065), w, 0.12, 0.05, amber, 'hazard')
    }
  } else {
    s.cut(x, h - 0.54, z, w, 1.077, d, 0.058, jade, 'ceramic')
    s.box(x, h - 0.042, z, w + 0.08, 0.115, d + 0.05, silver)
    s.box(x, h - 0.186, z, w + 0.069, 0.084, d + 0.041, amber)
  }
}

function baggage(s: Stage, b: Block) {
  const width = Math.max(b.w, b.d),
    depth = Math.min(b.w, b.d)
  const n = Math.max(2, Math.floor(width / 0.59))
  const rand = sequence(121 + Math.abs(Math.round(9 * b.x)))
  s.at([b.x, 0, b.z], b.d > b.w ? half : 0, () => {
    s.cut(0, 0.276, 0, width, 0.18, depth, 0.102, steel, 'plate')
    for (const k of sides) {
      const x = k * (width / 2 - 0.081),
        z = depth / 2 - 0.091
      s.pipe(
        [
          [x, 0.345, -z],
          [x, 1.092, -z],
          [x, 1.144, 0],
          [x, 1.092, z],
          [x, 0.345, z],
        ],
        0.042,
        silver,
      )
      for (const a of sides) {
        s.rod([x * 0.9, 0.163, a * (z - 0.118)], [x * 0.9, 0.163, a * z], 0.158, dark, 'metal', 10)
        s.rod([x * 0.9, 0.163, a * (z + 0.003)], [x * 0.9, 0.163, a * (z + 0.023)], 0.066, steel)
      }
    }
    for (let i = 0; i < n; i++)
      for (const k of sides) {
        const u = ((i + 0.5 - n * 0.5) * (width - 0.25)) / n
        luggage(
          s,
          u,
          0.37,
          k * depth * 0.233,
          (rand() - 0.5) * 0.33,
          [0xc4633d, 0x983d27, 0x3b4659, 0x9a7957, 0x227475][Math.floor(rand() * 5)],
          0.67 + rand() * 0.13,
        )
      }
    s.flat(0, 0.017, 0, width + 0.31, depth + 0.98, 0x182131, 'shade')
  })
}

// Closed parcel offices and the last conveyor in the service hall.
function parcel(s: Stage, b: Block) {
  const { x, z, top: h, w, d } = b
  s.cut(x, h * 0.5, z, w - 0.14, h, d - 0.14, 0.19, iron, 'brick')
  s.cut(x, h - 0.22, z, w + 0.11, 0.38, d + 0.11, 0.164, navy)
  s.box(x, h - 0.33, z, w + 0.144, 0.112, d + 0.144, amber)
  s.cut(x, 0.32, z, w, 0.64, d, 0.1, navy, 'plate')
  faces(s, b, l => {
    if (l < 4.75) {
      s.panel(0, 2.08, 0.009, l * 0.62, 1.78, silver, 'vent')
      return
    }
    const span = Math.min(l - 0.6, 9.78)
    s.box(0, 1.76, 0.003, span, 2.36, 0.113, 0x191c2a)
    for (let j = 0, n = Math.floor(span / 0.423); j < n; j++)
      s.box(
        ((j + 0.5) / n - 0.5) * span,
        1.921,
        0.078,
        span / n - 0.023,
        1.88,
        0.092,
        j % 2 ? 0x424350 : 0x464853,
        'metal',
      )
    s.box(0, 2.923, 0.064, span, 0.134, 0.126, amber, 'hazard')
    s.box(0, 0.872, 0.061, span, 0.196, 0.38, navy, 'metal')
    for (let i = 0, n = Math.floor(span / 0.176); i < n; i++) {
      const u = ((i + 0.5) / n - 0.5) * span
      s.rod([u, 0.982, -0.014], [u, 0.982, 0.24], 0.076, silver, 'zinc', 8)
    }
    for (const a of sides) fixture(s, span * 0.33 * a, 3.16, 0.034, 1.56, 0xffc578)
    luggage(s, span * 0.17, 1.042, 0.111, 0.09, 0x84542c, 0.78)
    luggage(s, span * 0.17 - 0.58, 1.04, 0.125, 0.03, 0x47727a, 0.75)
  })
}
function track(s: Stage, length: number) {
  paving(s, 0, 0, length, 4.5, 'metal', 0x68707b, 0.012)
  for (const k of sides) {
    band(s, 0, 2.44 * k, length, 0.32, amber, 0.014)
    band(s, 0, 2.73 * k, length, 0.107, navy, 0.013)
    band(s, 0, 0.95 * k, length, 0.131, silver, 0.049)
    for (let j = 0; j < length; j++) {
      const x = j - length / 2 + 0.5
      if (k === 1) band(s, x, 0, 0.235, 3.1, 0x453d36, 0.025)
      for (const side of sides) s.box(x + side * 0.163, 0.025, k * 2.45, 0.12, 0.017, 0.158, 0xffdb92)
    }
  }
}

function serviceTrack(s: Stage) {
  // Continuous ballast, crossties and a tactile edge the full length of
  // the freight platform. The raised bed is solid even between trains.
  const x = trainX
  s.box(x, 0.191, 17, 3.6, 0.382, 27, 0x343940, 'floodwall')
  for (let j = 0; j < 32; j++) {
    const z = 3.94 + j * 0.842
    s.box(x, 0.427, z, 3.26, 0.093, 0.24, 0x564439, 'wood')
    for (const side of sides) {
      s.box(x + side * 1.285, 0.478, z, 0.41, 0.051, 0.196, iron)
      s.box(x + side * 2.183, 0.034, z, 0.225, 0.022, 0.488, 0xffdc83)
    }
  }
  for (const d of sides) {
    s.box(x + d * 1.266, 0.52, 17, 0.114, 0.143, 26.98, silver, 'metal')
    s.box(x + d * 1.725, 0.463, 17, 0.145, 0.217, 27, iron)
    s.box(x + d * 1.792, 0.313, 17, 0.023, 0.128, 26.98, amber, 'hazard')
    band(s, x + d * 2.175, 17, 0.447, 26.99, amber, 0.021)
    band(s, x + d * 2.55, 17, 0.102, 26.99, navy, 0.025)
  }
  s.at([x, 0, 30.5], Math.PI, () => {
    s.box(0, 2.206, 0.417, 5.165, 4.44, 0.18, 0x0b121a)
    s.box(0, 4.359, 0.451, 5.56, 0.461, 0.594, steel, 'plate')
    s.box(0, 4.275, 0.777, 5.05, 0.139, 0.079, amber, 'hazard')
    for (const i of sides) {
      s.box(i * 2.495, 2.094, 0.535, 0.343, 4.187, 0.477, iron, 'plate')
      s.box(i * 2.275, 2.236, 0.639, 0.125, 3.874, 0.121, navy)
      s.box(i * 2.44, 2.88, 0.858, 0.457, 0.85, 0.327, dark)
      for (const j of sides)
        s.rod(
          [i * 2.44, 2.88 + j * 0.17, 1],
          [i * 2.44, 2.88 + j * 0.17, 1.088],
          0.133,
          j === 1 ? 0xff4820 : 0x5d443c,
          j === 1 ? 'beacon' : 'paint',
          10,
        )
      s.panel(i * 2.44, 3.05, 1.1, 1.74, 1.74, 0xff4819, 'glow')
    }
  })
}

export function metro(s: Stage) {
  // Place light sources before baking the walls and trains.
  for (let i = -6; i <= 6; i++) {
    const x = i * 7.1
    const y = x < -29 ? 8.71 : 5.66
    for (const z of [-23.6, -17, -9, -2.25, 4.8]) {
      s.lamp(x, y, z)
      if (i % 2 === 0) s.pool(x, y - 2.31, z, z < -10 ? 0x41fada : 0xffb869, 4.82, 1.28)
    }
  }
  for (const x of [-5, 2, 9, 16, 23]) for (const z of [11.1, 19.5, 27.2]) s.lamp(x, 5.52, z)
  s.lamp(-3, 2.52, 3.5)
  vault(s)
  stationWalls(s)
  paving(s, 0, 0, 95, 61, 'tile', 0xb4c8bd)
  paving(s, 10, 20.5, 37, 20, 'concrete', 0xc99865, 0.009)
  s.at([7, 0, -23.3], 0, () => track(s, 57))
  serviceTrack(s)
  for (const k of sides) {
    band(s, 3, -16.8 + k * 0.18, 67, 0.12, k > 0 ? jade : 0xe57437, 0.016)
    band(s, 10 + k * 0.18, 11.75, 0.12, 37.5, k > 0 ? jade : 0xe57437, 0.018)
    band(s, -18, 0.94 + k * 0.153, 23, 0.102, k > 0 ? jade : 0xe57437, 0.016)
  }
  const rand = sequence(361)
  for (const b of s.plan.blocks) {
    const { x, z, w, d, bottom: y, model } = b
    if (b.kind === 'edge' || model === 'terminal' || model === 'track') continue
    if (model === 'carriage') {
      if (d > w) s.at([x, 0, z], half, () => carriage(s, { ...b, x: 0, z: 0, w: d, d: w }))
      else carriage(s, b)
    } else if (model === 'kiosk') {
      if (!y && Math.max(w, d) > 7) parcel(s, b)
      else {
        const shop: Shop = y
          ? w < 3
            ? 'ticket'
            : w > d
              ? 'closed'
              : 'news'
          : x < -19
            ? 'coffee'
            : z > 0
              ? 'closed'
              : x < 0
                ? 'news'
                : 'closed'
        s.at([0, y, 0], 0, () => office(s, { ...b, bottom: 0, top: b.top - y }, shop))
      }
    } else if (model === 'pier') {
      if (d > 4) s.box(x, b.top / 2, z, w, b.top, d, navy, 'ceramic')
      else pier(s, b)
    } else if (model === 'seat') {
      if (w > d) seat(s, b)
      else s.at([x, 0, z], half, () => seat(s, { ...b, x: 0, z: 0, w: d, d: w }))
    } else if (model === 'cabinet') vending(s, b)
    else if (model === 'cases') baggage(s, b)
    else concourse(s, b)
    if (model === 'seat' || model === 'kiosk' || model === 'cabinet') {
      for (let i = 0; i < 6; i++) {
        const u = x + (rand() - 0.5) * 4.7,
          v = z + (rand() < 0.5 ? 1 : -1) * (d / 2 + 0.14 + rand())
        s.flat(
          u,
          y + 0.032 + i * 0.002,
          v,
          0.257,
          0.378,
          0xdfe1d1,
          rand() < 0.4 ? 'lines' : 'forms',
          rand() * 6,
        )
      }
    }
  }
}
