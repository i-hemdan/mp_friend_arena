import * as T from 'three'
import { Stage, sides } from './stage.ts'
import { dark, steel } from './structure.ts'
import { sequence } from './weathering.ts'
import { shade } from './hardware.ts'

const pine = 0x61503b,
  alloy = 0xbfc4bf,
  leather = 0x39332c

// Two pairs were put away for summer at the bunkhouses. The shovels
// curve away from the wall, the tails rest on the concrete sill.
export function skis(s: Stage, x: number, tint: number) {
  s.at([x, 0, 0.085], 0, () => {
    s.box(0, 0.161, 0, 0.617, 0.122, 0.225, pine, 'wood')
    s.box(0, 1.563, 0.012, 0.666, 0.121, 0.115, pine, 'wood')
    for (const k of sides) {
      const u = k * 0.094
      const board = new T.BoxGeometry(0.128, 2.046, 0.027, 3, 19, 1)
      const p = board.attributes.position
      for (let i = 0; i < p.count; i++) {
        const v = p.getY(i) / 2.046 + 0.5,
          q = p.getX(i) / 0.064
        const waist = 1 - 0.23 * Math.sin(Math.PI * v)
        const turn = Math.max(0, v - 0.868) / 0.132
        p.setXYZ(
          i,
          u + q * 0.064 * waist * (1 - 0.377 * turn * turn) + 0.019 * v,
          0.221 + 2.046 * v - 0.034 * q * q * turn,
          0.12 - 0.073 * v + 0.136 * turn * turn + p.getZ(i),
        )
      }
      board.computeVertexNormals()
      s.mesh(board, k === 1 ? tint : 0xaea078)
      for (const y of [0.384, 0.479, 1.731, 1.842]) {
        const width = y > 1 ? 0.109 : 0.112
        s.box(u + 0.008 * y, y, 0.145 - 0.033 * y, width, 0.059, 0.019, k === 1 ? 0xe6d197 : tint)
      }
      for (const y of [0.842, 1.202]) {
        s.cut(u + 0.009, y, 0.114, 0.117, 0.127, 0.097, 0.022, dark)
        s.box(u + 0.009, y + 0.012, 0.161, 0.089, 0.069, 0.048, alloy)
      }
      const a = k * 0.279
      s.rod([a, 0.012, 0.135], [a + 0.04 * k, 1.479, 0.065], 0.013, alloy, 'paint', 6)
      s.rod([a + 0.037 * k, 1.297, 0.075], [a + 0.04 * k, 1.521, 0.065], 0.032, leather)
      s.rod([a, 0.157, 0.131], [a, 0.174, 0.131], 0.066, leather, 'paint', 9)
      s.pipe(
        [
          [a + 0.041 * k, 1.493, 0.087],
          [a + 0.099 * k, 1.387, 0.126],
          [a + 0.046 * k, 1.271, 0.129],
          [a + 0.013 * k, 1.416, 0.09],
        ],
        0.012,
        leather,
        'paint',
        4,
        8,
      )
    }
    s.box(0, 1.519, 0.141, 0.42, 0.042, 0.024, leather)
    s.box(0, 1.519, 0.151, 0.076, 0.066, 0.027, steel)
    shade(s, 0, 0.113, 0.952, 0.518)
  })
}

export function spade(s: Stage, x: number) {
  s.at([x, 0, 0.118], 0, () => {
    const blade = new T.BoxGeometry(0.411, 0.42, 0.042, 6, 2, 1)
    const p = blade.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        v = p.getY(i)
      p.setXYZ(i, u * (1 + 0.236 * v), 0.225 + v, p.getZ(i) + u * u * 1.34 + 0.048 - v * 0.134)
    }
    blade.computeVertexNormals()
    s.mesh(blade, 0xbc572d)
    s.box(0, 0.039, 0.088, 0.399, 0.054, 0.05, alloy)
    s.rod([0, 0.212, 0.076], [0, 1.526, 0.014], 0.031, 0xb99966, 'wood', 8)
    s.rod([0, 0.263, 0.076], [0, 0.485, 0.061], 0.047, steel)
    for (const k of sides) {
      s.rod([0, 1.467, 0.016], [k * 0.132, 1.682, 0.019], 0.028, dark, 'paint', 6)
      s.box(k * 0.091, 1.041, 0.024, 0.062, 0.09, 0.063, pine)
    }
    s.rod([-0.142, 1.674, 0.019], [0.142, 1.674, 0.019], 0.036, 0xcf5431)
    s.box(0, 1.041, 0, 0.278, 0.061, 0.054, steel)
    shade(s, 0, 0.049, 0.761, 0.684)
  })
}

// Firewood for the flue above the hut, protected by the window ledge.
// End grain, bark and iron side brackets fit within the wall's clearance.
export function kindling(s: Stage, x: number, seed: number) {
  const rand = sequence(seed)
  s.at([x, 0, 0], 0, () => {
    s.box(0, 0.111, 0.109, 1.626, 0.111, 0.331, pine, 'wood')
    for (const k of sides) {
      s.box(k * 0.777, 0.491, 0.221, 0.065, 0.949, 0.09, steel)
      s.box(k * 0.766, 0.921, 0.088, 0.074, 0.068, 0.346, steel)
      s.box(k * 0.656, 0.058, 0.138, 0.086, 0.115, 0.254, dark)
    }
    for (let j = 0; j < 5; j++) {
      const n = j === 4 ? 4 : j % 2 ? 7 : 8
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * 0.181 + (rand() - 0.5) * 0.017
        const v = 0.253 + j * 0.156 + (rand() - 0.5) * 0.032
        const z = 0.201 + 0.082 * rand(),
          r = 0.098 + rand() * 0.009
        s.rod([u, v, -0.031], [u, v, z], r, rand() < 0.42 ? 0x694224 : 0x714e34, 'wood', 7)
        s.rod([u, v, z], [u, v, z + 0.006], r * 0.867, rand() < 0.45 ? 0xe8c998 : 0xc2935d, 'paint', 7)
        if (rand() < 0.47)
          s.rod(
            [u, v, z + 0.009],
            [u + rand() * 0.088 - 0.047, v + 0.078, z + 0.009],
            0.005,
            pine,
            'paint',
            4,
          )
      }
    }
    shade(s, 0, 0.149, 2.415, 0.957)
  })
}
