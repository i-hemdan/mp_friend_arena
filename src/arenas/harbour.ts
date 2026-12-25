import * as T from 'three'
import { Stage, half, sides } from './stage.ts'
import { railing } from './hardware.ts'
import { dark, steel } from './structure.ts'

const ivory = 0xe3d6b6,
  navy = 0x364555,
  oxide = 0x8c3f28,
  ochre = 0xce8134

// Quayside workboat, moored outboard of the crane track. Give the bow
// enough sheer to show above the wharf at the ends of the high siding.
function hull(s: Stage) {
  const frame = new T.Shape()
  frame.moveTo(-6.8, -1.72)
  frame.lineTo(-5.8, -2.183)
  frame.lineTo(3.41, -2.183)
  frame.quadraticCurveTo(6.34, -1.872, 7.429, 0)
  frame.quadraticCurveTo(6.34, 1.872, 3.41, 2.183)
  frame.lineTo(-5.8, 2.183)
  frame.lineTo(-6.8, 1.72)
  frame.closePath()
  for (const [lo, h, scale, color] of [
    [-1.52, 1.16, 0.961, oxide],
    [-0.38, 1.416, 1, navy],
    [1.025, 0.202, 1.028, dark],
    [1.217, 0.336, 0.986, ochre],
  ]) {
    const g = new T.ExtrudeGeometry(frame, { depth: h, bevelEnabled: false, curveSegments: 5 })
    g.rotateX(-half).scale(scale, 1, scale)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      p.setY(i, p.getY(i) + 0.045 * Math.max(0, x - 3) ** 2)
    }
    g.computeVertexNormals()
    s.mesh(g.translate(0, lo, 0), color)
  }
  for (const k of sides) {
    s.at([0, 0, 2.091 * k], k > 0 ? 0 : Math.PI, () => {
      railing(s, -1.103 * k, 1.544, 0, 8.64, 0.77, 0x7e8076)
      for (let j = 0; j < 4; j++) {
        const x = k * (2.716 - j * 2.442)
        s.ring(x, 0.948, 0.249, 0.463, 0.153, 0x211e21, false, 'paint', 12)
        s.rod([x, 1.29, 0.218], [x, 1.655, 0.094], 0.056, 0x9c866e, 'paint', 5)
      }
    })
  }
}

export function tug(s: Stage) {
  s.at([-4.46, -0.886, -s.plan.halfZ - 16.474], -0.029, () => {
    hull(s)
    s.cut(0.953, 2.416, 0, 6.216, 1.747, 3.327, 0.34, ivory, 'zinc')
    s.cut(0.974, 3.272, 0, 6.673, 0.178, 3.898, 0.396, navy)
    s.cut(1.784, 4.295, 0, 3.621, 1.891, 3.109, 0.404, ivory)
    s.cut(1.784, 5.283, 0, 4.183, 0.233, 3.693, 0.421, oxide)
    s.cut(1.784, 5.441, 0, 3.608, 0.167, 3.107, 0.392, ivory)
    for (const k of sides) {
      s.at([1.784, 0, 1.564 * k], k > 0 ? 0 : Math.PI, () => {
        for (let i = -1; i <= 1; i++) {
          s.box(i * 0.897, 4.555, 0.018, 0.876, 1.144, 0.057, dark)
          s.panel(i * 0.897, 4.561, 0.054, 0.773, 0.989, 0xc3aa89, 'amber')
        }
        s.box(0, 4.006, 0.096, 2.714, 0.117, 0.172, ochre)
        for (let j = -1; j < 3; j++)
          s.rod(
            [k * (j * 1.25 - 1.039), 2.63, 0],
            [k * (j * 1.25 - 1.039), 2.63, 0.201],
            0.204,
            dark,
            'paint',
            10,
          )
      })
      s.at([1.784 + k * 1.823, 4.565, 0], k * half, () => {
        s.panel(0, 0, 0, 2.215, 0.985, 0xd1ba96, 'amber')
        for (const a of sides) s.box(a * 0.506, 0, 0.026, 0.072, 1.134, 0.055, navy)
      })
      s.rod([-3.166, 1.527, k * 0.775], [-3.709, 4.886, k * 0.775], 0.473, oxide, 'paint', 10, 0.34)
      s.rod([-3.646, 4.47, k * 0.775], [-3.736, 4.932, k * 0.775], 0.37, dark, 'paint', 10)
      s.plume(-3.736, 4.932, k * 0.775, 1.6, 0x4d4243)
      s.box(-3.161, 2.237, k * 0.781, 1.49, 1.423, 1.293, navy)
      s.rod([k * 5.146, 1.53, 1.148], [k * 5.146, 2.226, 1.148], 0.155, steel)
      s.pipe(
        [
          [k * 5.146, 2.072, 1.148],
          [k * 6.112, 1.716, 2.081],
          [k * 8.52, 1.111, 4.738],
        ],
        0.058,
        0x9b805a,
        'paint',
        5,
        7,
      )
    }
    s.rod([1.45, 5.493, 0], [1.45, 8.64, 0], 0.086, navy, 'paint', 6, 0.052)
    s.box(1.45, 6.767, 0, 2.392, 0.099, 0.142, navy)
    for (const k of sides) {
      s.beam([1.45, 5.673, 0], [1.45 + k * 0.974, 6.773, 0], 0.074, navy)
      s.rod([1.45 + k * 1.062, 6.784, 0], [1.45 + k * 1.062, 7.034, 0], 0.127, 0xffdaa4, 'lamp')
      s.rod([1.45 + k * 1.125, 5.526, -0.718], [1.45 + k * 1.571, 7.603, -0.718], 0.028, dark, 'paint', 5)
    }
    s.rod([1.45, 8.433, 0], [1.45, 8.727, 0], 0.146, 0xff4521, 'beacon', 6)
  })
}
