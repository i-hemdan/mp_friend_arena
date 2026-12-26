import * as T from 'three'
import type { Block } from '../maps/plan.ts'
import { Stage, sides, half } from './stage.ts'
import { dark, steel, shell } from './structure.ts'
import { fence, railing, paper, shade, shutter, switchBox } from './hardware.ts'
import { dolly, packing, fireBottle, punchClock, handset, wheelStops } from './dispatch.ts'
import { sequence } from './weathering.ts'
import { debris } from './outdoors.ts'
import { yardTrain } from './train.ts'
import { railZ, railHeight } from '../cycles.ts'
import { tug } from './harbour.ts'

const railOffset = 9.75
const yellow = 0xffad28,
  red = 0x983823,
  girders = 0x544142,
  lamp = 0xffbd54

function downlight(s: Stage, x: number, y: number, z: number) {
  s.rod([x, y + 0.13, z - 0.39], [x, y + 0.13, z], 0.037, girders)
  s.rod([x, y + 0.133, z], [x, y + 0.059, z], 0.059, girders)
  s.rod([x, y - 0.051, z], [x, y + 0.082, z], 0.233, girders, 'paint', 10, 0.107)
  s.rod([x, y - 0.091, z], [x, y - 0.051, z], 0.129, 0xffdd89, 'lamp', 10, 0.203)
  s.panel(x, y - 0.092, z + 0.144, 2.83, 1.946, lamp, 'glow')
  s.pool(x, y - 0.678, z + 0.51, 0xff9326, 3.687, 3.8)
}

// A simple triangular prism keeps the sawtooth roofs crisp against the sky.
function gable(s: Stage, x: number, y: number, z: number, w: number, d: number, rise: number, tint: number) {
  const profile = new T.Shape()
  profile.moveTo(-w / 2, 0)
  profile.lineTo(w / 2, 0)
  profile.lineTo(0, rise)
  profile.closePath()
  const g = new T.ExtrudeGeometry(profile, { depth: d, bevelEnabled: false })
  s.mesh(g.translate(x, y, z - d / 2), tint, 'siding')
  for (const a of sides) {
    const u = x + (a * w) / 2
    s.beam([u, y, z], [x, y + rise, z], 0.124, girders, d + 0.251)
    s.beam([u, y, z + d / 2 + 0.136], [x, y + rise, z + d / 2 + 0.136], 0.064, 0x926451, 0.056)
  }
}

function warehouseWall(s: Stage, l: number, h: number, railEnd: boolean) {
  const bays = Math.ceil(l / 7.8)
  const w = l / bays
  s.box(0, h / 2, -0.5, l, h, 1, 0xc7998a, 'brick')
  s.box(0, h - 1.296, -0.498, l, 2.578, 1.025, 0x815447, 'zinc')
  s.box(0, 0.291, -0.485, l, 0.577, 1.011, 0xb59581, 'concrete')
  s.box(0, h - 2.509, 0.047, l, 0.188, 0.181, girders)
  s.box(0, h, 0.043, l, 0.213, 0.335, 0x422f2d)
  for (let i = 0; i < bays; i++) {
    const u = w * (i + 0.5 - bays / 2)
    gable(s, u, h, -0.423, w, 1.128, i % 3 === 0 ? 1.57 : 1.141, 0x965e50)
    s.tile(u, h - 1.241, 0.037, w - 0.765, 1.42, i % 4 === 2 ? 0x945139 : 0xffaa60, 'amber', 3, 0.75)
    s.box(u, h - 2.02, 0.046, w - 0.493, 0.139, 0.231, girders)
    if (railEnd) {
      // The rail doors line up with the sidings, independently of the roof trusses.
      s.box(u - w / 2, h - 1.243, 0.069, 0.183, 2.51, 0.187, girders)
    } else {
      s.box(u - w / 2, h * 0.5, 0.069, 0.183, h, 0.187, girders)
      s.box(u - w / 2, 0.785, 0.177, 0.196, 1.569, 0.065, 0xa2682e)
      if (i % 3 !== 2) shutter(s, u, 0, 0.036, w - 0.874, h - 2.966, i % 2 === 0 ? 0x8a6454 : 0x646975)
      else {
        s.box(u, 1.2, 0.06, 1.238, 2.4, 0.061, girders)
        s.box(u, 1.156, 0.101, 1.073, 2.288, 0.066, 0x4e625e)
        s.panel(u, 1.712, 0.145, 0.699, 0.598, 0xb38462, 'amber')
        s.box(u + 0.368, 1.044, 0.159, 0.188, 0.083, 0.054, rim)
        s.box(u, 0.181, 0.152, 1.046, 0.311, 0.029, steel, 'plate')
        switchBox(s, u - 1.526, 1.636, 0.073, 0.539, 0.705)
      }
      downlight(s, u, h - 2.735, 0.343)
      if (i % 3 === 1) fireBottle(s, u - w * 0.421)
      if (i % 3 !== 2) {
        for (const a of sides) {
          s.box(u + a * (w / 2 - 0.662), 0.556, 0.131, 0.162, 1.106, 0.151, 0x393032)
          for (const v of [0.341, 0.939])
            s.box(u + a * (w / 2 - 0.662), v, 0.214, 0.134, 0.129, 0.024, 0xfbb249)
        }
        s.flat(u, 0.003, 0.291, w * 0.652, 1.27, 0x361d13, 'dirt')
      }
    }
  }
  if (railEnd) {
    const doors = [-25.75, -19.5, -railOffset, 0, railOffset, 19.5, 25.75]
    for (const [index, x] of doors.entries()) {
      const onRail = Math.abs(x) === railOffset
      shutter(s, x, 0, 0.052, onRail ? 5.175 : 4.179, 3.731, onRail ? 0x6f6369 : 0x904632)
      downlight(s, x, 3.925, 0.412)
      if (onRail) {
        const u = x + 2.853
        s.box(u, 2.614, 0.081, 0.328, 0.823, 0.175, 0x1c1a19)
        for (const a of sides) {
          s.rod(
            [u, 2.614 + a * 0.183, 0.16],
            [u, 2.614 + a * 0.183, 0.22],
            0.123,
            a > 0 ? 0xff3822 : 0x1f3a25,
            a > 0 ? 'lamp' : 'paint',
            14,
          )
          s.box(u, 2.764 + a * 0.182, 0.194, 0.291, 0.029, 0.202, dark)
        }
        s.rod([u, 0, 0.087], [u, 2.222, 0.087], 0.033, 0x393332)
      }
      s.rod([x - 2.778, 0, 0.117], [x - 2.778, 4.163, 0.117], 0.104, 0x645047)
      const next = index < doors.length - 1 ? doors[index + 1] - 2.778 : x + 2.778
      if (index === doors.length - 1) s.rod([next, 0, 0.117], [next, 4.163, 0.117], 0.104, 0x645047)
      s.pipe(
        [
          [x - 2.778, 3.652, 0.203],
          [(x - 2.778 + next) / 2, 3.377, 0.243],
          [next, 3.666, 0.203],
        ],
        0.017,
        0x312927,
        'paint',
        5,
      )
    }
  }
}

const rim = 0xd6b085

function quay(s: Stage, w: number, center: number, wallHeight: number) {
  // Leave the lift legs and yard traffic visible beyond the safety fence.
  s.box(0, wallHeight / 2, -0.5, center, wallHeight, 1, 0xb59479, 'concrete', true)
  s.box(0, wallHeight - 0.033, -0.437, center, 0.107, 0.987, girders)
  s.box(0, 0.771, 0.015, center, 0.233, 0.049, red, 'concrete')
  // A low handrail on the loading apron keeps the line in view.
  railing(s, 0, wallHeight, -0.057, center - 12, 0.83, 0x774937)
  for (const k of sides) s.at([k * (center / 2 - 3), wallHeight, -0.056], 0, () => fence(s, 6, 1.69, girders))
  for (const k of sides) {
    const side = (w - center) / 2
    s.at([k * (w / 2 - side / 2), 0, 0], 0, () => warehouseWall(s, side, 5.832, false))
    // A service road for the crane trucks and cable reels on the far quay.
    s.box(k * 13.5, -0.097, -6.5, 27, 0.169, 12.42, 0x81554e, 'concrete')
    for (let j = 0; j < 9; j++) {
      const u = k * (1.7 + j * 2.845)
      s.cut(u, 0.476, -10.619, 2.729, 0.953, 2.622, 0.058, j % 2 === 0 ? 0x98523e : 0x536472, 'siding')
      if (j % 3 === 2) s.cut(u, 1.427, -10.619, 2.729, 0.933, 2.622, 0.059, 0x86634b, 'siding')
    }
    const post = k * (center / 2 - 0.41)
    s.box(post, 2.16, 0, 0.513, 4.32, 0.309, girders)
    downlight(s, post, 4.197, 0.368)
    s.pipe(
      [
        [post, 4.1, 0.125],
        [post + (k * (side / 3 + 0.41)) / 2, 3.583, 0.164],
        [k * (center / 2 + side / 3), 4.161, 0.129],
      ],
      0.032,
      0x403335,
      'paint',
      5,
    )
  }
}

function office(s: Stage, l: number, d: number, h: number, accent: number, checkIn: boolean) {
  s.box(0, h * 0.5, 0, l, h, d, 0xc89b89, 'brick')
  s.box(0, h - 0.137, 0, l + 0.035, 0.273, d + 0.056, girders)
  s.box(0, 0.32, 0, l + 0.032, 0.64, d + 0.034, 0xa89682, 'concrete')
  for (const k of sides) {
    s.at([0, 0, k * d * 0.5], k === 1 ? 0 : Math.PI, () => {
      if (!checkIn && l >= 4.55 && k === 1) {
        const bays = Math.ceil(l / 6),
          width = l / bays
        for (let i = 0; i < bays; i++) {
          const x = width * (i + 0.5 - bays / 2)
          shutter(s, x, 0, 0.038, width - 0.737, h - 0.739, 0x896755)
          downlight(s, x, h - 0.418, 0.397)
          if (i) s.box(x - width / 2, (h - 0.42) / 2, 0.062, 0.151, h - 0.42, 0.136, girders)
        }
        s.pipe(
          [
            [-l * 0.441, h - 0.214, 0.099],
            [-0.104, h - 0.732, 0.251],
            [l * 0.442, h - 0.241, 0.098],
          ],
          0.027,
          dark,
          'paint',
          6,
        )
        for (const a of sides) {
          s.box(a * (l / 2 - 0.195), 0.832, 0.098, 0.194, 1.664, 0.198, 0x21242a)
          s.box(a * (l / 2 - 0.195), 1.445, 0.191, 0.201, 0.211, 0.041, 0xcf771d)
          s.box(a * (l / 2 - 0.195), 0.654, 0.191, 0.201, 0.211, 0.041, 0xd0893b)
        }
      } else if (l >= 4.55) {
        const half = l * 0.5,
          entry = -half * 0.604
        s.box(entry, 1.21, 0.051, 1.24, 2.42, 0.071, girders)
        s.box(entry, 1.166, 0.099, 1.066, 2.296, 0.053, accent)
        s.panel(entry, 1.745, 0.135, 0.705, 0.586, 0xed9a5c, 'amber')
        s.box(entry + 0.366, 1.049, 0.159, 0.172, 0.082, 0.103, rim)
        s.box(entry, 0.231, 0.132, 1.034, 0.376, 0.024, 0xb89672, 'plate')
        s.box(entry, 1.421, 0.141, 0.806, 0.066, 0.115, girders)
        s.box(entry + 0.393, 1.012, 0.137, 0.124, 0.279, 0.039, 0x393537)
        for (const a of sides) s.box(entry + a * 0.372, 1.745, 0.14, 0.046, 0.651, 0.074, girders)
        s.box(entry, 2.071, 0.148, 0.806, 0.073, 0.081, girders)
        const counter = half * 0.412,
          width = l * 0.379,
          panes = Math.ceil(width / 0.775)
        s.box(counter, 1.767, 0.047, width + 0.162, 1.414, 0.073, dark)
        s.tile(counter, 1.767, 0.087, width, 1.281, 0xffb963, 'amber')
        s.box(counter, 1.063, 0.098, width + 0.302, 0.116, 0.258, girders)
        for (let i = 0; i <= panes; i++)
          s.box(counter + width * (i / panes - 0.5), 1.767, 0.114, 0.053, 1.324, 0.054, girders)
        s.box(counter, 2.044, 0.126, width, 0.052, 0.052, girders)
        s.box(counter, 2.487, 0.132, width + 0.313, 0.096, 0.283, 0x694a38)
        s.panel(half * 0.606, 0.637, 0.023, l * 0.161, 0.827, 0x47261e, 'leak')
        if (k < 0) punchClock(s, -0.472)
        else if (checkIn) handset(s, -0.442)
        else fireBottle(s, -0.479)
        s.rod([l * 0.444, 0, 0.11], [l * 0.444, h, 0.11], 0.066, steel)
        for (const y of [0.612, 2.783, 3.179])
          s.rod([l * 0.444, y, 0.118], [l * 0.444, y + 0.086, 0.118], 0.092, girders)
        s.box(half * 0.416, 0.663, 0.033, l * 0.399, 0.077, 0.058, 0x57351b)
        s.box(0, h - 0.682, 0.137, l + 0.066, 0.113, 0.489, accent)
        downlight(s, entry, h - 0.791, 0.278)
      } else {
        s.panel(0, h * 0.61, 0.044, l - 0.396, 0.857, 0xc8bcaf, 'vent')
        switchBox(s, 0, 1.334, 0.081, 0.613, 0.632)
      }
    })
    s.at([k * l * 0.5, 0, 0], k * half, () => {
      s.box(0, 1.417, 0.027, d, 0.411, 0.053, accent)
      s.rod([-0.329, 0, 0.091], [-0.329, h, 0.091], 0.071, 0x6d5041)
      for (const y of [0.663, 2.762]) s.rod([-0.329, y, 0.091], [-0.329, y + 0.135, 0.091], 0.093, girders)
      s.panel(-0.329, h * 0.536, 0.075, 0.503, h * 0.783, 0x602d17, 'leak')
      if (d > 1.04) {
        s.panel(0, h - 0.871, 0.022, d * 0.666, 0.481, 0x877568, 'vent')
        s.box(0, h - 0.56, 0.06, d * 0.769, 0.066, 0.168, girders)
        if (d > 1.324) switchBox(s, 0.228, 1.747, 0.086, 0.454, 0.654)
      }
    })
  }
}

export function warehouse(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  if (b.kind === 'edge') {
    const opening = b.opening
    if (opening) s.at([0, 0, z + 0.5], 0, () => quay(s, w, opening.width, opening.sill))
    else
      s.at(
        [x === 0 ? 0 : x - Math.sign(x) * 0.5, 0, z === 0 ? 0 : z - 0.5],
        x === 0 ? Math.PI : -Math.sign(x) * half,
        () => {
          warehouseWall(s, Math.max(w, d), h, x !== 0)
        },
      )
    return
  }
  const tint = z === 0 ? (x > 0 ? 0x9b3925 : 0x296796) : 0x5e6356
  s.at([x, 0, z], d > w ? half : 0, () => {
    office(s, Math.max(w, d), Math.min(w, d), h, tint, z === 0)
    if (z !== 0) gable(s, 0, h, 0, Math.max(w, d), Math.min(w, d), 0.627, 0x704e3c)
  })
}

function tracks(s: Stage, center: number, z: number, length: number) {
  const rand = sequence(center + z)
  for (let u = -length / 2 + 0.44; u < length / 2; u += 0.827) {
    const x = center + u
    s.box(x, 0.009, z, 0.223, 0.018, 2.206, rand() < 0.551 ? 0x774933 : 0x976548, 'wood')
    for (const k of sides) {
      s.box(x, 0.022, z + k * 0.67, 0.229, 0.028, 0.313, 0x53362b)
      s.box(x, 0.048, z + k * 0.795, 0.058, 0.035, 0.053, 0x745145)
    }
  }
  for (const k of sides) {
    s.box(center, 0.023, z + k * 0.66, length, 0.04, 0.133, 0x6c4532)
    s.box(center, 0.042, z + k * 0.66, length, 0.031, 0.076, 0x524843)
    s.box(center, 0.054, z + k * 0.66, length, 0.012, 0.109, 0xd5bda9)
    s.box(center, 0.062, z + k * 0.649, length, 0.004, 0.028, 0xefceaa)
  }
}

function gantry(s: Stage) {
  const z = -s.plan.halfZ - 4.5
  for (const k of sides) {
    const x = k * 18.45
    for (const a of sides) {
      const u = x + a * 2.971
      s.beam([u, 0.386, z], [x, 12, z], 0.784, yellow, 1.211)
      s.box(x, 8, z + a * 0.54, 3.2, 0.47, 0.2, 0xd47618)
      s.box(x, 4.115, z + a * 0.554, 5.051, 0.314, 0.217, 0xd47618)
      s.box(u, 0.48, z, 1.421, 0.964, 1.797, girders)
      s.rod([u, 0.428, z - 0.933], [u, 0.428, z + 0.944], 0.414, dark, 'paint', 12)
      s.box(u, 0.947, z, 1.541, 0.109, 1.929, 0xffcf6a, 'hazard')
      s.beam([u - a * 0.966, 4.196, z + 0.665], [x - a * 0.935, 7.981, z + 0.665], 0.158, 0xd78828, 0.217)
    }
    s.box(x, 12.079, z, 3.094, 1.317, 2.877, 0xffbf41)
    s.box(x, 12.172, z + 1.456, 2.551, 0.643, 0.069, 0x282938)
    s.panel(x, 12.171, z + 1.494, 2.471, 0.545, 0xb89a85, 'vent')
    for (const a of sides)
      s.rod([x + a * 0.354, 1.667, z + 0.854], [x + a * 0.354, 15.52, z + 0.854], 0.039, girders)
    for (let i = 0; i < 46; i++) s.box(x, 1.67 + i * 0.304, z + 0.853, 0.756, 0.051, 0.089, girders)
    downlight(s, x, 11.634, z + 1.68)
  }
  for (const k of sides) {
    s.box(0, 13.65, z + k * 0.77, 44, 1.42, 0.59, yellow)
    for (let x = -22; x <= 22; x += 2) {
      s.box(x, 14.2, z + k * 1.08, 0.14, 2.52, 0.18, 0xb46613)
      s.box(x, 13.62, z + k * 1.19, 0.21, 0.21, 0.12, 0x684937)
    }
    for (const y of [13, 14.26, 14.94, 15.4]) s.box(0, y, z + k * 1.13, 44, 0.093, 0.132, yellow)
  }
  // A trolley, glass operator cab and four falls of hoist rope.
  const x = 3.682
  s.box(x, 12.581, z, 3.267, 0.974, 2.684, 0xb56f1a)
  s.box(x - 1.93, 14.345, z, 2.556, 0.258, 3.322, girders)
  s.box(x - 1.93, 15.479, z, 2.393, 2.07, 2.817, 0xdc8e32)
  s.box(x - 1.93, 16.584, z, 2.632, 0.177, 3.029, girders)
  s.panel(x - 1.93, 15.663, z + 1.426, 2.091, 1.047, 0xffdec8, 'windscreen')
  for (const k of sides) s.box(x - 1.93 + k * 0.362, 15.663, z + 1.451, 0.039, 1.05, 0.033, dark)
  for (const k of sides) {
    s.box(x - 1.93 + k * 1.198, 15.663, z, 0.046, 1.047, 2.483, dark)
    for (const a of sides)
      s.rod([x + k * 0.713, 12, z + a * 0.56], [x + k * 0.297, 8.289, z + a * 0.25], 0.041, dark)
    s.box(x + k * 0.621, 12.019, z + 1.411, 0.692, 0.155, 0.102, 0xffecaf, 'lamp')
  }
  s.box(x, 8.062, z, 1.292, 0.846, 0.67, 0xffdb9e, 'hazard')
  s.rod([x, 7.668, z], [x, 7.261, z], 0.174, girders)
  s.pipe(
    [
      [x, 7.347, z],
      [x - 0.223, 7.121, z],
      [x - 0.223, 6.844, z],
      [x + 0.059, 6.677, z],
      [x + 0.437, 6.766, z],
      [x + 0.526, 7.065, z],
    ],
    0.117,
    girders,
  )
  s.rod([x - 1.681, 16.621, z], [x - 1.681, 17.549, z], 0.043, steel)
  s.rod([x - 1.681, 17.519, z], [x - 1.681, 17.779, z], 0.124, 0xff4722, 'beacon')
}

// Timber piled up against the quay rests on a steel-bound dock. Split
// its fascia into frames, sacrificial rub strips and the old loading bays.
export function dock(s: Stage, b: Block) {
  const { w, d, x, z, top: h } = b
  shell(s, b, 0xeac5a3, 'wood')
  const gaps = Math.ceil(w / 2.8),
    step = w / gaps
  for (const k of sides) {
    s.at([x, 0, z + (k * d) / 2], k > 0 ? 0 : Math.PI, () => {
      s.box(0, 0.16, 0.033, w, 0.322, 0.109, 0x5d4843, 'concrete')
      for (const y of [h - 0.218, h - 0.054]) s.box(0, y, 0.046, w, 0.129, 0.122, girders)
      s.box(0, h - 0.14, 0.073, w, 0.104, 0.051, 0x8b5c2d)
      for (let i = 0; i <= gaps; i++) {
        const u = i * step - w / 2
        s.box(u, h / 2, 0.035, 0.173, h, 0.174, girders)
        s.box(u, h - 0.341, 0.097, 0.316, 0.501, 0.071, 0x815242)
        for (const a of sides)
          s.rod(
            [u, h - 0.342 + a * 0.169, 0.125],
            [u, h - 0.342 + a * 0.169, 0.169],
            0.046,
            0xa1836d,
            'paint',
            6,
          )
        if (i === gaps) break
        const v = u + step / 2
        s.box(v, h + 0.006, -0.194, step - 0.024, 0.026, 0.187, i % 3 ? 0xa7733b : 0xd1a564, 'concrete')
        if (Math.abs(v) < step * 1.5) {
          s.box(v, 0.996, 0.028, step - 0.349, 1.567, 0.043, 0x342d2d)
          s.tile(v, 1.022, 0.052, step - 0.478, 1.385, 0xa17b61, 'shutter')
          s.box(v, 1.769, 0.092, step - 0.354, 0.138, 0.114, 0xc99651, 'hazard')
          s.box(v, 0.488, 0.091, 0.429, 0.088, 0.102, steel)
          s.box(v, 2.042, 0.082, 1.069, 0.153, 0.105, 0x54433a)
          s.box(v, 2.044, 0.137, 0.957, 0.109, 0.019, 0xf6c06c, 'lamp')
          s.pool(v, 1.458, 0.867, 0xffae52, 2.895, 2.168)
        } else {
          s.box(v, h * 0.5, 0.008, step - 0.244, 1.91, 0.073, 0x8a5b3a, 'wood')
          for (const a of sides) {
            s.beam(
              [v - a * (step * 0.5 - 0.112), 0.271, 0.073],
              [v + a * (step * 0.5 - 0.112), h - 0.252, 0.073 + a * 0.045],
              0.127,
              girders,
              0.062,
            )
            const q = v + a * 0.858
            s.box(q, 1.446, 0.098, 0.26, 1.438, 0.206, 0x332827)
            s.box(q, 1.832, 0.208, 0.197, 0.172, 0.016, 0xc98435)
            s.box(q, 0.777, 0.185, 0.311, 0.093, 0.068, 0x684232)
          }
          s.box(v, 1.146, 0.123, 0.235, 0.188, 0.086, steel)
          s.ring(v, 1.056, 0.194, 0.118, 0.024, 0xb28862)
        }
      }
    })
    const beams = Math.round(w / 4),
      planks = Math.floor(d / 0.61)
    for (let i = 0; i < beams; i++) {
      const u = x + (((i + 0.5) * w) / (2 * beams)) * k
      for (let j = 0; j < planks; j++) {
        const v = z + (j - (planks - 1) / 2) * 0.612
        s.rod([u, h, v], [u, h + 0.012, v], 0.034, 0x725443, 'paint', 6)
      }
    }
    s.box(x + k * (w / 2 - 0.029), h + 0.008, z, 0.193, 0.016, d + 0.016, 0x503935)
    s.box(x + k * (w / 4 - 0.144), h + 0.005, z, 0.043, 0.01, d - 0.523, 0x53331c)
  }
}

// Close the timber yard with steel curbs and joint plates. The outside
// boards vary in length and pick up grit where the carts cross to gravel.
function timberApron(s: Stage) {
  const floor = s.plan.floors.find(f => f.surface === 'wood')!
  const { w, d, z } = floor
  const rand = sequence(411)
  const plates = Math.round(w / 3.25),
    boards = Math.round(d / 0.308)
  for (const a of sides) {
    const edge = z + (a * d) / 2
    s.box((a * w) / 2, 0.009, z, 0.146, 0.02, d + 0.12, 0x685046, 'plate')
    for (let j = 0; j < plates; j++) {
      const x = w * ((j + 0.5) / plates - 0.5)
      s.box(x, 0.007, edge, w / plates - 0.024, 0.016, 0.118, 0x735647, 'plate')
      for (const k of sides) {
        s.rod([x + k * 1.504, 0.008, edge], [x + k * 1.504, 0.024, edge], 0.034, 0xb59476, 'paint', 6)
        s.flat(
          x + k * 0.736,
          0.018,
          edge + a * 0.094,
          2.647,
          0.57 + rand() * 0.654,
          0x43271b,
          'dirt',
          rand() * 0.353,
        )
      }
      if (a === 1 && j < plates - 1) {
        const u = x + w / (plates * 2)
        s.box(u, 0.004, z, 0.027, 0.009, d - 0.145, 0x53372b)
        for (const k of sides) {
          s.box(u, 0.006, z + k * (d / 2 - 0.223), 0.273, 0.013, 0.139, 0x684c39, 'plate')
          for (const t of sides) {
            const v = z + k * (d / 2 - 0.221)
            s.rod([u + t * 0.091, 0.012, v], [u + t * 0.091, 0.024, v], 0.027, 0x30221e, 'paint', 6)
          }
        }
      }
    }
    for (let j = 0; j < boards; j++) {
      const v = z + d * ((j + 0.5) / boards - 0.5)
      s.box(
        a * (w / 2 + 0.085),
        0.005,
        v,
        0.082 + rand() * 0.177,
        0.012,
        d / boards - 0.013,
        rand() < 0.5 ? 0x815130 : 0xba8151,
        'wood',
      )
    }
    for (const t of sides)
      s.flat(13.12 * a + t * 0.49, 0.014, 17.79, 0.326, 11.92, 0x472818, 'tread', 0.126 * a)
  }
}

export function yard(s: Stage) {
  const { halfX: X } = s.plan
  timberApron(s)
  tracks(s, 0, -railOffset, X * 2)
  tracks(s, 0, 0, 45.75)
  for (const k of sides) {
    tracks(s, 24.75 * k, railOffset, 25.5)
    wheelStops(s, 22.44 * k, 0, -k * half)
    wheelStops(s, 12.424 * k, railOffset, k * half)
    // Runoff and wheel scuffs at the check-in counters.
    for (const a of sides) {
      const u = k * (28.59 + a * 0.675)
      s.flat(u, 0.009, 1.764, 0.376, 11.379, 0x45251c, 'tread', 0.058)
      s.flat(21.25 * k, 0.007, a * 3.068, 1.705, 1.487, 0x462818, 'scuff', a * 0.146)
      s.box(26.061 * k, 0.013, 5.121 * a, 0.742, 0.025, 0.119, 0xc99046, 'concrete')
      s.box(31.096 * k, 0.013, 5.121 * a, 0.742, 0.025, 0.119, 0xc99046, 'concrete')
    }
    const x = k * 28.5
    // A sheet metal canopy joins the two check-in booths on each side.
    const span = 11.4,
      braces = 10
    s.box(x, 4.244, 0, span + 0.078, 0.093, 8.436, 0x70554b, 'zinc')
    for (const a of sides) {
      const z = a * 4.093
      s.box(x, 4.137, z, span, 0.216, 0.111, girders)
      s.box(x, 3.838, z, span, 0.09, 0.109, girders)
      for (let i = 0; i < braces; i++) {
        const y = i % 2 ? 3.842 : 4.145
        const u = x + (i / braces - 0.5) * span
        s.beam([u, y, z], [u + span / braces, 7.987 - y, z], 0.078, 0x7b5d3d)
      }
      s.box(x, 4.12, a * 2.9, span, 0.154, 0.126, girders)
      for (const t of sides) s.box(x + t * 1.786, 4.016, a * 2.9, 1.857, 0.061, 0.269, 0xffe4ae, 'lamp')
      s.pool(x, 2.347, a * 2.69, 0xffaa55, 4.706, 1.417)
    }
    s.flat(k * 9.36, 0.008, 5.902, 0.345, 11.824, 0x482d23, 'tread', half + 0.037)
    s.flat(k * 9.13, 0.008, 7.034, 0.345, 12.109, 0x382524, 'tread', half + 0.032)
    s.flat(k * 0.694, 0.004, 18.475, 0.211, 2.932, 0x493022, 'tread', -0.144)
    s.flat(k * 6.414, 2.408, -18.514, 0.302, 9.726, 0x513722, 'tread', half + 0.039)
    for (let i = 0; i < 3; i++) {
      const u = k * (X + 4 + i * 3)
      s.rod([u, 0, 8], [u, 11 + i * 1.7, 8], 1.1, 0xa56658, 'paint', 12, 0.69)
      s.rod([u, 10 + i * 1.7, 8], [u, 10.6 + i * 1.7, 8], 0.76, 0xd8bd9c, 'paint', 12)
      s.ring(u, 11 + i * 1.7, 8, 0.678, 0.073, girders, true)
    }
    s.pipe(
      [
        [k * 37.39, 6.392, -18],
        [k * 29.02, 4.825, -10.5],
        [k * 24.258, 5.132, -3.95],
      ],
      0.031,
      dark,
      'paint',
      5,
    )
    s.rod([k * 24.258, 4.261, -3.95], [k * 24.258, 5.327, -3.95], 0.046, dark)
    shade(s, k * 24.348, 4.281, 4.012, 2.798)
    for (const a of sides) debris(s, k * 17.175, a * 7.64, 1.776, 0.234)
  }
  // Discarded dunnage and a loose shipping manifest on the high siding.
  s.at([10.275, 0, 23.05], half, () => dolly(s))
  s.at([-25.33, 0, 29.97], Math.PI, () => dolly(s))
  s.at([-6.6, 0, 22.123], Math.PI, () => packing(s, 439))
  s.at([5.534, 0, 24.686], 0, () => packing(s, 96))
  s.at([11.655, 0, 12.176], half, () => packing(s, 3))
  s.at([31.249, 0, 15.58], -half, () => packing(s, 169))
  s.flat(0.778, 0.006, 16.851, 2.924, 2.181, 0x362119, 'dirt', 0.183)
  for (let j = 0; j < 5; j++) {
    const x = 8.016 + j * 0.238,
      z = 21.937 - j * 0.104
    s.at([x, 0, z], 0.132 + 0.27 * j, () => {
      s.box(0, 0.021, 0, 1.276 - j * 0.166, 0.041, 0.089, 0xd69c5b, 'wood')
      shade(s, 0, 0, 1.575, 0.237)
    })
  }
  paper(s, -4.686, 2.407, -15.483, 0.783)
  paper(s, -4.719, 2.414, -15.406, 0.181)
  s.at([3.491, 2.4, -21.224], 0, () => {
    for (const r of [0.299, 0.356, 0.413]) s.ring(0, 0.043, 0, r, 0.027, 0x946236, true, 'paint', 18)
    s.pipe(
      [
        [-0.072, 0.042, -0.392],
        [0.461, 0.03, -0.253],
        [0.404, 0.039, 0.498],
        [-0.217, 0.031, 0.695],
      ],
      0.026,
      0x976438,
      'paint',
      6,
    )
  })
  s.box(0, railHeight / 2, railZ, 93, railHeight, 3.658, 0x806660, 'concrete')
  s.box(0, railHeight - 0.095, railZ + 1.829, 93, 0.178, 0.068, 0x76422d)
  for (let j = -13; j <= 13; j++)
    s.box(j * 3.43, railHeight / 2, railZ + 1.829, 0.173, railHeight, 0.251, steel)
  s.at([0, railHeight, 0], 0, () => tracks(s, 0, railZ, 92))
  yardTrain(s)
  gantry(s)
  tug(s)
}
