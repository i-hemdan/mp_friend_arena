import { Stage, sides } from './stage.ts'
import { dark, steel } from './structure.ts'
import { clockHands, shade } from './hardware.ts'
import { sequence } from './weathering.ts'

const olive = 0x666a53,
  cream = 0xe4d1a6,
  brass = 0xa98349

// The hand truck is parked flush against the end of a load. Its toe plate
// and wheels fit within the stand-off already provided by the player hull.
export function dolly(s: Stage) {
  const paint = 0xc14c22
  shade(s, 0, 0.21, 1.41, 0.719)
  s.cut(0, 0.042, 0.189, 0.627, 0.063, 0.34, 0.04, 0x807772, 'plate')
  s.rod([-0.369, 0.151, 0.123], [0.369, 0.151, 0.123], 0.043, steel)
  for (const k of sides) {
    const u = k * 0.209
    s.rod([k * 0.259, 0.147, 0.14], [k * 0.375, 0.147, 0.14], 0.146, 0x201d1d, 'paint', 14)
    s.rod([k * 0.374, 0.147, 0.14], [k * 0.386, 0.147, 0.14], 0.091, 0xb9996e, 'paint', 12)
    s.rod([k * 0.386, 0.147, 0.14], [k * 0.413, 0.147, 0.14], 0.041, steel, 'paint', 6)
    s.rod([u, 0.045, 0.149], [u, 1.285, 0.089], 0.039, paint)
    s.pipe(
      [
        [u, 1.281, 0.088],
        [u, 1.399, 0.096],
        [u, 1.475, 0.146],
        [u, 1.467, 0.256],
      ],
      0.039,
      paint,
      'paint',
      6,
      8,
    )
    s.rod([u, 1.471, 0.177], [u, 1.46, 0.308], 0.048, dark)
    s.beam([u, 0.145, 0.22], [u, 0.587, 0.136], 0.053, steel)
    s.box(u, 0.176, 0.191, 0.086, 0.256, 0.04, paint)
  }
  for (let i = 0; i < 4; i++) {
    s.box(0, 0.236 + i * 0.323, 0.129 - i * 0.014, 0.427, 0.068, 0.051, paint)
    s.box(0, 0.223 + i * 0.323, 0.156 - i * 0.014, 0.257, 0.023, 0.013, 0x8b3922)
  }
  s.box(0, 0.931, 0.092, 0.382, 0.15, 0.068, paint)
  s.box(0, 0.924, 0.132, 0.178, 0.081, 0.018, cream)
}

// Short splinters and a loose steel band where the stacks were broken down.
export function packing(s: Stage, seed: number) {
  const rand = sequence(seed)
  s.flat(0, 0.008, 0, 2.676, 1.667, 0x603527, 'dirt', 0.324)
  for (let j = 0; j < 16; j++) {
    const x = (rand() - 0.5) * 2.131,
      z = rand() * 0.812
    s.at([x, 0, z], (rand() - 0.5) * 1.532, () => {
      const l = 0.065 + 0.628 * rand() ** 2
      s.box(0, 0.016 + rand() * 0.011, 0, l, 0.023, 0.017 + l * 0.111, j % 3 ? 0xcd9354 : 0x7e4728, 'wood')
    })
  }
  s.pipe(
    [
      [-0.837, 0.021, -0.066],
      [-0.452, 0.047, 0.264],
      [0.384, 0.034, 0.273],
      [0.607, 0.065, 0.524],
      [0.382, 0.074, 0.741],
      [0.093, 0.041, 0.577],
      [0.267, 0.027, 0.16],
    ],
    0.016,
    0x4d382d,
    'paint',
    5,
    20,
  )
}

// The dispatch offices have a clocking machine near one doorway and a
// rugged handset on the other side of the building.
export function punchClock(s: Stage, x: number) {
  s.at([x, 1.536, 0.065], 0, () => {
    s.cut(0, 0, 0, 0.409, 0.681, 0.176, 0.037, olive)
    s.rod([0, 0.097, 0.061], [0, 0.097, 0.118], 0.173, 0x3e3426, 'paint', 16)
    s.rod([0, 0.097, 0.115], [0, 0.097, 0.129], 0.143, 0xf0dfba, 'paint', 16)
    clockHands(s, 0, 0.097, 0.134, 0.143, 17)
    s.box(0, -0.19, 0.094, 0.32, 0.079, 0.061, dark)
    s.box(0, -0.266, 0.136, 0.356, 0.041, 0.097, brass)
    s.box(0.369, -0.069, 0.011, 0.263, 0.688, 0.061, 0x342826)
    for (let i = 0; i < 7; i++) {
      const v = i * 0.087 - 0.312
      if (i !== 3) s.box(0.366, v, 0.067, 0.157, 0.131, 0.028, i % 3 ? cream : 0xcdb172)
      s.box(0.371, v - 0.048, 0.083, 0.231, 0.04, 0.037, 0x784d37)
    }
    s.rod([0, 0.323, -0.011], [0, 1.612, -0.011], 0.027, steel)
  })
}

export function handset(s: Stage, x: number) {
  s.at([x, 1.48, 0.064], 0, () => {
    s.cut(0, 0, 0, 0.48, 0.651, 0.188, 0.038, 0xb78f38)
    s.box(0.061, 0, 0.093, 0.211, 0.419, 0.016, 0x403b35)
    s.box(0.059, 0.142, 0.115, 0.176, 0.093, 0.024, cream)
    for (const j of [-1, 0, 1])
      for (const i of [-1, 0, 1])
        s.box(0.064 + j * 0.051, i * 0.054 - 0.063, 0.114, 0.041, 0.048, 0.026, 0xd1c4b7)
    s.pipe(
      [
        [-0.176, 0.16, 0.141],
        [-0.193, 0.082, 0.195],
        [-0.193, -0.118, 0.195],
        [-0.171, -0.194, 0.141],
      ],
      0.037,
      dark,
    )
    for (const a of sides) s.rod([-0.172, 0.188 * a, 0.053], [-0.172, 0.188 * a, 0.191], 0.067, dark)
    s.pipe(
      [
        [-0.159, -0.199, 0.161],
        [-0.271, -0.483, 0.135],
        [-0.212, -0.71, 0.132],
        [0.011, -0.731, 0.113],
        [0.114, -0.366, 0.034],
      ],
      0.014,
      dark,
      'paint',
      5,
    )
    s.rod([0.16, -1.446, 0], [0.16, -0.293, 0], 0.033, steel)
  })
}

// Screw-down stops at blind ends of the two short sidings. Kept below
// step height so the end of a rail is traversable on foot.
export function wheelStops(s: Stage, x: number, z: number, heading: number) {
  s.at([x, 0, z], heading, () => {
    for (const a of sides) {
      const u = 0.66 * a
      s.box(u, 0.094, 0, 0.278, 0.107, 0.645, 0x473831)
      s.box(u, 0.191, -0.138, 0.247, 0.179, 0.129, 0xa76326)
      for (const k of sides) {
        s.beam([u + k * 0.081, 0.123, 0.271], [u + k * 0.081, 0.25, -0.103], 0.072, 0xde8c26)
        s.rod([u + k * 0.094, 0.131, 0.258], [u + k * 0.094, 0.178, 0.258], 0.035, dark, 'paint', 6)
      }
      shade(s, u, 0, 0.587, 0.929)
    }
  })
}

export function fireBottle(s: Stage, x: number) {
  s.at([x, 1.126, 0.131], 0, () => {
    s.box(0, 0.154, -0.113, 0.335, 0.617, 0.069, 0x782a1c)
    s.rod([0, -0.347, 0.012], [0, 0.203, 0.012], 0.124, 0xd82913, 'paint', 12)
    s.rod([0, 0.203, 0.012], [0, 0.281, 0.012], 0.123, 0xa61d12, 'paint', 12, 0.051)
    s.rod([0, 0.281, 0.012], [0, 0.362, 0.012], 0.04, brass)
    s.box(0.053, 0.365, 0.023, 0.192, 0.041, 0.062, dark)
    s.box(0.054, 0.391, 0.023, 0.188, 0.023, 0.047, 0xb12f15)
    s.rod([0, -0.065, 0.012], [0, 0.081, 0.012], 0.125, 0xe6dcb6, 'paint', 12)
    s.box(0, -0.222, 0.112, 0.266, 0.063, 0.062, steel)
    s.pipe(
      [
        [-0.039, 0.333, 0.013],
        [-0.184, 0.309, 0.052],
        [-0.19, 0.137, 0.053],
        [-0.174, -0.242, 0.047],
      ],
      0.021,
      dark,
      'paint',
      6,
    )
  })
}
