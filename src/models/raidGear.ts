import type { Rank } from '../raids.ts'
import { raiders, type Role } from '../holdout.ts'
import { Kit, XAXIS, ZAXIS, dark, iron, edge, rubber } from './kit.ts'

const sides = [-1, 1]
const enamel = 0xa32a24

// All helmets use the same eye pivot as the underlying operative. Keep the
// sight slit at eye level and the bulk of the shell inside the head target.
export function helmet(role: Role, rank: Rank, phase = 1) {
  const k = new Kit(),
    tint = raiders[role].tint
  const heavy = role === 'heavy' || role === 'warden'
  const boss = role === 'warden'
  if (rank === 'captain') {
    // A raised brass comb and the angled shoulder are visible from behind
    // a low wall, even if the officer happens to carry a regular's rifle.
    for (const side of sides) {
      k.box(0xffc451, [side * 0.062, 0.172, 0.001], [0.047, 0.078, 0.236], [-0.098, 0, side * -0.1])
      k.box(0xffe195, [side * 0.062, 0.197, -0.121], [0.05, 0.032, 0.022], [0, 0, 0], 'glow')
    }
    k.box(0xc95e1b, [0, 0.196, 0.056], [0.078, 0.067, 0.198], [-0.19, 0, 0])
    k.box(0xffbe36, [0, 0.104, -0.147], [0.205, 0.041, 0.061], [-0.37, 0, 0])
  }
  if (role === 'runner') {
    k.loft(
      tint,
      [
        [0.056, 0.129, 0.145],
        [0.106, 0.12, 0.129],
        [0.112, 0.11, 0.12],
      ],
      12,
    )
    k.box(tint, [0, 0.063, -0.12], [0.217, 0.018, 0.133], [-0.11, 0, 0])
    for (const sign of sides) {
      k.tube(tint, [sign * 0.175, -0.01, 0], 0.045, 0.018, XAXIS, 8)
      k.tube(rubber, [sign * 0.187, -0.01, 0], 0.026, 0.01, XAXIS, 8)
    }
    return k.finish()
  }
  const shell = boss
    ? phase === 3
      ? iron
      : enamel
    : role === 'heavy'
      ? iron
      : role === 'breacher'
        ? 0xba4120
        : dark
  const size = heavy ? 1.13 : 1
  k.loft(
    shell,
    [
      [0.045, 0.148 * size, 0.164 * size],
      [0.112, 0.142 * size, 0.15 * size],
      [0.169, 0.094 * size, 0.119 * size],
      [0.182, 0.066 * size, 0.09 * size],
    ],
    10,
    'paint',
  )
  k.box(rubber, [0, 0.061, -0.15], [0.235, 0.033, 0.046])
  k.box(tint, [0, 0.073, -0.175], [0.218, 0.014, 0.009])
  for (const sign of sides) {
    k.tube(shell, [sign * 0.173, 0.015, 0], 0.087, 0.033, XAXIS, 8)
    k.tube(tint, [sign * 0.193, 0.019, 0], 0.047, 0.011, XAXIS, 8)
    k.box(tint, [sign * 0.047, 0.128, 0.122 * size], [0.057, 0.021, 0.027], [-0.55, 0, 0], 'glow')
  }
  if (role === 'marksman') {
    // Ceramic monocular on a hinged rail, and a radio whip.
    k.box(iron, [-0.058, 0.065, -0.138], [0.044, 0.138, 0.073], [0.17, 0, 0])
    k.tube(dark, [-0.063, 0.005, -0.185], 0.063, 0.144, ZAXIS, 10)
    k.tube(edge, [-0.063, 0.005, -0.25], 0.056, 0.022, ZAXIS, 10)
    k.tube(0x582488, [-0.063, 0.005, -0.264], 0.05, 0.009, ZAXIS, 10, 'glow')
    k.tube(tint, [-0.063, 0.005, -0.27], 0.034, 0.006, ZAXIS, 10, 'glow')
    k.tube(iron, [0.164, 0.136, 0.074], 0.008, 0.214, [0.13, 0, -0.09], 6)
    k.ball(tint, [0.173, 0.245, 0.088], [0.012, 0.014, 0.012], 'glow')
  }
  if (heavy || role === 'breacher') {
    // Vented respirator and wraparound face plate with a narrow optic.
    k.box(rubber, [0, -0.02, -0.15], [0.238, 0.129, 0.044])
    k.box(tint, [0, 0.006, -0.175], [0.208, boss ? 0.018 : 0.033, 0.012], [0, 0, 0], 'glow')
    k.box(shell, [0, -0.092, -0.155], [0.164, 0.112, 0.061], [0.22, 0, 0])
    for (let i = -2; i <= 2; i++)
      k.box(rubber, [i * 0.026, -0.098, -0.186], [0.014, 0.063, 0.011], [0.22, 0, 0])
    for (const sign of sides) {
      k.box(shell, [sign * 0.112, -0.061, -0.087], [0.07, 0.154, 0.124], [0.15, -sign * 0.34, sign * 0.26])
      k.tube(dark, [sign * 0.104, -0.105, -0.151], 0.046, 0.081, [Math.PI / 2, -sign * 0.32, 0], 8)
      k.tube(iron, [sign * 0.118, -0.105, -0.193], 0.037, 0.019, ZAXIS, 8)
      if (boss && phase < 3) {
        k.box(iron, [sign * 0.103, 0.135, -0.009], [0.043, 0.133, 0.212], [0, 0, sign * 0.16])
        k.box(tint, [sign * 0.103, 0.157, -0.118], [0.022, 0.065, 0.01], [0, 0, sign * 0.16], 'glow')
      }
    }
  }
  return k.finish()
}

export function greave(role: Role) {
  const k = new Kit()
  const boss = role === 'warden'
  k.loft(
    dark,
    [
      [-0.287, 0.109, 0.124],
      [-0.178, 0.13, 0.129],
      [-0.081, 0.131, 0.123],
    ],
    8,
    'paint',
  )
  k.box(boss ? enamel : iron, [0, -0.175, -0.111], [0.178, 0.21, 0.047], [0.073, 0, 0])
  k.box(rubber, [0, -0.136, -0.143], [0.133, 0.073, 0.016])
  k.box(raiders[role].tint, [0, -0.127, -0.154], [0.101, 0.021, 0.008])
  for (const sign of sides)
    k.box(iron, [sign * 0.092, -0.188, -0.083], [0.043, 0.169, 0.059], [0, -sign * 0.47, 0])
  return k.finish()
}

export function armor(role: Role, rank: Rank, phase = 1) {
  const k = new Kit(),
    tint = raiders[role].tint
  const heavy = role === 'heavy' || role === 'warden'
  const boss = role === 'warden'
  if (heavy) {
    // Overlapping collar, shoulder plates and a power pack read from the rear.
    k.loft(
      dark,
      [
        [0.32, 0.245, 0.209],
        [0.48, 0.306, 0.225],
        [0.579, 0.265, 0.189],
        [0.61, 0.182, 0.154],
      ],
      10,
      'paint',
    )
    k.box(rubber, [0, 0.416, 0.222], [0.364, 0.426, 0.161])
    k.box(iron, [0, 0.448, 0.305], [0.31, 0.254, 0.042])
    for (let i = 0; i < 5; i++) k.box(dark, [0, 0.37 + i * 0.035, 0.33], [0.217, 0.018, 0.018])
    for (const sign of sides) {
      const x = sign * (boss ? 0.269 : 0.245)
      if (phase === 3) {
        k.box(iron, [x * 0.81, 0.474, 0.019], [0.117, 0.173, 0.324], [0, 0, -sign * 0.38])
        for (let i = 0; i < 4; i++)
          k.box(
            i === 3 ? 0xffca81 : 0xff4521,
            [sign * 0.089, 0.35 + i * 0.062, -0.219],
            [0.139, 0.029, 0.044],
            [0, -sign * 0.3, sign * 0.13],
            'glow',
          )
        continue
      }
      k.box(boss ? enamel : iron, [x, 0.52, 0], [0.208, 0.175, 0.342], [0, 0, -sign * 0.29])
      k.box(dark, [x, 0.56, 0], [0.221, 0.124, 0.33], [0, 0, -sign * 0.34])
      k.box(tint, [x, 0.611, 0], [0.184, 0.033, 0.326], [0, 0, -sign * 0.34])
      k.box(tint, [x, 0.534, -0.178], [0.142, 0.035, 0.013], [0, 0, -sign * 0.34], 'glow')
      k.box(enamel, [sign * 0.106, 0.429, -0.197], [0.165, 0.151, 0.047], [0, -sign * 0.26, sign * 0.11])
      k.box(tint, [sign * 0.054, 0.463, -0.229], [0.113, 0.033, 0.012], [0, 0, sign * 0.43], 'glow')
      k.tube(dark, [sign * 0.177, 0.423, 0.26], 0.056, 0.417, [0, 0, 0], 8)
      k.tube(tint, [sign * 0.177, 0.547, 0.26], 0.06, 0.051, [0, 0, 0], 8, 'glow')
      if (boss && phase === 1) {
        k.box(enamel, [sign * 0.214, 0.614, 0.174], [0.113, 0.31, 0.146], [0.31, 0, -sign * 0.21])
        k.box(tint, [sign * 0.246, 0.765, 0.215], [0.105, 0.045, 0.145], [0.31, 0, -sign * 0.21], 'glow')
        k.box(iron, [sign * 0.203, 0.603, 0.085], [0.096, 0.298, 0.069], [0.31, 0, -sign * 0.21])
      }
    }
  } else if (role === 'marksman') {
    k.loft(
      0x55435e,
      [
        [0.383, 0.263, 0.209],
        [0.528, 0.277, 0.18],
        [0.622, 0.19, 0.169],
      ],
      10,
      'cloth',
    )
    for (const s of sides)
      k.box(tint, [s * 0.117, 0.523, -0.157], [0.098, 0.025, 0.026], [0, -s * 0.42, s * 0.27], 'glow')
  } else if (role === 'breacher') {
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.043
      k.tube(tint, [x, 0.399 + x * 0.49, -0.194], 0.019, 0.091, [0, 0, 0.45], 7)
      k.tube(0xf7bf63, [x - 0.019, 0.441 + x * 0.49, -0.194], 0.02, 0.019, [0, 0, 0.45], 7)
    }
  } else {
    for (const s of sides)
      k.box(tint, [0.144 * s, 0.521, -0.152], [0.065, 0.037, 0.026], [0, 0, -s * 0.16], 'glow')
  }
  if (rank === 'captain') {
    const gold = 0xffb634
    // Keep the signaling shoulder free. The high pauldron sits on the
    // weapon side, with paired chevrons on the chest and radio pack.
    for (const j of [0, 1, 2]) {
      const x = 0.29 - 0.041 * j
      k.box(dark, [x, 0.426 + j * 0.082, 0.024], [0.183, 0.137, 0.369], [0, 0, -0.37])
      k.box(gold, [x + 0.016, 0.46 + j * 0.082, 0.019], [0.195, 0.089, 0.381], [0, 0, -0.37])
    }
    k.box(iron, [0.069, 0.441, 0.216], [0.285, 0.378, 0.127])
    k.tube(dark, [0.19, 0.69, 0.24], 0.011, 0.362, [0, 0, -0.136], 7)
    for (const sign of sides) {
      for (const y of [0.404, 0.48]) {
        k.box(0xffcf59, [sign * 0.079, y, -0.199], [0.154, 0.039, 0.032], [0, 0, sign * -0.44], 'glow')
        k.box(gold, [0.062 + sign * 0.065, y, 0.286], [0.147, 0.041, 0.027], [0, 0, sign * -0.44], 'glow')
      }
    }
  } else if (rank === 'recruit') {
    k.loft(
      0xf6832d,
      [
        [0.52, 0.192, 0.215],
        [0.586, 0.217, 0.196],
        [0.63, 0.157, 0.149],
      ],
      8,
      'cloth',
    )
    for (const kx of [-1, 1])
      k.box(0xea741f, [kx * 0.103, 0.439, 0.201], [0.084, 0.313, 0.04], [0.158, 0, -kx * 0.36], 'cloth')
  }
  if (!heavy)
    for (const s of sides) k.box(tint, [s * 0.145, 0.432, 0.167], [0.047, 0.164, 0.036], [0, 0, -s * 0.21])
  return k.finish()
}
