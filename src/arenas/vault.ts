import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, half, sides } from './stage.ts'
import { faces, shell, dark, brass, steel, team } from './structure.ts'
import { along, bolts, clockHands, mug, paper, shade, wheel } from './hardware.ts'
import { records, seal } from './records.ts'
import { heist, strongroomFace } from './heist.ts'
import { sequence } from './weathering.ts'

const bronze = 0xc3a577,
  gilt = 0xffeeac,
  bronzeDark = 0x47372a
const stone = 0xdad0b9,
  enamel = 0x154c3c,
  iron = 0x424549

function sconce(s: Stage, x: number, y: number, z: number, height = 0.69) {
  s.box(x, y, z, 0.243, height, 0.098, bronzeDark)
  s.rod([x, y - height * 0.43, z + 0.045], [x, y + height * 0.43, z + 0.045], 0.097, 0xffdb87, 'lamp', 10)
  for (const a of sides) {
    s.box(x, y + height * 0.45 * a, z + 0.067, 0.256, 0.065, 0.19, bronze, 'brass')
    s.box(x + 0.065 * a, y, z + 0.125, 0.014, height * 0.9, 0.032, bronzeDark)
  }
  s.panel(x, y, z + 0.174, 1.6, 2.4, 0xffb746, 'glow')
  s.pool(x, y - 0.12, z + 0.42, 0xffad54, 2.6, 2.8)
}

// The bank's original opal ceiling light survived the fluorescent retrofit.
// A narrow matching inlay surrounds the central equipment socket.
function crossing(s: Stage) {
  const y = s.plan.height
  s.rod([0, y - 0.35, 0], [0, y - 0.205, 0], 2.026, bronzeDark, 'paint', 16, 2.155)
  s.rod([0, y - 0.395, 0], [0, y - 0.341, 0], 1.966, gilt, 'brass', 16)
  s.rod([0, y - 0.466, 0], [0, y - 0.383, 0], 1.882, 0x244036, 'blued', 16, 1.925)
  s.rod([0, y - 0.497, 0], [0, y - 0.462, 0], 1.744, 0xfee8af, 'lamp', 16)
  s.rod([0, y - 0.564, 0], [0, y - 0.483, 0], 1.065, bronzeDark, 'paint', 16, 1.148)
  s.rod([0, y - 0.59, 0], [0, y - 0.562, 0], 1.017, gilt, 'brass', 16)
  s.rod([0, y - 0.662, 0], [0, y - 0.58, 0], 0.914, 0xfff7da, 'lamp', 16, 0.981)
  s.rod([0, y - 0.691, 0], [0, y - 0.66, 0], 0.356, bronzeDark, 'paint', 16, 0.42)
  s.rod([0, y - 0.747, 0], [0, y - 0.685, 0], 0.209, gilt, 'brass', 16, 0.315)
  for (let i = 0; i < 16; i++)
    s.at([0, 0, 0], (i * Math.PI) / 8, () => {
      s.box(0, y - 0.507, 1.421, 0.062, 0.045, 0.728, bronzeDark)
      if (i % 2 === 0) {
        s.box(0, y - 0.667, 0.606, 0.044, 0.023, 0.594, bronzeDark)
        for (const k of sides) s.box(k * 0.104, y - 0.505, 1.583, 0.019, 0.024, 0.312, bronzeDark)
      }
      s.box(0, 0.009, 1.422, 0.043, 0.006, i % 4 === 0 ? 0.279 : 0.107, bronze, 'brass')
    })
  s.mesh(new T.PlaneGeometry(6.3, 6.3).rotateX(half).translate(0, y - 0.759, 0), 0xffd688, 'glow')
  for (const [r, width] of [
    [1.228, 0.044],
    [1.605, 0.023],
    [1.671, 0.067],
  ])
    s.mesh(new T.RingGeometry(r, r + width, 32).rotateX(-half).translate(0, 0.011, 0), bronze, 'brass')
}

// The detached leaf sits against the right pier on its damaged hinges.
function safeDoor(s: Stage) {
  s.at([3.76, 1.91, -16.61], 0, () => {
    s.rod([0, 0, -0.09], [0, 0, 0.078], 1.9, 0x262627, 'blued', 48)
    for (const [r, z, tint] of [
      [1.905, 0.095, 0x161716],
      [1.895, 0.122, 0x908f81],
      [1.875, 0.144, 0x453d34],
      [1.86, 0.16, 0xb9b1a2],
      [1.77, 0.181, 0x181d1a],
      [1.696, 0.205, 0xaab3a4],
      [1.64, 0.216, 0x46484a],
      [1.44, 0.223, 0x323539],
      [0.81, 0.246, 0x17191a],
      [0.73, 0.303, 0x999b96],
      [0.67, 0.324, 0x393834],
      [0.53, 0.34, bronze],
      [0.48, 0.359, 0x68645d],
    ])
      s.rod([0, 0, 0.04], [0, 0, z], r, tint, 'paint', 48)
    bolts(s, 0, 0, 0.16, 1.835, 36, 0.048, 0x383531)
    bolts(s, 0, 0, 0.325, 0.603, 16, 0.031, gilt)
    s.ring(0, 0, 0.229, 1.56, 0.027, gilt, false, 'brass', 48)
    s.ring(0, 0, 0.235, 1.35, 0.024, 0x767267, false, 'paint', 40)
    for (let i = 0; i < 10; i++)
      s.at(
        [0, 0, 0],
        0,
        () => {
          s.box(0, 1.099, 0.257, 0.246, 0.816, 0.067, 0x131517)
          s.rod([0, 0.685, 0.303], [0, 1.468, 0.303], 0.09, gilt, 'brass', 10)
          for (const p of [0.818, 1.4]) {
            s.box(0, p, 0.305, 0.314, 0.154, 0.14, iron)
            s.rod([-0.113, p, 0.376], [-0.113, p, 0.4], 0.032, bronze, 'paint', 6)
            s.rod([0.113, p, 0.376], [0.113, p, 0.4], 0.032, bronze, 'paint', 6)
            s.box(0, p, 0.38, 0.182, 0.154, 0.064, bronze, 'brass')
          }
        },
        (i * Math.PI) / 5,
      )
    wheel(s, 0, 0, 0.511, 0.409, 0xf6bf5b, 6)
    for (const k of sides) {
      const cy = k * 1.061
      s.cut(-1.9, cy, 0.25, 0.647, 0.511, 0.399, 0.071, steel, 'blued')
      s.rod([-2.068, cy - 0.41, 0.379], [-2.068, cy + 0.41, 0.379], 0.149, 0xa8987f, 'paint', 12)
      for (const a of sides)
        s.rod([-2.068, cy + 0.31 * a, 0.379], [-2.068, cy + 0.39 * a, 0.379], 0.17, bronze, 'brass', 12)
      s.box(-1.697, cy, 0.174, 0.712, 0.59, 0.301, bronzeDark, 'blued')
    }
    s.box(1.682, -0.02, 0.241, 0.519, 0.858, 0.181, iron)
    for (const y of [0.193, -0.193]) {
      s.rod([1.682, y, 0.327], [1.682, y, 0.411], 0.157, 0xe9bc84, 'paint', 20)
      s.rod([1.682, y, 0.412], [1.682, y, 0.474], 0.11, iron, 'paint', 16)
    }
    s.pool(0, 1.4, 1.5, 0xffc474, 3.4, 3.2)
  })
}

function clock(s: Stage, x: number, y: number, z: number, r: number) {
  s.rod([x, y, z - 0.035], [x, y, z + 0.026], r * 1.188, 0x312721, 'paint', 32)
  s.rod([x, y, z + 0.026], [x, y, z + 0.052], r, 0xffe6b7, 'lamp', 32)
  s.ring(x, y, z + 0.042, r * 1.064, r * 0.095, brass, false, 'brass')
  for (let i = 0; i < 12; i++)
    s.at(
      [x, y, z + 0.061],
      0,
      () => {
        s.box(0, 0.853 * r, 0, 0.055 * r, (i % 3 ? 0.12 : 0.211) * r, 0.013, 0x19161a)
      },
      (i * Math.PI) / 6,
    )
  clockHands(s, x, y, z + 0.066, r, 10)
  s.rod([x, y, z + 0.06], [x, y, z + 0.086], r * 0.081, bronzeDark)
}

// Opposite the breached safe, a cage lift and an analog clock anchor the
// records aisle. Short runs of brass inlay echo the trim on the pillars.
function lift(s: Stage) {
  s.at([0, 0, s.plan.halfZ], Math.PI, () => {
    s.box(0, 1.91, 0.065, 4.2, 3.82, 0.12, 0xd5c8a7, 'marble')
    s.box(0, 1.54, 0.13, 3.41, 3.08, 0.064, 0x131515)
    for (const k of sides) {
      s.box(k * 0.786, 1.46, 0.162, 1.548, 2.92, 0.042, 0x948b78, 'blued')
      s.tile(k * 0.786, 1.762, 0.19, 1.32, 1.92, 0xf4ddac, 'grille', 1, 2)
      s.box(k * 0.1, 1.201, 0.212, 0.055, 0.483, 0.1, bronze, 'brass')
      for (const x of [1.66, 1.94]) s.box(k * x, 1.554, 0.18, 0.049, 3.11, 0.086, gilt, 'brass')
      sconce(s, k * 2.318, 2.108, 0.075, 1.081)
    }
    clock(s, 0, 3.529, 0.165, 0.456)
    s.box(0, 0.017, 0.158, 3.766, 0.035, 0.349, 0x574633, 'blued')
    for (const t of [0, 1, 2]) s.box(0, 0.036, 0.153 + t * 0.066, 3.5, 0.012, 0.021, 0xb6986c, 'brass')
    for (const k of sides) {
      s.flat(k * 0.61, 0.008, 1.414, 0.162, 2.809, 0x342820, 'tread', k * 0.038)
      s.flat(k * 0.58, 0.009, 1.724, 1.526, 1.637, 0x31251c, 'scuff', k * 0.719)
    }
    for (const y of [3.1, 3.173, 3.791]) s.box(0, y, 0.149, 4.25, 0.045, 0.083, gilt, 'brass')
    for (const i of [-1, 1])
      s.box(
        1.794,
        1.42 + i * 0.087,
        0.188,
        0.077,
        0.073,
        0.054,
        i > 0 ? 0xffbf5b : 0xb57331,
        i > 0 ? 'lamp' : 'paint',
      )
    s.pool(0, 2.7, 1.5, 0xffdda5, 4.3, 1.34)
  })
}

const nextTag = new WeakMap<Stage, number>()
function deposit(s: Stage, w: number, h: number, x: number, y: number, z: number) {
  const n = Math.max(1, Math.round(w / 1.68))
  s.box(x, y, z, w + 0.106, h + 0.151, 0.09, 0x1c201d)
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w
    const width = w / n - 0.06
    s.tile(u, y, z + 0.049, width, h, 0xfff3ce, 'lockers')
    for (let j = 1; j < 8; j++) s.box(u, y + h * (j / 8 - 0.5), z + 0.052, width, 0.011, 0.018, bronzeDark)
    for (let j = 1; j < 4; j++) s.box(u + width * (j / 4 - 0.5), y, z + 0.053, 0.014, h, 0.021, bronzeDark)
    let serial = nextTag.get(s) ?? 0
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 4; col++) {
        const px = u + width * ((col + 0.508) / 4 - 0.5)
        const py = y + h * (0.5 - (row + 0.253) / 8)
        const plate = new T.PlaneGeometry(width * 0.134, h * 0.041)
        const uv = plate.attributes.uv
        for (let j = 0; j < uv.count; j++)
          uv.setXY(j, ((serial % 32) + uv.getX(j)) / 32, 1 - (Math.floor(serial / 32) + 1 - uv.getY(j)) / 32)
        s.mesh(plate.translate(px, py, z + 0.056), 0xfff0d8, 'plates')
        serial++
      }
    nextTag.set(s, serial)
    s.box(u - w / (2 * n), y, z + 0.06, 0.056, h + 0.08, 0.078, bronze, 'brass')
  }
  s.box(x + w / 2, y, z + 0.06, 0.056, h + 0.08, 0.078, bronze, 'brass')
  for (const k of sides) s.box(x, y + k * (h / 2 + 0.054), z + 0.073, w + 0.192, 0.086, 0.114, gilt, 'brass')
}

// One empty inspection tray left out among the rows of closed drawers.
function tray(s: Stage, x: number, y: number, w: number, h: number) {
  s.box(x, y, 0.162, w, h, 0.094, 0x191916)
  s.box(x, y - h * 0.393, 0.211, w * 0.94, 0.03, 0.163, iron)
  for (const a of sides) s.box(x + a * w * 0.441, y, 0.212, 0.023, h * 0.816, 0.164, 0x897d66)
  s.box(x, y, 0.287, w * 0.944, h * 0.877, 0.026, bronze, 'brass')
  s.box(x, y + 0.041, 0.308, 0.143, 0.043, 0.018, bronzeDark)
  for (const a of sides)
    s.rod([x + w * 0.191 * a, y - 0.028, 0.302], [x + w * 0.191 * a, y - 0.028, 0.319], 0.025, 0x221b14)
}

function securityCamera(s: Stage, x: number, y: number, z: number, angle: number) {
  s.at([x, y, z], 0, () => {
    s.box(0, 0, 0.028, 0.164, 0.29, 0.067, bronzeDark)
    s.rod([0, 0, 0.069], [0, 0, 0.295], 0.035, iron)
    s.pipe(
      [
        [0, 0.112, 0],
        [0.149, -0.201, 0.18],
        [0.152, -0.153, 0.321],
        [0, 0.093, 0.344],
      ],
      0.014,
      dark,
      'paint',
      5,
    )
    s.at([0, 0.113, 0.331], angle, () => {
      const tilt = 0.36
      const g = new T.BoxGeometry(0.22, 0.185, 0.412).rotateX(tilt)
      s.mesh(g, 0xd4cdad)
      s.rod([0, -0.068, 0.176], [0, -0.1, 0.269], 0.079, dark, 'paint', 12)
      s.rod([0, -0.101, 0.268], [0, -0.104, 0.275], 0.052, 0x1f4852, 'paint', 12)
      s.box(0.076, -0.01, 0.224, 0.017, 0.017, 0.02, 0xf25627, 'lamp')
    })
  })
}

function wainscot(s: Stage, w: number, d: number, h: number) {
  s.box(0, 0.651, 0, w + 0.022, 1.301, d + 0.022, 0xffffff, 'marble')
  s.box(0, 0.09, 0, w + 0.075, 0.18, d + 0.075, 0x36312c, 'blued')
  for (const [y, height, out] of [
    [0.205, 0.023, 0.045],
    [1.246, 0.031, 0.046],
    [1.316, 0.066, 0.083],
    [h - 0.27, 0.041, 0.037],
  ])
    s.box(0, y, 0, w + out, height, d + out, gilt, 'brass')
  s.box(0, h - 0.11, 0, w + 0.096, 0.208, d + 0.096, 0x655e4f, 'concrete')
}

// A pair of pneumatic dispatch tubes links each staffed window to the
// sorting room. One of the leather carriers has just dropped into its tray.
function dispatch(s: Stage, x: number, occupied: boolean) {
  s.at([x, 0, 0.082], 0, () => {
    s.box(0, 2.017, 0.038, 0.515, 1.044, 0.084, bronzeDark, 'wood')
    s.box(0, 1.88, 0.081, 0.461, 0.635, 0.071, 0x25211d)
    for (const k of sides) {
      const u = k * 0.114
      s.rod([u, 2.015, 0.107], [u, 3.817, 0.107], 0.081, 0xbd8550, 'brass', 12)
      s.pipe(
        [
          [u, 3.803, 0.107],
          [u, 3.912, 0.107],
          [u, 4.021, 0.058],
          [u, 4.053, -0.132],
        ],
        0.081,
        0xbd8550,
        'brass',
        10,
        7,
      )
      s.rod([u, 4.054, -0.046], [u, 4.054, 0.005], 0.117, bronzeDark, 'paint', 12)
      for (const y of [2.085, 2.484, 3.619]) {
        s.rod([u, y - 0.037, 0.107], [u, y + 0.037, 0.107], 0.103, 0x6a5042, 'blued', 12)
        s.box(u, y, 0.208, 0.048, 0.036, 0.013, bronze, 'brass')
      }
      s.rod([u, 1.921, 0.107], [u, 2.059, 0.107], 0.095, gilt, 'brass', 12, 0.08)
      s.box(u, 2.312, 0.181, 0.099, 0.113, 0.042, bronzeDark)
      s.rod(
        [u, 2.313, 0.204],
        [u, 2.313, 0.218],
        0.033,
        k < 0 ? 0x46725c : 0xe28431,
        k > 0 ? 'lamp' : 'paint',
      )
      s.box(0.219 * k, 1.695, 0.149, 0.023, 0.211, 0.112, bronze, 'brass')
      s.box(u, 1.996, 0.198, 0.083, 0.027, 0.023, iron)
    }
    s.box(0, 1.621, 0.161, 0.46, 0.057, 0.113, gilt, 'brass')
    s.box(0, 1.676, 0.21, 0.452, 0.068, 0.021, bronzeDark)
    if (occupied) {
      s.rod([-0.149, 1.709, 0.151], [0.139, 1.709, 0.151], 0.05, 0xa76837, 'wood', 10)
      for (const k of sides)
        s.rod([k * 0.112, 1.709, 0.151], [k * 0.164, 1.709, 0.151], 0.062, iron, 'paint', 10)
      s.box(0, 1.709, 0.201, 0.116, 0.057, 0.008, 0xe8dab6)
    }
  })
}

function wicket(s: Stage, x: number) {
  s.at([x, 0, 0], 0, () => {
    s.box(0, 1.873, 0.098, 0.864, 0.56, 0.065, bronzeDark)
    s.box(0, 1.896, 0.139, 0.739, 0.418, 0.042, 0x191c15)
    for (const a of sides) s.box(a * 0.405, 1.868, 0.145, 0.06, 0.562, 0.071, bronze, 'brass')
    s.box(0, 1.595, 0.165, 1.057, 0.069, 0.246, 0x9d693f, 'wood')
    for (let i = -3; i <= 3; i++)
      s.rod([i * 0.101, 1.832, 0.171], [i * 0.101, 2.124, 0.171], 0.018, gilt, 'brass', 6)
    s.box(0, 1.817, 0.184, 0.784, 0.046, 0.043, gilt, 'brass')
    s.box(0, 1.634, 0.174, 0.578, 0.023, 0.15, dark)
    s.rod([0, 2.477, 0.091], [0, 2.477, 0.144], 0.164, 0x493428, 'paint', 16)
    for (let i = -2; i <= 2; i++)
      s.box(0, 2.477 + i * 0.046, 0.156, 0.26 - 0.031 * Math.abs(i), 0.017, 0.024, gilt, 'brass')
  })
}

function vestibule(s: Stage, x: number) {
  // Runners stop at the doors. The borders echo the inlaid strips on the
  // rest of the floor and pick up each side's colour without a wall sign.
  s.cut(0, 0.008, 1.538, 4.239, 0.016, 2.624, 0.104, x > 0 ? 0x8f4736 : 0x285877, 'concrete')
  for (const k of sides) {
    s.box(0, 0.017, 1.538 + k * 1.18, 3.978, 0.006, 0.033, brass, 'brass')
    s.box(k * 1.984, 0.017, 1.538, 0.034, 0.006, 2.395, brass, 'brass')
    s.box(0, 0.017, 1.538 + k * 1.073, 3.749, 0.006, 0.015, brass, 'brass')
    s.box(k * 1.873, 0.017, 1.538, 0.015, 0.006, 2.157, brass, 'brass')
    s.box(k * 1.712, 1.726, 0.114, 0.086, 3.451, 0.157, bronze, 'brass')
    s.box(k * 1.16, 1.224, 0.146, 0.086, 2.448, 0.092, bronze, 'brass')
    s.box(k * 1.409, 1.144, 0.09, 0.401, 2.285, 0.054, bronzeDark)
    s.panel(k * 1.409, 1.68, 0.126, 0.322, 1.259, 0x997246, 'grille')
    for (const v of [0.247, 1.125, 2.037])
      s.rod([k * 1.097, v, 0.193], [k * 1.097, v + 0.163, 0.193], 0.036, bronze, 'brass')
    s.box(k * 0.239, 1.043, 0.171, 0.154, 0.331, 0.044, 0x6b4d31, 'brass')
  }
  // A framed transom fits the two pedestrian leaves into the high stone reveal.
  s.tile(0, 2.906, 0.139, 3.24, 0.795, 0xe4ba79, 'grille', 3)
  for (const y of [2.431, 3.343]) s.box(0, y, 0.16, 3.39, 0.119, 0.095, bronze, 'brass')
  for (const k of [-1, 0, 1]) s.box(k * 0.849, 2.908, 0.16, 0.051, 0.859, 0.065, bronzeDark)
  s.box(0, 0.025, 0.136, 3.585, 0.05, 0.283, steel)
  s.box(1.974, 1.453, 0.107, 0.262, 0.479, 0.143, bronzeDark)
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      s.box(1.974 + i * 0.061, 1.418 + j * 0.077, 0.188, 0.047, 0.056, 0.026, 0xc2baa3)
  s.box(1.974, 1.591, 0.187, 0.171, 0.053, 0.024, 0xcaffaa, 'lamp')
  s.flat(0.134, 0.023, 1.412, 2.728, 2.074, 0x1f1912, 'scuff', 0.246)
}

function gallery(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  const end = d > w
  s.at([x, 0, z], end ? -half * Math.sign(x) : z > 0 ? Math.PI : 0, () => {
    const l = end ? d : w
    s.box(0, h / 2, 0, l, h, 1, 0xaba596, 'concrete', true)
    wainscot(s, l, 1, h)
    s.at([0, 0, 0.5], 0, () => {
      if (end) {
        // Secure access doors pick up the accent of this side of the bank.
        s.box(0, 1.71, 0.054, 3.6, 3.42, 0.105, dark)
        for (const k of sides) {
          s.box(k * 0.562, 1.199, 0.124, 1.095, 2.398, 0.084, team(x))
          s.box(k * 0.562, 1.701, 0.176, 0.827, 0.799, 0.057, bronzeDark)
          s.panel(k * 0.562, 1.701, 0.207, 0.742, 0.71, 0xe0c892, 'grille')
          s.box(k * 0.562, 1.053, 0.206, 0.851, 0.091, 0.09, bronze, 'brass')
          s.box(k * 0.562, 0.197, 0.181, 1.074, 0.36, 0.024, 0xb2a797, 'blued')
          sconce(s, k * 2.29, 2.3, 0.083)
        }
        s.box(0, 3.595, 0.03, 3.96, 0.19, 0.178, bronzeDark)
        vestibule(s, x)
        for (const a of sides) {
          s.flat(a * 0.579, 0.022, 3.579, 1.506, 2.722, 0x30231a, 'scuff', a * 0.24)
          s.flat(a * 0.608, 0.024, 2.816, 0.176, 4.119, 0x302417, 'tread', -0.064)
        }
      }
      // Leave the doors and lift at their original size. Repeat full
      // window bays up to each corner, skipping the partition abutments.
      const run = (end ? s.plan.halfZ : s.plan.halfX) - 2.82
      const count = Math.round(run / 3.65),
        bay = run / count
      for (const k of sides)
        for (let i = 0; i < count; i++) {
          const u = k * (2.82 + (i + 0.5) * bay)
          if (!end && (Math.abs(Math.abs(u) - 14.58) < 2.6 || (z < 0 && i === 0))) continue
          s.box(u + k * (bay / 2 - 0.12), h * 0.5, 0.045, 0.19, h, 0.103, stone, 'concrete')
          s.box(u + k * (bay / 2 - 0.12), h - 0.247, 0.066, 0.328, 0.334, 0.143, bronze, 'brass')
          if (end ? i % 2 === 0 : (i === 0 || i === 4) && z > 0) {
            s.tile(u, 2.359, 0.061, 2.64, 2.129, 0xceae71, 'grille', 2, 1)
            s.box(u, 1.226, 0.124, 2.85, 0.103, 0.267, bronzeDark)
            if (i === 0) {
              s.at([0, -0.276, 0.013], 0, () => {
                wicket(s, u)
                dispatch(s, u + (end ? -k : k) * 0.923, (end ? x : z) * k > 0)
              })
            }
            sconce(s, u + k * 1.49, 2.48, 0.084)
          } else if ((i === 2 || i === 5 || end) && z >= 0) {
            deposit(s, 2.87, 1.785, u, 1.965, 0.072)
          } else {
            s.panel(u, 2.871, 0.045, 2.13, 0.74, 0xc2b7a4, 'vent')
            s.box(u, 2.439, 0.029, 2.57, 0.103, 0.126, bronzeDark)
            s.box(u, 3.294, 0.039, 2.57, 0.095, 0.159, bronzeDark)
            for (const a of sides) {
              s.rod([u + a * 1.32, 0, 0.042], [u + a * 1.32, 4.528, 0.042], 0.043, bronze, 'brass')
              s.box(u + a * 1.142, 2.869, 0.052, 0.137, 0.811, 0.115, 0x63675f, 'blued')
              s.box(u + a * 0.471, 1.909, 0.052, 0.884, 0.809, 0.048, 0x8a8776, 'blued')
              s.box(u + a * 0.471, 1.895, 0.085, 0.778, 0.707, 0.022, 0x6b695c, 'blued')
              s.box(u + a * 0.19, 1.912, 0.104, 0.039, 0.257, 0.041, bronze, 'brass')
            }
          }
        }
    })
  })
}

export function bankWall(s: Stage, b: Block) {
  if (b.kind === 'edge') return gallery(s, b)
  if (b.model === 'strongroom') return strongroomFace(s, b)
  const { w, d, x, z, top: h } = b
  const center = Math.abs(x) < 6
  shell(s, b, center ? 0xe5d7c1 : stone)
  s.at([x, 0, z], 0, () => {
    wainscot(s, w, d, h)
    for (const i of sides)
      for (const j of sides) {
        const u = i * (w / 2 - 0.093),
          v = j * (d / 2 - 0.093)
        s.box(u, h / 2, v, 0.245, h - 0.12, 0.245, 0xb7a887, 'concrete')
        s.box(u, 0.66, v, 0.25, 1.298, 0.25, 0xeeffef, 'marble')
        for (const y of [1.287, h - 0.242]) s.box(u, y, v, 0.318, 0.241, 0.318, gilt, 'brass')
        if (center) {
          s.box(u, 2.762, v, 0.234, 2.717, 0.234, bronze, 'brass')
          for (const a of sides)
            s.rod(
              [u + a * 0.076, 1.418, v + j * 0.146],
              [u + a * 0.076, 4.073, v + j * 0.146],
              0.024,
              bronze,
              'brass',
            )
        }
      }
  })
  faces(s, b, (l, k, across) => {
    if (z === 0 && h < 2.5) {
      if (!across && k === Math.sign(x)) seal(s, l, x)
      else {
        s.box(0, 1.772, 0.034, l - 0.373, 0.645, 0.071, 0x48605a, 'blued')
        for (const a of sides) s.box(0, 1.772 + a * 0.279, 0.078, l - 0.415, 0.032, 0.018, gilt, 'brass')
        for (let i = -1; i <= 1; i++)
          s.box(i * 0.134, 1.771, 0.082, 0.068, 0.436 - 0.14 * Math.abs(i), 0.031, bronze, 'brass')
      }
    } else if (l > 4.85) {
      if ((Math.abs(x) < 8.1 && z * k < 0) || (z === 0 && x * k < 0)) {
        deposit(s, l - 0.813, 2.195, 0, 1.89, 0.073)
        if (x < 0 && z < 0) tray(s, -0.626, 1.478, 0.414, 0.264)
        if (x > 0 && z > 0) tray(s, 1.069, 1.753, 0.413, 0.264)
        s.box(0, 3.211, 0.117, l - 0.661, 0.185, 0.246, bronzeDark)
        s.box(0, 3.107, 0.189, l - 0.873, 0.034, 0.092, 0xffdc91, 'lamp')
        for (const a of sides) s.pool(a * l * 0.219, 2.392, 0.815, 0xffbc69, 2.16, 2.1)
        if (z === 0) securityCamera(s, l * 0.354, 3.548, 0.01, -0.53)
      } else {
        const files = across && z > 0
        if (files) records(s, l - 0.789, 2.034, 1.449, x * 4 + k * 13)
        else {
          const openings = Math.round((l - 0.789) / 1.72)
          s.tile(0, 2.466, 0.048, l - 0.789, 2.034, 0xe9dbbf, 'grille', openings, 1)
          for (let j = 1; j < openings; j++)
            s.box((j / openings - 0.5) * (l - 0.789), 2.466, 0.089, 0.075, 2.116, 0.091, bronzeDark)
        }
        for (const i of sides) {
          s.box(0, 2.466 + i * 1.048, 0.095, l - 0.68, 0.105, 0.144, gilt, 'brass')
        }
        if (!files && x * k > 0) sconce(s, 0, 3.824, 0.093, 0.496)
      }
    } else if (center && !across) {
      s.box(0, 2.593, 0.038, l - 0.57, 2.407, 0.076, 0xaaa283, 'concrete')
      for (const a of sides) s.box(a * (l * 0.5 - 0.383), 2.593, 0.086, 0.034, 2.47, 0.023, bronze, 'brass')
      sconce(s, 0, 2.66, 0.111, 1.095)
    } else if (l >= 2.5 && h < 3) {
      records(s, l - 0.474, 1.407, 0.922, x * 23 + z * 7 + k, 3)
      s.box(0, 0.879, 0.103, l - 0.332, 0.081, 0.193, bronzeDark)
    } else if (l < 2 && h > 4 && ((across ? z : x) * k < 0 || center)) {
      for (const i of [-1, 0, 1])
        s.box(i * 0.129, 2.795, 0.016, 0.062, 1.426 - 0.29 * Math.abs(i), 0.049, bronze, 'brass')
    }
  })
}

// A portable counting machine with paper roll and a staggered keypad.
function calculator(s: Stage, x: number, y: number, z: number) {
  s.at([x, y, z], -0.17, () => {
    shade(s, 0, 0, 0.69, 0.85)
    s.cut(0, 0.052, 0, 0.323, 0.104, 0.382, 0.032, iron)
    s.cut(0, 0.109, -0.085, 0.326, 0.154, 0.213, 0.023, 0x556458)
    s.rod([-0.137, 0.24, -0.134], [0.137, 0.24, -0.134], 0.057, 0xfbebe0, 'paint', 12)
    s.box(0, 0.189, -0.079, 0.195, 0.018, 0.17, 0xf2debd)
    for (const k of sides) s.box(k * 0.134, 0.204, -0.145, 0.02, 0.122, 0.051, bronzeDark)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        s.box(i * 0.062 - 0.094, 0.112, 0.034 + j * 0.049, 0.047, 0.019, 0.035, i === 3 ? 0x941e16 : 0xdbcab3)
  })
}
function bankersLamp(s: Stage, x: number, y: number, z: number) {
  s.at([x, y, z], 0.185, () => {
    s.rod([0, 0, 0], [0, 0.052, 0], 0.159, bronze, 'brass', 16, 0.125)
    s.rod([0, 0.025, 0], [0, 0.358, 0], 0.029, gilt, 'brass')
    s.pipe(
      [
        [0, 0.284, 0],
        [0, 0.438, 0],
        [0, 0.516, 0.081],
        [0, 0.516, 0.17],
      ],
      0.024,
      bronze,
      'brass',
    )
    s.rod([-0.242, 0.463, 0.161], [0.242, 0.463, 0.161], 0.096, 0x157b55, 'paint', 12)
    s.box(0, 0.381, 0.175, 0.414, 0.046, 0.148, 0xffef9f, 'lamp')
    s.panel(0, 0.368, 0.271, 0.94, 0.58, 0xffcc69, 'glow')
    s.pool(0, 0.282, 0.336, 0xffbf5a, 1.5, 3.46)
    for (const k of sides) s.box(k * 0.24, 0.461, 0.16, 0.025, 0.166, 0.136, gilt, 'brass')
  })
}

function drawers(s: Stage, w: number, d: number, h: number) {
  s.cut(0, h / 2, 0, w - 0.051, h, d - 0.052, 0.048, iron, 'blued')
  for (const k of sides) {
    s.at([k * (w / 2 - 0.013), h * 0.507, 0], k * half, () => {
      s.box(0, 0, 0, d - 0.121, h - 0.261, 0.032, 0x3e4a42)
      s.box(0, 0, 0.016, d - 0.198, h - 0.345, 0.018, 0x59645a)
      for (const j of [-1, 0, 1]) s.box(0, 0.178 + 0.047 * j, 0.028, d * 0.361, 0.018, 0.021, 0x252c28)
    })
    const y = (h - 0.19) / 2
    s.at([0, 0.06, k * (d / 2 - 0.035)], k === 1 ? 0 : Math.PI, () => {
      const count = Math.round(w / 0.83)
      const width = (w - 0.096) / count
      for (let i = 0; i < count; i++)
        s.at([(i + 0.5 - count / 2) * width, 0, 0], 0, () => {
          for (const t of sides) {
            const v = y + (t * (y - 0.045)) / 2
            s.box(0, v, 0.01, width - 0.017, y - 0.076, 0.06, 0x5e6960)
            s.box(0, v + 0.064, 0.046, 0.297, 0.118, 0.021, bronze, 'brass')
            s.box(0, v + 0.064, 0.059, 0.24, 0.071, 0.012, 0xe0d5bc)
            s.box(0, v - 0.068, 0.084, 0.259, 0.044, 0.078, bronzeDark)
          }
        })
    })
  }
  s.cut(0, h - 0.043, 0, w, 0.087, d, 0.051, 0x825435, 'wood')
}

function counter(s: Stage, b: Block) {
  // The two workstations face their respective approaches. Keep the tall
  // part of a lamp tucked against the column, behind the playable opening.
  along(
    s,
    b,
    (w, d, h) => {
      drawers(s, w, d, h)
      const rand = sequence(b.x + b.z * 19)
      const inner = Math.abs(b.z) < 4
      s.at([0, h, 0], 0, () => {
        for (let i = 0; i < 3; i++)
          paper(s, 0.278 + rand() * 0.134, i * 0.011, rand() * 0.212 - 0.19, rand() * 0.63 - 0.28, 0.015)
        if (inner ? b.x < 0 : b.x > 0) calculator(s, -0.295, 0, 0.132)
        else {
          s.cut(-0.286, 0.053, 0.041, 0.574, 0.102, 0.613, 0.013, 0x553629, 'wood')
          paper(s, -0.295, 0.115, 0.025, -0.093, 0.024)
        }
        if (!inner && b.x > 0) bankersLamp(s, 0.579, 0, -0.589)
        else mug(s, 0.55, 0, -d * 0.32, 0xe5dabf)
      })
      paper(s, w * 0.35, 0.003, d / 2 + 0.241, 0.38)
      if (b.x > 0) paper(s, w * 0.45, 0.002, d / 2 + 0.529, -0.226)
    },
    Math.abs(b.z) > 6 ? b.x > 0 : b.z > 0,
  )
}

function bullion(s: Stage, x: number, y: number, z: number, w: number, d: number) {
  const n = Math.max(1, Math.floor(w / 0.238)),
    m = Math.max(1, Math.floor(d / 0.39))
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const px = x + (i - (n - 1) / 2) * 0.227,
        pz = z + (j - (m - 1) / 2) * 0.377
      const g = new T.BoxGeometry(0.211, 0.098, 0.35)
      const p = g.attributes.position
      for (let v = 0; v < p.count; v++)
        if (p.getY(v) > 0) {
          p.setX(v, p.getX(v) * 0.84)
          p.setZ(v, p.getZ(v) * 0.92)
        }
      g.computeVertexNormals()
      s.mesh(g.translate(px, y + 0.051, pz), 0xffc254)
      s.box(px, y + 0.098, pz + 0.164, 0.18, 0.009, 0.009, 0xffda76, 'brass')
      s.box(px, y + 0.099, pz, 0.058, 0.004, 0.082, 0xd88c26, 'brass')
    }
}

function trolley(s: Stage, b: Block) {
  along(
    s,
    b,
    (w, d, h) => {
      for (const a of sides)
        for (const k of sides) {
          const u = a * (w / 2 - 0.166),
            v = k * (d / 2 - 0.141)
          s.rod([u, 0.133, v - 0.056], [u, 0.133, v + 0.056], 0.133, dark, 'paint', 12)
          s.rod([u, 0.133, v + 0.059 * k], [u, 0.133, v + 0.071 * k], 0.075, bronze, 'paint', 12)
          s.box(u, 0.211, v, 0.066, 0.181, 0.127, steel)
        }
      s.cut(0, 0.278, 0, w, 0.104, d, 0.049, iron)
      s.cut(0, (h + 0.21) * 0.5, 0, w - 0.16, h - 0.432, d - 0.116, 0.049, enamel)
      s.cut(0, h - 0.18, 0, w - 0.06, 0.094, d - 0.05, 0.043, bronze, 'brass')
      for (const k of sides) {
        s.box(0, h - 0.091, k * (d / 2 - 0.045), w - 0.1, 0.168, 0.046, 0x433726)
        for (const a of sides) {
          s.box(
            a * (w / 2 - 0.115),
            (h + 0.18) / 2,
            k * (d / 2 - 0.064),
            0.073,
            h - 0.328,
            0.059,
            bronze,
            'brass',
          )
          s.box(a * (w / 2 - 0.261), h - 0.299, k * (d / 2 - 0.037), 0.094, 0.222, 0.056, 0x282818)
        }
        s.pipe(
          [
            [k * (w / 2 - 0.048), 0.28, -d * 0.332],
            [k * (w / 2 - 0.031), h - 0.14, -d * 0.333],
            [k * (w / 2 - 0.033), h - 0.025, -d * 0.289],
            [k * (w / 2 - 0.033), h - 0.025, d * 0.291],
            [k * (w / 2 - 0.031), h - 0.14, d * 0.333],
            [k * (w / 2 - 0.048), 0.28, d * 0.332],
          ],
          0.032,
          0xcfc49e,
          'paint',
          6,
        )
      }
      if (b.x * b.z < 0) {
        s.pool(0, h + 0.46, 0, 0xffe2a2, 1.41, 1.6)
        bullion(s, -w * 0.12, h - 0.131, 0, w * 0.61, d * 0.76)
        paper(s, w * 0.26, h - 0.13, 0.105, -0.08, 0.042)
        paper(s, w * 0.28, h - 0.085, 0.043, 0.21, 0.015)
      } else {
        for (const a of sides) {
          s.cut(
            a * w * 0.21,
            h - 0.054,
            0,
            w * 0.361,
            0.145,
            d * 0.59,
            0.041,
            a < 0 ? 0x592d1c : 0x283029,
            'paint',
          )
          for (const k of sides)
            s.box(a * w * 0.21 + k * 0.141, h - 0.042, 0, 0.027, 0.167, d * 0.61, 0xc4a776)
        }
      }
    },
    b.x < 0,
  )
}

function stacks(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  const archive = b.model === 'shelves'
  s.cut(
    x,
    h / 2,
    z,
    w - 0.057,
    h - 0.056,
    d - 0.064,
    0.056,
    archive ? 0x623d29 : 0x35433a,
    archive ? 'wood' : 'paint',
  )
  faces(s, b, (l, k, across) => {
    if (archive) {
      records(s, l - 0.166, h - 0.287, 0.151, x * 41 + z * 17 + k * (across ? 39 : 81))
    } else {
      const turn = across ? z * k : x * k
      const color = turn > 0 ? 0x879182 : 0x59645c
      s.box(0, h / 2, -0.018, l - 0.058, h - 0.094, 0.074, color)
      for (const a of sides) {
        const u = a * (l * 0.5 - 0.113)
        s.box(u, h / 2, 0.049, 0.101, h, 0.119, iron)
        s.box(0, h * 0.5 + a * 0.943, 0.047, l - 0.123, 0.122, 0.092, bronze, 'brass')
      }
      // A wider bank holds more files. Each drawer keeps a short pull,
      // separate lock and card slot at arm's reach.
      const count = Math.round((l - 0.31) / 0.85)
      const width = (l - 0.31) / count
      for (let i = 0; i < count; i++)
        for (let j = 0; j < 5; j++) {
          const open = across && k > 0 && i === 1 && j === (x > 0 ? 2 : 1)
          const y = 0.444 + j * 0.391
          s.at([(i + 0.5 - count / 2) * width, y, 0.036], 0, () => {
            s.box(0, 0, 0.01, width - 0.014, 0.381, 0.031, 0x192925)
            if (open) {
              s.box(0, -0.157, 0.14, width - 0.045, 0.03, 0.237, iron)
              for (let t = 0; t < 6; t++)
                s.box(
                  0,
                  0.032,
                  0.061 + 0.024 * t,
                  width - 0.149,
                  0.313 + Math.cos(t * 7) * 0.032,
                  0.016,
                  [0xad6e3a, 0x877555, 0xb0935d, 0x778066, 0xb06939, 0xb6a473][t],
                )
              for (const a of sides)
                s.box(a * (width / 2 - 0.058), -0.02, 0.137, 0.038, 0.281, 0.202, bronzeDark)
            }
            s.at([0, 0, open ? 0.164 : 0], 0, () => {
              s.box(0, 0, 0.057, width - 0.039, 0.344, 0.072, j % 2 ? 0x3a5246 : 0x455d51)
              for (const a of sides) s.box(0.105 * a, -0.039, 0.116, 0.025, 0.058, 0.05, bronze, 'brass')
              s.box(0, -0.039, 0.147, 0.234, 0.033, 0.036, bronze, 'brass')
              s.box(0, 0.076, 0.101, 0.194, 0.074, 0.021, bronzeDark)
              s.box(0, 0.076, 0.114, 0.159, 0.048, 0.009, 0xdfd6b8)
              s.rod([width * 0.339, 0, 0.089], [width * 0.339, 0, 0.115], 0.028, brass, 'paint', 6)
            })
          })
        }
    }
  })
  for (const y of [0.075, h - 0.083]) s.box(x, y, z, w + 0.054, 0.151, d + 0.054, bronzeDark)
}

export function bankCover(s: Stage, b: Block) {
  if (b.model === 'bullion' || b.model === 'overturned') return heist(s, b, bullion)
  if (b.model === 'shelves' || b.model === 'cabinet') stacks(s, b)
  else if (b.model === 'counter') counter(s, b)
  else trolley(s, b)
}

export function vault(s: Stage) {
  safeDoor(s)
  s.at([0, 0, -20.84], 0, () => {
    deposit(s, 9.73, 2.57, 0, 2.024, 0.076)
    for (const [x, y] of [
      [-4.22, 1.54],
      [-3.41, 2.19],
      [2.61, 1.87],
      [3.82, 1.23],
      [1.01, 2.19],
    ]) {
      tray(s, x, y, 0.373, 0.283)
      // One key is still in the lock. The second, empty compartment
      // has its face hanging open on the outer hinge.
      s.box(x, y + 0.319, 0.142, 0.372, 0.281, 0.094, 0x110d0a)
      const hand = x < 0 ? -1 : 1
      s.at([x + hand * 0.183, y + 0.319, 0.189], hand * (1.17 + 0.21 * Math.cos(x * 4)), () => {
        s.box(-hand * 0.171, 0, 0, 0.347, 0.274, 0.027, bronze, 'brass')
        s.box(-hand * 0.171, 0, 0.018, 0.311, 0.223, 0.019, bronzeDark)
        s.rod([-hand * 0.233, 0, 0.027], [-hand * 0.233, 0, 0.066], 0.038, gilt, 'paint', 8)
        s.box(-hand * 0.056, 0, 0.023, 0.029, 0.266, 0.043, 0x60533b)
      })
      if (x > 2) {
        s.rod([x - 0.071, y - 0.027, 0.319], [x - 0.071, y - 0.027, 0.398], 0.011, iron)
        s.ring(x - 0.071, y - 0.053, 0.397, 0.031, 0.006, brass)
        s.box(x - 0.071, y - 0.121, 0.397, 0.031, 0.094, 0.009, gilt)
      }
    }
    for (const a of sides) {
      s.at([a * 4.989, 0, 1.732], -a * half, () => deposit(s, 3.11, 2.57, 0, 2.024, 0.033))
      if (a < 0) sconce(s, a * 2.64, 2.64, 4.247, 1.1)
      else securityCamera(s, 4.24, 3.791, 0.051, -0.694)
    }
  })
  lift(s)
  crossing(s)
  // The brass runners stop at the lip of the breached door.
  for (const a of sides) {
    s.box(2.093 * a, 0.005, -13.48, 0.049, 0.01, 5.64, brass, 'brass')
    s.box(2.183 * a, 0.006, -13.48, 0.019, 0.01, 5.64, brass, 'brass')
  }
  // Break up the long soffit with return ducts and service junctions.
  for (const a of sides) {
    const x = 13.27 * a
    s.box(x, 4.411, 0, 0.77, 0.346, 2 * s.plan.halfZ - 0.02, 0x696962, 'blued')
    for (let u = -6; u <= 6; u++) {
      s.box(x, 4.39, u * 3, 0.81, 0.405, 0.064, 0x908775)
      if (u % 2 === 0)
        s.mesh(
          new T.PlaneGeometry(0.615, 1.741).rotateX(half).translate(x, 4.23, u * 3 + 0.956),
          0xe5d9c1,
          'vent',
          false,
          undefined,
          true,
        )
    }
    for (const i of [-1, 0, 1]) {
      s.at([i * 9.2, 0, a * (s.plan.halfZ - 0.36)], a < 0 ? 0 : Math.PI, () => {
        if (i === 0) return
        securityCamera(s, 1.513, 3.685, -0.311, -0.581)
        s.box(0, 4.29, 0.103, 2.859, 0.402, 1.023, 0x4b4337, 'blued')
        s.box(0, 4.087, 0.103, 2.963, 0.061, 1.117, bronzeDark)
      })
    }
  }
  const rand = sequence(11)
  // A spill at the archive end trails off between the file cabinets.
  for (let i = 0; i < 12; i++) {
    const x = -6.65 - rand() * 2.37,
      z = 10.63 + rand() * 4
    paper(s, x, 0.002 + 0.0009 * i, z, rand() * 3, 0.007, i % 4 ? 0xfffcec : 0xffd298)
  }
  for (const k of sides) {
    s.box(0, 0.004, k * 3.765, 22.66, 0.008, 0.071, bronze, 'brass')
    for (let i = k === 1 ? 0 : 1; i <= 5; i++) {
      const x = i * 2.25
      s.box(k * x, 0.004, 0, 0.036, 0.008, 7.474, 0x262520)
      for (let j = 0; j < 12; j++)
        s.rod(
          [k * (x - 0.079), 0.002, (j - 5.5) * 0.63],
          [k * (x - 0.079), 0.011, (j - 5.5) * 0.63],
          0.029,
          0xa09a88,
          'paint',
          6,
        )
    }
    for (const a of sides) {
      s.box(13.61 * k, 0.006, 13.02 * a, 0.053, 0.01, 13.275, bronze, 'brass')
      s.box(23.715 * k, 0.006, 14.2 * a, 0.071, 0.01, 11.21, bronze, 'brass')
      if (k === 1) s.box(0, 0.004, 15.072 * a, 19.74, 0.007, 0.039, bronzeDark)
    }
    s.flat(1.67 * k, 0.004, -9.85, 0.18, 7.8, 0x413a32, 'tread', 0.058)
    for (const a of sides) {
      const x = 8.07 * k,
        z = 4.74 * a
      s.rod([x, 4.56, z], [x, 4.13, z], 0.033, bronzeDark)
      s.rod([x, 4.126, z], [x, 3.941, z], 0.081, bronze, 'brass', 12, 0.296)
      s.rod([x, 3.948, z], [x, 3.882, z], 0.236, 0xffd595, 'lamp', 12, 0.168)
      s.mesh(
        new T.PlaneGeometry(2.234, 2.12).rotateX(half).translate(x, 3.865, z),
        0xffaf53,
        'glow',
        false,
        undefined,
        true,
      )
      s.pool(x, 3.34, z, 0xffbb62, 3.63, 1.94)
    }
  }
}
