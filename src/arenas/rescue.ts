import * as T from 'three'
import { Stage, half, sides, type XYZ } from './stage.ts'
import type { Finish } from './materials.ts'
import type { Block } from '../maps/plan.ts'
import { dark, steel } from './structure.ts'

const vermilion = 0xff581e,
  shell = 0xfff3cb,
  navy = 0x202b39,
  rubber = 0x11151d
type Frame = [x: number, floor: number, roof: number, radius: number]
const frames: Frame[] = [
  [-6, 1.08, 1.48, 0.29],
  [-5.8, 0.83, 1.565, 0.753],
  [-5.31, 0.648, 2.06, 1.08],
  [-4.64, 0.55, 2.616, 1.294],
  [-3.52, 0.48, 2.81, 1.332],
  [-0.67, 0.48, 2.81, 1.332],
  [0.18, 0.78, 2.62, 1.08],
  [0.81, 1.23, 2.36, 0.515],
  [3.69, 1.637, 2.339, 0.325],
  [5.98, 1.97, 2.524, 0.236],
]

function skin(s: Stage, points: XYZ[], tint: number, key: Finish = 'paint') {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.computeVertexNormals()
  s.mesh(g, tint, key, false, undefined, true)
}

function fuselage(s: Stage) {
  // Each ring is cut through the airframe, from the rounded nose to the
  // tapered tail. The windscreen is part of that surface, with raised seals.
  const section = ([x, y, h, r]: Frame): XYZ[] => {
    const shape = [
      [0, 1],
      [0.68, 0.967],
      [0.964, 0.827],
      [1, 0.46],
      [0.97, 0.195],
      [0.801, 0.034],
      [0, 0],
      [-0.801, 0.034],
      [-0.97, 0.195],
      [-1, 0.46],
      [-0.964, 0.827],
      [-0.68, 0.967],
    ]
    return shape.map(([z, t]) => [x, y + (h - y) * t, z * r])
  }
  const outlines = frames.map(section)
  for (let j = 0; j < frames.length - 1; j++) {
    const a = outlines[j],
      b = outlines[j + 1]
    for (let i = 0; i < a.length; i++) {
      const next = (i + 1) % a.length
      const top = Math.min(i, a.length - 1 - i)
      const glass = (j === 1 && top < 2) || (j === 2 && top < 3) || (j === 3 && top === 2)
      const paint = top === 3 || (top === 2 && j > 4) ? shell : top > 4 ? navy : vermilion
      skin(s, [a[i], a[next], b[next], b[i]], glass ? 0xd1edff : paint, glass ? 'windscreen' : 'paint')
      if (glass) {
        s.rod(a[i], a[next], 0.031, navy)
        s.rod(b[i], b[next], 0.032, navy)
        s.rod(a[i], b[i], 0.031, navy)
        s.rod(a[next], b[next], 0.031, navy)
      }
    }
  }
  s.mesh(new T.SphereGeometry(1, 12, 8).scale(0.342, 0.383, 0.615).translate(-5.775, 1.225, 0), vermilion)
  s.rod([-5.64, 0.883, 0], [-5.7, 0.564, 0], 0.268, steel, 'paint', 12, 0.293)
  s.rod([-5.758, 0.679, 0], [-6.007, 0.641, 0], 0.171, navy, 'paint', 14)
  s.rod([-6.01, 0.64, 0], [-6.034, 0.637, 0], 0.118, 0xfff6db, 'lamp', 14)
  s.at([-6.047, 0.61, 0], -half, () => s.panel(0, 0, 0, 1.28, 1.28, 0xffc477, 'glow'))
  s.pool(-6.64, 0.15, 0, 0xffdfa1, 3.17, 5.2)
  s.cut(-2.15, 0.491, 0, 3.836, 0.538, 1.92, 0.275, navy)
  for (const side of sides) {
    s.at([-2.11, 0, 1.332 * side], side > 0 ? 0 : Math.PI, () => {
      s.cut(0, 1.609, 0.003, 2.703, 1.936, 0.071, 0.031, vermilion)
      s.box(0, 1.268, 0.044, 2.69, 0.527, 0.04, shell)
      s.box(0, 1.085, 0.069, 2.688, 0.11, 0.035, 0xb83e1d)
      s.box(0, 1.606, 0.064, 0.041, 1.89, 0.039, navy)
      s.box(0.293 * side, 2.63, 0.041, 3.772, 0.096, 0.116, navy)
      for (const k of sides) {
        const x = k * 0.661
        s.cut(x, 2.03, 0.058, 1.136, 0.868, 0.08, 0.025, navy)
        s.panel(x, 2.03, 0.101, 1.002, 0.742, 0xc9dae7, 'windscreen')
        s.box(k * 0.19, 1.412, 0.075, 0.225, 0.06, 0.045, navy)
        s.box(k * 1.124, 0.903, 0.066, 0.233, 0.085, 0.04, steel)
      }
      s.sign('RESCUE', -0.68 * side, 1.292, 0.084, 1.088, 0.215, navy)
      s.ring(0.938 * side, 1.312, 0.104, 0.124, 0.045, vermilion, false, 'paint', 16)
      s.box(0.938 * side, 1.312, 0.079, 0.543, 0.055, 0.035, vermilion)
      s.box(0, 0.625, 0.025, 2.834, 0.073, 0.193, steel)
    })
    s.at([-0.023, 0, side * 0.655], 0, () => {
      s.rod([-0.597, 2.807, 0], [0.274, 2.807, 0], 0.305, steel, 'metal', 12)
      s.rod([0.276, 2.807, 0], [0.299, 2.807, 0], 0.23, rubber, 'paint', 12)
      s.cut(-1.885, 2.828, 0, 2.777, 0.62, 0.776, 0.197, vermilion, 'paint', 0.133)
      s.panel(-1.829, 2.883, side * 0.393, 1.213, 0.378, shell, 'vent', side > 0 ? 0 : Math.PI)
      s.rod([-3.285, 2.87, 0], [-3.304, 2.87, 0], 0.244, navy, 'paint', 12)
    })
    // Low flotation skids and the two splayed cross braces.
    for (const u of [-3.932, -0.973]) {
      s.rod([u, 0.739, side * 0.61], [u + 0.196, 0.165, side * 1.25], 0.089, silver)
      s.rod([u - 0.245, 0.159, side * 1.25], [u + 0.397, 0.159, side * 1.25], 0.157, navy, 'paint', 10)
    }
    s.pipe(
      [
        [-5.024, 0.295, side * 1.25],
        [-4.648, 0.139, side * 1.25],
        [-2.26, 0.131, side * 1.25],
        [0.376, 0.151, side * 1.25],
      ],
      0.116,
      steel,
      'paint',
      10,
      18,
    )
    s.rod([-4.69, 0.143, side * 1.25], [0.158, 0.143, side * 1.25], 0.129, vermilion, 'paint', 12)
    s.box(-4.516, 1.326, side * 1.333, 0.671, 0.065, 0.063, navy)
    s.rod([-3.86, 0.897, side * 1.174], [-3.86, 1.521, side * 1.348], 0.027, steel)
    for (const u of [-4.11, -0.68])
      s.rod([u, 0.211, side * 1.25], [u - 0.21, 0.022, side * 1.347], 0.129, rubber)
    s.rod([4.44, 2.112, side * 0.22], [4.701, 2.131, side * 1.415], 0.093, vermilion, 'paint', 6, 0.061)
    s.box(4.607, 2.147, side * 0.817, 0.67, 0.088, 1.177, shell)
    s.box(4.625, 2.22, side * 1.41, 0.497, 0.214, 0.07, vermilion)
    s.box(4.625, 2.391, side * 1.41, 0.095, 0.134, 0.09, side > 0 ? 0x28ffe0 : 0xff371b, 'beacon')
  }
}

const silver = 0xc2d0d3
function rotors(s: Stage) {
  s.rod([-2.304, 2.97, 0], [-2.304, 3.764, 0], 0.159, silver, 'metal', 12)
  s.rod([-2.304, 3.25, 0], [-2.304, 3.427, 0], 0.395, navy, 'paint', 12)
  s.rod([-2.304, 3.619, 0], [-2.304, 3.863, 0], 0.35, steel, 'paint', 12)
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * Math.PI) / 5
    s.at([-2.304, 3.772, 0], a, () => {
      for (const [u, len, w, h, color] of [
        [0.594, 0.931, 0.161, 0.123, steel],
        [3.098, 4.31, 0.326, 0.056, navy],
        [5.44, 0.39, 0.329, 0.059, 0xffc249],
      ]) {
        const g = new T.BoxGeometry(w, h, len).translate(0, 0, u).rotateX(0.032)
        s.rotor(g, color, 0.43, [0, 1, 0])
      }
    })
  }
  s.beam([5.638, 2.182, 0], [6.357, 3.546, 0], 0.827, vermilion, 0.372)
  s.beam([6.154, 3.162, 0], [6.254, 3.354, 0], 0.844, shell, 0.394)
  s.beam([6.059, 2.243, 0], [6.366, 0.72, 0], 0.484, vermilion, 0.325)
  s.rod([6.3, 1.143, 0], [6.32, 0.181, 0], 0.065, steel)
  s.rod([6.32, 0.184, -0.106], [6.32, 0.184, 0.106], 0.185, dark, 'paint', 12)
  s.rod([6.11, 2.571, -0.26], [6.11, 2.571, 0.52], 0.129, steel, 'metal', 10)
  s.box(6.384, 3.69, 0, 0.131, 0.137, 0.132, 0xff411c, 'beacon')
  s.at([6.11, 2.571, 0.488], 0, () => {
    for (let i = 0; i < 4; i++) {
      const a = i * half
      s.rotor(new T.BoxGeometry(0.16, 0.837, 0.058).translate(0, 0.519, 0).rotateZ(a), navy, 2.07)
      s.rotor(new T.BoxGeometry(0.161, 0.176, 0.058).translate(0, 1.02, 0).rotateZ(a), shell, 2.07)
    }
    s.ring(0, 0, 0, 1.158, 0.054, vermilion, false, 'paint', 36)
  })
}

export function rescue(s: Stage, b: Block) {
  // Place once from the cabin. The separate boom block leaves a physical
  // gap for prone shots beneath the tail.
  s.at([b.x + 2.6, 0, b.z], 0, () => {
    fuselage(s)
    rotors(s)
    s.flat(-2, 0.039, 0, 10.19, 4.21, 0x172331, 'shade')
    for (const k of sides) s.flat(-2.217, 0.037, k * 1.248, 6.65, 0.43, 0x10121a, 'shade')
    s.flat(6.32, 0.042, 0, 0.66, 0.531, 0x151619, 'shade')
    s.pool(-4.6, 3.9, -1.83, 0xffeee1, 5.29, 1.51)
    s.pool(-2.87, 3.8, 1.86, 0xffb278, 4.59, 1.32)
  })
}
