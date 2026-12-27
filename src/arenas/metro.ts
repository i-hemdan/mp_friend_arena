import * as T from 'three'
import { Stage, half, sides, type XYZ } from './stage.ts'
import { paving, band, sheet } from './detail.ts'
import { sequence } from './weathering.ts'
import { dark, steel, faces, shell, fixture } from './structure.ts'
import { carriage, luggage } from './rollingStock.ts'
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

// A shallow barrel roof over the platforms; exposed steel ribs sit in
// front of a second layer of acoustical baffles and hanging lights.
function vault(s: Stage) {
  const radius = 10.5
  const roof = (t: number, x: number): XYZ => [
    x,
    6.7 + 3.3 * Math.sin(t * Math.PI),
    radius * Math.cos(t * Math.PI),
  ]
  sheet(s, 36, 24, (u, v) => roof(v, 29.5 - 59 * u), 0x788f99, 'shutter', false, 16)
  for (const side of sides) {
    s.box(0, 6.79, 14.54 * side, 59, 0.22, 8.12, iron, 'plate')
    s.box(0, 6.5, 10.52 * side, 59, 0.68, 0.34, jade)
    for (const [i, y] of [6.08, 5.8, 5.5].entries())
      s.rod(
        [-29.45, y, side * 10.88],
        [29.45, y, side * 10.88],
        0.125,
        i === 1 ? 0xb75d30 : steel,
        'paint',
        10,
      )
    for (const z of [2.1, 4.1, 8.4]) {
      const h = 6.7 + Math.sqrt(1 - (z / radius) ** 2) * 3.3
      s.box(0, h - 0.23, side * z, 59, 0.28, 0.2, navy, 'metal')
    }
    for (const n of [0, 1, 2]) {
      const z = (7.7 + n * 0.169) * side,
        y = 8.25 - n * 0.113
      for (let j = 0; j < 12; j++) {
        const x = j * 4.8 - 28.8
        s.pipe(
          [
            [x, y, z],
            [x + 1.44, y - 0.293, z],
            [x + 3.1, y - 0.339, z],
            [x + 4.8, y, z],
          ],
          0.03,
          n === 1 ? 0x805232 : dark,
          'paint',
          5,
          8,
        )
        if (!n) s.rod([x, y - 0.44, z], [x, y + 0.9, z], 0.04, iron)
      }
    }
    s.box(0, 7.94, 4.1 * side, 59, 0.55, 0.64, jade)
    s.box(0, 7.605, 4.1 * side, 59, 0.09, 0.805, 0x6eada2)
    for (let i = -4; i <= 4; i++) {
      const x = 7 * i
      for (const k of sides)
        s.rod([x + k * 1.25, 6.49, 6 * side], [x + k * 1.25, 9.46, 6 * side], 0.026, steel)
      lamp(s, x, 6.6, 6 * side, 4.19, i * side === 2 ? 0x867758 : green)
      lamp(s, x, 5.72, 16.54 * side, 2.46, 0xffcf86)
      s.box(x, 6.172, 16.54 * side, 0.093, 0.914, 0.087, steel)
    }
  }
  for (let j = 0; j < 13; j++) {
    const x = j * 4.8 - 28.8
    for (const [u, t, c] of [
      [0, 0.167, navy],
      [0.17, 0.058, 0x508888],
      [-0.17, 0.058, 0x508888],
    ]) {
      const path = Array.from({ length: 25 }, (_, i) => roof(i / 24, x + u))
      s.pipe(path, t, c, 'paint', 6, 28)
    }
    for (const k of sides) {
      s.box(x, 6.548, k * 14.45, 0.185, 0.32, 8, navy)
      s.beam([x, 5.9, k * 18.28], [x, 6.625, k * 17.136], 0.12, steel)
      s.beam([x, 5.88, k * 10.4], [x, 7.805, k * 9.18], 0.135, jade)
    }
  }
  for (let i = -4; i <= 4; i++) {
    lamp(s, i * 7, 8.13, 0, 4.4, 0xffedc7)
    for (const side of sides) s.rod([i * 7 + side * 1.45, 8.16, 0], [i * 7 + side * 1.45, 10, 0], 0.031, iron)
  }
  // Departures clock facing both ends of the station.
  for (const x of [-14, 12.5])
    s.at([x, 0, 0], half, () => {
      clock(s, 0, 6.27, 0)
      s.rod([0, 7.09, 0], [0, 9.99, 0], 0.082, navy)
      for (const k of sides) {
        s.beam([0, 7.49, 0], [4.03 * k, 8.04, 0], 0.13, navy)
        s.box(k * 2.589, 6.384, 0, 2.82, 0.94, 0.199, navy)
        s.box(k * 2.59, 5.945, 0, 2.84, 0.086, 0.208, k > 0 ? 0xec6530 : jade)
        for (const a of sides)
          s.at([k * 2.59, 6.43, 0.102 * a], a > 0 ? 0 : Math.PI, () => {
            s.sign(k > 0 ? '02   CENTRAL' : '06   HARBOR', 0, 0, 0.026, 2.48, 0.398, enamel)
          })
        for (const d of [1.52, 3.74]) s.rod([k * d, 6.8, 0], [k * d, 8, 0], 0.034, iron)
      }
    })
}

function poster(s: Stage, x: number, y: number, w: number, h: number, route: boolean) {
  s.box(x, y, 0.054, w + 0.168, h + 0.168, 0.108, navy)
  s.box(x, y, 0.119, w + 0.087, h + 0.084, 0.038, silver)
  s.panel(x, y, 0.146, w, h, 0xfff4e9, route ? 'lines' : 'travel')
  s.box(x, y + h * 0.5 + 0.12, 0.174, w + 0.29, 0.146, 0.279, steel)
  s.box(x, y + h * 0.5 + 0.048, 0.228, w, 0.045, 0.153, 0xffe6b7, 'lamp')
  s.pool(x, y + 0.37, 0.72, 0xffe2bc, 2.55, 2.45)
}

function walls(s: Stage, b: Block) {
  shell(s, b, 0xfaf2e6, 'ceramic')
  faces(
    s,
    b,
    (w, side, across) => {
      const color = (across ? side : b.x) < 0 ? 0xc4462b : jade
      s.box(0, 0.44, 0.036, w, 0.88, 0.07, navy, 'ceramic')
      s.box(0, 0.114, 0.105, w, 0.219, 0.097, iron)
      s.box(0, 1.02, 0.058, w, 0.281, 0.08, color)
      s.box(0, 3.32, 0.041, w, 0.49, 0.099, navy)
      s.box(0, 3.66, 0.052, w, 0.115, 0.103, color)
      for (const y of [4.66, 4.935, 5.211])
        s.rod([-w * 0.49, y, 0.15], [w * 0.49, y, 0.15], 0.116, y < 4.8 ? 0xa44d2d : steel, 'paint', 8)
      if (across) {
        for (let j = -3; j <= 3; j++) {
          const x = j * 8
          s.box(x - 3.36, 3.18, 0.097, 0.17, 6.39, 0.18, jade)
          s.box(x - 3.36, 4.95, 0.31, 0.25, 0.99, 0.084, dark)
          if (!j) {
            s.box(x, 2.012, 0.102, 5.38, 1.103, 0.111, navy)
            s.sign('LAST STOP', x, 2.045, 0.177, 4.84, 0.836, enamel)
            fixture(s, x, 3.21, 0.12, 2.49, green)
          } else if (Math.abs(j) === 2) {
            s.box(x, 1.55, 0.136, 4.06, 3.1, 0.181, dark)
            s.tile(x, 1.514, 0.233, 3.75, 2.952, silver, 'shutter', 1, 1.24)
            fixture(s, x, 3.32, 0.17, 1.26, amber)
          } else poster(s, x, 2.153, 2.26, 1.938, j * side > 0)
        }
      } else {
        for (const k of sides) {
          s.box(k * 12.7, 2.418, 0.134, 5.32, 4.84, 0.265, navy)
          s.tile(k * 12.7, 2.275, 0.275, 4.9, 4.54, 0x516474, 'shutter', 2, 1.3)
          s.box(k * 12.7, 4.62, 0.305, 5.39, 0.238, 0.15, amber, 'hazard')
          fixture(s, k * 12.7, 4.96, 0.26, 1.41, 0xff6d46)
          poster(s, k * 6.73, 2.143, 2.13, 1.914, k < 0)
          s.box(2.14 * k, 1.57, 0.123, 4.07, 3.14, 0.232, dark)
          s.tile(2.14 * k, 1.55, 0.244, 3.873, 3.06, 0x978e84, 'shutter')
        }
        s.box(0, 4.49, 0.184, 8.77, 1.28, 0.365, navy)
        s.sign('LAST STOP', 0, 4.46, 0.385, 7.45, 1.04, 0xffecad)
        s.box(0, 4.98, 0.344, 8.47, 0.074, 0.129, green, 'lamp')
        s.pool(0, 4.58, 1.38, green, 6.38, 2.19)
      }
    },
    true,
  )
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
    if (b.x === -3 || b.x === 15)
      s.at([x, 0, z + k * w * 0.5], k > 0 ? 0 : Math.PI, () => {
        s.box(0, 2.944, 0.03, 0.975, 1.3, 0.09, navy)
        s.sign(z < 0 ? '02' : '06', 0, 3.004, 0.089, 0.746, 0.666, enamel)
        s.box(0, 2.51, 0.09, 0.935, 0.12, 0.027, z < 0 ? 0xff7641 : green, 'lamp')
        fixture(s, 0, 4.07, 0.015, 0.86, 0xffda85)
      })
  }
}

function office(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  const ticket = x < 0
  s.cut(x, h * 0.5, z, w - 0.157, h, d - 0.157, 0.195, navy)
  s.cut(x, 0.57, z, w, 1.14, d, 0.208, ticket ? jade : 0xa64e2b, 'ceramic')
  s.cut(x, 1.176, z, w + 0.11, 0.124, d + 0.11, 0.215, enamel, 'zinc')
  s.cut(x, 3.114, z, w + 0.276, 0.599, d + 0.276, 0.24, navy)
  s.cut(x, 3.414, z, w + 0.302, 0.145, d + 0.302, 0.246, amber)
  s.cut(x, 2.8, z, w + 0.28, 0.066, d + 0.28, 0.184, 0xffdfa4, 'lamp')
  for (const k of sides) {
    s.cut(x + 0.61 * k, h + 0.045, z - 0.79, 0.988, 0.14, 1.68, 0.04, steel, 'metal')
    s.flat(x + 0.61 * k, h + 0.119, z - 0.79, 0.895, 1.51, 0xbcbdba, 'vent')
  }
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
      if (!ticket) {
        for (const j of [-1, 0, 1])
          s.panel(u + 0.291 * j, 1.526, 0.064, 0.266, 0.395, 0xfff4e9, (j + i) % 2 ? 'travel' : 'lines')
      } else {
        s.box(u, 1.356, 0.104, 0.253, 0.234, 0.157, dark)
        s.box(u, 1.402, 0.186, 0.15, 0.045, 0.017, green, 'lamp')
      }
    }
    s.box(width * 0.5, 1.992, 0, 0.063, 1.58, 0.113, silver)
    if (!along) s.sign(ticket ? 'TICKETS' : 'NEWS', 0, 3.078, 0.159, width * 0.76, 0.36, 0xffdd89)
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
  s.at([b.x, 0, b.z], b.x > 0 ? -half : half, () => {
    for (const k of sides) {
      const h = b.top
      s.cut(k * 0.69, h * 0.5, 0, 1.36, h, b.w, 0.093, navy, 'zinc')
      s.panel(k * 0.69, 0.75, -b.w / 2 - 0.006, 0.984, 0.672, silver, 'vent', Math.PI)
      s.panel(k * 0.69, 2.12, -b.w / 2 - 0.006, 0.784, 0.448, steel, 'radio', Math.PI)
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
}

function concourse(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  if (b.up) {
    shell(s, b, silver, 'plate')
    for (let i = 1; i <= 30; i++) {
      const u = i / 30
      s.box(x + w * (0.5 - u), h * u - 0.026, z, 0.292, 0.094, d - 0.117, iron, 'metal')
      s.box(x + w * (0.5 - u) + 0.107, h * u + 0.017, z, 0.038, 0.059, d - 0.13, i % 5 ? 0xb6b4a9 : amber)
    }
    for (const k of sides) {
      const v = z + k * 1.879
      s.beam([x + 4.91, 0.028, v], [x - 4.91, h + 0.028, v], 0.186, amber)
      for (let j = 0; j < 5; j++) {
        const u = j / 5 + 0.1
        s.box(x + w * (0.5 - u), h * u - 0.146, z + k * 2.016, 0.31, 0.122, 0.036, green, 'lamp')
      }
    }
  } else if (b.kind === 'deck') {
    shell(s, b, 0xc5d0c9, 'ceramic')
    for (const k of sides) {
      s.box(x + k * (w / 2 + 0.01), h - 0.14, 0, 0.08, 0.235, d, navy)
      s.box(x + k * (w / 2 + 0.045), h - 0.099, 0, 0.066, 0.058, d, amber)
      lamp(s, x, h - 0.49, k * 3.56, 4.784, 0xffffff)
      s.pool(x, 2.03, k * 3.6, 0x7ffbe6, 4.51, 1.43)
    }
  } else {
    s.cut(x, h - 0.54, z, w, 1.077, d, 0.058, jade, 'ceramic')
    s.box(x, h - 0.042, z, w + 0.08, 0.115, d + 0.05, silver)
    s.box(x, h - 0.186, z, w + 0.069, 0.084, d + 0.041, amber)
  }
}

function baggage(s: Stage, b: Block) {
  s.at([b.x, 0, b.z], half, () => {
    s.cut(0, 0.276, 0, b.d, 0.18, b.w, 0.102, steel, 'plate')
    for (const k of sides) {
      s.pipe(
        [
          [k * 1.41, 0.345, -0.592],
          [k * 1.421, 1.122, -0.596],
          [k * 1.421, 1.182, 0],
          [k * 1.421, 1.122, 0.596],
          [k * 1.41, 0.345, 0.592],
        ],
        0.045,
        silver,
      )
      for (const a of sides) {
        s.rod([k * 1.24, 0.163, a * 0.483], [k * 1.24, 0.163, a * 0.592], 0.158, dark, 'metal', 10)
        s.rod([k * 1.24, 0.163, a * 0.595], [k * 1.24, 0.163, a * 0.615], 0.066, steel)
      }
    }
    for (let i = -2; i <= 2; i++) {
      luggage(
        s,
        i * 0.507,
        0.37,
        -0.4,
        0.078 * i,
        [0xaa6333, 0xa73b26, 0x424650, 0x9a7957, 0x2e7675][i + 2],
        0.789,
      )
      luggage(
        s,
        i * 0.507,
        0.37,
        0.315,
        -0.151 * i,
        [0x434563, 0x438e7a, 0x84542c, 0xbd492c, 0xa77851][i + 2],
        0.783,
      )
    }
    s.flat(0, 0.018, 0, b.d + 0.3, b.w + 0.97, 0x182131, 'shade')
  })
}

export function metro(s: Stage) {
  for (let i = -4; i <= 4; i++) {
    if (i % 2 === 0) s.lamp(i * 7, 8, 0)
    for (const k of sides) {
      if (i * k !== 2) s.lamp(i * 7, 6.45, k * 6)
      if (i % 2 !== 0) s.lamp(i * 7, 5.51, k * 16.49)
      s.pool(i * 7, 3.21, k * 7.16, i * k === 2 ? 0xff7543 : 0x41fada, 4.45, 1.52)
    }
  }
  vault(s)
  paving(s, 0, 0, 59, 21.1, 'tile', 0xadbdb5)
  for (const k of sides) {
    paving(s, 0, k * 12.7, 59, 4.3, 'metal', 0x6c737c)
    paving(s, 0, k * 16.675, 59, 3.65, 'concrete', 0xbba693)
    band(s, 0, 10.084 * k, 59, 0.36, amber)
    band(s, 0, 9.709 * k, 59, 0.112, navy)
    band(s, 0, 15.046 * k, 59, 0.186, amber)
    for (const v of [-0.95, 0.95]) band(s, 0, 12.7 * k + v, 59, 0.131, silver, 0.027)
    for (let j = -28; j <= 28; j++) {
      band(s, j, 12.7 * k, 0.23, 3.11, 0x453d36, 0.012)
      for (const side of sides) s.box(j + side * 0.163, 0.014, 10.09 * k, 0.117, 0.026, 0.153, 0xfed686)
    }
    for (const u of [1.17, 1.35, 4.81])
      band(s, 0, k * u, 59, u === 1.35 ? 0.06 : 0.125, u > 4 ? 0xded5b7 : k > 0 ? jade : 0xe57437)
  }
  for (const b of s.plan.blocks) {
    if (b.kind === 'edge') walls(s, b)
    else if (b.model === 'carriage') carriage(s, b)
    else if (b.model === 'kiosk') office(s, b)
    else if (b.model === 'pier') pier(s, b)
    else if (b.model === 'seat') seat(s, b)
    else if (b.model === 'cabinet') vending(s, b)
    else if (b.model === 'cases') baggage(s, b)
    else concourse(s, b)
  }
  const rand = sequence(361)
  for (const p of s.plan.blocks)
    if (p.model === 'seat' || p.model === 'kiosk' || p.model === 'cabinet') {
      for (let i = 0; i < 6; i++) {
        const u = p.x + (rand() - 0.5) * 4.7,
          v = p.z + (rand() < 0.5 ? 1 : -1) * (p.d / 2 + 0.12 + rand())
        s.flat(u, 0.028 + i * 0.002, v, 0.257, 0.378, 0xdfe1d1, rand() < 0.4 ? 'lines' : 'forms', rand() * 6)
      }
    }
}
