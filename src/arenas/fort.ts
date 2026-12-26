import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { shell, faces, fixture, dark, steel } from './structure.ts'
import { along, shade } from './hardware.ts'
import { drift } from './highland.ts'
import { sequence } from './weathering.ts'

const oxide = 0x9c4d27,
  edge = 0xf38c33,
  beam = 0x524f45,
  canvas = [0xffedc8, 0xffefdf, 0xe6e6e0, 0xf0eebd]
// One complete sack per UV island, in source pixels on the field sheet.
const sacks = [
  [4, 6, 282, 97],
  [128, 111, 242, 89],
  [219, 211, 262, 94],
  [111, 313, 232, 90],
  [251, 416, 249, 88],
]

function ramp(s: Stage, b: Block) {
  const { x, z, w, d, top: h } = b
  const l = Math.max(w, d),
    width = Math.min(w, d)
  const yaw = { S: 0, N: Math.PI, E: half, W: -half }[b.up!]
  const slope = Math.atan2(h, l),
    span = Math.hypot(l, h)
  shell(s, b, 0x999b93, 'concrete')
  s.at([x, 0, z], yaw, () => {
    // The grated top follows the exact walkable incline. Short steel toes
    // let a player step off either side at any point on the climb.
    const surface = new T.BoxGeometry(width, 0.057, span, 8, 1, 15)
      .rotateX(-slope)
      .translate(0, h / 2 - 0.015, 0)
    s.mesh(surface, 0xc0c3b3, 'metal')
    const treads = Math.round(span / 0.5)
    for (let i = 1; i < treads; i++) {
      const t = i / treads
      s.box(0, h * t + 0.006, (t - 0.5) * l, width - 0.128, 0.036, 0.073, i % 6 === 0 ? 0xad8c46 : 0x747566)
    }
    for (const k of sides) {
      const u = (k * width) / 2
      for (const [v, y, size, height, tint] of [
        [0.017, -0.093, 0.104, 0.32, beam],
        [-0.031, 0.109, 0.179, 0.076, edge],
        [-0.061, 0.051, 0.112, 0.177, oxide],
      ]) {
        const g = new T.BoxGeometry(size, height, span - 0.064).rotateX(-slope)
        s.mesh(g.translate(u + k * v, h / 2 + y, 0), tint)
      }
      // A partial pipe handhold at the steep end. Leave the toe and
      // the entire opposite edge open for players cutting across.
      if (k === 1) {
        const y = (t: number) => h * t + 0.786,
          z = (t: number) => (t - 0.5) * l
        const a = 0.383,
          e = 0.961
        const posts = Math.ceil((l * (e - a)) / 1.7)
        const uprights = Array.from({ length: posts - 1 }, (_, i) => a + ((e - a) * (i + 1)) / posts)
        s.pipe(
          [
            [u, h * a + 0.11, z(a)],
            [u, y(a) - 0.091, z(a)],
            [u, y(a) + 0.055, z(a) + 0.135],
            ...uprights.map(t => [u, y(t), z(t)] as [number, number, number]),
            [u, y(e) - 0.063, z(e) - 0.136],
            [u, y(e) - 0.142, z(e)],
            [u, h * e + 0.118, z(e)],
          ],
          0.05,
          0xe2b14e,
          'paint',
          8,
          36,
        )
        for (const t of [a, ...uprights, e]) {
          if (t !== a && t !== e) s.rod([u, h * t + 0.105, z(t)], [u, y(t) - 0.015, z(t)], 0.041, 0x6a6345)
          s.box(u, h * t + 0.147, z(t), 0.184, 0.191, 0.136, beam)
        }
        s.rod([u, y(a) - 0.341, z(a)], [u, y(e) - 0.341, z(e)], 0.031, 0xa59863)
      }
      s.box(u, 0.124, 0, 0.159, 0.241, l, beam)
      const bays = Math.round(l / 1.76)
      for (let i = 1; i <= bays; i++) {
        const t = i / bays,
          v = (t - 0.5) * l - 0.108,
          y = t * h - 0.096
        s.box(u, y * 0.5, v, 0.219, y, 0.157, 0x6e6754)
        s.box(u, 0.141, v, 0.308, 0.282, 0.394, dark)
        s.box(u, y - 0.194, v, 0.277, 0.304, 0.249, 0x937d62)
        for (const a of sides)
          s.rod(
            [u, y - 0.198 + a * 0.07, v],
            [u + k * 0.179, y - 0.198 + a * 0.07, v],
            0.04,
            steel,
            'paint',
            6,
          )
        if (i > 1) {
          s.beam([u, 0.156, v - l / bays + 0.033], [u, y - 0.34, v], 0.107, beam)
          if (t >= 0.65) s.beam([u, 0.152, v], [u, y - h / bays - 0.342, v - l / bays], 0.105, beam)
        }
      }
    }
  })
}

function foundation(s: Stage, b: Block) {
  shell(s, b, 0xc0bdb0)
  const { top: h } = b
  const ramp = s.plan.blocks.find(block => block.up)!
  const opening = Math.min(ramp.w, ramp.d)
  faces(s, b, (l, k, across) => {
    const bay = (l - opening) / 2
    for (const a of sides) {
      // Fill the space beside the wider ramps with a drain and cable risers.
      // Retain the original intake sizes out at the corners.
      const width = bay - 4.07
      s.at([a * (opening / 2 + width / 2), 0, 0], 0, () => {
        s.box(0, 0.282, 0.029, width, 0.564, 0.124, 0x767769, 'concrete')
        s.box(0, h - 0.215, 0.029, width, 0.421, 0.126, beam)
        s.box(0, h - 0.172, 0.103, width, 0.162, 0.032, edge, 'concrete')
        s.box(-a * (width / 2 - 0.164), 1.689, 0.048, 0.223, 3.373, 0.182, 0x9b988b, 'concrete')
        s.tile(a * 0.243, 1.372, 0.035, 0.871, 1.326, 0x767e77, 'grate')
        s.panel(a * 0.243, 0.709, 0.049, 1.229, 1.33, 0x5c4c37, 'leak')
        for (const t of sides) {
          const u = a * (-0.515 + t * 0.107)
          s.rod([u, 0.064, 0.123], [u, h - 0.389, 0.123], 0.069, t < 0 ? steel : oxide)
          for (const y of [0.664, 2.208, 3.203]) s.rod([u, y, 0.121], [u, y + 0.081, 0.121], 0.091, beam)
        }
        if (a > 0) fixture(s, 0.163, 2.81, 0.079, 0.846, 0xffdc93)
      })
      // Each of the eight bays has a drain, intake or a service panel.
      s.at([a * (l / 2 - 2.035), 0, 0], 0, () => {
        s.box(0, 0.282, 0.029, 4.111, 0.564, 0.124, 0x767769, 'concrete')
        s.box(0, h - 0.215, 0.029, 4.12, 0.421, 0.126, beam)
        s.box(0, h - 0.172, 0.103, 4.127, 0.162, 0.032, edge, 'concrete')
        for (const j of sides) {
          s.box(j * 1.838, 1.689, 0.048, 0.283, 3.373, 0.182, 0x9b988b, 'concrete')
          s.box(j * 1.839, 0.621, 0.101, 0.306, 0.141, 0.131, steel)
        }
        s.panel(-1.382, 2.335, 0.023, 0.821, 2.415, 0x4a3f2f, 'leak')
        if (a > 0) {
          s.box(0, 1.78, 0.029, 2.583, 1.642, 0.093, beam)
          s.tile(0, 1.78, 0.081, 2.377, 1.508, 0xd5cfb8, 'vent', 2, 1)
          s.tile(0, 1.78, 0.086, 2.395, 1.515, 0x736747, 'wire', 2, 1)
          s.box(0, 1.771, 0.111, 0.085, 1.5, 0.081, beam)
          s.box(0, 0.941, 0.094, 2.716, 0.119, 0.188, steel)
        } else {
          s.rod([-1.294, 0.17, 0.104], [-1.294, 3.341, 0.104], 0.118, steel)
          for (const v of [0.471, 2.532, 3.154])
            s.rod([-1.294, v, 0.102], [-1.294, v + 0.113, 0.102], 0.151, beam)
          if (across || k < 0) {
            s.box(0.175, 1.662, 0.038, 1.872, 1.243, 0.098, beam)
            s.tile(0.175, 1.664, 0.096, 1.693, 1.089, 0xb8bf9a, 'breaker')
            for (const u of [-0.495, -0.166, 0.341]) s.rod([u, 0.063, 0.109], [u, 1.063, 0.109], 0.051, steel)
          } else {
            s.tile(0.17, 1.779, 0.021, 2.127, 1.371, 0x97977d, 'grate', 2)
          }
          fixture(s, 0.13, 2.963, 0.057, 1.288, 0xffc368)
        }
      })
    }
    s.box(0, h + 0.008, -0.133, opening - 0.014, 0.026, 0.229, steel)
    for (const a of sides)
      s.box((a * (opening + bay)) / 2, h + 0.004, -0.225, bay - 0.31, 0.016, 0.155, 0xbf8146, 'concrete')
  })
  for (const a of sides) {
    const line = opening / 2 + 0.176
    s.box(a * line, h + 0.008, 0, 0.092, 0.019, b.d - 0.148, 0x766657)
    s.box(0, h + 0.008, a * line, b.w - 0.148, 0.019, 0.092, 0x766657)
    s.flat(a * 5.86, h + 0.017, a * 5.793, 2.121, 1.694, 0x553c2b, 'scuff', a * 0.624)
    s.at([a * 5.294, h, -a * 5.125], 0, () => {
      s.cut(0, 0.008, 0, 1.543, 0.02, 1.237, 0.061, beam)
      s.box(0, 0.021, 0, 1.395, 0.016, 1.106, 0x777767, 'plate')
      for (const k of sides) {
        s.box(k * 0.531, 0.035, 0, 0.069, 0.014, 0.281, dark)
        for (const t of sides)
          s.rod([k * 0.692, 0.021, t * 0.536], [k * 0.692, 0.044, t * 0.536], 0.034, steel, 'paint', 6)
      }
    })
  }
}

export function fort(s: Stage, b: Block) {
  if (b.up) ramp(s, b)
  else foundation(s, b)
}

// Rounded canvas sacks with cinched ends. Alternate courses split the
// end bags so the vertical joints never form a continuous slit.
export function parapet(s: Stage, b: Block) {
  const rng = sequence(b.x * 97 + b.z)
  along(s, b, (l, d, h) => {
    shade(s, 0, 0, l * 1.4, d * 1.747)
    s.cut(0, 0.105, 0, l, 0.209, d, 0.081, beam)
    for (const a of sides) {
      s.box(0, 0.171, a * d * 0.496, l, 0.091, 0.042, 0x948071)
      s.box(a * (l / 2 - 0.082), 0.127, 0, 0.23, 0.251, d + 0.047, dark)
    }
    const n = Math.round(l / 0.947),
      step = l / n,
      rise = (h - 0.216) / 4
    for (let j = 0; j < 4; j++) {
      const split = j % 2
      for (let i = 0; i < n + split; i++) {
        const a = Math.max(0, i - 0.5 * split),
          c = Math.min(n, i + 1 - 0.5 * split)
        const w = (c - a) * step
        const x = ((a + c) * step) / 2 - l / 2,
          y = 0.211 + (j + 0.5) * rise
        const z = (rng() - 0.5) * 0.111
        const g = new T.BoxGeometry(2, 2, 2, j === 3 ? 6 : 4, 4, 4)
        const { position: p, uv, normal } = g.attributes
        const [left, top, width, height] = sacks[Math.floor(rng() * sacks.length)]
        // Let the light wrap around the fabric at the UV seams. A small
        // tuck at the middle of either end pinches the top into the sides.
        const soft = new T.Vector3()
        const centre = (u: number, t: number) => 0.016 * Math.sin(4.51 * u + 2.078 * t + j)
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k),
            v = p.getY(k),
            t = p.getZ(k)
          const corner = u * u * t * t
          const fold = Math.sin((u * 3.21 + i) * 3.46 + j) * Math.pow(t, 4)
          soft.set(u ** 5 / w, v ** 5 / (rise * 1.73), t ** 5 / d).normalize()
          normal.setXYZ(k, soft.x, soft.y, soft.z)
          uv.setXY(k, (left + uv.getX(k) * width) / 512, 1 - (top + (1 - uv.getY(k)) * height) / 512)
          p.setXYZ(
            k,
            u * w * (0.54 - 0.062 * corner - 0.058 * v * v),
            v * rise * (0.644 - 0.127 * u * u - 0.075 * t * t + 0.039 * fold) + centre(u, t),
            t * d * (0.489 - 0.079 * corner - 0.083 * v * v + 0.008 * fold),
          )
        }
        s.at([x, y, z], 0.106 * (rng() - 0.5), () => {
          s.mesh(g, canvas[Math.floor(rng() * 4)], 'bags', false, undefined, true)
          if (j === 3) drift(s, 0, rise * 0.566, z, w * 1.143, 0.106, d * 0.91)
          if (j < 2) return
          const k = (i + j) % 2 ? 1 : -1
          const hem: [number, number, number][] = []
          for (let q = -3; q <= 3; q++) {
            const u = q / 3
            hem.push([
              u * w * (0.54 - 0.062 * u * u),
              centre(u, k),
              k * d * (0.489 - 0.079 * u * u + 0.008 * Math.sin((u * 3.21 + i) * 3.46 + j)),
            ])
          }
          s.pipe(hem, 0.012, 0x988054, 'paint', 4, 9)
        })
      }
    }
  })
}
