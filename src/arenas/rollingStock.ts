import type { Block } from '../maps/plan.ts'
import { Stage, half, sides } from './stage.ts'
import { dark, steel } from './structure.ts'

const rubber = 0x171922
const cream = 0xe4ddbb
const silver = 0xabb6bc
const trim = 0xecb654
const doorStep = 0.38

// Model the near half of each car. The far windows stay opaque so a
// defender can never see a target through solid train collision.
function cabin(s: Stage, width: number, lit: boolean, paint: number) {
  s.box(0, 2.073, -1.604, width, 1.614, 0.083, rubber)
  for (let i = -2; i <= 2; i++) {
    const u = i * 2.466
    s.panel(u, 2.04, -1.559, 2.468, 1.55, lit ? 0xf5c08d : 0x706972, 'cabinGlass')
    s.box(u, 2.691, -1.491, 2.456, 0.222, 0.108, lit ? cream : steel)
    s.box(u, 2.622, -1.4, 2.229, 0.061, 0.101, lit ? 0xffe0a3 : 0x353b42, 'lamp')
  }
  for (const k of sides) {
    s.box(k * (width / 2 - 0.01), 2.105, -0.83, 0.193, 1.522, 1.734, cream)
    s.box(k * 3.904, 2.11, -1.423, 1.783, 1.389, 0.114, dark, 'zinc')
    for (const a of sides) {
      s.box(k * 3.904 + a * 0.415, 2.146, -1.346, 0.714, 0.867, 0.066, rubber)
      s.panel(k * 3.904 + a * 0.415, 2.146, -1.306, 0.606, 0.788, lit ? 0xc5b899 : 0x766e64, 'windscreen')
    }
  }
  s.rod([-6.2, 2.483, -0.513], [6.2, 2.483, -0.513], 0.03, lit ? 0xf6cd76 : steel)
  for (const u of [-5.091, -2.995, -0.212, 2.856, 5.149]) {
    s.rod([u, 1.32, -0.513], [u, 2.79, -0.513], 0.035, lit ? 0xf6cd76 : steel)
    s.rod([u, 2.43, -0.513], [u, 2.54, -0.513], 0.053, dark)
  }
  for (let j = -6; j <= 6; j++) {
    const x = j * 0.898 + 0.23
    if (j % 4 !== 0) {
      s.box(x, 2.341, -0.51, 0.044, 0.26, 0.049, lit ? cream : steel)
      s.ring(x, 2.121, -0.505, 0.107, 0.023, lit ? 0xffc660 : steel, false, 'paint', 9)
    }
    if (Math.abs(j) === 4 || Math.abs(j) === 5) continue
    s.cut(x, 1.496, -1.234, 0.861, 0.39, 0.181, 0.067, lit ? paint : dark)
    s.box(x, 1.689, -1.214, 0.788, 0.062, 0.133, lit ? 0xb8996c : steel)
  }
}

function carriageSide(s: Stage, b: Block, paint: number, lit: boolean) {
  const width = b.w - 0.58
  cabin(s, width, lit, paint)
  s.box(0, 1.172, -0.05, width, 0.565, 0.1, paint)
  s.box(0, 0.729, -0.037, width, 0.65, 0.089, paint)
  for (const y of [0.54, 0.71, 0.88]) s.box(0, y, 0.03, width - 0.08, 0.042, 0.05, 0xc1b893, 'metal')
  s.box(0, 1.14, 0.008, width, 0.09, 0.045, trim)
  s.box(0, 1.493, 0.011, width, 0.133, 0.05, cream)
  s.box(0, 2.694, 0.011, width, 0.217, 0.05, cream)
  // Pillars and gaskets frame real openings. No repeated flat image at
  // the glass surface, even when following the train lengthwise.
  for (const x of [0, -1.373, 1.373, -2.78, 2.78, -5.056, 5.056, -6.219, 6.219])
    s.box(x, 2.067, -0.016, Math.abs(x) > 2 ? 0.328 : 0.198, 1.154, 0.121, cream)
  s.box(0, 2.894, 0.009, width, 0.22, 0.06, paint)
  s.box(0, 3.044, 0.015, width, 0.054, 0.08, trim)
  for (const j of [-5.63, -2.06, -0.689, 0.689, 2.06, 5.63]) {
    const w = Math.abs(j) > 5 ? 1.01 : 1.23
    for (const k of sides) {
      s.box(j + k * (w / 2 + 0.011), 2.087, 0.058, 0.084, 1.216, 0.096, silver)
      s.box(j + k * (w / 2 - 0.024), 2.087, 0.115, 0.071, 1.167, 0.054, rubber)
      s.box(j, 2.087 + k * 0.594, 0.058, w + 0.093, 0.07, 0.098, silver)
      s.box(j, 2.087 + k * 0.542, 0.114, w, 0.069, 0.058, rubber)
    }
    s.panel(j, 2.087, 0.133, w - 0.109, 1.023, 0xd4edff, 'trainWindow')
    s.box(j, 2.46, 0.15, w, 0.041, 0.033, dark)
    s.box(j, 1.493, 0.116, w + 0.105, 0.067, 0.104, silver)
    if (lit) s.panel(j, 2.1, 0.217, 2.18, 1.63, 0x5c3919, 'glow')
  }
  for (const sign of sides) {
    const x = 4.006 * sign
    s.box(x, 0.96, 0.054, 2.18, 1.19, 0.12, rubber)
    s.box(x, 2.817, 0.054, 2.18, 0.306, 0.12, rubber)
    for (const edge of [-1.027, 0, 1.027]) s.box(x + edge, 2.116, 0.054, 0.153, 1.223, 0.117, rubber)
    for (const k of sides) {
      const u = x + k * 0.51
      s.box(u, 1.009, 0.126, 0.971, 1.121, 0.054, silver, 'zinc')
      s.box(u, 2.804, 0.126, 0.971, 0.227, 0.054, silver, 'zinc')
      for (const side of sides) {
        s.box(u + side * 0.425, 2.13, 0.124, 0.119, 1.126, 0.059, silver, 'zinc')
        s.box(u + side * 0.366, 2.13, 0.165, 0.048, 1.18, 0.048, rubber)
        s.box(u, 2.13 + side * 0.551, 0.167, 0.722, 0.071, 0.05, rubber)
      }
      s.panel(u, 2.13, 0.193, 0.694, 1.055, 0xb5d3ef, 'trainWindow')
      s.box(u, 2.441, 0.209, 0.716, 0.031, 0.041, steel)
      s.box(u, 1.213, 0.182, 0.925, 0.113, 0.053, paint)
      s.box(x + k * 0.087, 1.274, 0.214, 0.044, 0.365, 0.077, rubber)
      s.box(x + k * 0.087, 1.274, 0.258, 0.031, 0.292, 0.031, silver)
    }
    s.box(x, doorStep, 0.135, 2.28, 0.095, 0.23, dark, 'plate')
    s.box(x, doorStep, 0.253, 2.28, 0.043, 0.017, trim)
    s.box(x, 3.054, 0.066, 0.64, 0.157, 0.125, rubber)
    s.box(x, 3.052, 0.143, 0.5, 0.082, 0.042, lit ? 0xff7c28 : 0x4a2322, 'lamp')
    s.box(sign * 5.63, 1.344, 0.042, 0.6, 0.15, 0.045, cream)
  }
  s.ring(0, 1.305, 0.087, 0.194, 0.034, cream, false, 'paint', 14)
  s.box(0, 1.305, 0.122, 0.54, 0.077, 0.054, cream)
}

function driver(s: Stage, paint: number, forward: boolean, line: string) {
  s.cut(0, 1.708, -0.266, 3.42, 2.75, 0.532, 0.182, paint)
  s.box(0, 2.19, 0.011, 3.075, 1.46, 0.079, rubber)
  for (const k of sides) {
    s.panel(k * 0.771, 2.049, 0.056, 1.345, 0.967, 0xb2d9f2, 'windscreen')
    s.beam([k * 0.208, 1.592, 0.075], [k * 1.207, 2.03, 0.103], 0.034, dark)
    s.box(k * 0.746, 1.46, 0.065, 1.492, 0.048, 0.067, cream)
    s.rod([k * 1.168, 0.934, -0.05], [k * 1.168, 0.934, 0.089], 0.223, dark, 'paint', 12)
    const beam = forward ? 0xffe7aa : 0xea3826
    s.rod([k * 1.168, 0.934, 0.09], [k * 1.168, 0.934, 0.127], 0.157, beam, 'lamp', 12)
    s.panel(k * 1.168, 0.934, 0.145, 1.68, 1.68, beam, 'glow')
    s.pool(k * 1.168, 0.76, 0.628, beam, 2.76, 1.33)
    s.box(k * 1.525, 1.07, 0.022, 0.061, 0.626, 0.042, cream)
  }
  s.box(0, 2.753, 0.084, 1.9, 0.353, 0.091, 0x0e1620)
  s.sign(line, 0, 2.749, 0.132, 1.71, 0.292, 0xffbe59)
  for (let j = 0; j < 4; j++) s.box(0, 0.836 + j * 0.089, 0.064, 1.307, 0.046, 0.075, rubber)
  s.cut(0, 0.399, -0.075, 3.32, 0.27, 0.419, 0.117, dark, 'plate')
  s.box(0, 0.291, 0.12, 0.541, 0.253, 0.278, steel)
  s.box(0, 0.32, 0.269, 0.378, 0.146, 0.04, rubber)
}

export function carriage(s: Stage, b: Block) {
  const { x, z, w, d } = b
  const paint = z < 0 ? 0xd04429 : 0x0f9996
  const lit = x * z > 0 || z < 0
  s.at([x, 0, z], 0, () => {
    s.cut(0, 0.878, 0, w - 0.211, 1.052, d - 0.311, 0.29, cream, 'paint')
    s.cut(0, 2.936, 0, w - 0.211, 0.452, d - 0.311, 0.29, cream, 'paint')
    s.cut(0, 0.266, 0, w - 0.685, 0.529, d - 0.592, 0.198, rubber, 'metal')
    s.cut(0, 3.181, 0, w - 0.2, 0.315, d - 0.165, 0.293, silver, 'zinc', 0.1)
    for (let i = -2; i <= 2; i++) {
      s.cut(i * 2.385, 3.461, 0, 1.96, 0.265, 1.977, 0.1, steel, 'zinc')
      s.flat(i * 2.385, 3.597, 0, 1.748, 1.637, 0xb9c5d6, 'vent')
    }
    for (const k of sides) {
      s.rod([-w / 2 + 0.474, 3.367, k * 1.232], [w / 2 - 0.474, 3.367, k * 1.232], 0.061, steel)
      s.at([0, 0, k * (d / 2 - 0.107)], k > 0 ? 0 : Math.PI, () => carriageSide(s, b, paint, lit))
      s.at([k * (w / 2 - 0.07), 0, 0], k * half, () =>
        driver(s, paint, k * z < 0, z < 0 ? '02   CENTRAL' : '06   HARBOR'),
      )
      for (const a of sides) {
        s.box(k * 4, 0.25, a * 1.57, 2.78, 0.42, 0.26, dark, 'plate')
        for (const j of sides) {
          s.rod(
            [4 * k + j * 0.88, 0.254, 1.48 * a],
            [4 * k + j * 0.88, 0.254, 1.767 * a],
            0.228,
            steel,
            'metal',
            12,
          )
          s.rod([4 * k + j * 0.88, 0.254, 1.77 * a], [4 * k + j * 0.88, 0.254, 1.795 * a], 0.132, dark)
        }
      }
      if (lit) for (const u of [-4.3, 0, 4.3]) s.pool(u, 1.56, k * 2.34, 0xff883d, 3.55, 4.4)
    }
    s.flat(0, 0.021, 0, w + 2.32, d + 2.8, 0x211f27, 'shade')
  })
}

export function luggage(s: Stage, x: number, y: number, z: number, angle: number, color: number, scale = 1) {
  s.at([x, y, z], angle, () => {
    const u = scale
    s.cut(0, 0.416 * u, 0, 0.627 * u, 0.729 * u, 0.347 * u, 0.053 * u, color, 'paint', 0.043 * u)
    for (const k of sides) {
      s.box(0.204 * k * u, 0.418 * u, 0, 0.054 * u, 0.753 * u, 0.359 * u, rubber)
      s.rod([0.23 * u * k, 0.074 * u, -0.104 * u], [0.23 * u * k, 0.074 * u, 0.105 * u], 0.065 * u, dark)
      s.rod([0.138 * k * u, 0.788 * u, 0], [0.138 * k * u, 1.112 * u, 0], 0.016 * u, silver)
    }
    s.box(0, 1.112 * u, 0, 0.32 * u, 0.054 * u, 0.058 * u, rubber)
    s.box(0.073 * u, 0.564 * u, 0.186 * u, 0.132 * u, 0.093 * u, 0.014 * u, cream)
  })
}
