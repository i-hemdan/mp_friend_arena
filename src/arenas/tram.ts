import { Stage, half, sides, type XYZ } from './stage.ts'
import { dark, steel } from './structure.ts'
import { stone } from './outdoors.ts'

const iron = 0x4b5359,
  oxide = 0xb66121,
  bone = 0xe2d8be

// The supply tram is stopped above the western valley. The wheels under
// each cross-tree and the carriage grip use the same cable height.
function pylon(s: Stage, x: number, h: number) {
  const base = x === 0 ? 3.621 : -4.366
  const bands = 5
  const section = (i: number, u: number, v: number): XYZ => {
    const t = i / bands,
      w = 1.231 - 0.799 * t
    return [x + u * w, base + t * (h - base), v * w]
  }
  for (const u of sides)
    for (const v of sides) {
      const [px, py, pz] = section(0, u, v)
      s.box(px, py - 0.667, pz, 0.872, 1.638, 0.872, 0x837c6a, 'concrete')
      s.beam(section(0, u, v), section(bands, u, v), 0.201, iron)
      for (let i = 0; i < bands; i++) {
        const edge = section(i, u, v)
        s.beam(edge, section(i + 1, -u, v), 0.081, steel)
        s.beam(edge, section(i + 1, u, -v), 0.081, iron)
        if (u !== v) {
          s.beam(edge, section(i, u, -v), 0.111, iron)
          s.beam(edge, section(i, -u, v), 0.111, steel)
        }
      }
    }
  s.box(x, h, 0, 0.782, 0.465, 6.813, oxide)
  for (const k of sides) {
    s.beam([x, h - 2.018, 0.363 * k], [x, h, 2.713 * k], 0.181, iron)
    s.box(x, h + 0.235, 2.61 * k, 2.28, 0.23, 0.37, steel)
    for (const a of [-1, 0, 1])
      s.rod(
        [x + a * 0.861, h + 0.511, 2.318 * k],
        [x + a * 0.861, h + 0.511, 2.896 * k],
        0.292,
        dark,
        'paint',
        10,
      )
  }
  s.rod([x, h, 0], [x, h + 1.51, 0], 0.069, steel)
  s.rod([x, h + 1.425, 0], [x, h + 1.731, 0], 0.151, 0xf64e2c, 'beacon')
}

function carriage(s: Stage, cableAngle: number) {
  s.cut(0, 0.681, 0, 3.951, 1.346, 2.387, 0.361, 0xc46b21)
  s.cut(0, 0.124, 0, 3.731, 0.264, 2.292, 0.31, iron)
  s.cut(0, 1.273, 0, 3.993, 0.233, 2.412, 0.363, bone)
  s.cut(0, 2.011, 0, 3.921, 1.291, 2.388, 0.335, 0x242e38)
  s.cut(0, 2.754, 0, 4.119, 0.273, 2.579, 0.386, bone)
  for (const k of sides) {
    s.at([0, 0, k * 1.211], k > 0 ? 0 : Math.PI, () => {
      for (const j of [-1, 0, 1]) s.panel(j * 1.036, 1.953, 0.006, 0.981, 1.094, 0xbdcadf, 'windscreen')
      for (const a of sides) {
        s.box(a * 0.52, 1.472, 0.041, 0.058, 2.345, 0.046, 0x92613b)
        s.box(a * 1.087, 0.958, 0.018, 0.612, 0.051, 0.028, 0x51382c)
      }
      s.box(0, 1.487, 0.036, 0.041, 2.289, 0.036, dark)
    })
    s.at([1.977 * k, 0, 0], k * half, () => {
      s.panel(0, 1.952, 0, 1.581, 1.054, 0xb7c7dc, 'windscreen')
      s.box(0, 2.008, 0.029, 0.071, 1.297, 0.046, iron)
    })
    s.beam([k * 1.271, 2.889, 0], [0, 4.485, 0], 0.133, steel)
  }
  s.box(0, 2.971, 0, 2.973, 0.208, 0.647, iron)
  s.box(0, 4.179, 0, 0.191, 2.564, 0.139, iron)
  // The wheel carrier follows the slope of the rope. The cabin hangs level.
  s.at(
    [0, 5.47, 0],
    0,
    () => {
      s.box(0, -0.142, 0, 1.646, 0.243, 0.362, dark)
      for (const k of sides) {
        const x = k * 0.572
        s.box(x, 0.048, 0, 0.106, 0.423, 0.337, iron)
        s.rod([x, 0.229, -0.219], [x, 0.229, 0.221], 0.214, iron, 'paint', 10)
      }
    },
    cableAngle,
  )
}

export function tram(s: Stage) {
  s.at([-s.plan.halfX - 4.4, 0, -s.plan.halfZ * 0.7], -1.859, () => {
    const span = 45
    const line = (t: number) => 16.44 - 7.861 * t - 4.172 * t * (1 - t)
    // The upper haul cables enter slots in the winch shed on the crag.
    stone(s, -22, 0.19, 0, 14.851, 15.43, 15.276, 0xa19780)
    s.box(-21.614, 7.427, 0, 5.073, 4.087, 7.668, 0xa6a493, 'concrete')
    s.box(-21.616, 10.69, 0, 5.321, 2.758, 7.615, 0x968572, 'zinc')
    s.box(-21.614, 12.193, 0, 5.884, 0.331, 8.099, iron)
    for (const k of sides) {
      s.box(-18.942, 10.644, k * 2.615, 0.101, 1.4, 1.633, dark)
      s.box(-18.873, 11.473, k * 2.615, 0.306, 0.169, 2.044, oxide)
    }
    s.panel(-18.94, 10.712, 0, 2.798, 1.421, 0x929693, 'glass', half)
    for (const k of sides) {
      const z = 2.615 * k
      const cable: XYZ[] = [
        [-19, 10.683, z],
        [-4, 15.119, z],
      ]
      for (let i = 0; i <= 8; i++) cable.push([(span * i) / 8, line(i / 8), z])
      cable.push([span + 6, 4.165, z], [span + 28, -18.361, z])
      s.pipe(cable, 0.049, dark, 'paint', 5, 38)
    }
    pylon(s, 0, line(0) - 0.795)
    pylon(s, span, line(1) - 0.795)
    stone(s, 0, 0.32, 0, 9.131, 8.691, 8.563, 0xada995)
    stone(s, span, -9.628, 0, 13.137, 12.637, 13.126, 0x8f948b)
    const t = 0.295
    const angle = Math.atan2(line(t + 0.01) - line(t - 0.01), span * 0.02)
    s.at([span * t, line(t) - 5.47, 2.615], 0, () => carriage(s, angle))
  })
}
